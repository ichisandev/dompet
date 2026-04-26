/*
  Warnings:

  - You are about to drop the column `category_id` on the `budgets` table. All the data in the column will be lost.
  - Added the required column `name` to the `budgets` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "budget_categories" (
    "budget_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,

    PRIMARY KEY ("budget_id", "category_id"),
    CONSTRAINT "budget_categories_budget_id_fkey" FOREIGN KEY ("budget_id") REFERENCES "budgets" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "budget_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_budgets" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "threshold" INTEGER NOT NULL DEFAULT 80,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_budgets" ("amount", "created_at", "id", "threshold") SELECT "amount", "created_at", "id", "threshold" FROM "budgets";
DROP TABLE "budgets";
ALTER TABLE "new_budgets" RENAME TO "budgets";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
