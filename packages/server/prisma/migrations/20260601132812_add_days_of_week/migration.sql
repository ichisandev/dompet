-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_recurring_transactions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "account_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "type" TEXT NOT NULL,
    "payment_type" TEXT NOT NULL DEFAULT 'CASH',
    "note" TEXT NOT NULL DEFAULT '',
    "payee" TEXT NOT NULL DEFAULT '',
    "frequency" TEXT NOT NULL DEFAULT 'monthly',
    "day_of_month" INTEGER NOT NULL DEFAULT 1,
    "day_of_week" INTEGER NOT NULL DEFAULT 1,
    "days_of_week" TEXT NOT NULL DEFAULT '',
    "next_due" DATETIME NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "recurring_transactions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "recurring_transactions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_recurring_transactions" ("account_id", "amount", "category_id", "created_at", "day_of_month", "day_of_week", "enabled", "frequency", "id", "next_due", "note", "payee", "payment_type", "type", "updated_at") SELECT "account_id", "amount", "category_id", "created_at", "day_of_month", "day_of_week", "enabled", "frequency", "id", "next_due", "note", "payee", "payment_type", "type", "updated_at" FROM "recurring_transactions";
DROP TABLE "recurring_transactions";
ALTER TABLE "new_recurring_transactions" RENAME TO "recurring_transactions";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
