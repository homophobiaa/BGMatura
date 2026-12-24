-- PostgreSQL cannot use a new enum value in the transaction that adds it, so the
-- constraints that mention it follow in the next migration.
ALTER TYPE "ReviewStatus" ADD VALUE 'NEEDS_REVISION';
