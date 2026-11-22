-- CreateTable
CREATE TABLE "SessionRevocation" (
    "userId" TEXT NOT NULL PRIMARY KEY,
    "revokedAt" DATETIME NOT NULL
);
