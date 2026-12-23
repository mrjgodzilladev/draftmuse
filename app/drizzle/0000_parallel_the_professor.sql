CREATE SCHEMA "app";
--> statement-breakpoint
CREATE TABLE "app"."audit_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"workspace_id" bigint,
	"actor_user_id" text,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text,
	"detail" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."capacity_pools" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"workspace_id" bigint NOT NULL,
	"service_id" bigint NOT NULL,
	"period" text NOT NULL,
	"capacity" integer NOT NULL,
	"reserved" integer DEFAULT 0 NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "capacity_pools_capacity_non_negative" CHECK ("app"."capacity_pools"."capacity" >= 0),
	CONSTRAINT "capacity_pools_reserved_bounds" CHECK ("app"."capacity_pools"."reserved" >= 0 AND "app"."capacity_pools"."reserved" <= "app"."capacity_pools"."capacity")
);
--> statement-breakpoint
CREATE TABLE "app"."commissions" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"workspace_id" bigint NOT NULL,
	"capacity_pool_id" bigint NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	CONSTRAINT "commissions_status_check" CHECK ("app"."commissions"."status" in ('draft','quoted','active','in_review','delivered','closed','cancelled'))
);
--> statement-breakpoint
CREATE TABLE "app"."services" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"workspace_id" bigint NOT NULL,
	"title" text NOT NULL,
	"price_minor" bigint NOT NULL,
	"currency" char(3) NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "services_price_check" CHECK ("app"."services"."price_minor" >= 0),
	CONSTRAINT "services_currency_check" CHECK ("app"."services"."currency" ~ '^[A-Z]{3}$')
);
--> statement-breakpoint
CREATE TABLE "app"."slot_reservations" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"capacity_pool_id" bigint NOT NULL,
	"commission_id" bigint NOT NULL,
	"request_id" text NOT NULL,
	"payload_hash" text NOT NULL,
	"status" text DEFAULT 'held' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"cancelled_at" timestamp with time zone,
	CONSTRAINT "slot_reservations_status_check" CHECK ("app"."slot_reservations"."status" in ('held','confirmed','cancelled')),
	CONSTRAINT "slot_reservations_cancelled_check" CHECK (("app"."slot_reservations"."status" = 'cancelled') = ("app"."slot_reservations"."cancelled_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "app"."users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"display_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."workspace_members" (
	"workspace_id" bigint NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workspace_members_workspace_id_user_id_pk" PRIMARY KEY("workspace_id","user_id"),
	CONSTRAINT "workspace_members_role_check" CHECK ("app"."workspace_members"."role" in ('owner','manager','assistant','viewer'))
);
--> statement-breakpoint
CREATE TABLE "app"."workspaces" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."audit_events" ADD CONSTRAINT "audit_events_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "app"."workspaces"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."capacity_pools" ADD CONSTRAINT "capacity_pools_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "app"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."capacity_pools" ADD CONSTRAINT "capacity_pools_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "app"."services"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD CONSTRAINT "commissions_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "app"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD CONSTRAINT "commissions_capacity_pool_id_capacity_pools_id_fk" FOREIGN KEY ("capacity_pool_id") REFERENCES "app"."capacity_pools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."services" ADD CONSTRAINT "services_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "app"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."slot_reservations" ADD CONSTRAINT "slot_reservations_capacity_pool_id_capacity_pools_id_fk" FOREIGN KEY ("capacity_pool_id") REFERENCES "app"."capacity_pools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."slot_reservations" ADD CONSTRAINT "slot_reservations_commission_id_commissions_id_fk" FOREIGN KEY ("commission_id") REFERENCES "app"."commissions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."workspace_members" ADD CONSTRAINT "workspace_members_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "app"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."workspace_members" ADD CONSTRAINT "workspace_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_events_workspace_created_idx" ON "app"."audit_events" USING btree ("workspace_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "capacity_pools_workspace_service_period_uq" ON "app"."capacity_pools" USING btree ("workspace_id","service_id","period");--> statement-breakpoint
CREATE UNIQUE INDEX "commissions_code_uq" ON "app"."commissions" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "slot_reservations_request_id_uq" ON "app"."slot_reservations" USING btree ("request_id");--> statement-breakpoint
CREATE INDEX "slot_reservations_pool_status_idx" ON "app"."slot_reservations" USING btree ("capacity_pool_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_uq" ON "app"."users" USING btree ("email");