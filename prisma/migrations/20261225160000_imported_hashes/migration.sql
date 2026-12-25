BEGIN;

-- Issue #278: what the last import wrote, so the next one can tell whether an editor has changed the record since.
ALTER TABLE "Question" ADD COLUMN "importedHash" TEXT,
    ADD CONSTRAINT "Question_imported_hash_source" CHECK ("importedHash" IS NULL OR "sourceKey" IS NOT NULL);
ALTER TABLE "Work" ADD COLUMN "importedHash" TEXT,
    ADD CONSTRAINT "Work_imported_hash_source" CHECK ("importedHash" IS NULL OR "sourceKey" IS NOT NULL);
ALTER TABLE "Passage" ADD COLUMN "importedHash" TEXT,
    ADD CONSTRAINT "Passage_imported_hash_source" CHECK ("importedHash" IS NULL OR "sourceKey" IS NOT NULL);

COMMIT;
