-- Follow already had @@index([followingId, createdAt]) for "list my
-- followers, newest first" but no matching index for the reverse direction
-- ("list who I follow / my subscriptions, newest first"), which the new
-- mobile Subscriptions screen queries directly.

CREATE INDEX "Follow_followerId_createdAt_idx" ON "Follow"("followerId", "createdAt");
