-- Optional, reviewed years for the literature timeline (#185). Existing rows keep NULL ("not recorded").
ALTER TABLE "Author" ADD COLUMN "birthYear" INTEGER,
ADD COLUMN "deathYear" INTEGER;

ALTER TABLE "Work" ADD COLUMN "year" INTEGER;

-- Plausible years only, and nobody dies before being born. The application validates the same rules.
ALTER TABLE "Author"
    ADD CONSTRAINT "Author_birthYear_range" CHECK ("birthYear" IS NULL OR "birthYear" BETWEEN 800 AND 2100),
    ADD CONSTRAINT "Author_deathYear_range" CHECK ("deathYear" IS NULL OR "deathYear" BETWEEN 800 AND 2100),
    ADD CONSTRAINT "Author_lifespan_order" CHECK ("birthYear" IS NULL OR "deathYear" IS NULL OR "deathYear" >= "birthYear");

ALTER TABLE "Work"
    ADD CONSTRAINT "Work_year_range" CHECK ("year" IS NULL OR "year" BETWEEN 800 AND 2100);
