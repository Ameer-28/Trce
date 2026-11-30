#!/bin/bash
# ==============================================================================
# Trce — Database Backup Script (pg_dump)
# ==============================================================================
# Skrip pencadangan mandiri untuk database Postgres Supabase sebelum sesi demo.
# Penggunaan:
#   export DB_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres"
#   ./scripts/backup-db.sh
# ==============================================================================

set -euo pipefail

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="backups"
BACKUP_FILE="${BACKUP_DIR}/trce_backup_${TIMESTAMP}.sql"

mkdir -p "${BACKUP_DIR}"

if [ -z "${DB_URL:-}" ]; then
  echo "Error: Variabel DB_URL belum disetel."
  echo "Contoh: export DB_URL=\"postgresql://postgres:[PASSWORD]@db.<your-project-ref>.supabase.co:5432/postgres\""
  exit 1
fi

echo "Memulai pencadangan database Trce ke ${BACKUP_FILE}..."

pg_dump "${DB_URL}" \
  --format=plain \
  --no-owner \
  --no-privileges \
  --schema=public \
  --file="${BACKUP_FILE}"

echo "Pencadangan selesai! File tersimpan di: ${BACKUP_FILE}"
echo "Untuk pemulihan cepat (restore) sebelum demo:"
echo "  psql \"\${DB_URL}\" < \"${BACKUP_FILE}\""
