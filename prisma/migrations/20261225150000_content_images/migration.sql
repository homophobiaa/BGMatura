BEGIN;

-- Issue #275: pictures for questions and passages, kept in the database.
CREATE TABLE "ContentImage" (
    "id" UUID NOT NULL,
    "data" BYTEA NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "alt" TEXT NOT NULL,
    "credit" TEXT NOT NULL,
    "licence" TEXT NOT NULL,
    "sourceNote" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentImage_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ContentImage_data_size" CHECK (octet_length("data") BETWEEN 1 AND 2097152),
    CONSTRAINT "ContentImage_dimensions" CHECK ("width" > 0 AND "height" > 0),
    CONSTRAINT "ContentImage_alt_nonblank" CHECK ("alt" ~ '\S'),
    CONSTRAINT "ContentImage_credit_nonblank" CHECK ("credit" ~ '\S'),
    CONSTRAINT "ContentImage_licence_nonblank" CHECK ("licence" ~ '\S'),
    CONSTRAINT "ContentImage_source_note_nonblank" CHECK ("sourceNote" IS NULL OR "sourceNote" ~ '\S')
);

-- Snapshots refer to an image by id, so neither the picture nor its description may ever change.
CREATE FUNCTION public.reject_content_image_change() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
    RAISE EXCEPTION 'Content images are immutable'
        USING ERRCODE = '23514', CONSTRAINT = 'ContentImage_immutable';
END;
$$;

CREATE TRIGGER "ContentImage_immutable"
BEFORE UPDATE ON "ContentImage"
FOR EACH ROW EXECUTE FUNCTION public.reject_content_image_change();

ALTER TABLE "Question" ADD COLUMN "imageId" UUID;
ALTER TABLE "Passage" ADD COLUMN "imageId" UUID;
CREATE INDEX "Question_imageId_idx" ON "Question"("imageId");
CREATE INDEX "Passage_imageId_idx" ON "Passage"("imageId");
ALTER TABLE "Question" ADD CONSTRAINT "Question_imageId_fkey"
    FOREIGN KEY ("imageId") REFERENCES "ContentImage"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "Passage" ADD CONSTRAINT "Passage_imageId_fkey"
    FOREIGN KEY ("imageId") REFERENCES "ContentImage"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
