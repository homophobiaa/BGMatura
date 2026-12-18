# BG Matura · Setup.bat
#
# Gets a fresh clone to a running state, and is safe to run again at any time: every stage checks what is
# already in place and only does what is missing. It never deletes data, never resets the database, and never
# changes an existing value in .env.local (it only adds missing names, or a value the developer types in).
#
#   1 System         Windows, PowerShell, disk space, repository location
#   2 Node.js        Node.js 24 + npm 11 (offers a project-local Node.js 24 when missing)
#   3 PostgreSQL     PostgreSQL 18 server tools (offers a project-local portable copy when missing)
#   4 Dependencies   npm ci when package-lock.json changed, Prisma client generation
#   5 Database       the project-local cluster on 127.0.0.1:55432, .env.local, migrations
#   6 Configuration  site, auth and admin settings, the local editor password, optional extras
#   7 Study content  the starter content, when the database has none
#   8 Verification   final checks, then a summary
#
# Switches: -Yes accepts every default without asking (for automation). -NoPause closes without waiting.
# Exit codes: 0 done, 1 failed, 10 done and the developer chose to start BG Matura now (Setup.bat runs Start.bat).

param([switch]$Yes, [switch]$NoPause)

. (Join-Path $PSScriptRoot 'common.ps1')

$script:StartAfterSetup = $false
$script:StartedDatabase = $false
$script:TotalStages = 8

function Invoke-SystemStage {
  Start-BgmStage 1 $script:TotalStages 'System'
  Assert-BgmWindows
  $os = [Environment]::OSVersion.Version
  $osName = 'Windows 10'
  if ($os.Build -ge 22000) { $osName = 'Windows 11' }
  Write-BgmOk "$osName  $(Format-Bgm "build $($os.Build), $(Get-BgmArchitecture)" 'Faint')"
  Write-BgmOk "PowerShell $($PSVersionTable.PSVersion)  $(Format-Bgm "$($PSVersionTable.PSEdition)" 'Faint')"
  Write-BgmOk "Repository  $(Format-Bgm $script:BgmRepoRoot 'Faint')"

  if (-not (Test-Path -LiteralPath (Join-Path $script:BgmRepoRoot 'package.json'))) {
    Stop-BgmWith 'package.json is missing next to Setup.bat.' 'Run Setup.bat from the root of a complete BG Matura checkout.'
  }
  $drive = (Get-Item -LiteralPath $script:BgmRepoRoot).PSDrive
  if ($drive -and $drive.Free) {
    $freeGb = $drive.Free / 1GB
    if ($freeGb -lt 2) { Write-BgmWarn ("Only {0:0.0} GB free on {1}:; dependencies and the database need about 2 GB" -f $freeGb, $drive.Name) }
    else { Write-BgmOk ("Disk space  $(Format-Bgm ('{0:0} GB free on {1}:' -f $freeGb, $drive.Name) 'Faint')") }
  }
  if ($script:BgmRepoRoot -match '\\OneDrive') {
    Write-BgmWarn 'The repository is inside OneDrive; syncing node_modules and the database is slow and can lock files'
    Write-BgmNote 'If installs or the database misbehave, move the folder outside OneDrive (for example C:\Projects\BGMatura).'
  }
  Set-BgmStageNote $osName
}

function Install-BgmNodeRuntime {
  $architecture = Get-BgmArchitecture
  $base = "https://nodejs.org/dist/latest-v$($script:BgmRequiredNodeMajor).x"
  Write-BgmInfo "Looking up the latest Node.js $($script:BgmRequiredNodeMajor) release on nodejs.org"
  $sums = Get-BgmText "$base/SHASUMS256.txt"
  $entry = ($sums -split "`n") | Where-Object { $_ -match "\s(node-v[\d.]+-win-$architecture\.zip)\s*$" } | Select-Object -First 1
  if (-not $entry) { Stop-BgmWith "No Windows $architecture build was listed at $base." 'Install Node.js 24 from https://nodejs.org and run Setup.bat again.' }
  $parts = $entry.Trim() -split '\s+'
  $expected = $parts[0].ToUpperInvariant(); $file = $parts[1]
  $downloads = Join-Path $script:BgmLocalDir 'downloads'
  New-Item -ItemType Directory -Force -Path $downloads | Out-Null
  $zip = Join-Path $downloads $file
  Invoke-BgmDownload -Label "Downloading $($file -replace '\.zip$', '')" -Url "$base/$file" -Destination $zip
  $actual = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
  if ($actual -ne $expected) {
    Remove-Item -LiteralPath $zip -Force
    Stop-BgmWith 'The Node.js download did not match its published SHA-256 checksum, so it was discarded.' 'Run Setup.bat again; if it repeats, check proxies or antivirus that rewrite downloads.'
  }
  Write-BgmOk "Checksum verified  $(Format-Bgm "SHA-256 from nodejs.org" 'Faint')"
  $runtime = Join-Path $script:BgmLocalDir 'node-runtime'
  New-Item -ItemType Directory -Force -Path $runtime | Out-Null
  [void](Invoke-BgmProcess -Label 'Unpacking Node.js' -FilePath (Join-Path $env:SystemRoot 'System32\tar.exe') -Arguments @('-xf', (ConvertTo-BgmAsciiPath $zip), '-C', (ConvertTo-BgmAsciiPath $runtime)) -DoneLabel "Node.js unpacked into $(Format-Bgm '.local\node-runtime' 'Faint')")
  Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue
}

function Invoke-NodeStage {
  Start-BgmStage 2 $script:TotalStages 'Node.js'
  $node = Find-BgmNode
  $required = $script:BgmRequiredNodeMajor

  if ($node -and $node.Major -gt $required) {
    Write-BgmWarn "Node.js $($node.Version) found; BG Matura is built and tested on Node.js $required (package.json engines)"
    $choice = Read-BgmChoice -Question "Which Node.js should BG Matura use?" -Default 0 -Options @(
      [pscustomobject]@{ Label = "Keep Node.js $($node.Major)"; Hint = 'usually works; npm warns about the engine' },
      [pscustomobject]@{ Label = "Download Node.js $required for this project"; Hint = '~36 MB, no admin, used only by these launchers' })
    if ($choice -eq 1) { Install-BgmNodeRuntime; $node = $null }
  } elseif (-not $node -or $node.Major -lt $required) {
    if ($node) { Write-BgmWarn "Node.js $($node.Version) is too old: the project's scripts need Node.js $required" }
    else { Write-BgmWarn "Node.js was not found" }
    $choice = Read-BgmChoice -Question "How do you want to get Node.js $($required)?" -Default 0 -Options @(
      [pscustomobject]@{ Label = "Download it for this project"; Hint = '~36 MB into .local\, no admin, nothing installed system-wide' },
      [pscustomobject]@{ Label = 'I will install it myself'; Hint = 'shows how, then stops' })
    if ($choice -eq 1) {
      Write-BgmNote "Install Node.js $required LTS from https://nodejs.org (or: winget install OpenJS.NodeJS.LTS --version $required.*), then run Setup.bat again." 'Text'
      throw $script:BgmStepFailedMessage
    }
    Install-BgmNodeRuntime
  }

  $node = Use-BgmNode -Quiet
  if ($node -and $node.Source -eq 'project') { Write-BgmOk "Node.js $($node.Version)  $(Format-Bgm 'project-local runtime' 'Faint')" }
  elseif ($node -and $node.Major -eq $required) { Write-BgmOk "Node.js $($node.Version)  $(Format-Bgm 'on PATH' 'Faint')" }
  elseif ($node) { Write-BgmInfo "Using Node.js $($node.Version)" }
  if (-not $node) { Stop-BgmWith 'Node.js still cannot be started.' 'Install Node.js 24 from https://nodejs.org and run Setup.bat again.' }
  $npm = Invoke-BgmNpm -Label 'Checking npm' -Arguments @('--version') -AllowFailure
  $npmVersion = ($npm.Output | Where-Object { $_ -match '^\d+\.\d+' } | Select-Object -First 1)
  if ($npm.ExitCode -ne 0 -or -not $npmVersion) { Stop-BgmWith 'npm did not start.' 'Reinstall Node.js (npm ships with it) and run Setup.bat again.' }
  if ($npmVersion -match '^11\.') { Write-BgmOk "npm $npmVersion" }
  else { Write-BgmWarn "npm $npmVersion; the lockfile is maintained with npm 11 (comes with Node.js 24)" }
  Set-BgmStageNote "Node.js $($node.Version), npm $npmVersion"
}

function Get-BgmLatestPostgresUrl {
  $architecture = 'x64'
  for ($minor = 15; $minor -ge 0; $minor--) {
    $url = "https://get.enterprisedb.com/postgresql/postgresql-$($script:BgmRequiredPostgresMajor).$minor-1-windows-$architecture-binaries.zip"
    if (Test-BgmUrl $url) { return [pscustomobject]@{ Url = $url; Version = "$($script:BgmRequiredPostgresMajor).$minor" } }
  }
  return $null
}

function Install-BgmPostgresRuntime {
  $found = $null
  $clock = [Diagnostics.Stopwatch]::StartNew()
  Write-BgmInfo 'Finding the latest PostgreSQL 18 binaries (EnterpriseDB, linked from postgresql.org)'
  $found = Get-BgmLatestPostgresUrl
  if (-not $found) { Stop-BgmWith 'No PostgreSQL 18 binary archive could be reached.' 'Check the internet connection, or install PostgreSQL 18 from https://www.postgresql.org/download/windows/ and run Setup.bat again.' }
  Write-BgmOk "PostgreSQL $($found.Version) found" (Format-BgmSeconds $clock.Elapsed.TotalSeconds)
  $downloads = Join-Path $script:BgmLocalDir 'downloads'
  New-Item -ItemType Directory -Force -Path $downloads | Out-Null
  $zip = Join-Path $downloads "postgresql-$($found.Version)-windows-x64-binaries.zip"
  Invoke-BgmDownload -Label "Downloading PostgreSQL $($found.Version)" -Url $found.Url -Destination $zip
  $runtime = Join-Path $script:BgmLocalDir 'postgresql-runtime'
  New-Item -ItemType Directory -Force -Path $runtime | Out-Null
  # Only the server tools: the archive also carries pgAdmin, documentation and the installer's extras.
  [void](Invoke-BgmProcess -Label 'Unpacking the PostgreSQL server tools' -FilePath (Join-Path $env:SystemRoot 'System32\tar.exe') -Arguments @('-xf', (ConvertTo-BgmAsciiPath $zip), '-C', (ConvertTo-BgmAsciiPath $runtime), 'pgsql/bin', 'pgsql/lib', 'pgsql/share') -DoneLabel "PostgreSQL unpacked into $(Format-Bgm '.local\postgresql-runtime' 'Faint')")
  Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue
}

function Invoke-PostgresStage {
  Start-BgmStage 3 $script:TotalStages 'PostgreSQL'
  $postgres = Use-BgmPostgres
  if (-not $postgres) {
    Write-BgmWarn 'PostgreSQL 18 server tools (initdb, pg_ctl) were not found'
    Write-BgmNote 'BG Matura runs its own small database inside this folder on port 55432. It needs the PostgreSQL 18 programs, but no Windows service and no installer.'
    $choice = Read-BgmChoice -Question 'How do you want to get PostgreSQL 18?' -Default 0 -Options @(
      [pscustomobject]@{ Label = 'Download a portable copy for this project'; Hint = '~370 MB download, ~150 MB kept, no admin, no service' },
      [pscustomobject]@{ Label = 'Use PostgreSQL 18 installed in another folder'; Hint = 'you type the bin folder' },
      [pscustomobject]@{ Label = 'I will install it myself'; Hint = 'shows how, then stops' })
    if ($choice -eq 0) { Install-BgmPostgresRuntime }
    elseif ($choice -eq 1) {
      $folder = Read-BgmText -Question 'PostgreSQL 18 bin folder:' -Validate {
        param($value)
        $check = Get-BgmPostgresVersion ($value.Trim('"'))
        if (-not $check) { return 'That folder has no initdb.exe, pg_ctl.exe and postgres.exe that run.' }
        if ($check.Major -ne 18) { return "That is PostgreSQL $($check.Version); version 18 is needed." }
        return $null
      }
      Set-BgmSetting -Name 'pgBinDir' -Value $folder.Trim('"')
      Write-BgmOk "Saved for these launchers  $(Format-Bgm '.local\launcher\settings.json' 'Faint')"
    } else {
      Write-BgmNote 'Install PostgreSQL 18 from https://www.postgresql.org/download/windows/ (the server; the default service is not used), or unpack the "binaries" zip into .local\postgresql-runtime\, then run Setup.bat again.' 'Text'
      throw $script:BgmStepFailedMessage
    }
    $postgres = Use-BgmPostgres
    if (-not $postgres) {
      Stop-BgmWith 'The PostgreSQL 18 programs are there but do not run.' 'They need the Microsoft Visual C++ Redistributable (x64): https://aka.ms/vs/17/release/vc_redist.x64.exe. Install it and run Setup.bat again.'
    }
  }
  Set-BgmStageNote "PostgreSQL $($postgres.Version) ($($postgres.Source))"
}

function Stop-RunningDevServerIfAny {
  $owner = Get-BgmPortOwner -Port 3000
  if ($owner -and (Test-BgmPathInText $owner.CommandLine)) {
    Write-BgmWarn "BG Matura is running from this folder (pid $($owner.Id)); it locks files that npm needs to replace"
    if (Read-BgmYesNo -Question 'Stop it so the dependencies can be installed?' -Default $true) {
      Stop-BgmProcessTree -Id $owner.Id
      Write-BgmOk 'Stopped the running BG Matura'
    } else { throw $script:BgmStepFailedMessage }
  }
}

function Invoke-DependencyStage {
  Start-BgmStage 4 $script:TotalStages 'Dependencies'
  $settings = Get-BgmSettings
  $lockHash = Get-BgmFileHash 'package-lock.json'
  $installed = Join-Path $script:BgmRepoRoot 'node_modules\.package-lock.json'
  $upToDate = $false
  if (Test-Path -LiteralPath $installed) {
    if ($settings.lockHash -eq $lockHash) { $upToDate = $true }
    elseif (-not $settings.lockHash) {
      # Installed before the launchers existed: trust it when npm's record is newer than the lockfile.
      $upToDate = (Get-Item -LiteralPath $installed).LastWriteTimeUtc -ge (Get-Item -LiteralPath (Join-Path $script:BgmRepoRoot 'package-lock.json')).LastWriteTimeUtc
    }
  }

  if ($upToDate) {
    $count = @(Get-ChildItem -LiteralPath (Join-Path $script:BgmRepoRoot 'node_modules') -Directory -ErrorAction SilentlyContinue).Count
    Write-BgmSkip "Dependencies already installed  $(Format-Bgm "$count top-level packages, lockfile unchanged" 'Faint')"
    Set-BgmStageNote 'already installed'
  } else {
    Stop-RunningDevServerIfAny
    $result = Invoke-BgmNpm -Label 'Installing dependencies (npm ci)' -Arguments @('ci', '--no-audit', '--no-fund') -DoneLabel 'Dependencies installed, Prisma client generated' -AllowFailure
    if ($result.ExitCode -ne 0) {
      Write-BgmFail 'npm ci failed'
      Write-BgmCommandOutput -Lines $result.Output
      if ([string]::Join("`n", $result.Output) -match 'EPERM|EBUSY|operation not permitted') {
        Write-BgmNote 'A file in node_modules is locked. Close editors, terminals and any running BG Matura, then run Setup.bat again.' 'Text'
      } else {
        Write-BgmNote 'Check the internet connection (and proxy settings), then run Setup.bat again.' 'Text'
      }
      throw $script:BgmStepFailedMessage
    }
    $added = ($result.Output | Where-Object { $_ -match '^added \d+ packages' } | Select-Object -Last 1)
    if (-not $added) { $added = 'dependencies installed' }
    Set-BgmSetting -Name 'lockHash' -Value $lockHash
    Set-BgmSetting -Name 'schemaHash' -Value $null
    Set-BgmStageNote $added
  }

  $schemaHash = Get-BgmFileHash 'prisma\schema.prisma'
  $client = Join-Path $script:BgmRepoRoot 'src\generated\prisma\client.ts'
  if ((Test-Path -LiteralPath $client) -and -not $upToDate) {
    # npm ci just ran the postinstall script, which generates it.
  } elseif ((Test-Path -LiteralPath $client) -and (Get-BgmSettings).schemaHash -eq $schemaHash) {
    Write-BgmSkip 'Prisma client already generated'
  } else {
    [void](Invoke-BgmPrisma -Label 'Generating the Prisma client' -Arguments @('generate') -DoneLabel 'Prisma client generated')
  }
  Set-BgmSetting -Name 'schemaHash' -Value $schemaHash
}

function Invoke-DatabaseStage {
  Start-BgmStage 5 $script:TotalStages 'Database'
  $firstRun = -not (Test-Path -LiteralPath (Join-Path $script:BgmLocalDir 'postgres\development\data\PG_VERSION'))
  if ($firstRun) { Write-BgmInfo 'Creating the project-local database (first run only)' }
  $script:StartedDatabase = Start-BgmDatabase

  # db:start writes .env.local only when it does not exist yet; make sure it has the local database URL.
  $connection = Join-Path $script:BgmLocalDir 'postgres\development\connection.env'
  if (Test-Path -LiteralPath $connection) {
    $line = [IO.File]::ReadAllLines($connection) | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
    if ($line) {
      $added = @(Add-BgmEnvValues -Values ([ordered]@{ DATABASE_URL = $line.Substring('DATABASE_URL='.Length) }) -Comment 'Project-local development database (added by Setup.bat)')
      if ($added.Count -gt 0) { Write-BgmOk "Added DATABASE_URL to .env.local" }
    }
  }
  # Always the local database here, whichever one the site uses (that choice comes in the next stage).
  Update-BgmMigrations -Local
  if ($firstRun) { Set-BgmStageNote 'created on 127.0.0.1:55432' } else { Set-BgmStageNote '127.0.0.1:55432' }
}

# Local (default) keeps everything on this computer. Shared uses the team's development database (Neon): the
# pooled URL for the site, the direct URL for migrations. They are typed masked, checked before they are stored in
# .env.local, and never shown or logged. Seeds, resets and tests always stay local.
function Select-SiteDatabase {
  $environment = Read-BgmEnvFile
  $current = Get-BgmDatabaseTarget
  $default = 0
  if ($current.Kind -eq 'shared') { $default = 1 }
  $choice = Read-BgmChoice -Question 'Which database should the site use?' -Default $default -Options @(
    [pscustomobject]@{ Label = 'Local (this computer)'; Hint = 'your own data; seeds and tests always use it' },
    [pscustomobject]@{ Label = 'Shared development database (Neon)'; Hint = 'the team''s data; needs two URLs from the project owner' })
  if ($choice -eq 0) {
    if ($current.Kind -eq 'shared') {
      [void](Invoke-BgmNode -Label 'Switching the site to the local database' -Arguments @('scripts/database-use.ts', 'local') -DoneLabel 'The site uses the local database')
    } else {
      Write-BgmOk "The site uses the local database  $(Format-Bgm '127.0.0.1:55432' 'Faint')"
    }
    return
  }

  $stored = $environment.Contains('SHARED_DATABASE_URL') -and $environment['SHARED_DATABASE_URL'] -and $environment.Contains('SHARED_DIRECT_URL') -and $environment['SHARED_DIRECT_URL']
  if (-not $stored) {
    Write-BgmNote 'Ask the project owner for the shared development branch''s two connection strings (Neon console, Connect): the pooled one (its host contains -pooler) and the direct one. They are stored only in the gitignored .env.local.' 'Text'
    $pooled = Read-BgmText -Question 'Pooled connection string:' -Secret -AllowEmpty
    $direct = ''
    if ($pooled) { $direct = Read-BgmText -Question 'Direct connection string:' -Secret -AllowEmpty }
    if (-not $pooled -or -not $direct) {
      Write-BgmSkip 'Shared database not configured; the site keeps its current database'
      return
    }
    # verify-full also checks the server certificate, which require does not promise in every driver.
    $pooled = $pooled.Trim().Trim('"', "'") -replace 'sslmode=require', 'sslmode=verify-full'
    $direct = $direct.Trim().Trim('"', "'") -replace 'sslmode=require', 'sslmode=verify-full'
    $check = Invoke-BgmNode -Label 'Checking the connection strings' -Arguments @('scripts/database-use.ts', 'check') -Environment @{ SHARED_DATABASE_URL = $pooled; SHARED_DIRECT_URL = $direct } -Sensitive -AllowFailure -DoneLabel 'Connection strings look right'
    if ($check.ExitCode -ne 0) {
      Write-BgmFail 'Those connection strings cannot be used'
      foreach ($line in $check.Output) { if ($line -match '^- ') { Write-BgmNote $line 'Text' } }
      Write-BgmNote 'Nothing was stored. Run Setup.bat again to retry.' 'Muted'
      return
    }
    [void](Add-BgmEnvValues -Values ([ordered]@{ SHARED_DATABASE_URL = $pooled; SHARED_DIRECT_URL = $direct }) -Comment 'Shared development database (Neon), added by Setup.bat. Never commit or share.')
    Write-BgmOk 'Shared database connection saved to .env.local  (not shown or logged)'
  }
  [void](Invoke-BgmNode -Label 'Switching the site to the shared database' -Arguments @('scripts/database-use.ts', 'shared') -Sensitive -DoneLabel 'The site uses the shared database')
  Update-BgmMigrations
}

function Add-PersonalAdministrator {
  $environment = Read-BgmEnvFile
  $admins = @()
  if ($environment.Contains('ADMIN_EMAILS')) { $admins = @($environment['ADMIN_EMAILS'] -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ }) }
  if (@($admins | Where-Object { $_ -ne 'editor@bgmatura.local' }).Count -gt 0) {
    Write-BgmSkip "Administrators: $([string]::Join(', ', $admins))"
    return
  }
  if (-not (Read-BgmYesNo -Question 'Add your own email as an administrator too?' -Default $false -YesHint 'gets its own password' -NoHint 'the local editor account is enough')) { return }
  $email = Read-BgmText -Question 'Your email:' -AllowEmpty -Validate {
    param($value)
    if ($value -notmatch '^[^@\s,]+@[^@\s,]+\.[^@\s,]+$') { return 'That does not look like an email address.' }
    return $null
  }
  if (-not $email) { return }
  $email = $email.ToLowerInvariant()
  Set-BgmEnvValue -Name 'ADMIN_EMAILS' -Value ([string]::Join(',', @($admins + $email)))
  Write-BgmOk "Added $email to ADMIN_EMAILS"
  $result = Invoke-BgmNode -Label "Creating a password for $email" -Arguments @('--env-file-if-exists=.env.local', 'scripts/admin-password.ts', $email) -Sensitive -DoneLabel "Password created for $email"
  $passwordLine = $result.Output | Where-Object { $_ -match '^Password \(shown once' } | Select-Object -First 1
  if ($passwordLine) {
    $password = $passwordLine.Substring($passwordLine.LastIndexOf(':') + 1).Trim()
    Write-BgmRaw ''
    Write-BgmPanel -Title 'Your administrator sign-in (shown once)' -Color 'Warning' -Lines @(
      "$(Format-Bgm 'Email   ' 'Muted') $email",
      "$(Format-Bgm 'Password' 'Muted') $(Format-Bgm $password 'Text' -Bold)",
      (Format-Bgm 'Store it in a password manager now. It is not saved anywhere else.' 'Muted'),
      (Format-Bgm "A new one: npm run admin:password -- $email" 'Faint'))
  }
}

function Add-GoogleSignIn {
  $environment = Read-BgmEnvFile
  if ($environment.Contains('GOOGLE_CLIENT_ID') -and $environment['GOOGLE_CLIENT_ID']) {
    Write-BgmSkip 'Google sign-in already configured'
    return
  }
  if (-not (Read-BgmYesNo -Question 'Set up Google sign-in for students now?' -Default $false -YesHint 'needs an OAuth client from Google Cloud' -NoHint 'optional; the site works without it')) {
    Write-BgmSkip 'Google sign-in not configured (optional; run Setup.bat again to add it)'
    return
  }
  $origin = 'http://localhost:3000'
  if ($environment.Contains('BETTER_AUTH_URL')) { $origin = $environment['BETTER_AUTH_URL'] }
  Write-BgmNote "In https://console.cloud.google.com/apis/credentials create an OAuth client ID of type ""Web application"" with this authorised redirect URI:" 'Text'
  Write-BgmNote "$origin/api/auth/callback/google" 'Coral' 7
  $id = Read-BgmText -Question 'Client ID:' -AllowEmpty
  if (-not $id) { Write-BgmSkip 'Google sign-in skipped'; return }
  $secret = Read-BgmText -Question 'Client secret:' -Secret -AllowEmpty
  if (-not $secret) { Write-BgmSkip 'Google sign-in skipped'; return }
  foreach ($pair in @(@('GOOGLE_CLIENT_ID', $id), @('GOOGLE_CLIENT_SECRET', $secret))) {
    if ((Read-BgmEnvFile).Contains($pair[0])) { Set-BgmEnvValue -Name $pair[0] -Value $pair[1] }
    else { [void](Add-BgmEnvValues -Values ([ordered]@{ $pair[0] = $pair[1] }) -Comment 'Google sign-in (added by Setup.bat)') }
  }
  Write-BgmOk 'Google sign-in saved to .env.local  (the secret is not shown or logged)'
}

function Invoke-ConfigurationStage {
  Start-BgmStage 6 $script:TotalStages 'Configuration'
  $result = Invoke-BgmNode -Label 'Writing local site and sign-in settings' -Arguments @('scripts/local-setup.ts') -DoneLabel 'Local site and sign-in settings ready'
  foreach ($line in $result.Output) {
    if ($line -match '^(Added to|Removed obsolete|Local editor password created)') { Write-BgmInfo $line }
  }

  $environment = Read-BgmEnvFile
  $required = @('DATABASE_URL', 'SITE_URL', 'BETTER_AUTH_URL', 'BETTER_AUTH_SECRET', 'ADMIN_EMAILS')
  $present = @($required | Where-Object { $environment.Contains($_) -and $environment[$_] })
  $missing = @($required | Where-Object { -not ($environment.Contains($_) -and $environment[$_]) })
  if ($missing.Count -gt 0) { Stop-BgmWith ".env.local is missing $([string]::Join(', ', $missing))." 'Add them (see .env.example) or delete .env.local and run Setup.bat again to recreate it.' }
  Write-BgmOk ".env.local  $(Format-Bgm ([string]::Join(' · ', $present)) 'Faint')"

  $signIn = Join-Path $script:BgmLocalDir 'editor-sign-in.txt'
  if (Test-Path -LiteralPath $signIn) { Write-BgmOk "Local editor sign-in  $(Format-Bgm '.local\editor-sign-in.txt' 'Faint')" }
  else { Write-BgmWarn 'No local editor password file; run npm run admin:password -- editor@bgmatura.local for a new one' }

  Select-SiteDatabase
  Add-PersonalAdministrator
  Add-GoogleSignIn
  Set-BgmStageNote ".env.local complete, $((Get-BgmDatabaseTarget).Kind) database"
}

function Write-CountTable {
  param($Before, $After)
  $labels = @{ Author = 'Authors'; Work = 'Works'; Topic = 'Topics'; Lesson = 'Lessons'; Question = 'Questions'; Exam = 'Mock exams' }
  $lines = @()
  $lines += (Format-Bgm ('{0,-12} {1,8} {2,8} {3,8} {4,10}' -f 'Content', 'Before', 'After', 'Added', 'Published') 'Muted')
  foreach ($row in $After) {
    $previous = 0
    if ($Before) { $previous = ($Before | Where-Object { $_.table -eq $row.table }).total }
    $added = $row.total - $previous
    $addedText = Format-Bgm ('{0,8}' -f ('+' + $added)) 'Success'
    if ($added -eq 0) { $addedText = Format-Bgm ('{0,8}' -f '0') 'Faint' }
    $lines += ('{0,-12} {1,8} {2,8} ' -f $labels[$row.table], $previous, $row.total) + $addedText + (Format-Bgm (' {0,10}' -f $row.published) 'Muted')
  }
  Write-BgmPanel -Title 'Study content' -Lines $lines
}

function Invoke-ContentStage {
  Start-BgmStage 7 $script:TotalStages 'Study content'
  if ((Get-BgmDatabaseTarget).Kind -eq 'shared') {
    Write-BgmInfo 'Seeds fill the local database only; the shared database''s content is managed by its editors'
  }
  $before = Get-BgmContentCounts
  if (-not $before) { Stop-BgmWith 'Could not read the local database.' "See the log: $script:BgmLogPath" }
  $authors = ($before | Where-Object { $_.table -eq 'Author' }).total
  $questions = ($before | Where-Object { $_.table -eq 'Question' }).total
  if ($authors -gt 0) {
    Write-BgmSkip "The local database already has content  $(Format-Bgm "$authors authors, $questions questions; Seed.bat adds more" 'Faint')"
    Set-BgmStageNote "$authors authors, $questions questions"
    Complete-BgmStage -Status 'skip'
    return
  }
  $load = Read-BgmYesNo -Question 'Load the starter study content?' -Default $true -YesHint '17 authors, 28 works, 11 lessons, 98 questions, 2 mock exams' -NoHint 'empty site; Seed.bat can add it later'
  if (-not $load) {
    Write-BgmSkip 'No content loaded; double-click Seed.bat whenever you want it'
    Set-BgmStageNote 'skipped'
    Complete-BgmStage -Status 'skip'
    return
  }
  $result = Invoke-BgmNode -Label 'Loading the starter content' -Arguments @('scripts/seed-starter.ts') -DoneLabel 'Starter content loaded'
  $after = Get-BgmContentCounts
  Write-CountTable -Before $before -After $after
  Write-BgmNote 'The starter content is AI-drafted for development and must be reviewed by an editor before launch.' 'Warning'
  $summary = $result.Output | Where-Object { $_ -match '^Starter content:' } | Select-Object -First 1
  if ($summary) { Set-BgmStageNote ($summary -replace '^Starter content: ', '') }
}

function Invoke-VerificationStage {
  Start-BgmStage 8 $script:TotalStages 'Verification'
  $problems = 0
  $next = Join-Path $script:BgmRepoRoot 'node_modules\next\package.json'
  if (Test-Path -LiteralPath $next) { Write-BgmOk "Next.js $(((Get-Content -LiteralPath $next -Raw -Encoding UTF8) | ConvertFrom-Json).version) installed" }
  else { Write-BgmFail 'Next.js is not installed'; $problems++ }
  if (Test-Path -LiteralPath (Join-Path $script:BgmRepoRoot 'src\generated\prisma\client.ts')) { Write-BgmOk 'Prisma client present' }
  else { Write-BgmFail 'The Prisma client is missing'; $problems++ }
  $counts = Get-BgmContentCounts
  if ($counts) { Write-BgmOk 'Local database answers queries' } else { Write-BgmFail 'The local database does not answer'; $problems++ }
  $target = Get-BgmDatabaseTarget
  if ($target.Kind -eq 'shared') { Write-BgmOk "The site uses the shared database  $(Format-Bgm $target.Host 'Faint')" }
  else { Write-BgmOk "The site uses the local database  $(Format-Bgm '127.0.0.1:55432' 'Faint')" }
  $owner = Get-BgmPortOwner -Port 3000
  if (-not $owner) { Write-BgmOk "Port 3000 is free for the site" }
  elseif (Test-BgmPathInText $owner.CommandLine) { Write-BgmOk 'BG Matura is already running on port 3000' }
  else { Write-BgmInfo "Port 3000 is used by $($owner.Name) (pid $($owner.Id)); Start.bat will pick another port" }
  if ($problems -gt 0) { Stop-BgmWith "$problems check(s) failed." 'Run Setup.bat again; the log has the details.' }
  Set-BgmStageNote 'ready to start'
}

$exitCode = Invoke-BgmLauncher -Name 'setup' -AssumeDefaults:$Yes -NoPause -Body {
  Write-BgmHeader -Title 'Setup' -Subtitle 'Prepares this computer to run BG Matura. Safe to run again at any time.'
  try {
  Invoke-SystemStage
  Invoke-NodeStage
  Invoke-PostgresStage
  Invoke-DependencyStage
  Invoke-DatabaseStage
  Invoke-ConfigurationStage
  Invoke-ContentStage
  Invoke-VerificationStage
  Write-BgmStageSummary -Title "Setup complete in $(Format-BgmSeconds $script:BgmClock.Elapsed.TotalSeconds)"

  Write-BgmRaw ''
  $adminHelp = '/admin/sign-in with the email and password in .local\editor-sign-in.txt'
  if ((Get-BgmDatabaseTarget).Kind -eq 'shared') { $adminHelp = '/admin/sign-in with your own administrator password on the shared database' }
  Write-BgmPanel -Title 'Next' -Color 'Clay' -Lines @(
    "$(Format-Bgm 'Run the site   ' 'Muted') double-click $(Format-Bgm 'Start.bat' 'Coral' -Bold)  $(Format-Bgm '(opens http://localhost:3000)' 'Faint')",
    "$(Format-Bgm 'Admin panel    ' 'Muted') $adminHelp",
    "$(Format-Bgm 'Switch database' 'Muted') npm run db:use -- local  or  npm run db:use -- shared",
    "$(Format-Bgm 'More content   ' 'Muted') double-click $(Format-Bgm 'Seed.bat' 'Coral' -Bold)",
    "$(Format-Bgm 'Setup log      ' 'Muted') $(Format-Bgm $script:BgmLogPath 'Faint')")
  Write-BgmRaw ''

  # -Yes is for automation: it never starts the site. Otherwise the developer decides.
  if (-not $Yes) { $script:StartAfterSetup = Read-BgmYesNo -Question 'Start BG Matura now?' -Default $true }
  } finally {
    # Leave the computer as Setup found it, also after a failure, unless the site starts now (Start.bat
    # starts the database again).
    if ($script:StartedDatabase -and -not $script:StartAfterSetup) { Stop-BgmDatabase }
  }
}

if ($exitCode -eq 0 -and $script:StartAfterSetup -and -not $Yes) { exit 10 }
if ($exitCode -eq 0 -and -not $NoPause -and -not $Yes) { Wait-BgmClose }
exit $exitCode
