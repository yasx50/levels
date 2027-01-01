-- Admin rights used to come from "role", which users can edit themselves.
-- Nobody is promoted here; grant admins explicitly after checking who they are.
ALTER TABLE "User" ADD COLUMN "isAdmin" BOOLEAN NOT NULL DEFAULT false;
