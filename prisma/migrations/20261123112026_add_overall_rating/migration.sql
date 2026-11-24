-- AlterTable
ALTER TABLE "Review" ADD COLUMN "overallRating" INTEGER;

-- Backfill overallRating from existing ReviewRating values
-- For work/interview: average of non-null ratings; for rumor/other: null
UPDATE "Review"
SET "overallRating" = avg_val.avg_rating
FROM (
    SELECT
        "reviewId",
        CASE
            WHEN "tag" IN ('work', 'interview') THEN COALESCE(AVG("value"), NULL)
            ELSE NULL
        END AS avg_rating
    FROM "ReviewRating"
    WHERE "value" IS NOT NULL
    GROUP BY "reviewId", "tag"
) AS avg_val
WHERE "Review"."id" = avg_val."reviewId";
