param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile,
    [string]$ContainerName = "eoffice-dotnet-postgres",
    [string]$DbName = "eoffice",
    [string]$DbUser = "postgres"
)

if (-not (Test-Path $BackupFile)) {
    Write-Error "Backup file not found: $BackupFile"
    exit 1
}

Write-Host "Restoring '$BackupFile' into database '$DbName' on container '$ContainerName'..."
if ($BackupFile.EndsWith(".gz")) {
    cmd /c "gzip -dc `"$BackupFile`" | docker exec -i $ContainerName psql -U $DbUser -d $DbName"
} else {
    Get-Content -Raw -Encoding UTF8 $BackupFile | docker exec -i $ContainerName psql -U $DbUser -d $DbName
}

if ($LASTEXITCODE -eq 0) {
    Write-Host "Restore completed successfully."
} else {
    Write-Error "Restore failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}
