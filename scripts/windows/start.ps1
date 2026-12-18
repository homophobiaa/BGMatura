# BG Matura · Start.bat
#
# Checks that everything is in place (and repairs what it safely can), starts the local database and the
# Next.js development server, waits until the site really answers, opens it in the browser, and then shows the
# server log with a few keyboard shortcuts. Stopping (Q or Ctrl+C) ends the server and, if this launcher
# started it, the local database. Closing the window also ends the server: it runs in a kill-on-close job.
#
# Switches: -NoBrowser does not open the browser. -Port picks the first port to try (default 3000).
#           -ExitWhenReady stops again as soon as the site answers (used to test the launcher itself).
# Exit codes: 0 stopped normally, 1 failed, 11 setup is needed and the developer chose to run it (Start.bat
# then runs Setup.bat).

param([switch]$NoBrowser, [int]$Port = 3000, [switch]$ExitWhenReady)

. (Join-Path $PSScriptRoot 'common.ps1')

$script:RunSetup = $false
$script:StartedDatabase = $false
$script:Server = $null
$script:ServerPort = $Port
$script:ServerUrl = ''
$script:ServerLog = $null
$script:Requests = 0
$script:TotalStages = 4

function Request-Setup {
  param([string]$Reason)
  Write-BgmWarn $Reason
  if (Read-BgmYesNo -Question 'Run Setup now?' -Default $true -YesHint 'it continues where things stopped' -NoHint 'close') {
    $script:RunSetup = $true
  }
  throw $script:BgmStepFailedMessage
}

# Offers what to do when this folder's BG Matura is already running.
function Resolve-RunningInstance {
  $owner = Get-BgmPortOwner -Port $script:ServerPort
  if (-not $owner -or -not (Test-BgmPathInText $owner.CommandLine)) { return $true }
  Write-BgmInfo "BG Matura from this folder is already running on port $($script:ServerPort) (pid $($owner.Id))"
  $choice = Read-BgmChoice -Question 'What should happen?' -Default 0 -Options @(
    [pscustomobject]@{ Label = 'Open it in the browser'; Hint = 'leave the running copy as it is' },
    [pscustomobject]@{ Label = 'Restart it here'; Hint = 'stop that copy and run it in this window' },
    [pscustomobject]@{ Label = 'Cancel' })
  if ($choice -eq 0) {
    if ($NoBrowser) { Write-BgmOk "It is at http://localhost:$($script:ServerPort)" }
    else { Start-Process "http://localhost:$($script:ServerPort)"; Write-BgmOk "Opened http://localhost:$($script:ServerPort)" }
    return $false
  }
  if ($choice -eq 2) { return $false }
  Stop-BgmProcessTree -Id $owner.Id
  Wait-PortFree -Port $script:ServerPort
  Write-BgmOk 'Stopped the other copy'
  return $true
}

function Wait-PortFree {
  param([int]$Port)
  $clock = [Diagnostics.Stopwatch]::StartNew()
  while ((Get-BgmPortOwner -Port $Port) -and $clock.Elapsed.TotalSeconds -lt 10) { Start-Sleep -Milliseconds 200 }
}

function Invoke-CheckStage {
  Start-BgmStage 1 $script:TotalStages 'Checks'
  Assert-BgmWindows
  if (-not (Use-BgmNode)) { Request-Setup 'Node.js 24 was not found' }
  if ($script:BgmNode.Major -lt $script:BgmRequiredNodeMajor) { Request-Setup "Node.js $($script:BgmNode.Version) is too old" }
  if (-not (Use-BgmPostgres)) { Request-Setup 'The PostgreSQL 18 server tools were not found' }
  if (-not (Test-Path -LiteralPath $script:BgmEnvPath)) { Request-Setup 'This copy has not been set up yet (.env.local is missing)' }
  if (-not (Test-Path -LiteralPath (Join-Path $script:BgmRepoRoot 'node_modules\next\package.json'))) { Request-Setup 'Dependencies are not installed yet' }

  if (-not (Resolve-RunningInstance)) { $script:AlreadyRunning = $true; return }

  # Dependencies: reinstall when package-lock.json changed since the last install (for example after git pull).
  $settings = Get-BgmSettings
  $lockHash = Get-BgmFileHash 'package-lock.json'
  if ($settings.lockHash -and $settings.lockHash -ne $lockHash) {
    Write-BgmInfo 'package-lock.json changed since the last install (a pull or a branch switch)'
    [void](Invoke-BgmNpm -Label 'Updating dependencies (npm ci)' -Arguments @('ci', '--no-audit', '--no-fund') -DoneLabel 'Dependencies updated')
    Set-BgmSetting -Name 'lockHash' -Value $lockHash
    Set-BgmSetting -Name 'schemaHash' -Value (Get-BgmFileHash 'prisma\schema.prisma')
  } else {
    if (-not $settings.lockHash) { Set-BgmSetting -Name 'lockHash' -Value $lockHash }
    Write-BgmOk "Dependencies up to date"
  }

  $schemaHash = Get-BgmFileHash 'prisma\schema.prisma'
  $client = Join-Path $script:BgmRepoRoot 'src\generated\prisma\client.ts'
  if (-not (Test-Path -LiteralPath $client) -or ((Get-BgmSettings).schemaHash -ne $schemaHash)) {
    [void](Invoke-BgmPrisma -Label 'Generating the Prisma client' -Arguments @('generate') -DoneLabel 'Prisma client regenerated (the schema changed)')
    Set-BgmSetting -Name 'schemaHash' -Value $schemaHash
  } else {
    Write-BgmOk 'Prisma client up to date'
  }

  $environment = Read-BgmEnvFile
  $required = @('DATABASE_URL', 'SITE_URL', 'BETTER_AUTH_URL', 'BETTER_AUTH_SECRET', 'ADMIN_EMAILS')
  $missing = @($required | Where-Object { -not ($environment.Contains($_) -and $environment[$_]) })
  if ($missing.Count -gt 0) {
    Write-BgmInfo ".env.local is missing $([string]::Join(', ', $missing)); adding local values"
    [void](Invoke-BgmNode -Label 'Completing .env.local' -Arguments @('scripts/local-setup.ts') -DoneLabel '.env.local completed')
  } else {
    Write-BgmOk "Configuration complete  $(Format-Bgm '.env.local' 'Faint')"
  }
  Set-BgmStageNote "Node.js $($script:BgmNode.Version)"
}

function Invoke-DatabaseStage {
  Start-BgmStage 2 $script:TotalStages 'Database'
  $target = Get-BgmDatabaseTarget
  if ($target.Kind -eq 'shared') {
    # The shared database runs in the cloud; the local one is left alone (start it for tests with npm run db:test:start).
    Write-BgmOk "Using the shared development database  $(Format-Bgm $target.Host 'Faint')"
    Update-BgmMigrations
    Set-BgmStageNote "shared · $($target.Host)"
    return
  }
  $script:StartedDatabase = Start-BgmDatabase
  Update-BgmMigrations -Local
  Set-BgmStageNote '127.0.0.1:55432'
}

function Find-FreePort {
  param([int]$From)
  for ($candidate = $From; $candidate -lt $From + 20; $candidate++) {
    if (-not (Get-BgmPortOwner -Port $candidate)) { return $candidate }
  }
  Stop-BgmWith "Ports $From-$($From + 19) are all in use." 'Close some development servers, or run Start.bat with another -Port.'
}

function Start-Server {
  $environment = @{}
  if ($script:ServerPort -ne 3000) {
    # .env.local names port 3000; the site's origin checks and sign-in need the address it really runs on.
    $origin = "http://localhost:$($script:ServerPort)"
    $environment['SITE_URL'] = $origin
    $environment['BETTER_AUTH_URL'] = $origin
  }
  $next = Join-Path $script:BgmRepoRoot 'node_modules\next\dist\bin\next'
  $process = New-BgmProcess -FilePath $script:BgmNode.Path -Arguments @($next, 'dev', '--port', [string]$script:ServerPort) -Environment $environment
  if (-not [BgmNative]::AdoptIntoJob($process.Handle)) { Write-BgmLog 'Could not attach the server to a job object; it is stopped explicitly instead.' }
  $script:Server = [pscustomobject]@{ Process = $process; Out = $process.StandardOutput.ReadLineAsync(); Err = $process.StandardError.ReadLineAsync(); Lines = (New-Object System.Collections.Generic.List[string]); Started = (Get-Date) }
}

function Stop-Server {
  if (-not $script:Server) { return }
  if (-not $script:Server.Process.HasExited) { Stop-BgmProcessTree -Id $script:Server.Process.Id }
  Wait-PortFree -Port $script:ServerPort
  $script:Server = $null
}

# Collects the server's new output lines without blocking. Returns them; writes them to the server log.
function Read-ServerLines {
  $lines = @()
  $server = $script:Server
  if (-not $server) { return $lines }
  foreach ($stream in @('Out', 'Err')) {
    while ($server.$stream -and $server.$stream.IsCompleted) {
      $line = $server.$stream.Result
      if ($null -eq $line) { $server.$stream = $null; break }
      $clean = Remove-BgmAnsi $line
      $server.Lines.Add($clean)
      Add-Content -LiteralPath $script:ServerLog -Value $clean -Encoding UTF8
      $lines += $clean
      if ($stream -eq 'Out') { $server.Out = $server.Process.StandardOutput.ReadLineAsync() } else { $server.Err = $server.Process.StandardError.ReadLineAsync() }
    }
  }
  return $lines
}

# Waits until the site answers HTTP (any status below 500), with the latest server line under the spinner.
function Wait-ServerReady {
  param([string]$Label)
  $client = Get-BgmHttpClient
  $client.Timeout = [TimeSpan]::FromSeconds(180)
  $frames = Get-BgmSpinnerFrames
  $frame = 0
  $latest = 'starting Next.js'
  $clock = [Diagnostics.Stopwatch]::StartNew()
  $request = $null
  $lastDraw = [DateTime]::MinValue
  try {
    while ($true) {
      foreach ($line in (Read-ServerLines)) { if ($line.Trim()) { $latest = $line.Trim() } }
      [void](Read-BgmKeyNow)
      if ($script:Server.Process.HasExited) {
        Start-Sleep -Milliseconds 200
        [void](Read-ServerLines)
        if ($script:BgmVt) { [Console]::Write("`r$([char]27)[2K") }
        Write-BgmFail "The server stopped while starting (exit code $($script:Server.Process.ExitCode))"
        Write-BgmCommandOutput -Lines $script:Server.Lines.ToArray()
        Write-BgmNote "Server log: $script:ServerLog" 'Faint'
        throw $script:BgmStepFailedMessage
      }
      if ($null -eq $request -and $clock.Elapsed.TotalMilliseconds -gt 800) {
        $request = $client.GetAsync($script:ServerUrl, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead)
      }
      if ($request -and $request.IsCompleted) {
        if (-not $request.IsFaulted -and -not $request.IsCanceled -and [int]$request.Result.StatusCode -lt 500) {
          $status = [int]$request.Result.StatusCode
          $request.Result.Dispose()
          break
        }
        if (-not $request.IsFaulted -and -not $request.IsCanceled) { $latest = "the home page answered $([int]$request.Result.StatusCode); retrying" }
        $request = $null
        Start-Sleep -Milliseconds 300
      }
      if ($script:BgmVt -and ((Get-Date) - $lastDraw).TotalMilliseconds -ge 80) {
        $lastDraw = Get-Date
        $frame = ($frame + 1) % $frames.Count
        $time = Format-BgmSeconds $clock.Elapsed.TotalSeconds
        $room = (Get-BgmWidth) - $Label.Length - $time.Length - 12
        $short = $latest
        if ($short.Length -gt $room) { $short = $short.Substring(0, [Math]::Max(1, $room - 1)) + [char]0x2026 }
        $text = '   ' + (Format-Bgm $frames[$frame] 'Coral') + ' ' + (Format-Bgm $Label 'Text') + (Format-Bgm "  $(Get-BgmSymbol Arrow) $short" 'Faint')
        $pad = [Math]::Max(2, (Get-BgmWidth) - (Remove-BgmAnsi $text).Length - $time.Length)
        [Console]::Write("`r$([char]27)[2K$text$(' ' * $pad)$(Format-Bgm $time 'Faint')")
      }
      Start-Sleep -Milliseconds 40
      if ($clock.Elapsed.TotalSeconds -gt 240) { Stop-BgmWith 'The site did not answer within 4 minutes.' "Server log: $script:ServerLog" }
    }
  } finally { $client.Dispose() }
  Write-BgmOk "Site answers at $(Format-Bgm $script:ServerUrl 'Coral')  $(Format-Bgm "HTTP $status" 'Faint')" (Format-BgmSeconds $clock.Elapsed.TotalSeconds)
}

function Invoke-LaunchStage {
  Start-BgmStage 3 $script:TotalStages 'Launch'
  $owner = Get-BgmPortOwner -Port $script:ServerPort
  if ($owner) {
    $free = Find-FreePort -From ($script:ServerPort + 1)
    Write-BgmWarn "Port $($script:ServerPort) is used by $($owner.Name) (pid $($owner.Id)); using port $free instead"
    $script:ServerPort = $free
  } else {
    Write-BgmOk "Port $($script:ServerPort) is free"
  }
  $script:ServerUrl = "http://localhost:$($script:ServerPort)/"
  $script:ServerLog = Join-Path $script:BgmLogDir ("server-{0}.log" -f (Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'))
  Remove-BgmOldLogs -Launcher 'server'
  Start-Server
  Write-BgmOk "Next.js development server started  $(Format-Bgm "pid $($script:Server.Process.Id)" 'Faint')"
  Wait-ServerReady -Label 'Waiting for the first page (Next.js compiles it on demand)'
  if (-not $NoBrowser) {
    Start-Process $script:ServerUrl
    Write-BgmOk 'Opened in your default browser'
  }
  Set-BgmStageNote $script:ServerUrl
}

function Write-RunningPanel {
  $admin = "$($script:ServerUrl)admin/sign-in"
  $signIn = 'see .local\editor-sign-in.txt'
  $target = Get-BgmDatabaseTarget
  $database = "$(Format-Bgm 'Database   ' 'Muted') PostgreSQL $((Get-BgmPostgresVersion $script:BgmPostgresBin).Version) $(Format-Bgm '127.0.0.1:55432 · bgmatura_dev · local' 'Faint')"
  if ($target.Kind -eq 'shared') {
    $signIn = 'your administrator password on the shared database'
    $database = "$(Format-Bgm 'Database   ' 'Muted') shared development database $(Format-Bgm $target.Host 'Faint')"
  }
  Write-BgmRaw ''
  Write-BgmPanel -Title "$(Get-BgmSymbol Bolt) BG Matura is running" -Color 'Success' -Lines @(
    "$(Format-Bgm 'Site       ' 'Muted') $(Format-Bgm $script:ServerUrl 'Coral' -Bold)",
    "$(Format-Bgm 'Admin      ' 'Muted') $admin  $(Format-Bgm $signIn 'Faint')",
    $database,
    "$(Format-Bgm 'Server log ' 'Muted') $(Format-Bgm $script:ServerLog 'Faint')",
    '',
    "$(Format-Bgm '[O]' 'Coral' -Bold) open site   $(Format-Bgm '[A]' 'Coral' -Bold) open admin   $(Format-Bgm '[R]' 'Coral' -Bold) restart   $(Format-Bgm '[C]' 'Coral' -Bold) clear   $(Format-Bgm '[Q]' 'Coral' -Bold) or $(Format-Bgm 'Ctrl+C' 'Coral' -Bold) stop")
  Write-BgmRaw ''
  Write-BgmRaw ('  ' + (Format-Bgm ("$(Get-BgmSymbol Thin)" * 3 + ' live server log ' + "$(Get-BgmSymbol Thin)" * 40) 'Faint'))
}

function Write-ServerLine {
  param([string]$Line)
  $text = $Line.Trim()
  if (-not $text) { return }
  $color = 'Muted'
  if ($text -match '^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\S+\s+(\d{3})') {
    $script:Requests++
    $code = [int]$Matches[2]
    if ($code -ge 500) { $color = 'Error' } elseif ($code -ge 400) { $color = 'Warning' } else { $color = 'Faint' }
  } elseif ($text -match '⨯|\bError\b|\berror\b|Unhandled|ECONNREFUSED') { $color = 'Error' }
  elseif ($text -match '⚠|\bwarn') { $color = 'Warning' }
  elseif ($text -match '✓|Ready|Compiled') { $color = 'Success' }
  $stamp = Format-Bgm (Get-Date -Format 'HH:mm:ss') 'Faint'
  $width = (Get-BgmWidth) - 13
  if ($text.Length -gt $width -and $color -eq 'Faint') { $text = $text.Substring(0, $width - 1) + [char]0x2026 }
  Write-BgmRaw "  $stamp  $(Format-Bgm $text $color)"
}

function Invoke-RunStage {
  Start-BgmStage 4 $script:TotalStages 'Running'
  Write-RunningPanel
  foreach ($line in $script:Server.Lines) { Write-ServerLine $line }
  $running = [Diagnostics.Stopwatch]::StartNew()
  while ($true) {
    foreach ($line in (Read-ServerLines)) { Write-ServerLine $line }
    if ($script:Server.Process.HasExited) {
      Write-BgmFail "The server stopped unexpectedly (exit code $($script:Server.Process.ExitCode))"
      $choice = Read-BgmChoice -Question 'What now?' -Default 0 -Options @(
        [pscustomobject]@{ Label = 'Restart the server' }, [pscustomobject]@{ Label = 'Stop' })
      if ($choice -eq 1) { break }
      Start-Server
      Wait-ServerReady -Label 'Restarting'
      Write-RunningPanel
      continue
    }
    $key = $null
    try { $key = Read-BgmKeyNow } catch {
      if ([string]$_.Exception.Message -eq $script:BgmInterruptedMessage) { break }
      throw
    }
    if ($key) {
      switch ($key.Key) {
        ([ConsoleKey]::O) { Start-Process $script:ServerUrl; Write-BgmInfo 'Opened the site' }
        ([ConsoleKey]::A) { Start-Process "$($script:ServerUrl)admin/sign-in"; Write-BgmInfo 'Opened the admin sign-in' }
        ([ConsoleKey]::R) {
          Write-BgmInfo 'Restarting the server'
          Stop-Server
          Start-Server
          Wait-ServerReady -Label 'Restarting'
          Write-RunningPanel
        }
        ([ConsoleKey]::C) { [Console]::Clear(); Write-RunningPanel }
        ([ConsoleKey]::Q) { break }
        ([ConsoleKey]::Escape) { break }
      }
      if ($key.Key -eq [ConsoleKey]::Q -or $key.Key -eq [ConsoleKey]::Escape) { break }
    }
    Start-Sleep -Milliseconds 50
  }
  Set-BgmStageNote ("ran for {0}, {1} requests" -f (Format-BgmSeconds $running.Elapsed.TotalSeconds), $script:Requests)
}

$script:AlreadyRunning = $false
$exitCode = Invoke-BgmLauncher -Name 'start' -NoPause -Body {
  Write-BgmHeader -Title 'Start' -Subtitle 'Runs the site locally. Your work is saved as you go; stopping never deletes anything.'
  try {
    Invoke-CheckStage
    if ($script:AlreadyRunning) { return }
    Invoke-DatabaseStage
    Invoke-LaunchStage
    if ($ExitWhenReady) { Set-BgmStageNote 'ready (test run)'; return }
    Invoke-RunStage
  } finally {
    if ($script:Server -or $script:StartedDatabase) {
      Write-BgmRaw ''
      if ($script:Server) { Stop-Server; Write-BgmOk 'Server stopped' }
      if ($script:StartedDatabase) { Stop-BgmDatabase }
    }
  }
  Write-BgmStageSummary -Title "Session ended after $(Format-BgmSeconds $script:BgmClock.Elapsed.TotalSeconds)"
}

if ($script:RunSetup) { exit 11 }
exit $exitCode
