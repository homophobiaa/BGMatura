-- A practice may cover several topics or works (#300). "topicId" is set only when it covers exactly one topic.
-- The new rule accepts every existing row.
ALTER TABLE "Attempt" DROP CONSTRAINT "Attempt_mode_fields";
ALTER TABLE "Attempt" ADD CONSTRAINT "Attempt_mode_fields" CHECK (
    ("mode" = 'PRACTICE' AND "examId" IS NULL
     AND "configurationId" IS NULL AND "deadline" IS NULL AND "state" <> 'EXPIRED')
    OR
    ("mode" = 'EXAM' AND "topicId" IS NULL AND "examId" IS NOT NULL
     AND "configurationId" IS NOT NULL AND "deadline" IS NOT NULL
     AND "deadline" > "startedAt" AND "deadline" < "accessUntil")
);
