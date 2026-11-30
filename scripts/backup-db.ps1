# ==============================================================================
# Trce — Database Backup Script for Windows (PowerShell)
# ==============================================================================
# Penggunaan:
#   $env:DB_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres"
#   .\scripts\backup-db.ps1
# ==============================================================================

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupDir = "backups"
$backupFile = "$backupDir\trce_backup_$timestamp.sql"

if (-not (Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir | Out-Null
}

if (-not $env:DB_URL) {
    Write-Host "Error: Environment variable DB_URL belum disetel." -ForegroundColor Red
    Write-Host "Contoh: `$env:DB_URL='postgresql://postgres:[PASSWORD]@db.<your-project-ref>.supabase.co:5432/postgres'" -ForegroundColor Yellow
    exit 1
}

Write-Host "Memulai pencadangan database Trce ke $backupFile..." -ForegroundColor Cyan

pg_dump $env:DB_URL --format=plain --no-owner --no-privileges --schema=public --file=$backupFile

if ($LASTEXITCODE -eq 0) {
    Write-Host "Pencadangan sukses! File tersimpan di: $backupFile" -ForegroundColor Green
    Write-Host "Untuk memulihkan data: psql `$env:DB_URL < $backupFile" -ForegroundColor Cyan
} else {
    Write-Host "Pencadangan gagal dengan kode keluar $LASTEXITCODE." -ForegroundColor Red
}
