-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "requesterUserId" INTEGER;

-- CreateIndex
CREATE INDEX "Ticket_requesterUserId_idx" ON "Ticket"("requesterUserId");

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_requesterUserId_fkey" FOREIGN KEY ("requesterUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
