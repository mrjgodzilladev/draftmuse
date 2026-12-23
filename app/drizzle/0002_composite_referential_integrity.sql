CREATE UNIQUE INDEX "capacity_pools_id_workspace_uq" ON "app"."capacity_pools" USING btree ("id","workspace_id");--> statement-breakpoint
CREATE UNIQUE INDEX "commissions_id_capacity_pool_uq" ON "app"."commissions" USING btree ("id","capacity_pool_id");--> statement-breakpoint
CREATE UNIQUE INDEX "services_id_workspace_uq" ON "app"."services" USING btree ("id","workspace_id");--> statement-breakpoint
ALTER TABLE "app"."capacity_pools" DROP CONSTRAINT "capacity_pools_service_id_services_id_fk";
--> statement-breakpoint
ALTER TABLE "app"."commissions" DROP CONSTRAINT "commissions_capacity_pool_id_capacity_pools_id_fk";
--> statement-breakpoint
ALTER TABLE "app"."slot_reservations" DROP CONSTRAINT "slot_reservations_commission_id_commissions_id_fk";
--> statement-breakpoint
ALTER TABLE "app"."audit_events" ADD CONSTRAINT "audit_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."capacity_pools" ADD CONSTRAINT "capacity_pools_service_workspace_fk" FOREIGN KEY ("service_id","workspace_id") REFERENCES "app"."services"("id","workspace_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."commissions" ADD CONSTRAINT "commissions_pool_workspace_fk" FOREIGN KEY ("capacity_pool_id","workspace_id") REFERENCES "app"."capacity_pools"("id","workspace_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."slot_reservations" ADD CONSTRAINT "slot_reservations_commission_pool_fk" FOREIGN KEY ("commission_id","capacity_pool_id") REFERENCES "app"."commissions"("id","capacity_pool_id") ON DELETE restrict ON UPDATE no action;
