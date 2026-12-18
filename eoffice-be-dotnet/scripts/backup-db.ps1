param(
    [string]$BackupDir = "$PSScriptRoot\..\backups",
    [string]$ContainerName = "eoffice-dotnet-postgres",
    [string]$DbName = "eoffice",
    [string]$DbUser = "postgres"
)

if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $BackupDir "manual_eoffice_$timestamp.sql"

Write-Host "Backing up database '$DbName' from container '$ContainerName' to '$outFile'..."
docker exec $ContainerName pg_dump -U $DbUser -d $DbName --no-owner --no-acl > $outFile

if ($LASTEXITCODE -eq 0) {
    Write-Host "Backup completed successfully: $outFile"
} else {
    Write-Error "Backup failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}
