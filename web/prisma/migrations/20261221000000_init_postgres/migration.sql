-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "peran" TEXT NOT NULL DEFAULT 'admin',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ticket" (
    "id" TEXT NOT NULL,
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
    "confidenceKategori" DOUBLE PRECISION,
    "confidencePrioritas" DOUBLE PRECISION,
    "kategoriFinal" TEXT,
    "prioritasFinal" TEXT,
    "modelVersion" TEXT,
    "isReviewed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "startedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "updatedById" TEXT,

    CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TicketEvent" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "actorId" TEXT,
    "tipe" TEXT NOT NULL,
    "nilaiLama" TEXT,
    "nilaiBaru" TEXT,
    "catatan" TEXT,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TicketEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PredictionLog" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT,
    "inputTeks" TEXT NOT NULL,
    "outputJson" TEXT,
    "kategoriLabel" TEXT,
    "kategoriConfidence" DOUBLE PRECISION,
    "prioritasLabel" TEXT,
    "prioritasConfidence" DOUBLE PRECISION,
    "probabilitasKategori" TEXT,
    "probabilitasPrioritas" TEXT,
    "modelVersion" TEXT,
    "latencyMs" DOUBLE PRECISION,
    "isMock" BOOLEAN NOT NULL DEFAULT false,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PredictionLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Correction" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "actorId" TEXT,
    "field" TEXT NOT NULL,
    "nilaiAi" TEXT,
    "nilaiFinal" TEXT NOT NULL,
    "alasan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Correction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Setting" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "deskripsi" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_peran_isActive_idx" ON "User"("peran", "isActive");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_kode_key" ON "Ticket"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_trackingToken_key" ON "Ticket"("trackingToken");

-- CreateIndex
CREATE INDEX "Ticket_status_idx" ON "Ticket"("status");

-- CreateIndex
CREATE INDEX "Ticket_sumber_idx" ON "Ticket"("sumber");

-- CreateIndex
CREATE INDEX "Ticket_sumber_createdAt_idx" ON "Ticket"("sumber", "createdAt");

-- CreateIndex
CREATE INDEX "Ticket_kategoriFinal_idx" ON "Ticket"("kategoriFinal");

-- CreateIndex
CREATE INDEX "Ticket_prioritasFinal_idx" ON "Ticket"("prioritasFinal");

-- CreateIndex
CREATE INDEX "Ticket_moda_idx" ON "Ticket"("moda");

-- CreateIndex
CREATE INDEX "Ticket_createdAt_idx" ON "Ticket"("createdAt");

-- CreateIndex
CREATE INDEX "Ticket_isReviewed_idx" ON "Ticket"("isReviewed");

-- CreateIndex
CREATE INDEX "Ticket_status_isReviewed_idx" ON "Ticket"("status", "isReviewed");

-- CreateIndex
CREATE INDEX "Ticket_kategoriFinal_createdAt_idx" ON "Ticket"("kategoriFinal", "createdAt");

-- CreateIndex
CREATE INDEX "Ticket_prioritasFinal_createdAt_idx" ON "Ticket"("prioritasFinal", "createdAt");

-- CreateIndex
CREATE INDEX "TicketEvent_ticketId_createdAt_idx" ON "TicketEvent"("ticketId", "createdAt");

-- CreateIndex
CREATE INDEX "TicketEvent_actorId_idx" ON "TicketEvent"("actorId");

-- CreateIndex
CREATE INDEX "TicketEvent_tipe_idx" ON "TicketEvent"("tipe");

-- CreateIndex
CREATE INDEX "PredictionLog_ticketId_createdAt_idx" ON "PredictionLog"("ticketId", "createdAt");

-- CreateIndex
CREATE INDEX "PredictionLog_createdAt_idx" ON "PredictionLog"("createdAt");

-- CreateIndex
CREATE INDEX "PredictionLog_isMock_idx" ON "PredictionLog"("isMock");

-- CreateIndex
CREATE INDEX "PredictionLog_modelVersion_idx" ON "PredictionLog"("modelVersion");

-- CreateIndex
CREATE INDEX "Correction_ticketId_createdAt_idx" ON "Correction"("ticketId", "createdAt");

-- CreateIndex
CREATE INDEX "Correction_field_idx" ON "Correction"("field");

-- CreateIndex
CREATE INDEX "Correction_actorId_idx" ON "Correction"("actorId");

-- CreateIndex
CREATE UNIQUE INDEX "Setting_key_key" ON "Setting"("key");

-- CreateIndex
CREATE INDEX "Setting_updatedById_idx" ON "Setting"("updatedById");

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketEvent" ADD CONSTRAINT "TicketEvent_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketEvent" ADD CONSTRAINT "TicketEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PredictionLog" ADD CONSTRAINT "PredictionLog_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Correction" ADD CONSTRAINT "Correction_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Correction" ADD CONSTRAINT "Correction_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Setting" ADD CONSTRAINT "Setting_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

