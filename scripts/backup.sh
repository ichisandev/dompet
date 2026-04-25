#!/bin/bash
# Dompet PostgreSQL backup script
# Dumps the database and keeps the last 7 days

BACKUP_DIR="$HOME/backups"
FILENAME="dompet_$(date +%Y%m%d_%H%M%S).sql.gz"

pg_dump -h localhost -p 5433 -U dompet dompet | gzip > "$BACKUP_DIR/$FILENAME"

# Prune backups older than 7 days
find "$BACKUP_DIR" -name "dompet_*.sql.gz" -mtime +7 -delete

echo "Backup saved: $BACKUP_DIR/$FILENAME ($(du -h "$BACKUP_DIR/$FILENAME" | cut -f1))"
