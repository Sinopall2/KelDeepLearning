-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Ticket" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kode" TEXT NOT NULL,
    "teks" TEXT NOT NULL,
    "moda" TEXT,
    "pelaporNama" TEXT,
    "pelaporKontak" TEXT,
    "sumber" TEXT NOT NULL DEFAULT 'PETUGAS',
    "trackingToken" TEXT,
    "status" TEXT NOT NULL DEFAULT 'BARU',
    "kategoriAi" TEXT,
    "prioritasAi" TEXT,
    "confidenceKategori" REAL,
    "confidencePrioritas" REAL,
    "kategoriFinal" TEXT,
    "prioritasFinal" TEXT,
    "modelVersion" TEXT,
    "isReviewed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "startedAt" DATETIME,
    "resolvedAt" DATETIME,
    "rejectedAt" DATETIME,
    "createdById" TEXT,
    "updatedById" TEXT,
    CONSTRAINT "Ticket_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Ticket_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Ticket" ("confidenceKategori", "confidencePrioritas", "createdAt", "createdById", "id", "isReviewed", "kategoriAi", "kategoriFinal", "kode", "moda", "modelVersion", "pelaporNama", "prioritasAi", "prioritasFinal", "rejectedAt", "resolvedAt", "startedAt", "status", "teks", "updatedAt", "updatedById") SELECT "confidenceKategori", "confidencePrioritas", "createdAt", "createdById", "id", "isReviewed", "kategoriAi", "kategoriFinal", "kode", "moda", "modelVersion", "pelaporNama", "prioritasAi", "prioritasFinal", "rejectedAt", "resolvedAt", "startedAt", "status", "teks", "updatedAt", "updatedById" FROM "Ticket";
DROP TABLE "Ticket";
ALTER TABLE "new_Ticket" RENAME TO "Ticket";
CREATE UNIQUE INDEX "Ticket_kode_key" ON "Ticket"("kode");
CREATE UNIQUE INDEX "Ticket_trackingToken_key" ON "Ticket"("trackingToken");
CREATE INDEX "Ticket_status_idx" ON "Ticket"("status");
CREATE INDEX "Ticket_kategoriFinal_idx" ON "Ticket"("kategoriFinal");
CREATE INDEX "Ticket_prioritasFinal_idx" ON "Ticket"("prioritasFinal");
CREATE INDEX "Ticket_moda_idx" ON "Ticket"("moda");
CREATE INDEX "Ticket_createdAt_idx" ON "Ticket"("createdAt");
CREATE INDEX "Ticket_isReviewed_idx" ON "Ticket"("isReviewed");
CREATE INDEX "Ticket_status_isReviewed_idx" ON "Ticket"("status", "isReviewed");
CREATE INDEX "Ticket_kategoriFinal_createdAt_idx" ON "Ticket"("kategoriFinal", "createdAt");
CREATE INDEX "Ticket_prioritasFinal_createdAt_idx" ON "Ticket"("prioritasFinal", "createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
