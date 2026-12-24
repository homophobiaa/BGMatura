BEGIN;

-- Issue #276: supplied packages, and a stable identity for each record taken from one.
CREATE TABLE "ContentSource" (
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "receivedOn" DATE NOT NULL,
    "rightsNote" TEXT,
    "locationNote" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ContentSource_pkey" PRIMARY KEY ("key")
);

ALTER TABLE "ContentSource"
    ADD CONSTRAINT "ContentSource_key_format" CHECK ("key" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    ADD CONSTRAINT "ContentSource_title_nonblank" CHECK ("title" ~ '\S'),
    ADD CONSTRAINT "ContentSource_rights_note_nonblank" CHECK ("rightsNote" IS NULL OR "rightsNote" ~ '\S'),
    ADD CONSTRAINT "ContentSource_location_note_nonblank" CHECK ("locationNote" IS NULL OR "locationNote" ~ '\S');

ALTER TABLE "Question"
    ADD COLUMN "sourceKey" TEXT,
    ADD COLUMN "externalId" TEXT,
    ADD COLUMN "sourceVersion" TEXT;

ALTER TABLE "Work"
    ADD COLUMN "sourceKey" TEXT,
    ADD COLUMN "externalId" TEXT,
    ADD COLUMN "sourceVersion" TEXT;

CREATE UNIQUE INDEX "Question_sourceKey_externalId_key" ON "Question"("sourceKey", "externalId");
CREATE UNIQUE INDEX "Work_sourceKey_externalId_key" ON "Work"("sourceKey", "externalId");

ALTER TABLE "Question" ADD CONSTRAINT "Question_sourceKey_fkey"
    FOREIGN KEY ("sourceKey") REFERENCES "ContentSource"("key") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "Work" ADD CONSTRAINT "Work_sourceKey_fkey"
    FOREIGN KEY ("sourceKey") REFERENCES "ContentSource"("key") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- An imported record names its source, its ID there and the version it came from; any other record names none.
ALTER TABLE "Question" ADD CONSTRAINT "Question_source_identity" CHECK (
    ("sourceKey" IS NULL AND "externalId" IS NULL AND "sourceVersion" IS NULL)
    OR ("sourceKey" IS NOT NULL AND "externalId" IS NOT NULL AND "externalId" ~ '\S'
        AND "sourceVersion" IS NOT NULL AND "sourceVersion" ~ '\S')
);
ALTER TABLE "Work" ADD CONSTRAINT "Work_source_identity" CHECK (
    ("sourceKey" IS NULL AND "externalId" IS NULL AND "sourceVersion" IS NULL)
    OR ("sourceKey" IS NOT NULL AND "externalId" IS NOT NULL AND "externalId" ~ '\S'
        AND "sourceVersion" IS NOT NULL AND "sourceVersion" ~ '\S')
);

-- A review is complete (who and when), absent, or asks for changes and says which.
ALTER TABLE "QuestionProvenance"
    DROP CONSTRAINT "QuestionProvenance_review_state",
    ADD CONSTRAINT "QuestionProvenance_review_state" CHECK (
        ("reviewStatus" = 'REVIEWED' AND "reviewedBy" IS NOT NULL AND "reviewedAt" IS NOT NULL)
        OR ("reviewStatus" = 'UNREVIEWED' AND "reviewedBy" IS NULL AND "reviewedAt" IS NULL)
        OR ("reviewStatus" = 'NEEDS_REVISION' AND "reviewedBy" IS NULL AND "reviewedAt" IS NULL AND "reviewNotes" IS NOT NULL)
    );

COMMIT;
