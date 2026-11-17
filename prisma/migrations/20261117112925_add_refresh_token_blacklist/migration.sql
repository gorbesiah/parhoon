-- CreateTable
CREATE TABLE "RefreshTokenBlacklist" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "RefreshTokenBlacklist_token_key" ON "RefreshTokenBlacklist"("token");

-- CreateIndex
CREATE INDEX "RefreshTokenBlacklist_userId_idx" ON "RefreshTokenBlacklist"("userId");

-- CreateIndex
CREATE INDEX "RefreshTokenBlacklist_expiresAt_idx" ON "RefreshTokenBlacklist"("expiresAt");
