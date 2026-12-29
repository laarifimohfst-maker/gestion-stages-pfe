param([string]$Path = (Join-Path $PSScriptRoot '..\.env'))
$ErrorActionPreference = 'Stop'
foreach ($line in Get-Content -LiteralPath $Path -Encoding UTF8) {
    $entry = $line.Trim()
    if (!$entry -or $entry.StartsWith('#')) { continue }
    if ($entry -notmatch '^([A-Za-z_][A-Za-z0-9_]*)=(.*)$') { throw 'Ligne .env invalide' }
    $variableName = $Matches[1]
    $variableValue = $Matches[2].Trim()
    if ($variableValue.Length -ge 2 -and (($variableValue.StartsWith('"') -and $variableValue.EndsWith('"')) -or ($variableValue.StartsWith("'") -and $variableValue.EndsWith("'")))) {
        $variableValue = $variableValue.Substring(1, $variableValue.Length - 2)
    }
    [Environment]::SetEnvironmentVariable($variableName, $variableValue, 'Process')
}
