#!/bin/bash
# Dompet SQLite backup with integrity check
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKUP_DIR="$HOME/backups"
DB_PATH="${1:-$SCRIPT_DIR/../packages/server/prisma/dompet.db}"
FILENAME="dompet_$(date +%Y%m%d_%H%M%S).db"

mkdir -p "$BACKUP_DIR"
sqlite3 "$DB_PATH" ".backup '$BACKUP_DIR/$FILENAME'"
RESULT=$(sqlite3 "$BACKUP_DIR/$FILENAME" "PRAGMA integrity_check" 2>&1)
if [ "$RESULT" = "ok" ]; then
  find "$BACKUP_DIR" -name "dompet_*.db" -mtime +7 -delete
  echo "Backup OK: $BACKUP_DIR/$FILENAME ($(du -h "$BACKUP_DIR/$FILENAME" | cut -f1))"
else
  echo "BACKUP INTEGRITY FAILED: $RESULT"
  rm -f "$BACKUP_DIR/$FILENAME"
  exit 1
fi
