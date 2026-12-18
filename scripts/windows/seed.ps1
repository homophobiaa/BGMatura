# BG Matura · Seed.bat
#
# Adds study content to the project-local development database with the project's own seeds
# (prisma/starter-content via scripts/seed-starter.ts, and prisma/demo-content.ts via scripts/seed-demo.ts).
# Both only ever add what is missing, matched by slug: existing records are never changed or deleted, and the
# database is never reset. A table of counts before and after shows exactly what was added.
#
# Switches: -Content starter|starter-draft|demo|demo-published picks without the menu. -NoPause closes at once.

param([ValidateSet('', 'starter', 'starter-draft', 'demo', 'demo-published')][string]$Content = '', [switch]$NoPause)

. (Join-Path $PSScriptRoot 'common.ps1')

$script:StartedDatabase = $false
$script:TotalStages = 3

$script:Datasets = @(
  [pscustomobject]@{ Key = 'starter'; Label = 'Starter content, published'; Hint = 'recommended: 17 authors, 28 works, 11 lessons, 98 questions, 2 mock exams'; Script = 'scripts/seed-starter.ts'; Arguments = @(); Prefix = 'Starter content:' },
  [pscustomobject]@{ Key = 'starter-draft'; Label = 'Starter content, as drafts'; Hint = 'for editors: visible in /admin only, questions unreviewed'; Script = 'scripts/seed-starter.ts'; Arguments = @('--draft'); Prefix = 'Starter content:' },
  [pscustomobject]@{ Key = 'demo'; Label = 'Demo records, as drafts'; Hint = 'a few [ДЕМО] records for trying the editors'; Script = 'scripts/seed-demo.ts'; Arguments = @(); Prefix = 'Demo content:' },
  [pscustomobject]@{ Key = 'demo-published'; Label = 'Demo records, published'; Hint = 'the [ДЕМО] records on the public pages too'; Script = 'scripts/seed-demo.ts'; Arguments = @('--publish'); Prefix = 'Demo content:' })

function Write-CountTable {
  param($Before, $After)
  $labels = @{ Author = 'Authors'; Work = 'Works'; Topic = 'Topics'; Lesson = 'Lessons'; Question = 'Questions'; Exam = 'Mock exams' }
  $lines = @((Format-Bgm ('{0,-12} {1,8} {2,8} {3,8} {4,10}' -f 'Content', 'Before', 'After', 'Added', 'Published') 'Muted'))
  $totalAdded = 0
  foreach ($row in $After) {
    $previous = ($Before | Where-Object { $_.table -eq $row.table }).total
    $added = $row.total - $previous
    $totalAdded += $added
    $addedText = Format-Bgm ('{0,8}' -f '0') 'Faint'
    if ($added -gt 0) { $addedText = Format-Bgm ('{0,8}' -f ('+' + $added)) 'Success' }
    $lines += ('{0,-12} {1,8} {2,8} ' -f $labels[$row.table], $previous, $row.total) + $addedText + (Format-Bgm (' {0,10}' -f $row.published) 'Muted')
  }
  Write-BgmPanel -Title 'Study content in the local database' -Lines $lines
  return $totalAdded
}

$exitCode = Invoke-BgmLauncher -Name 'seed' -NoPause -Body {
  Write-BgmHeader -Title 'Seed' -Subtitle 'Adds study content to your local database. Existing records are never changed or deleted.'

  Start-BgmStage 1 $script:TotalStages 'Checks'
  Assert-BgmWindows
  if (-not (Use-BgmNode)) { Stop-BgmWith 'Node.js was not found.' 'Run Setup.bat first.' }
  if (-not (Use-BgmPostgres)) { Stop-BgmWith 'The PostgreSQL 18 server tools were not found.' 'Run Setup.bat first.' }
  if (-not (Test-Path -LiteralPath (Join-Path $script:BgmLocalDir 'postgres\development\credentials.json'))) { Stop-BgmWith 'The local database has not been created yet.' 'Run Setup.bat first.' }
  if (-not (Test-Path -LiteralPath (Join-Path $script:BgmRepoRoot 'node_modules\.package-lock.json'))) { Stop-BgmWith 'Dependencies are not installed.' 'Run Setup.bat first.' }
  $script:StartedDatabase = Start-BgmDatabase
  try {
  # Seeds only ever write to the local database, so only its migrations matter here.
  Update-BgmMigrations -Local
  if ((Get-BgmDatabaseTarget).Kind -eq 'shared') {
    Write-BgmWarn 'Your site uses the shared database; this adds content to your local database only'
    Write-BgmNote 'Seeds never write to the shared database. To see the result, switch with npm run db:use -- local.'
  }
  $before = Get-BgmContentCounts
  if (-not $before) { Stop-BgmWith 'Could not read the local database.' "See the log: $script:BgmLogPath" }
  $summary = @($before | ForEach-Object { "$($_.total) $($_.table.ToLowerInvariant())s" })
  Write-BgmOk "Current content  $(Format-Bgm ([string]::Join(', ', $summary)) 'Faint')"

  Start-BgmStage 2 $script:TotalStages 'Seed'
  if ($Content) {
    $dataset = $script:Datasets | Where-Object { $_.Key -eq $Content } | Select-Object -First 1
    Write-BgmInfo "Content: $($dataset.Label)"
  } else {
    $index = Read-BgmChoice -Question 'What should be added?' -Default 0 -Options $script:Datasets
    $dataset = $script:Datasets[$index]
  }
  Write-BgmNote 'Records are matched by their slug. Anything already there, published or draft, is kept exactly as it is.'
  $result = Invoke-BgmNode -Label "Adding: $($dataset.Label)" -Arguments (@($dataset.Script) + $dataset.Arguments) -DoneLabel "$($dataset.Label): done"
  $line = $result.Output | Where-Object { $_.StartsWith($dataset.Prefix) } | Select-Object -First 1
  if ($line) {
    if ($line -match '(\d+) created, (\d+) already present') {
      Write-BgmOk ("{0} created  {1}" -f $Matches[1], (Format-Bgm "$($Matches[2]) already present and left unchanged" 'Faint'))
      Set-BgmStageNote ("{0} created, {1} skipped" -f $Matches[1], $Matches[2])
    }
  }
  foreach ($note in ($result.Output | Where-Object { $_ -match '^Note:' })) { $text = $note -replace '^Note:\s*', ''; Write-BgmNote ($text.Substring(0, 1).ToUpperInvariant() + $text.Substring(1)) 'Warning' }

  Start-BgmStage 3 $script:TotalStages 'Result'
  $after = Get-BgmContentCounts
  $added = Write-CountTable -Before $before -After $after
  if ($added -eq 0) { Write-BgmSkip 'Nothing new: everything in this set was already in the database' }
  else { Write-BgmOk "$added records added" }
  } finally {
    # Leave the database as Seed found it.
    if ($script:StartedDatabase) { Stop-BgmDatabase }
  }
  Write-BgmStageSummary -Title "Seed finished in $(Format-BgmSeconds $script:BgmClock.Elapsed.TotalSeconds)"
}

if (-not $NoPause) {
  if ($exitCode -eq 0) { Wait-BgmClose }
}
exit $exitCode
