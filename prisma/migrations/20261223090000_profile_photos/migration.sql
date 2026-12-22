-- Psychologists' portraits, stored apart from the profile row.
ALTER TABLE "PsychologistProfile" ADD COLUMN "photoUpdatedAt" TIMESTAMP(3);

CREATE TABLE "ProfilePhoto" (
    "userId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "type" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProfilePhoto_pkey" PRIMARY KEY ("userId")
);

ALTER TABLE "ProfilePhoto" ADD CONSTRAINT "ProfilePhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "PsychologistProfile"("userId") ON DELETE CASCADE ON UPDATE CASCADE;
