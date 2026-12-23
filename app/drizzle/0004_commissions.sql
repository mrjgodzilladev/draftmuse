DROP INDEX "app"."commissions_code_uq";--> statement-breakpoint
ALTER TABLE "app"."commissions" ALTER COLUMN "capacity_pool_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD COLUMN "client_id" bigint;--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD COLUMN "due_at" date;--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD COLUMN "amount_minor" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD COLUMN "currency" char(3) DEFAULT 'BRL' NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD CONSTRAINT "commissions_client_workspace_fk" FOREIGN KEY ("client_id","workspace_id") REFERENCES "app"."clients"("id","workspace_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "commissions_workspace_code_uq" ON "app"."commissions" USING btree ("workspace_id","code");--> statement-breakpoint
CREATE INDEX "commissions_workspace_status_idx" ON "app"."commissions" USING btree ("workspace_id","status");--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD CONSTRAINT "commissions_amount_non_negative" CHECK ("app"."commissions"."amount_minor" >= 0);--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD CONSTRAINT "commissions_currency_check" CHECK ("app"."commissions"."currency" ~ '^[A-Z]{3}$');