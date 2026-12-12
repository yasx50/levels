ALTER TABLE "MessageAttachment"
  ALTER COLUMN "messageId" DROP NOT NULL,
  ADD COLUMN "conversationId" TEXT,
  ADD COLUMN "uploadedById" TEXT,
  ADD COLUMN "publicId" TEXT,
  ADD COLUMN "fileName" TEXT,
  ADD COLUMN "fileSize" INTEGER,
  ADD COLUMN "cleanupToken" TEXT,
  ADD COLUMN "cleanupStartedAt" TIMESTAMP(3),
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX "MessageAttachment_publicId_key"
  ON "MessageAttachment"("publicId");

CREATE INDEX "MessageAttachment_uploadedById_conversationId_messageId_idx"
  ON "MessageAttachment"("uploadedById", "conversationId", "messageId");

ALTER TABLE "MessageAttachment"
  ADD CONSTRAINT "MessageAttachment_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MessageAttachment"
  ADD CONSTRAINT "MessageAttachment_uploadedById_fkey"
  FOREIGN KEY ("uploadedById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
