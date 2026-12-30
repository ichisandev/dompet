-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_transactions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "account_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "type" TEXT NOT NULL,
    "payment_type" TEXT NOT NULL DEFAULT 'CASH',
    "note" TEXT NOT NULL DEFAULT '',
    "date" DATETIME NOT NULL,
    "transfer" BOOLEAN NOT NULL DEFAULT false,
    "paired_transaction_id" TEXT,
    "payee" TEXT NOT NULL DEFAULT '',
    "warranty_in_months" INTEGER NOT NULL DEFAULT 0,
    "receipt_path" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "deleted_at" DATETIME,
    CONSTRAINT "transactions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "transactions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "transactions_paired_transaction_id_fkey" FOREIGN KEY ("paired_transaction_id") REFERENCES "transactions" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_transactions" ("account_id", "amount", "category_id", "created_at", "date", "deleted_at", "id", "note", "payee", "payment_type", "receipt_path", "transfer", "type", "updated_at", "warranty_in_months") SELECT "account_id", "amount", "category_id", "created_at", "date", "deleted_at", "id", "note", "payee", "payment_type", "receipt_path", "transfer", "type", "updated_at", "warranty_in_months" FROM "transactions";
DROP TABLE "transactions";
ALTER TABLE "new_transactions" RENAME TO "transactions";
CREATE INDEX "transactions_account_id_deleted_at_idx" ON "transactions"("account_id", "deleted_at");
CREATE INDEX "transactions_account_id_date_deleted_at_idx" ON "transactions"("account_id", "date", "deleted_at");
CREATE INDEX "transactions_category_id_date_deleted_at_idx" ON "transactions"("category_id", "date", "deleted_at");
CREATE INDEX "transactions_date_deleted_at_idx" ON "transactions"("date", "deleted_at");
CREATE INDEX "transactions_category_id_type_date_idx" ON "transactions"("category_id", "type", "date");
CREATE INDEX "transactions_payee_idx" ON "transactions"("payee");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
