CREATE TABLE "clerk_identities" (
	"clerk_user_id" text PRIMARY KEY NOT NULL,
	"last_event_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
