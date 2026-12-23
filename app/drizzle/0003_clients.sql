CREATE TABLE "app"."clients" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"workspace_id" bigint NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"company" text,
	"notes" text,
	"status" text DEFAULT 'active' NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clients_status_check" CHECK ("app"."clients"."status" in ('active','archived')),
	CONSTRAINT "clients_name_length" CHECK (length("app"."clients"."name") between 1 and 120),
	CONSTRAINT "clients_email_shape" CHECK ("app"."clients"."email" is null or "app"."clients"."email" ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
);
--> statement-breakpoint
ALTER TABLE "app"."clients" ADD CONSTRAINT "clients_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "app"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "clients_id_workspace_uq" ON "app"."clients" USING btree ("id","workspace_id");--> statement-breakpoint
CREATE INDEX "clients_workspace_status_idx" ON "app"."clients" USING btree ("workspace_id","status");