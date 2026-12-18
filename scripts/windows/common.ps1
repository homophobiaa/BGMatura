# BG Matura · shared toolkit for the Windows launchers (Setup.bat, Start.bat, Seed.bat).
#
# Dot-sourced by setup.ps1, start.ps1 and seed.ps1. It owns:
#   - the terminal design: colours from the site's palette (DESIGN.md), the header, numbered stages, spinners
#     that run only while a real process runs, progress bars for downloads, menus and prompts;
#   - running commands without blocking the UI (live status line, full output in a log file, Ctrl+C handling);
#   - finding Node.js and PostgreSQL 18, and the project's own state under .local/ (gitignored).
#
# Minimum: Windows PowerShell 5.1, which ships with every supported Windows 10 and 11. Nothing here needs
# PowerShell 7 syntax (no ternaries, no null-coalescing, no `e escapes), and PowerShell 7 is used when present.
# Nothing changes system settings: the execution policy is bypassed for the launched process only (see the
# .bat files), PATH and PG_BIN_DIR are set for child processes only, and no administrator rights are needed.

Set-StrictMode -Version 3.0
$ErrorActionPreference = 'Stop'

# ----------------------------------------------------------------------------------------------------------
# State
# ----------------------------------------------------------------------------------------------------------

$script:BgmRepoRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).ProviderPath
$script:BgmLocalDir = Join-Path $script:BgmRepoRoot '.local'
$script:BgmLauncherDir = Join-Path $script:BgmLocalDir 'launcher'
$script:BgmLogDir = Join-Path $script:BgmLocalDir 'logs'
$script:BgmEnvPath = Join-Path $script:BgmRepoRoot '.env.local'

$script:BgmInterruptedMessage = 'BGM_INTERRUPTED'
$script:BgmStepFailedMessage = 'BGM_STEP_FAILED'
$script:BgmVt = $false
$script:BgmRich = $false
$script:BgmInteractive = $false
$script:BgmLogPath = $null
$script:BgmClock = [Diagnostics.Stopwatch]::StartNew()
$script:BgmStages = New-Object System.Collections.ArrayList
$script:BgmCurrentStage = $null
$script:BgmAssumeDefaults = $false
$script:BgmNode = $null
$script:BgmPostgresBin = $null

# The palette follows the site: coral and terracotta accents on warm neutrals (src/app/globals.css).
$script:BgmPalette = @{
  Coral    = @(204, 120, 92)
  Clay     = @(156, 79, 54)
  Light    = @(236, 178, 150)
  Text     = @(238, 235, 228)
  Muted    = @(140, 136, 128)
  Faint    = @(96, 93, 88)
  Success  = @(122, 176, 106)
  Warning  = @(226, 176, 82)
  Error    = @(222, 98, 84)
  Accent   = @(120, 166, 200)
}

# ----------------------------------------------------------------------------------------------------------
# Console setup
# ----------------------------------------------------------------------------------------------------------

# One compiled helper for the console mode (ANSI colours on classic consoles) and a kill-on-close job object
# (Start.bat: the dev server dies with this window, even when it is closed with the X button).
if (-not ('BgmNative' -as [type])) {
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class BgmNative {
  [DllImport("kernel32.dll")] static extern IntPtr GetStdHandle(int handle);
  [DllImport("kernel32.dll")] static extern bool GetConsoleMode(IntPtr handle, out uint mode);
  [DllImport("kernel32.dll")] static extern bool SetConsoleMode(IntPtr handle, uint mode);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateJobObject(IntPtr attributes, string name);
  [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr job, int infoClass, IntPtr info, uint length);
  [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern uint GetShortPathName(string longPath, System.Text.StringBuilder shortPath, uint size);

  public static string ShortPath(string longPath) {
    System.Text.StringBuilder buffer = new System.Text.StringBuilder(1024);
    uint length = GetShortPathName(longPath, buffer, (uint)buffer.Capacity);
    if (length == 0 || length > buffer.Capacity) return null;
    return buffer.ToString();
  }

  public static bool EnableVirtualTerminal() {
    IntPtr output = GetStdHandle(-11);
    uint mode;
    if (!GetConsoleMode(output, out mode)) return false;
    return SetConsoleMode(output, mode | 0x0004);
  }

  [StructLayout(LayoutKind.Sequential)]
  struct BasicLimits {
    public long PerProcessUserTimeLimit; public long PerJobUserTimeLimit; public uint LimitFlags;
    public UIntPtr MinimumWorkingSetSize; public UIntPtr MaximumWorkingSetSize; public uint ActiveProcessLimit;
    public UIntPtr Affinity; public uint PriorityClass; public uint SchedulingClass;
  }
  [StructLayout(LayoutKind.Sequential)]
  struct IoCounters { public ulong A, B, C, D, E, F; }
  [StructLayout(LayoutKind.Sequential)]
  struct ExtendedLimits {
    public BasicLimits Basic; public IoCounters Io; public UIntPtr ProcessMemoryLimit; public UIntPtr JobMemoryLimit;
    public UIntPtr PeakProcessMemoryUsed; public UIntPtr PeakJobMemoryUsed;
  }

  static IntPtr job = IntPtr.Zero;

  // Processes in this job are killed by Windows when the launcher's process ends, however it ends.
  public static bool AdoptIntoJob(IntPtr process) {
    if (job == IntPtr.Zero) {
      job = CreateJobObject(IntPtr.Zero, null);
      if (job == IntPtr.Zero) return false;
      ExtendedLimits limits = new ExtendedLimits();
      limits.Basic.LimitFlags = 0x2000; // JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
      int size = Marshal.SizeOf(typeof(ExtendedLimits));
      IntPtr buffer = Marshal.AllocHGlobal(size);
      try {
        Marshal.StructureToPtr(limits, buffer, false);
        if (!SetInformationJobObject(job, 9, buffer, (uint)size)) return false;
      } finally {
        Marshal.FreeHGlobal(buffer);
      }
    }
    return AssignProcessToJobObject(job, process);
  }
}
'@
}

function Initialize-Bgm {
  param([Parameter(Mandatory)][string]$Launcher, [switch]$AssumeDefaults)

  $script:BgmAssumeDefaults = [bool]$AssumeDefaults
  try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false) } catch { }
  try { [Console]::InputEncoding = New-Object System.Text.UTF8Encoding($false) } catch { }
  $global:OutputEncoding = New-Object System.Text.UTF8Encoding($false)

  $outputRedirected = [Console]::IsOutputRedirected
  $inputRedirected = [Console]::IsInputRedirected
  if (-not $outputRedirected) {
    $script:BgmVt = [BgmNative]::EnableVirtualTerminal()
  }
  # Windows Terminal, VS Code and ConEmu have fonts with braille spinners and check marks; the classic
  # console's default font does not, so it gets a plainer set of symbols.
  $script:BgmRich = $script:BgmVt -and ($env:WT_SESSION -or $env:TERM_PROGRAM -eq 'vscode' -or $env:ConEmuANSI -eq 'ON')
  $script:BgmInteractive = (-not $inputRedirected) -and (-not $outputRedirected) -and (-not $AssumeDefaults)

  if (-not $inputRedirected) {
    # Ctrl+C becomes an ordinary key, so the launcher can stop child processes cleanly and cmd.exe never asks
    # "Terminate batch job (Y/N)?".
    try { [Console]::TreatControlCAsInput = $true } catch { }
  }

  New-Item -ItemType Directory -Force -Path $script:BgmLogDir | Out-Null
  $stamp = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
  $script:BgmLogPath = Join-Path $script:BgmLogDir "$Launcher-$stamp.log"
  Set-Content -LiteralPath $script:BgmLogPath -Value "BG Matura $Launcher · $(Get-Date -Format o)`r`nRepository: $script:BgmRepoRoot`r`nPowerShell: $($PSVersionTable.PSVersion) ($($PSVersionTable.PSEdition))`r`n" -Encoding UTF8
  Remove-BgmOldLogs -Launcher $Launcher
  Set-BgmCursor -Visible $false
}

function Remove-BgmOldLogs {
  param([string]$Launcher)
  # Keep the last 15 logs of each launcher.
  Get-ChildItem -LiteralPath $script:BgmLogDir -Filter "$Launcher-*.log" -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -Skip 15 |
    ForEach-Object { Remove-Item -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue }
}

function Complete-Bgm {
  Set-BgmCursor -Visible $true
  try { [Console]::TreatControlCAsInput = $false } catch { }
  if ($script:BgmVt) { [Console]::Write("$([char]27)[0m") }
}

function Set-BgmCursor {
  param([bool]$Visible)
  if (-not $script:BgmVt) { return }
  if ($Visible) { [Console]::Write("$([char]27)[?25h") } else { [Console]::Write("$([char]27)[?25l") }
}

# ----------------------------------------------------------------------------------------------------------
# Colours, symbols and layout
# ----------------------------------------------------------------------------------------------------------

function Get-BgmColor {
  param([string]$Name)
  if (-not $script:BgmVt) { return '' }
  $rgb = $script:BgmPalette[$Name]
  return "$([char]27)[38;2;$($rgb[0]);$($rgb[1]);$($rgb[2])m"
}

function Format-Bgm {
  param([string]$Text, [string]$Color = 'Text', [switch]$Bold)
  if (-not $script:BgmVt) { return $Text }
  $boldCode = ''
  if ($Bold) { $boldCode = "$([char]27)[1m" }
  return "$boldCode$(Get-BgmColor $Color)$Text$([char]27)[0m"
}

function Get-BgmSymbol {
  param([string]$Name)
  $rich = @{
    Ok = [string][char]0x2714; Warn = [string][char]0x25B2; Fail = [string][char]0x2716; Info = [string][char]0x2022
    Skip = [string][char]0x25CB; Arrow = [string][char]0x203A; Pointer = [string][char]0x276F; Ask = '?'
    Rule = [string][char]0x2501; Thin = [string][char]0x2500; Down = [string][char]0x21E3; Bolt = [string][char]0x26A1
  }
  $basic = @{
    Ok = [string][char]0x221A; Warn = '!'; Fail = [string][char]0x00D7; Info = [string][char]0x2022
    Skip = 'o'; Arrow = '>'; Pointer = '>'; Ask = '?'
    Rule = [string][char]0x2550; Thin = [string][char]0x2500; Down = 'v'; Bolt = '*'
  }
  if ($script:BgmRich) { return $rich[$Name] }
  return $basic[$Name]
}

function Get-BgmSpinnerFrames {
  if ($script:BgmRich) { return @(0x280B, 0x2819, 0x2839, 0x2838, 0x283C, 0x2834, 0x2826, 0x2827, 0x2807, 0x280F) | ForEach-Object { [string][char]$_ } }
  return @('|', '/', '-', '\')
}

function Get-BgmWidth {
  try { return [Math]::Max(60, [Math]::Min([Console]::WindowWidth - 1, 110)) } catch { return 100 }
}

function Remove-BgmAnsi {
  param([string]$Text)
  return ([regex]::Replace($Text, "$([char]27)\[[0-9;?]*[ -/]*[@-~]", ''))
}

function Format-BgmSeconds {
  param([double]$Seconds)
  if ($Seconds -lt 60) { return ('{0:0.0}s' -f $Seconds) }
  $minutes = [Math]::Floor($Seconds / 60)
  return ('{0}m {1:00}s' -f $minutes, [Math]::Floor($Seconds - $minutes * 60))
}

function Write-BgmLog {
  param([string]$Text)
  if ($script:BgmLogPath) {
    Add-Content -LiteralPath $script:BgmLogPath -Value ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), (Remove-BgmAnsi $Text)) -Encoding UTF8
  }
}

function Write-BgmRaw {
  param([string]$Text = '')
  [Console]::WriteLine($Text)
}

# A status line: icon, text, and (optionally) the time it took, right-aligned.
function Write-BgmLine {
  param([string]$Icon, [string]$IconColor = 'Muted', [string]$Text, [string]$TextColor = 'Text', [string]$Time = '', [switch]$NoLog)
  $left = '   ' + (Format-Bgm $Icon $IconColor) + ' ' + (Format-Bgm $Text $TextColor)
  if ($Time) {
    $visible = (Remove-BgmAnsi $left).Length
    $pad = [Math]::Max(2, (Get-BgmWidth) - $visible - $Time.Length)
    $left = $left + (' ' * $pad) + (Format-Bgm $Time 'Faint')
  }
  if ($script:BgmVt) { [Console]::Write("`r$([char]27)[2K") }
  Write-BgmRaw $left
  if (-not $NoLog) { Write-BgmLog "$Icon $Text $Time" }
}

function Write-BgmOk { param([string]$Text, [string]$Time = '') Write-BgmLine -Icon (Get-BgmSymbol Ok) -IconColor Success -Text $Text -Time $Time }
function Write-BgmSkip { param([string]$Text, [string]$Time = '') Write-BgmLine -Icon (Get-BgmSymbol Skip) -IconColor Muted -Text $Text -TextColor Muted -Time $Time }
function Write-BgmInfo { param([string]$Text) Write-BgmLine -Icon (Get-BgmSymbol Info) -IconColor Coral -Text $Text -TextColor Muted }
function Write-BgmWarn {
  param([string]$Text, [string]$Time = '')
  Write-BgmLine -Icon (Get-BgmSymbol Warn) -IconColor Warning -Text $Text -TextColor Warning -Time $Time
  if ($script:BgmCurrentStage -and $script:BgmCurrentStage.Status -eq 'ok') { $script:BgmCurrentStage.Status = 'warn' }
}
function Write-BgmFail { param([string]$Text, [string]$Time = '') Write-BgmLine -Icon (Get-BgmSymbol Fail) -IconColor Error -Text $Text -TextColor Error -Time $Time }

# Indented secondary text, wrapped to the window.
function Write-BgmNote {
  param([string]$Text, [string]$Color = 'Muted', [int]$Indent = 5)
  $width = (Get-BgmWidth) - $Indent
  foreach ($paragraph in ($Text -split "`n")) {
    $line = ''
    foreach ($word in ($paragraph -split ' ')) {
      if (($line.Length + $word.Length + 1) -gt $width -and $line) {
        Write-BgmRaw ((' ' * $Indent) + (Format-Bgm $line $Color))
        $line = $word
      } elseif ($line) { $line = "$line $word" } else { $line = $word }
    }
    Write-BgmRaw ((' ' * $Indent) + (Format-Bgm $line $Color))
  }
  Write-BgmLog $Text
}

# ----------------------------------------------------------------------------------------------------------
# Header, stages, panels and summaries
# ----------------------------------------------------------------------------------------------------------

function Write-BgmHeader {
  param([Parameter(Mandatory)][string]$Title, [string]$Subtitle = '')

  $glyphs = @{
    'B' = @('██████╗ ', '██╔══██╗', '██████╔╝', '██╔══██╗', '██████╔╝', '╚═════╝ ')
    'G' = @(' ██████╗ ', '██╔════╝ ', '██║  ███╗', '██║   ██║', '╚██████╔╝', ' ╚═════╝ ')
    'M' = @('███╗   ███╗', '████╗ ████║', '██╔████╔██║', '██║╚██╔╝██║', '██║ ╚═╝ ██║', '╚═╝     ╚═╝')
    'A' = @(' █████╗ ', '██╔══██╗', '███████║', '██╔══██║', '██║  ██║', '╚═╝  ╚═╝')
    'T' = @('████████╗', '╚══██╔══╝', '   ██║   ', '   ██║   ', '   ██║   ', '   ╚═╝   ')
    'U' = @('██╗   ██╗', '██║   ██║', '██║   ██║', '██║   ██║', '╚██████╔╝', ' ╚═════╝ ')
    'R' = @('██████╗ ', '██╔══██╗', '██████╔╝', '██╔══██╗', '██║  ██║', '╚═╝  ╚═╝')
    ' ' = @('   ', '   ', '   ', '   ', '   ', '   ')
  }
  $rows = @('', '', '', '', '', '')
  foreach ($letter in 'BG MATURA'.ToCharArray()) {
    for ($row = 0; $row -lt 6; $row++) { $rows[$row] += $glyphs[[string]$letter][$row] }
  }

  Write-BgmRaw ''
  $fits = $script:BgmVt -and ((Get-BgmWidth) -ge ($rows[0].Length + 4))
  if ($fits) {
    # A coral-to-terracotta gradient across the letters, lighter at the top.
    $from = $script:BgmPalette.Light; $to = $script:BgmPalette.Clay
    for ($row = 0; $row -lt 6; $row++) {
      $builder = New-Object System.Text.StringBuilder
      [void]$builder.Append('  ')
      $line = $rows[$row]
      for ($column = 0; $column -lt $line.Length; $column++) {
        $t = ($column / [double]$line.Length) * 0.75 + ($row / 6.0) * 0.25
        $r = [int]($from[0] + ($to[0] - $from[0]) * $t); $g = [int]($from[1] + ($to[1] - $from[1]) * $t); $b = [int]($from[2] + ($to[2] - $from[2]) * $t)
        $character = $line[$column]
        if ($character -eq [char]'█') { [void]$builder.Append("$([char]27)[38;2;$r;$g;${b}m$character") }
        else { [void]$builder.Append("$(Get-BgmColor Faint)$character") }
      }
      [void]$builder.Append("$([char]27)[0m")
      Write-BgmRaw $builder.ToString()
    }
  } else {
    Write-BgmRaw ('  ' + (Format-Bgm 'B G   M A T U R A' 'Coral' -Bold))
  }
  Write-BgmRaw ''
  Write-BgmRaw ('  ' + (Format-Bgm 'Подготовка за ДЗИ по български език и литература' 'Muted'))
  $version = ''
  try { $version = ' v' + ((Get-Content -LiteralPath (Join-Path $script:BgmRepoRoot 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json).version) } catch { }
  $line = '  ' + (Format-Bgm $Title 'Coral' -Bold) + (Format-Bgm "  $(Get-BgmSymbol Info)  Windows developer launcher$version" 'Faint')
  Write-BgmRaw $line
  if ($Subtitle) { Write-BgmRaw ('  ' + (Format-Bgm $Subtitle 'Muted')) }
  Write-BgmRaw ''
  Write-BgmLog "== $Title =="
}

function Start-BgmStage {
  param([Parameter(Mandatory)][int]$Number, [Parameter(Mandatory)][int]$Total, [Parameter(Mandatory)][string]$Title)
  Complete-BgmStage
  $stage = [pscustomobject]@{ Number = $Number; Total = $Total; Title = $Title; Status = 'ok'; Note = ''; Clock = [Diagnostics.Stopwatch]::StartNew(); Seconds = 0.0 }
  [void]$script:BgmStages.Add($stage)
  $script:BgmCurrentStage = $stage

  $label = " $Number/$Total  $Title "
  $rule = Get-BgmSymbol Rule
  $width = Get-BgmWidth
  # A small progress meter for the whole run sits at the right of the stage rule.
  $meter = ''
  for ($i = 1; $i -le $Total; $i++) {
    if ($i -lt $Number) { $meter += (Format-Bgm ([string][char]0x25A0) 'Coral') }
    elseif ($i -eq $Number) { $meter += (Format-Bgm ([string][char]0x25A0) 'Light') }
    else { $meter += (Format-Bgm ([string][char]0x25A1) 'Faint') }
  }
  $fill = [Math]::Max(3, $width - $label.Length - 6 - $Total - 2)
  Write-BgmRaw ''
  Write-BgmRaw ('  ' + (Format-Bgm ($rule * 2) 'Clay') + (Format-Bgm $label 'Text' -Bold) + (Format-Bgm ($rule * $fill) 'Faint') + ' ' + $meter)
  Write-BgmLog "-- $Number/$Total $Title --"
}

function Complete-BgmStage {
  param([string]$Status, [string]$Note)
  $stage = $script:BgmCurrentStage
  if (-not $stage) { return }
  $stage.Clock.Stop()
  $stage.Seconds = $stage.Clock.Elapsed.TotalSeconds
  if ($Status) { $stage.Status = $Status }
  if ($Note) { $stage.Note = $Note }
  $script:BgmCurrentStage = $null
}

function Set-BgmStageNote { param([string]$Note) if ($script:BgmCurrentStage) { $script:BgmCurrentStage.Note = $Note } }

function Write-BgmPanel {
  param([string]$Title, [string[]]$Lines, [string]$Color = 'Coral')
  if ($script:BgmRich) { $tl = [char]0x256D; $tr = [char]0x256E; $bl = [char]0x2570; $br = [char]0x256F } else { $tl = [char]0x250C; $tr = [char]0x2510; $bl = [char]0x2514; $br = [char]0x2518 }
  $h = [string][char]0x2500; $v = [string][char]0x2502
  $inner = 0
  foreach ($line in $Lines) { $inner = [Math]::Max($inner, (Remove-BgmAnsi $line).Length) }
  $inner = [Math]::Min([Math]::Max($inner, $Title.Length + 2), (Get-BgmWidth) - 8)
  $top = "$tl$h " + $Title + ' ' + ($h * [Math]::Max(0, $inner - $Title.Length - 1)) + "$tr"
  Write-BgmRaw ('  ' + (Format-Bgm $top $Color))
  foreach ($line in $Lines) {
    $visible = (Remove-BgmAnsi $line).Length
    Write-BgmRaw ('  ' + (Format-Bgm $v $Color) + ' ' + $line + (' ' * [Math]::Max(0, $inner - $visible)) + ' ' + (Format-Bgm $v $Color))
    Write-BgmLog $line
  }
  Write-BgmRaw ('  ' + (Format-Bgm ("$bl" + ($h * ($inner + 2)) + "$br") $Color))
}

function Write-BgmStageSummary {
  param([string]$Title = 'Summary')
  Complete-BgmStage
  Write-BgmRaw ''
  $lines = @()
  foreach ($stage in $script:BgmStages) {
    switch ($stage.Status) {
      'ok' { $icon = Format-Bgm (Get-BgmSymbol Ok) 'Success' }
      'skip' { $icon = Format-Bgm (Get-BgmSymbol Skip) 'Muted' }
      'warn' { $icon = Format-Bgm (Get-BgmSymbol Warn) 'Warning' }
      default { $icon = Format-Bgm (Get-BgmSymbol Fail) 'Error' }
    }
    $name = $stage.Title.PadRight(15)
    $time = (Format-BgmSeconds $stage.Seconds).PadLeft(7)
    $lines += "$icon $(Format-Bgm $name 'Text') $(Format-Bgm $time 'Faint')  $(Format-Bgm $stage.Note 'Muted')"
  }
  Write-BgmPanel -Title $Title -Lines $lines
}

# ----------------------------------------------------------------------------------------------------------
# Keyboard: Ctrl+C, menus and prompts
# ----------------------------------------------------------------------------------------------------------

function Test-BgmCtrlC {
  param($Key)
  return ($Key.Key -eq [ConsoleKey]::C -and ($Key.Modifiers -band [ConsoleModifiers]::Control))
}

# Returns the next key press without waiting, or $null. Ctrl+C throws the interrupt.
function Read-BgmKeyNow {
  if ([Console]::IsInputRedirected) { return $null }
  try { $available = [Console]::KeyAvailable } catch { return $null }
  if (-not $available) { return $null }
  $key = [Console]::ReadKey($true)
  if (Test-BgmCtrlC $key) { throw $script:BgmInterruptedMessage }
  return $key
}

function Read-BgmKeyBlocking {
  $key = [Console]::ReadKey($true)
  if (Test-BgmCtrlC $key) { throw $script:BgmInterruptedMessage }
  return $key
}

# An arrow-key menu. Returns the chosen index. Without an interactive console it takes the default.
function Read-BgmChoice {
  param([Parameter(Mandatory)][string]$Question, [Parameter(Mandatory)][object[]]$Options, [int]$Default = 0)
  $ask = Format-Bgm (Get-BgmSymbol Ask) 'Coral' -Bold
  if (-not $script:BgmInteractive -or -not $script:BgmVt) {
    $label = $Options[$Default].Label
    Write-BgmRaw "   $ask $(Format-Bgm $Question 'Text') $(Format-Bgm "$(Get-BgmSymbol Arrow) $label (default)" 'Muted')"
    Write-BgmLog "? $Question -> $label (default)"
    return $Default
  }
  $selected = $Default
  $count = $Options.Count
  Write-BgmRaw "   $ask $(Format-Bgm $Question 'Text' -Bold)"
  $first = $true
  while ($true) {
    if (-not $first) { [Console]::Write("$([char]27)[$($count + 1)A") }
    $first = $false
    for ($i = 0; $i -lt $count; $i++) {
      $option = $Options[$i]
      $hint = ''
      if ($option.PSObject.Properties['Hint'] -and $option.Hint) { $hint = '  ' + (Format-Bgm $option.Hint 'Faint') }
      if ($i -eq $selected) { $text = '     ' + (Format-Bgm (Get-BgmSymbol Pointer) 'Coral' -Bold) + ' ' + (Format-Bgm "$($i + 1). $($option.Label)" 'Coral' -Bold) + $hint }
      else { $text = '       ' + (Format-Bgm "$($i + 1). $($option.Label)" 'Text') + $hint }
      [Console]::Write("$([char]27)[2K$text`n")
    }
    [Console]::Write("$([char]27)[2K" + '       ' + (Format-Bgm "$([char]0x2191)/$([char]0x2193) move  $(Get-BgmSymbol Info)  Enter choose  $(Get-BgmSymbol Info)  1-$count quick pick" 'Faint') + "`n")
    $key = Read-BgmKeyBlocking
    if ($key.Key -eq [ConsoleKey]::UpArrow) { $selected = ($selected - 1 + $count) % $count; continue }
    if ($key.Key -eq [ConsoleKey]::DownArrow -or $key.Key -eq [ConsoleKey]::Tab) { $selected = ($selected + 1) % $count; continue }
    $digit = 0
    if ([int]::TryParse([string]$key.KeyChar, [ref]$digit) -and $digit -ge 1 -and $digit -le $count) { $selected = $digit - 1; break }
    if ($key.Key -eq [ConsoleKey]::Enter) { break }
  }
  # Collapse the menu into one answered line.
  [Console]::Write("$([char]27)[$($count + 2)A$([char]27)[0J")
  Write-BgmRaw "   $ask $(Format-Bgm $Question 'Text') $(Format-Bgm "$(Get-BgmSymbol Arrow) $($Options[$selected].Label)" 'Coral')"
  Write-BgmLog "? $Question -> $($Options[$selected].Label)"
  return $selected
}

function Read-BgmYesNo {
  param([Parameter(Mandatory)][string]$Question, [bool]$Default = $true, [string]$YesHint = '', [string]$NoHint = '')
  $options = @([pscustomobject]@{ Label = 'Yes'; Hint = $YesHint }, [pscustomobject]@{ Label = 'No'; Hint = $NoHint })
  $defaultIndex = 1
  if ($Default) { $defaultIndex = 0 }
  return ((Read-BgmChoice -Question $Question -Options $options -Default $defaultIndex) -eq 0)
}

# A one-line text prompt. -Secret masks the input. -Validate returns an error message or $null.
function Read-BgmText {
  param([Parameter(Mandatory)][string]$Question, [string]$Default = '', [switch]$Secret, [scriptblock]$Validate, [switch]$AllowEmpty)
  $ask = Format-Bgm (Get-BgmSymbol Ask) 'Coral' -Bold
  if (-not $script:BgmInteractive) {
    Write-BgmRaw "   $ask $(Format-Bgm $Question 'Text') $(Format-Bgm "$(Get-BgmSymbol Arrow) (skipped)" 'Muted')"
    return $Default
  }
  while ($true) {
    $prompt = "   $ask $(Format-Bgm $Question 'Text' -Bold) "
    if ($Default) { $prompt += (Format-Bgm "($Default) " 'Faint') }
    [Console]::Write($prompt)
    Set-BgmCursor -Visible $true
    $buffer = New-Object System.Text.StringBuilder
    while ($true) {
      $key = Read-BgmKeyBlocking
      if ($key.Key -eq [ConsoleKey]::Enter) { break }
      if ($key.Key -eq [ConsoleKey]::Escape) { [void]$buffer.Clear(); break }
      if ($key.Key -eq [ConsoleKey]::Backspace) {
        if ($buffer.Length -gt 0) { [void]$buffer.Remove($buffer.Length - 1, 1); [Console]::Write("`b `b") }
        continue
      }
      if ([char]::IsControl($key.KeyChar)) { continue }
      [void]$buffer.Append($key.KeyChar)
      if ($Secret) { [Console]::Write((Format-Bgm ([string][char]0x2022) 'Coral')) } else { [Console]::Write((Format-Bgm ([string]$key.KeyChar) 'Coral')) }
    }
    Set-BgmCursor -Visible $false
    Write-BgmRaw ''
    $value = $buffer.ToString().Trim()
    if (-not $value) { $value = $Default }
    if (-not $value -and $AllowEmpty) { return '' }
    if (-not $value) { Write-BgmLine -Icon (Get-BgmSymbol Warn) -IconColor Warning -Text 'A value is needed (Esc and Enter to skip where allowed).' -TextColor Warning; continue }
    if ($Validate) {
      $problem = & $Validate $value
      if ($problem) { Write-BgmLine -Icon (Get-BgmSymbol Warn) -IconColor Warning -Text $problem -TextColor Warning; continue }
    }
    if ($Secret) { Write-BgmLog "? $Question -> (hidden)" } else { Write-BgmLog "? $Question -> $value" }
    return $value
  }
}

function Wait-BgmClose {
  param([string]$Message = 'Press any key to close this window.')
  if (-not $script:BgmInteractive) { return }
  Write-BgmRaw ''
  Write-BgmRaw ('  ' + (Format-Bgm $Message 'Faint'))
  try { [void][Console]::ReadKey($true) } catch { }
}

# ----------------------------------------------------------------------------------------------------------
# Running commands
# ----------------------------------------------------------------------------------------------------------

# Quotes one argument the way Windows programs parse their command line (CommandLineToArgvW rules).
function ConvertTo-BgmArgument {
  param([string]$Argument)
  if ($Argument -eq '') { return '""' }
  if ($Argument -notmatch '[\s"]') { return $Argument }
  $builder = New-Object System.Text.StringBuilder
  [void]$builder.Append('"')
  $backslashes = 0
  foreach ($character in $Argument.ToCharArray()) {
    if ($character -eq '\') { $backslashes++; continue }
    if ($character -eq '"') { [void]$builder.Append('\' * ($backslashes * 2 + 1)); [void]$builder.Append('"') }
    else { [void]$builder.Append('\' * $backslashes); [void]$builder.Append($character) }
    $backslashes = 0
  }
  [void]$builder.Append('\' * ($backslashes * 2))
  [void]$builder.Append('"')
  return $builder.ToString()
}

# The environment every child process gets: the chosen Node.js first on PATH, the PostgreSQL tools, and quiet,
# colour-free output that reads well in a log.
function Get-BgmChildEnvironment {
  $environment = @{
    'NO_COLOR' = '1'; 'FORCE_COLOR' = '0'; 'NEXT_TELEMETRY_DISABLED' = '1'
    'npm_config_fund' = 'false'; 'npm_config_audit' = 'false'; 'npm_config_update_notifier' = 'false'; 'npm_config_loglevel' = 'warn'
  }
  if ($script:BgmNode) { $environment['PATH'] = $script:BgmNode.Dir + ';' + $env:PATH }
  # ASCII form: pg_ctl cannot run from a folder name outside the ANSI code page (see Get-BgmAsciiRoot).
  if ($script:BgmPostgresBin) { $environment['PG_BIN_DIR'] = ConvertTo-BgmAsciiPath $script:BgmPostgresBin }
  return $environment
}

function New-BgmProcess {
  param([string]$FilePath, [string[]]$Arguments, [hashtable]$Environment)
  $info = New-Object System.Diagnostics.ProcessStartInfo
  $info.FileName = $FilePath
  $info.Arguments = [string]::Join(' ', @($Arguments | ForEach-Object { ConvertTo-BgmArgument $_ }))
  $info.WorkingDirectory = $script:BgmRepoRoot
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  $info.RedirectStandardInput = $true
  $info.StandardOutputEncoding = New-Object System.Text.UTF8Encoding($false)
  $info.StandardErrorEncoding = New-Object System.Text.UTF8Encoding($false)
  $all = Get-BgmChildEnvironment
  foreach ($name in $Environment.Keys) { $all[$name] = $Environment[$name] }
  foreach ($name in $all.Keys) { $info.EnvironmentVariables[$name] = [string]$all[$name] }
  $process = New-Object System.Diagnostics.Process
  $process.StartInfo = $info
  [void]$process.Start()
  # Commands never get to wait for keyboard input: a question they ask is answered by end-of-input.
  $process.StandardInput.Close()
  return $process
}

function Stop-BgmProcessTree {
  param([int]$Id)
  try { & taskkill.exe /PID $Id /T /F 2>&1 | Out-Null } catch { }
}

# Runs a command with a live spinner and its latest output line, logs everything, and returns its result.
# A failure prints the end of the output and the log path, then throws (unless -AllowFailure).
function Invoke-BgmProcess {
  param(
    [Parameter(Mandatory)][string]$Label,
    [Parameter(Mandatory)][string]$FilePath,
    [string[]]$Arguments = @(),
    [hashtable]$Environment = @{},
    [string]$DoneLabel = '',
    [switch]$AllowFailure,
    [switch]$Silent,
    # The output contains a secret (a generated password): it is returned but never written to the log.
    [switch]$Sensitive
  )
  Write-BgmLog "> $Label :: $FilePath $([string]::Join(' ', $Arguments))"
  $clock = [Diagnostics.Stopwatch]::StartNew()
  $process = New-BgmProcess -FilePath $FilePath -Arguments $Arguments -Environment $Environment
  $output = New-Object System.Collections.Generic.List[string]
  $outTask = $process.StandardOutput.ReadLineAsync()
  $errTask = $process.StandardError.ReadLineAsync()
  $frames = Get-BgmSpinnerFrames
  $frame = 0
  $latest = ''
  $lastDraw = [DateTime]::MinValue
  $exitedAt = $null
  try {
    while ($outTask -or $errTask) {
      # A command can leave a background process holding its output open (pg_ctl start leaves the PostgreSQL
      # server running), so reading stops shortly after the command itself has exited.
      if ($process.HasExited) {
        if (-not $exitedAt) { $exitedAt = [Diagnostics.Stopwatch]::StartNew() }
        elseif ($exitedAt.Elapsed.TotalMilliseconds -gt 750) { break }
      }
      $progressed = $false
      if ($outTask -and $outTask.IsCompleted) {
        $line = $outTask.Result
        if ($null -eq $line) { $outTask = $null } else { $clean = Remove-BgmAnsi $line; $output.Add($clean); if ($Sensitive) { Write-BgmLog '  | (output hidden: it contains a secret)' } else { Write-BgmLog "  | $clean"; if ($clean.Trim()) { $latest = $clean.Trim() } }; $outTask = $process.StandardOutput.ReadLineAsync() }
        $progressed = $true
      }
      if ($errTask -and $errTask.IsCompleted) {
        $line = $errTask.Result
        if ($null -eq $line) { $errTask = $null } else { $clean = Remove-BgmAnsi $line; $output.Add($clean); Write-BgmLog "  ! $clean"; if ($clean.Trim() -and -not $Sensitive) { $latest = $clean.Trim() }; $errTask = $process.StandardError.ReadLineAsync() }
        $progressed = $true
      }
      [void](Read-BgmKeyNow)
      if (-not $Silent -and $script:BgmVt -and ((Get-Date) - $lastDraw).TotalMilliseconds -ge 80) {
        $lastDraw = Get-Date
        $frame = ($frame + 1) % $frames.Count
        $time = Format-BgmSeconds $clock.Elapsed.TotalSeconds
        $room = (Get-BgmWidth) - $Label.Length - $time.Length - 12
        $detail = ''
        if ($latest -and $room -gt 10) {
          $short = $latest
          if ($short.Length -gt $room) { $short = $short.Substring(0, $room - 1) + [char]0x2026 }
          $detail = (Format-Bgm "  $(Get-BgmSymbol Arrow) $short" 'Faint')
        }
        $text = '   ' + (Format-Bgm $frames[$frame] 'Coral') + ' ' + (Format-Bgm $Label 'Text') + $detail
        $pad = [Math]::Max(2, (Get-BgmWidth) - (Remove-BgmAnsi $text).Length - $time.Length)
        [Console]::Write("`r$([char]27)[2K$text$(' ' * $pad)$(Format-Bgm $time 'Faint')")
      }
      if (-not $progressed) { Start-Sleep -Milliseconds 25 }
    }
    $process.WaitForExit()
  } catch {
    if (-not $process.HasExited) { Stop-BgmProcessTree -Id $process.Id }
    if ($script:BgmVt) { [Console]::Write("`r$([char]27)[2K") }
    throw
  }
  $clock.Stop()
  $time = Format-BgmSeconds $clock.Elapsed.TotalSeconds
  $result = [pscustomobject]@{ ExitCode = $process.ExitCode; Output = $output.ToArray(); Seconds = $clock.Elapsed.TotalSeconds }
  if ($process.ExitCode -eq 0) {
    if (-not $Silent) {
      $done = $DoneLabel
      if (-not $done) { $done = $Label }
      Write-BgmOk $done $time
    } elseif ($script:BgmVt) { [Console]::Write("`r$([char]27)[2K") }
    return $result
  }
  if ($AllowFailure) {
    if ($script:BgmVt) { [Console]::Write("`r$([char]27)[2K") }
    return $result
  }
  Write-BgmFail "$Label failed (exit code $($process.ExitCode))" $time
  Write-BgmCommandOutput -Lines $output.ToArray()
  throw $script:BgmStepFailedMessage
}

function Write-BgmCommandOutput {
  param([string[]]$Lines, [int]$Count = 18)
  $tail = @($Lines | Where-Object { $_.Trim() } | Select-Object -Last $Count)
  if ($tail.Count -gt 0) {
    Write-BgmRaw ''
    Write-BgmRaw ('     ' + (Format-Bgm "Last lines of output:" 'Muted'))
    foreach ($line in $tail) { Write-BgmRaw ('     ' + (Format-Bgm ([string][char]0x2502) 'Faint') + ' ' + (Format-Bgm $line 'Muted')) }
  }
  Write-BgmRaw ('     ' + (Format-Bgm "Full log: $script:BgmLogPath" 'Faint'))
}

function Get-BgmNpmCommand {
  # npm-cli.js beside node.exe avoids npm.cmd and its cmd.exe quoting rules.
  $cli = Join-Path $script:BgmNode.Dir 'node_modules\npm\bin\npm-cli.js'
  if (Test-Path -LiteralPath $cli) { return @{ FilePath = $script:BgmNode.Path; Prefix = @($cli) } }
  return @{ FilePath = (Join-Path $env:SystemRoot 'System32\cmd.exe'); Prefix = @('/d', '/c', 'npm') }
}

function Invoke-BgmNpm {
  param([Parameter(Mandatory)][string]$Label, [Parameter(Mandatory)][string[]]$Arguments, [string]$DoneLabel = '', [switch]$AllowFailure, [hashtable]$Environment = @{})
  $npm = Get-BgmNpmCommand
  return Invoke-BgmProcess -Label $Label -FilePath $npm.FilePath -Arguments ($npm.Prefix + $Arguments) -DoneLabel $DoneLabel -AllowFailure:$AllowFailure -Environment $Environment
}

# Runs one of the project's Node scripts (TypeScript, run directly by Node 24) from the repository root.
function Invoke-BgmNode {
  param([Parameter(Mandatory)][string]$Label, [Parameter(Mandatory)][string[]]$Arguments, [string]$DoneLabel = '', [switch]$AllowFailure, [switch]$Silent, [switch]$Sensitive, [hashtable]$Environment = @{})
  return Invoke-BgmProcess -Label $Label -FilePath $script:BgmNode.Path -Arguments $Arguments -DoneLabel $DoneLabel -AllowFailure:$AllowFailure -Silent:$Silent -Sensitive:$Sensitive -Environment $Environment
}

function Invoke-BgmPrisma {
  param([Parameter(Mandatory)][string]$Label, [Parameter(Mandatory)][string[]]$Arguments, [string]$DoneLabel = '', [switch]$AllowFailure, [switch]$Silent, [hashtable]$Environment = @{})
  $cli = Join-Path $script:BgmRepoRoot 'node_modules\prisma\build\index.js'
  return Invoke-BgmNode -Label $Label -Arguments (@($cli) + $Arguments + @('--config', 'prisma7.config.ts')) -DoneLabel $DoneLabel -AllowFailure:$AllowFailure -Silent:$Silent -Environment $Environment
}

# ----------------------------------------------------------------------------------------------------------
# Downloads with a real progress bar
# ----------------------------------------------------------------------------------------------------------

function Get-BgmHttpClient {
  if (-not ('System.Net.Http.HttpClient' -as [type])) { Add-Type -AssemblyName System.Net.Http }
  try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }
  $client = New-Object System.Net.Http.HttpClient
  $client.Timeout = [TimeSpan]::FromMinutes(30)
  $client.DefaultRequestHeaders.UserAgent.ParseAdd('BGMatura-Setup/1.0')
  return $client
}

function Test-BgmUrl {
  param([string]$Url)
  $client = Get-BgmHttpClient
  try {
    $request = New-Object System.Net.Http.HttpRequestMessage([System.Net.Http.HttpMethod]::Head, $Url)
    $response = $client.SendAsync($request).GetAwaiter().GetResult()
    return $response.IsSuccessStatusCode
  } catch { return $false } finally { $client.Dispose() }
}

function Get-BgmText {
  param([string]$Url)
  $client = Get-BgmHttpClient
  try { return $client.GetStringAsync($Url).GetAwaiter().GetResult() } finally { $client.Dispose() }
}

function Invoke-BgmDownload {
  param([Parameter(Mandatory)][string]$Label, [Parameter(Mandatory)][string]$Url, [Parameter(Mandatory)][string]$Destination)
  Write-BgmLog "> download $Url -> $Destination"
  $client = Get-BgmHttpClient
  $partial = "$Destination.partial"
  $clock = [Diagnostics.Stopwatch]::StartNew()
  try {
    $response = $client.GetAsync($Url, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
    if (-not $response.IsSuccessStatusCode) { throw "The server answered $([int]$response.StatusCode) for $Url." }
    $total = $response.Content.Headers.ContentLength
    $source = $response.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
    $target = [IO.File]::Open($partial, [IO.FileMode]::Create, [IO.FileAccess]::Write, [IO.FileShare]::None)
    try {
      $buffer = New-Object byte[] 262144
      $done = [long]0
      $lastDraw = [DateTime]::MinValue
      while ($true) {
        $read = $source.Read($buffer, 0, $buffer.Length)
        if ($read -le 0) { break }
        $target.Write($buffer, 0, $read)
        $done += $read
        [void](Read-BgmKeyNow)
        if (((Get-Date) - $lastDraw).TotalMilliseconds -ge 100) { $lastDraw = Get-Date; Write-BgmProgressBar -Label $Label -Done $done -Total $total -Seconds $clock.Elapsed.TotalSeconds }
      }
    } finally { $target.Dispose(); $source.Dispose() }
    Move-Item -LiteralPath $partial -Destination $Destination -Force
    $megabytes = '{0:0.0} MB' -f ($done / 1MB)
    Write-BgmOk "$Label ($megabytes)" (Format-BgmSeconds $clock.Elapsed.TotalSeconds)
  } catch {
    if ($script:BgmVt) { [Console]::Write("`r$([char]27)[2K") }
    Remove-Item -LiteralPath $partial -Force -ErrorAction SilentlyContinue
    throw
  } finally { $client.Dispose() }
}

function Write-BgmProgressBar {
  param([string]$Label, [long]$Done, $Total, [double]$Seconds)
  if (-not $script:BgmVt) { return }
  $width = 28
  $rate = 0
  if ($Seconds -gt 0) { $rate = $Done / 1MB / $Seconds }
  $size = '{0:0.0} MB' -f ($Done / 1MB)
  if ($Total -and $Total -gt 0) {
    $fraction = [Math]::Min(1.0, $Done / [double]$Total)
    $filled = [int][Math]::Round($fraction * $width)
    $bar = (Format-Bgm ([string][char]0x2588 * $filled) 'Coral') + (Format-Bgm ([string][char]0x2591 * ($width - $filled)) 'Faint')
    $size = '{0,3:0}%  {1:0.0} / {2:0.0} MB' -f ($fraction * 100), ($Done / 1MB), ($Total / 1MB)
  } else {
    $bar = Format-Bgm ([string][char]0x2591 * $width) 'Faint'
  }
  $left = '['; $right = ']'
  if ($script:BgmRich) { $left = [string][char]0x2595; $right = [string][char]0x258F }
  $text = '   ' + (Format-Bgm (Get-BgmSymbol Down) 'Coral') + ' ' + (Format-Bgm $Label 'Text') + '  ' + (Format-Bgm $left 'Faint') + $bar + (Format-Bgm $right 'Faint') + ' ' + (Format-Bgm ("$size  {0:0.0} MB/s" -f $rate) 'Muted')
  [Console]::Write("`r$([char]27)[2K$text")
}

# ----------------------------------------------------------------------------------------------------------
# Tools: Node.js and PostgreSQL
# ----------------------------------------------------------------------------------------------------------

$script:BgmRequiredNodeMajor = 24
$script:BgmRequiredPostgresMajor = 18

function Get-BgmArchitecture {
  if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') { return 'arm64' }
  return 'x64'
}

function Get-BgmNodeVersion {
  param([string]$Path)
  try {
    $text = (& $Path --version 2>$null | Select-Object -First 1)
    if ($text -match '^v(\d+)\.(\d+)\.(\d+)') {
      return [pscustomobject]@{ Path = $Path; Dir = (Split-Path -Parent $Path); Version = $text.Substring(1); Major = [int]$Matches[1]; Minor = [int]$Matches[2]; Source = '' }
    }
  } catch { }
  return $null
}

# Prefers a project-local Node 24 (downloaded by Setup), then Node 24 on PATH, then a newer major on PATH.
function Find-BgmNode {
  $candidates = @()
  $localRoot = Join-Path $script:BgmLocalDir 'node-runtime'
  if (Test-Path -LiteralPath $localRoot) {
    foreach ($directory in (Get-ChildItem -LiteralPath $localRoot -Directory | Sort-Object Name -Descending)) {
      $found = Get-BgmNodeVersion (Join-Path $directory.FullName 'node.exe')
      if ($found) { $found.Source = 'project'; $candidates += $found }
    }
  }
  foreach ($command in @(Get-Command node -CommandType Application -All -ErrorAction SilentlyContinue)) {
    $found = Get-BgmNodeVersion $command.Source
    if ($found -and -not ($candidates | Where-Object { $_.Path -eq $found.Path })) { $found.Source = 'system'; $candidates += $found }
  }
  $exact = @($candidates | Where-Object { $_.Major -eq $script:BgmRequiredNodeMajor })
  if ($exact.Count -gt 0) { return $exact[0] }
  $newer = @($candidates | Where-Object { $_.Major -gt $script:BgmRequiredNodeMajor } | Sort-Object Major)
  if ($newer.Count -gt 0) { return $newer[0] }
  if ($candidates.Count -gt 0) { return $candidates[0] }
  return $null
}

function Get-BgmPostgresVersion {
  param([string]$BinDir)
  if (-not $BinDir) { return $null }
  foreach ($tool in @('initdb.exe', 'pg_ctl.exe', 'postgres.exe')) {
    if (-not (Test-Path -LiteralPath (Join-Path $BinDir $tool))) { return $null }
  }
  try {
    $text = (& (Join-Path $BinDir 'initdb.exe') --version 2>$null | Select-Object -First 1)
    if ($text -match '(\d+)\.(\d+)') { return [pscustomobject]@{ Dir = $BinDir; Version = "$($Matches[1]).$($Matches[2])"; Major = [int]$Matches[1]; Source = '' } }
  } catch { }
  return $null
}

# Same order as scripts/local-database.ts, plus a chosen folder and the standard installer location.
function Find-BgmPostgres {
  $settings = Get-BgmSettings
  $candidates = @()
  if ($settings.pgBinDir) { $candidates += @{ Dir = $settings.pgBinDir; Source = 'chosen folder' } }
  if ($env:PG_BIN_DIR) { $candidates += @{ Dir = $env:PG_BIN_DIR; Source = 'PG_BIN_DIR' } }
  $candidates += @{ Dir = (Join-Path $script:BgmLocalDir 'postgresql-runtime\pgsql\bin'); Source = 'project' }
  foreach ($command in @(Get-Command initdb -CommandType Application -All -ErrorAction SilentlyContinue)) { $candidates += @{ Dir = (Split-Path -Parent $command.Source); Source = 'PATH' } }
  foreach ($root in @($env:ProgramFiles, ${env:ProgramFiles(x86)})) {
    if ($root) { $candidates += @{ Dir = (Join-Path $root "PostgreSQL\$($script:BgmRequiredPostgresMajor)\bin"); Source = 'installed' } }
  }
  foreach ($candidate in $candidates) {
    $found = Get-BgmPostgresVersion $candidate.Dir
    if ($found -and $found.Major -eq $script:BgmRequiredPostgresMajor) { $found.Source = $candidate.Source; return $found }
  }
  return $null
}

# ----------------------------------------------------------------------------------------------------------
# Project state: settings, environment file, ports
# ----------------------------------------------------------------------------------------------------------

function Get-BgmSettings {
  $path = Join-Path $script:BgmLauncherDir 'settings.json'
  if (Test-Path -LiteralPath $path) {
    try { return (Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json) } catch { }
  }
  return [pscustomobject]@{ pgBinDir = $null; lockHash = $null; schemaHash = $null }
}

function Save-BgmSettings {
  param([Parameter(Mandatory)]$Settings)
  New-Item -ItemType Directory -Force -Path $script:BgmLauncherDir | Out-Null
  $json = $Settings | ConvertTo-Json
  [IO.File]::WriteAllText((Join-Path $script:BgmLauncherDir 'settings.json'), $json, (New-Object System.Text.UTF8Encoding($false)))
}

function Set-BgmSetting {
  param([string]$Name, $Value)
  $settings = Get-BgmSettings
  if ($settings.PSObject.Properties[$Name]) { $settings.$Name = $Value } else { $settings | Add-Member -NotePropertyName $Name -NotePropertyValue $Value }
  Save-BgmSettings $settings
}

function Get-BgmFileHash {
  param([string]$RelativePath)
  $path = Join-Path $script:BgmRepoRoot $RelativePath
  if (-not (Test-Path -LiteralPath $path)) { return $null }
  return (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash
}

# Reads .env.local into an ordered name -> value map. Comments and blank lines are ignored.
function Read-BgmEnvFile {
  $values = [ordered]@{}
  if (-not (Test-Path -LiteralPath $script:BgmEnvPath)) { return $values }
  foreach ($line in [IO.File]::ReadAllLines($script:BgmEnvPath)) {
    if ($line -match '^\s*#' -or $line -notmatch '=') { continue }
    $index = $line.IndexOf('=')
    $values[$line.Substring(0, $index).Trim()] = $line.Substring($index + 1).Trim()
  }
  return $values
}

# Adds names that are missing. Existing values are never changed.
function Add-BgmEnvValues {
  param([Parameter(Mandatory)][System.Collections.IDictionary]$Values, [string]$Comment = 'Added by Setup.bat')
  $existing = Read-BgmEnvFile
  $missing = @($Values.Keys | Where-Object { -not $existing.Contains($_) })
  if ($missing.Count -eq 0) { return @() }
  $text = ''
  if (Test-Path -LiteralPath $script:BgmEnvPath) { $text = [IO.File]::ReadAllText($script:BgmEnvPath) }
  if ($text -and -not $text.EndsWith("`n")) { $text += "`n" }
  $text += "# $Comment`n"
  foreach ($name in $missing) { $text += "$name=$($Values[$name])`n" }
  [IO.File]::WriteAllText($script:BgmEnvPath, $text, (New-Object System.Text.UTF8Encoding($false)))
  return $missing
}

# Replaces the value of one existing name (used only for an explicit choice, such as adding an admin email).
function Set-BgmEnvValue {
  param([string]$Name, [string]$Value)
  $lines = [IO.File]::ReadAllLines($script:BgmEnvPath)
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match "^\s*$([regex]::Escape($Name))\s*=") { $lines[$i] = "$Name=$Value" }
  }
  [IO.File]::WriteAllText($script:BgmEnvPath, ([string]::Join("`n", $lines) + "`n"), (New-Object System.Text.UTF8Encoding($false)))
}

# Who listens on a TCP port: $null, or the process id, name and command line.
function Get-BgmPortOwner {
  param([int]$Port)
  $owner = $null
  try {
    $connection = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop | Select-Object -First 1
    if ($connection) { $owner = [int]$connection.OwningProcess }
  } catch {
    foreach ($line in (& netstat.exe -ano -p TCP 2>$null)) {
      if ($line -match "^\s*TCP\s+\S+:$Port\s+\S+\s+LISTENING\s+(\d+)") { $owner = [int]$Matches[1]; break }
    }
  }
  if (-not $owner) { return $null }
  $name = ''; $commandLine = ''
  try {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId=$owner" -ErrorAction Stop
    if ($process) { $name = $process.Name; $commandLine = [string]$process.CommandLine }
  } catch { }
  return [pscustomobject]@{ Id = $owner; Name = $name; CommandLine = $commandLine }
}

function Test-BgmPathInText {
  param([string]$Text)
  if (-not $Text) { return $false }
  $root = $script:BgmRepoRoot.TrimEnd('\')
  return ($Text.IndexOf($root, [StringComparison]::OrdinalIgnoreCase) -ge 0) -or ($Text.IndexOf($root.Replace('\', '/'), [StringComparison]::OrdinalIgnoreCase) -ge 0)
}

# ----------------------------------------------------------------------------------------------------------
# Shared checks used by every launcher
# ----------------------------------------------------------------------------------------------------------

function Assert-BgmWindows {
  if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) { Stop-BgmWith 'These launchers are for Windows. On macOS and Linux, follow the README commands.' }
  if ([Environment]::OSVersion.Version.Build -lt 17763) {
    Stop-BgmWith 'Windows 10 version 1809 or newer is needed (for tar.exe and ANSI colours).' 'Update Windows, or follow the manual steps in the README.'
  }
}

# Stops the launcher with a clear explanation; the top-level handler shows it and keeps the window open.
function Stop-BgmWith {
  param([Parameter(Mandatory)][string]$Problem, [string]$Fix = '')
  Write-BgmFail $Problem
  if ($Fix) { Write-BgmNote $Fix 'Text' }
  throw $script:BgmStepFailedMessage
}

function Use-BgmNode {
  param([switch]$Quiet)
  $node = Find-BgmNode
  if (-not $node) { return $null }
  $script:BgmNode = $node
  if (-not $Quiet) {
    $where = 'on PATH'
    if ($node.Source -eq 'project') { $where = 'project-local runtime' }
    if ($node.Major -eq $script:BgmRequiredNodeMajor) { Write-BgmOk "Node.js $($node.Version)  $(Format-Bgm "$where" 'Faint')" }
    else { Write-BgmWarn "Node.js $($node.Version) $where; BG Matura is built and tested on Node.js $($script:BgmRequiredNodeMajor)" }
  }
  return $node
}

function Use-BgmPostgres {
  param([switch]$Quiet)
  $postgres = Find-BgmPostgres
  if (-not $postgres) { return $null }
  $script:BgmPostgresBin = $postgres.Dir
  if (-not $Quiet) { Write-BgmOk "PostgreSQL $($postgres.Version) server tools  $(Format-Bgm "$($postgres.Source)" 'Faint')" }
  return $postgres
}

function Test-BgmDatabaseRunning { return [bool](Get-BgmPortOwner -Port 55432) }

function Test-BgmAscii { param([string]$Text) return ($Text -match '^[\x20-\x7E]*$') }

# The repository root as an ASCII path, for programs that open files with the ANSI code page (PostgreSQL's
# initdb, pg_ctl and postgres, and tar.exe): a folder name in Cyrillic (or other characters outside it) makes
# them fail. The same folder is then reached
# through an ASCII path: its 8.3 short name, or, where short names are turned off, a directory junction under
# %LOCALAPPDATA%\BGMatura\paths (no administrator rights needed; it only points at this folder).
function Get-BgmAsciiRoot {
  $root = $script:BgmRepoRoot.TrimEnd('\')
  if (Test-BgmAscii $root) { return [pscustomobject]@{ Path = $root; Kind = 'direct' } }
  $short = [BgmNative]::ShortPath($root)
  if ($short -and (Test-BgmAscii $short)) { return [pscustomobject]@{ Path = $short.TrimEnd('\'); Kind = 'short' } }
  $hash = (Get-FileHash -InputStream ([IO.MemoryStream]::new([Text.Encoding]::UTF8.GetBytes($root.ToLowerInvariant()))) -Algorithm SHA256).Hash.Substring(0, 12).ToLowerInvariant()
  $linkRoot = Join-Path $env:LOCALAPPDATA 'BGMatura\paths'
  $link = Join-Path $linkRoot $hash
  if (-not (Test-BgmAscii $link)) {
    Stop-BgmWith 'PostgreSQL cannot use this folder: its path has characters outside the Windows code page, and no ASCII path to it could be made.' 'Move the repository to a folder with a Latin name (for example C:\Projects\BGMatura).'
  }
  if (-not (Test-Path -LiteralPath $link)) {
    New-Item -ItemType Directory -Force -Path $linkRoot | Out-Null
    New-Item -ItemType Junction -Path $link -Target $root | Out-Null
    Write-BgmInfo "PostgreSQL reaches this folder through $link (the folder name is not ASCII)"
  }
  return [pscustomobject]@{ Path = $link; Kind = 'junction' }
}

# The same file or folder inside the repository, reached through the ASCII root above.
function ConvertTo-BgmAsciiPath {
  param([Parameter(Mandatory)][string]$Path)
  $root = $script:BgmRepoRoot.TrimEnd('\')
  if (-not $Path.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) { return $Path }
  return (Get-BgmAsciiRoot).Path + $Path.Substring($root.Length)
}

# Runs scripts/local-database.ts through the ASCII root above, so every path it gives PostgreSQL is ASCII.
function Invoke-BgmLocalDatabase {
  param([Parameter(Mandatory)][string]$Command, [Parameter(Mandatory)][string]$Label, [string]$DoneLabel = '', [switch]$AllowFailure)
  $root = Get-BgmAsciiRoot
  $arguments = @()
  # Node otherwise resolves the junction back to the real (non-ASCII) folder for import.meta.url.
  if ($root.Kind -eq 'junction') { $arguments += @('--preserve-symlinks', '--preserve-symlinks-main') }
  $arguments += @((Join-Path $root.Path 'scripts\local-database.ts'), $Command, 'development')
  return Invoke-BgmNode -Label $Label -Arguments $arguments -DoneLabel $DoneLabel -AllowFailure:$AllowFailure
}

# Starts the project-local development cluster when it is not running. Returns $true when this call started it.
function Start-BgmDatabase {
  if (Test-BgmDatabaseRunning) {
    $owner = Get-BgmPortOwner -Port 55432
    $databaseRoot = (Get-BgmAsciiRoot).Path
    $commandLine = ([string]$owner.CommandLine).Replace('/', '\')
    $ours = (Test-BgmPathInText $commandLine) -or ($commandLine.IndexOf($databaseRoot, [StringComparison]::OrdinalIgnoreCase) -ge 0)
    if ($owner.CommandLine -and -not $ours) {
      Write-BgmWarn "Port 55432 is used by another PostgreSQL ($($owner.Name), pid $($owner.Id)), probably another BG Matura copy"
      Write-BgmNote 'BG Matura copies share the local database port. Stop the other copy (its Start.bat, or npm run db:stop in it) and run this again.' 'Text'
      throw $script:BgmStepFailedMessage
    }
    Write-BgmOk "Local database already running  $(Format-Bgm '127.0.0.1:55432' 'Faint')"
    return $false
  }
  [void](Invoke-BgmLocalDatabase -Command 'start' -Label 'Starting the local database' -DoneLabel "Local database started  $(Format-Bgm '127.0.0.1:55432' 'Faint')")
  return $true
}

function Stop-BgmDatabase {
  [void](Invoke-BgmLocalDatabase -Command 'stop' -Label 'Stopping the local database' -DoneLabel 'Local database stopped (its data is kept)' -AllowFailure)
}

# The database the site uses, from DATABASE_URL in .env.local: 'local' (this computer) or 'shared' (for example the
# team's Neon development database). Only the host is returned; connection URLs hold passwords.
function Get-BgmDatabaseTarget {
  $environment = Read-BgmEnvFile
  $url = ''
  if ($environment.Contains('DATABASE_URL')) { $url = [string]$environment['DATABASE_URL'] }
  $hostName = ''
  if ($url -match '^postgres(ql)?://[^@/]*@(\[[^\]]+\]|[^:/?]+)') { $hostName = $Matches[2] }
  $kind = 'shared'
  if (-not $hostName -or @('127.0.0.1', 'localhost', '[::1]') -contains $hostName) { $kind = 'local' }
  return [pscustomobject]@{ Kind = $kind; Host = $hostName }
}

# The project-local development database's URL, from the file db:start writes.
function Get-BgmLocalDatabaseUrl {
  $file = Join-Path $script:BgmLocalDir 'postgres\development\connection.env'
  if (-not (Test-Path -LiteralPath $file)) { return $null }
  $line = [IO.File]::ReadAllLines($file) | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
  if (-not $line) { return $null }
  return $line.Substring('DATABASE_URL='.Length)
}

# Applies committed migrations that a database does not have yet. Never resets or rewrites data.
#   -Local   the project-local database, whatever .env.local points the site at (both URLs are overridden, so a
#            shared DIRECT_URL in .env.local cannot redirect it).
#   default  the database the site uses. A shared database only receives migrations through npm run db:deploy,
#            which refuses migrations that are not merged into main; a refusal is shown, not fatal.
function Update-BgmMigrations {
  param([switch]$Local)
  $environment = @{}
  $name = 'the database'
  $shared = $false
  if ($Local) {
    $url = Get-BgmLocalDatabaseUrl
    if (-not $url) { Stop-BgmWith 'The local database has not been created yet.' 'Run Setup.bat first.' }
    $environment = @{ DATABASE_URL = $url; DIRECT_URL = $url }
    $name = 'the local database'
  } else {
    $target = Get-BgmDatabaseTarget
    $shared = $target.Kind -eq 'shared'
    if ($shared) { $name = "the shared database ($($target.Host))" } else { $name = 'the local database' }
  }

  $status = Invoke-BgmPrisma -Label "Checking migrations of $name" -Arguments @('migrate', 'status') -AllowFailure -Silent -Environment $environment
  $text = [string]::Join("`n", $status.Output)
  $count = @(Get-ChildItem -LiteralPath (Join-Path $script:BgmRepoRoot 'prisma\migrations') -Directory).Count
  if ($status.ExitCode -eq 0 -and $text -match 'up to date') {
    $label = 'Local database schema up to date'
    if ($shared) { $label = 'Shared database schema up to date' }
    Write-BgmOk "$label  $(Format-Bgm "$count migrations" 'Faint')" (Format-BgmSeconds $status.Seconds)
    return
  }
  if ($text -match 'not found locally|have not been found locally') {
    Write-BgmWarn "$name has migrations this checkout does not have: pull main (git pull) before working on it"
    return
  }
  if ($text -match 'failed|drift|modified after') {
    Write-BgmFail "$name has a failed or changed migration"
    Write-BgmCommandOutput -Lines $status.Output
    if ($shared) { Write-BgmNote 'Do not try to repair the shared database from here. Tell the project owner; it is fixed with a new migration, never a reset.' 'Text' }
    else { Write-BgmNote 'This needs a decision: fix the migration, or reset the LOCAL database with npm run db:reset (it deletes local data). The launchers never reset data on their own.' 'Text' }
    throw $script:BgmStepFailedMessage
  }
  if ($text -notmatch 'not yet been applied') {
    Write-BgmFail "Could not read the migration state of $name"
    Write-BgmCommandOutput -Lines $status.Output
    throw $script:BgmStepFailedMessage
  }
  if ($Local) {
    [void](Invoke-BgmPrisma -Label 'Applying new migrations to the local database' -Arguments @('migrate', 'deploy') -DoneLabel 'New migrations applied to the local database' -Environment $environment)
    return
  }
  $result = Invoke-BgmNode -Label "Applying new migrations to $name" -Arguments @('scripts/database-migrate.ts', 'deploy') -DoneLabel "New migrations applied to $name" -AllowFailure
  if ($result.ExitCode -ne 0) {
    $reason = $result.Output | Where-Object { $_ -match '^Not deploying' } | Select-Object -First 1
    if ($reason) {
      Write-BgmWarn 'The shared database is missing migrations that this checkout has'
      Write-BgmNote "$reason Pages that need them may fail until the migrations are merged and deployed." 'Text'
      return
    }
    Write-BgmFail "Applying migrations to $name failed"
    Write-BgmCommandOutput -Lines $result.Output
    throw $script:BgmStepFailedMessage
  }
}

function Get-BgmContentCounts {
  $result = Invoke-BgmNode -Label 'Counting content' -Arguments @('scripts/content-counts.ts') -Silent -AllowFailure
  if ($result.ExitCode -ne 0) { return $null }
  $json = $result.Output | Where-Object { $_ -match '^\{' } | Select-Object -Last 1
  if (-not $json) { return $null }
  return ($json | ConvertFrom-Json).tables
}

# Runs a launcher body with consistent handling of failures, Ctrl+C, and the final pause.
function Invoke-BgmLauncher {
  param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][scriptblock]$Body, [switch]$NoPause, [switch]$AssumeDefaults)
  $exitCode = 0
  try {
    Initialize-Bgm -Launcher $Name -AssumeDefaults:$AssumeDefaults
    & $Body
  } catch {
    $message = [string]$_.Exception.Message
    if ($message -eq $script:BgmInterruptedMessage) {
      Write-BgmRaw ''
      Write-BgmLine -Icon (Get-BgmSymbol Warn) -IconColor Warning -Text 'Stopped with Ctrl+C. Nothing was left half-done; run it again to continue.' -TextColor Warning
      $exitCode = 130
    } else {
      if ($message -ne $script:BgmStepFailedMessage) {
        Write-BgmFail 'Something unexpected went wrong'
        Write-BgmNote "$message" 'Text'
        Write-BgmNote ("at " + ($_.InvocationInfo.PositionMessage -split "`n")[0]) 'Faint'
        Write-BgmLog ($_ | Out-String)
      }
      if ($script:BgmCurrentStage) { Complete-BgmStage -Status 'fail' }
      Write-BgmRaw ''
      Write-BgmNote "Details are in the log: $script:BgmLogPath" 'Muted' 3
      $exitCode = 1
    }
  } finally {
    Complete-Bgm
  }
  if ($exitCode -eq 0 -and -not $NoPause) { Wait-BgmClose }
  return $exitCode
}
