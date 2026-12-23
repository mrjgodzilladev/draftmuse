CREATE TABLE "app"."project_tasks" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"project_id" bigint NOT NULL,
	"workspace_id" bigint NOT NULL,
	"title" text NOT NULL,
	"status" text DEFAULT 'todo' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_tasks_status_check" CHECK ("app"."project_tasks"."status" in ('todo','doing','blocked','done')),
	CONSTRAINT "project_tasks_title_length" CHECK (length("app"."project_tasks"."title") between 1 and 200)
);--> statement-breakpoint
CREATE TABLE "app"."projects" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"workspace_id" bigint NOT NULL,
	"client_id" bigint,
	"commission_id" bigint,
	"name" text NOT NULL,
	"description" text,
	"status" text DEFAULT 'planned' NOT NULL,
	"priority" text DEFAULT 'medium' NOT NULL,
	"due_at" date,
	"version" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_status_check" CHECK ("app"."projects"."status" in ('planned','active','paused','completed','cancelled')),
	CONSTRAINT "projects_priority_check" CHECK ("app"."projects"."priority" in ('low','medium','high','urgent')),
	CONSTRAINT "projects_name_length" CHECK (length("app"."projects"."name") between 1 and 160)
);--> statement-breakpoint
CREATE UNIQUE INDEX "projects_id_workspace_uq" ON "app"."projects" USING btree ("id","workspace_id");--> statement-breakpoint
CREATE UNIQUE INDEX "commissions_id_workspace_uq" ON "app"."commissions" USING btree ("id","workspace_id");--> statement-breakpoint
ALTER TABLE "app"."projects" ADD CONSTRAINT "projects_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "app"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."projects" ADD CONSTRAINT "projects_client_workspace_fk" FOREIGN KEY ("client_id","workspace_id") REFERENCES "app"."clients"("id","workspace_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."projects" ADD CONSTRAINT "projects_commission_workspace_fk" FOREIGN KEY ("commission_id","workspace_id") REFERENCES "app"."commissions"("id","workspace_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."project_tasks" ADD CONSTRAINT "project_tasks_project_workspace_fk" FOREIGN KEY ("project_id","workspace_id") REFERENCES "app"."projects"("id","workspace_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_tasks_project_status_idx" ON "app"."project_tasks" USING btree ("project_id","status");--> statement-breakpoint
CREATE INDEX "projects_workspace_status_idx" ON "app"."projects" USING btree ("workspace_id","status");--> statement-breakpoint
