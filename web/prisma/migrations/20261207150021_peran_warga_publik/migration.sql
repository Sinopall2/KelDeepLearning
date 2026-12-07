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
    "sumber" TEXT NOT NULL DEFAULT 'ADMIN',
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
CREATE INDEX "Ticket_sumber_idx" ON "Ticket"("sumber");
CREATE INDEX "Ticket_sumber_createdAt_idx" ON "Ticket"("sumber", "createdAt");
CREATE INDEX "Ticket_kategoriFinal_idx" ON "Ticket"("kategoriFinal");
CREATE INDEX "Ticket_prioritasFinal_idx" ON "Ticket"("prioritasFinal");
CREATE INDEX "Ticket_moda_idx" ON "Ticket"("moda");
CREATE INDEX "Ticket_createdAt_idx" ON "Ticket"("createdAt");
CREATE INDEX "Ticket_isReviewed_idx" ON "Ticket"("isReviewed");
CREATE INDEX "Ticket_status_isReviewed_idx" ON "Ticket"("status", "isReviewed");
CREATE INDEX "Ticket_kategoriFinal_createdAt_idx" ON "Ticket"("kategoriFinal", "createdAt");
CREATE INDEX "Ticket_prioritasFinal_createdAt_idx" ON "Ticket"("prioritasFinal", "createdAt");
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "peran" TEXT NOT NULL DEFAULT 'admin',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_User" ("createdAt", "email", "id", "isActive", "nama", "passwordHash", "peran", "updatedAt") SELECT "createdAt", "email", "id", "isActive", "nama", "passwordHash", CASE WHEN "peran" = 'petugas' THEN 'admin' ELSE "peran" END, "updatedAt" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_peran_isActive_idx" ON "User"("peran", "isActive");
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
