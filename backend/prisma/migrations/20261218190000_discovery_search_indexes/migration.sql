CREATE EXTENSION IF NOT EXISTS "pg_trgm";

CREATE INDEX "User_name_idx" ON "User" USING GIN ("name" gin_trgm_ops);
CREATE INDEX "User_bio_idx" ON "User" USING GIN ("bio" gin_trgm_ops);
CREATE INDEX "User_role_idx" ON "User" USING GIN ("role" gin_trgm_ops);
CREATE INDEX "User_field_trgm_idx" ON "User" USING GIN ("field" gin_trgm_ops);
CREATE INDEX "User_location_idx" ON "User" USING GIN ("location" gin_trgm_ops);
CREATE INDEX "Skill_name_idx" ON "Skill" USING GIN ("name" gin_trgm_ops);
CREATE INDEX "Connection_requesterId_status_idx" ON "Connection"("requesterId", "status");
