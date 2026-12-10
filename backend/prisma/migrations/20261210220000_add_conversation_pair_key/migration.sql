ALTER TABLE "Conversation" ADD COLUMN "pairKey" TEXT;

UPDATE "Conversation"
SET "pairKey" = LEAST("userAId" COLLATE "C", "userBId" COLLATE "C")
              || ':' ||
              GREATEST("userAId" COLLATE "C", "userBId" COLLATE "C");

DO $$
DECLARE
  duplicate_group TEXT;
  keeper_id TEXT;
BEGIN
  FOR duplicate_group IN
    SELECT "pairKey"
    FROM "Conversation"
    GROUP BY "pairKey"
    HAVING COUNT(*) > 1
  LOOP
    SELECT "id"
    INTO keeper_id
    FROM "Conversation"
    WHERE "pairKey" = duplicate_group
    ORDER BY "createdAt" ASC, "id" ASC
    LIMIT 1;

    UPDATE "Message"
    SET "conversationId" = keeper_id
    WHERE "conversationId" IN (
      SELECT "id"
      FROM "Conversation"
      WHERE "pairKey" = duplicate_group
        AND "id" <> keeper_id
    );

    DELETE FROM "Conversation"
    WHERE "pairKey" = duplicate_group
      AND "id" <> keeper_id;
  END LOOP;
END $$;

UPDATE "Conversation"
SET "userAId" = LEAST("userAId" COLLATE "C", "userBId" COLLATE "C"),
    "userBId" = GREATEST("userAId" COLLATE "C", "userBId" COLLATE "C");

CREATE UNIQUE INDEX "Conversation_pairKey_key" ON "Conversation"("pairKey");

ALTER TABLE "Conversation" ALTER COLUMN "pairKey" SET NOT NULL;

CREATE INDEX "Message_conversationId_sentAt_id_idx"
ON "Message"("conversationId", "sentAt", "id");
