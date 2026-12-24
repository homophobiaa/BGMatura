BEGIN;

-- Issue #277: each work belongs to at most one theme of the literature programme, and
-- gets the study notes the supplied catalogue has and our fields could not hold.
ALTER TABLE "Work"
    ADD COLUMN "topicId" UUID,
    ADD COLUMN "topicSubject" "Subject" NOT NULL DEFAULT 'LITERATURE',
    ADD COLUMN "creationContext" TEXT,
    ADD COLUMN "composition" TEXT,
    ADD COLUMN "titleMeaning" TEXT,
    ADD COLUMN "sourceReference" TEXT;

CREATE INDEX "Work_topicId_title_id_idx" ON "Work"("topicId", "title", "id");

ALTER TABLE "Work" ADD CONSTRAINT "Work_topicId_topicSubject_fkey"
    FOREIGN KEY ("topicId", "topicSubject") REFERENCES "Topic"("id", "subject") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- With the foreign key above, a work can only be filed under a literature topic.
ALTER TABLE "Work" ADD CONSTRAINT "Work_topic_literature_only" CHECK ("topicSubject" = 'LITERATURE');

COMMIT;
