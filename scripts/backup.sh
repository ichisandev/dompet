#!/bin/bash
# Dompet SQLite backup — just copy the db file
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKUP_DIR="$HOME/backups"
DB_PATH="${1:-$SCRIPT_DIR/../packages/server/prisma/dompet.db}"
FILENAME="dompet_$(date +%Y%m%d_%H%M%S).db"

mkdir -p "$BACKUP_DIR"
cp "$DB_PATH" "$BACKUP_DIR/$FILENAME"
find "$BACKUP_DIR" -name "dompet_*.db" -mtime +7 -delete
echo "Backup saved: $BACKUP_DIR/$FILENAME ($(du -h "$BACKUP_DIR/$FILENAME" | cut -f1))"
