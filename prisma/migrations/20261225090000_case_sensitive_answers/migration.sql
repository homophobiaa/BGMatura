-- Case-sensitive accepted answers for capitalization questions (#274). Existing questions keep ignoring case.
ALTER TABLE "Question" ADD COLUMN "caseSensitive" BOOLEAN NOT NULL DEFAULT false;

-- Only objective short responses are compared with accepted answers, so only they can use the setting.
ALTER TABLE "Question"
    ADD CONSTRAINT "Question_case_sensitive_short_response_only" CHECK (
        NOT "caseSensitive" OR ("type" = 'SHORT_RESPONSE' AND "assessmentMode" = 'OBJECTIVE')
    );
