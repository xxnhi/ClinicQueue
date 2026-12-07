-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('WAITING', 'CALLED', 'SERVING', 'DONE', 'SKIPPED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('ISSUED', 'CALLED', 'PRESENT', 'FINISHED', 'SKIPPED', 'CANCELLED', 'REISSUED', 'PAUSED', 'RESUMED');

-- CreateTable
CREATE TABLE "Ticket" (
    "id" TEXT NOT NULL,
    "serviceDate" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "status" "TicketStatus" NOT NULL DEFAULT 'WAITING',
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "calledAt" TIMESTAMP(3),
    "deadlineAt" TIMESTAMP(3),
    "servedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "reissuedFromId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TicketEvent" (
    "id" TEXT NOT NULL,
    "serviceDate" TEXT NOT NULL,
    "type" "EventType" NOT NULL,
    "ticketId" TEXT,
    "number" INTEGER,
    "relatedNumber" INTEGER,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TicketEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QueueDay" (
    "serviceDate" TEXT NOT NULL,
    "paused" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "QueueDay_pkey" PRIMARY KEY ("serviceDate")
);

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_reissuedFromId_key" ON "Ticket"("reissuedFromId");

-- CreateIndex
CREATE INDEX "Ticket_serviceDate_status_idx" ON "Ticket"("serviceDate", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_serviceDate_number_key" ON "Ticket"("serviceDate", "number");

-- CreateIndex
CREATE INDEX "TicketEvent_serviceDate_at_idx" ON "TicketEvent"("serviceDate", "at");

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_reissuedFromId_fkey" FOREIGN KEY ("reissuedFromId") REFERENCES "Ticket"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketEvent" ADD CONSTRAINT "TicketEvent_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE SET NULL ON UPDATE CASCADE;
