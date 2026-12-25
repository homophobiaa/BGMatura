BEGIN;

-- Issue #273: reading texts and tables shared by several questions.
CREATE TABLE "Passage" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "subject" "Subject" NOT NULL,
    "content" JSONB NOT NULL,
    "origin" "QuestionOrigin" NOT NULL DEFAULT 'ORIGINAL',
    "attribution" TEXT,
    "editorName" TEXT,
    "sourceReference" TEXT,
    "reviewNotes" TEXT,
    "reviewStatus" "ReviewStatus" NOT NULL DEFAULT 'UNREVIEWED',
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMPTZ(3),
    "sourceKey" TEXT,
    "externalId" TEXT,
    "sourceVersion" TEXT,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Passage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "QuestionPassage" (
    "questionId" UUID NOT NULL,
    "passageId" UUID NOT NULL,
    "subject" "Subject" NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "QuestionPassage_pkey" PRIMARY KEY ("questionId", "passageId")
);

CREATE UNIQUE INDEX "Passage_id_subject_key" ON "Passage"("id", "subject");
CREATE UNIQUE INDEX "Passage_sourceKey_externalId_key" ON "Passage"("sourceKey", "externalId");
CREATE INDEX "Passage_status_title_id_idx" ON "Passage"("status", "title", "id");
CREATE UNIQUE INDEX "QuestionPassage_questionId_position_key" ON "QuestionPassage"("questionId", "position");
CREATE INDEX "QuestionPassage_passageId_questionId_idx" ON "QuestionPassage"("passageId", "questionId");

ALTER TABLE "Passage" ADD CONSTRAINT "Passage_sourceKey_fkey"
    FOREIGN KEY ("sourceKey") REFERENCES "ContentSource"("key") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "QuestionPassage"
    ADD CONSTRAINT "QuestionPassage_questionId_subject_fkey"
        FOREIGN KEY ("questionId", "subject") REFERENCES "Question"("id", "subject") ON DELETE CASCADE ON UPDATE RESTRICT,
    ADD CONSTRAINT "QuestionPassage_passageId_subject_fkey"
        FOREIGN KEY ("passageId", "subject") REFERENCES "Passage"("id", "subject") ON DELETE RESTRICT ON UPDATE RESTRICT,
    ADD CONSTRAINT "QuestionPassage_position_nonnegative" CHECK ("position" >= 0);

ALTER TABLE "Passage"
    ADD CONSTRAINT "Passage_title_nonblank" CHECK ("title" ~ '\S'),
    ADD CONSTRAINT "Passage_content_object" CHECK (jsonb_typeof("content") = 'object'),
    -- The same rules as Question_source_identity and QuestionProvenance_review_state.
    ADD CONSTRAINT "Passage_source_identity" CHECK (
        ("sourceKey" IS NULL AND "externalId" IS NULL AND "sourceVersion" IS NULL)
        OR ("sourceKey" IS NOT NULL AND "externalId" IS NOT NULL AND "externalId" ~ '\S'
            AND "sourceVersion" IS NOT NULL AND "sourceVersion" ~ '\S')
    ),
    ADD CONSTRAINT "Passage_review_state" CHECK (
        ("reviewStatus" = 'REVIEWED' AND "reviewedBy" IS NOT NULL AND "reviewedAt" IS NOT NULL)
        OR ("reviewStatus" = 'UNREVIEWED' AND "reviewedBy" IS NULL AND "reviewedAt" IS NULL)
        OR ("reviewStatus" = 'NEEDS_REVISION' AND "reviewedBy" IS NULL AND "reviewedAt" IS NULL AND "reviewNotes" IS NOT NULL)
    );

COMMIT;
