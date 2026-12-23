import { sql } from 'drizzle-orm';
import {
	pgSchema, bigserial, bigint, integer, text, timestamp, char, date, jsonb, boolean,
	check, uniqueIndex, index, primaryKey, foreignKey
} from 'drizzle-orm/pg-core';

export const app = pgSchema('app');

// Identity mirror. Authentication is NOT part of this promotion; the id is
// supplied by the server boundary once auth is approved.
export const users = app.table('users', {
	id: text('id').primaryKey(),
	email: text('email').notNull(),
	displayName: text('display_name').notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => [uniqueIndex('users_email_uq').on(t.email)]);

export const workspaces = app.table('workspaces', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	name: text('name').notNull(),
	archivedAt: timestamp('archived_at', { withTimezone: true }),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const workspaceMembers = app.table('workspace_members', {
	workspaceId: bigint('workspace_id', { mode: 'number' }).notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
	userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
	role: text('role').notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => [
	primaryKey({ columns: [t.workspaceId, t.userId] }),
	check('workspace_members_role_check', sql`${t.role} in ('owner','manager','assistant','viewer')`)
]);

export const services = app.table('services', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	workspaceId: bigint('workspace_id', { mode: 'number' }).notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
	title: text('title').notNull(),
	priceMinor: bigint('price_minor', { mode: 'number' }).notNull(),
	currency: char('currency', { length: 3 }).notNull(),
	active: boolean('active').notNull().default(true)
}, (t) => [
	check('services_price_check', sql`${t.priceMinor} >= 0`),
	check('services_currency_check', sql`${t.currency} ~ '^[A-Z]{3}$'`),
	uniqueIndex('services_id_workspace_uq').on(t.id, t.workspaceId)
]);

export const capacityPools = app.table('capacity_pools', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	workspaceId: bigint('workspace_id', { mode: 'number' }).notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
	serviceId: bigint('service_id', { mode: 'number' }).notNull(),
	period: text('period').notNull(),
	capacity: integer('capacity').notNull(),
	reserved: integer('reserved').notNull().default(0),
	version: integer('version').notNull().default(0)
}, (t) => [
	uniqueIndex('capacity_pools_workspace_service_period_uq').on(t.workspaceId, t.serviceId, t.period),
	uniqueIndex('capacity_pools_id_workspace_uq').on(t.id, t.workspaceId),
	foreignKey({ name: 'capacity_pools_service_workspace_fk', columns: [t.serviceId, t.workspaceId], foreignColumns: [services.id, services.workspaceId] }).onDelete('restrict'),
	check('capacity_pools_capacity_non_negative', sql`${t.capacity} >= 0`),
	check('capacity_pools_reserved_bounds', sql`${t.reserved} >= 0 AND ${t.reserved} <= ${t.capacity}`)
]);

// CD-GOV-006A · persisted client records. Authorization and validation live in
// the server repository; these constraints are the last line of defence.
export const clients = app.table('clients', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	workspaceId: bigint('workspace_id', { mode: 'number' }).notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
	name: text('name').notNull(),
	email: text('email'),
	company: text('company'),
	notes: text('notes'),
	status: text('status').notNull().default('active'),
	version: integer('version').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => [
	uniqueIndex('clients_id_workspace_uq').on(t.id, t.workspaceId),
	index('clients_workspace_status_idx').on(t.workspaceId, t.status),
	check('clients_status_check', sql`${t.status} in ('active','archived')`),
	check('clients_name_length', sql`length(${t.name}) between 1 and 120`),
	check('clients_email_shape', sql`${t.email} is null or ${t.email} ~ '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$'`)
]);

export const commissions = app.table('commissions', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	workspaceId: bigint('workspace_id', { mode: 'number' }).notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
	capacityPoolId: bigint('capacity_pool_id', { mode: 'number' }),
	clientId: bigint('client_id', { mode: 'number' }),
	code: text('code').notNull(),
	title: text('title').notNull(),
	description: text('description'),
	status: text('status').notNull().default('draft'),
	dueAt: date('due_at'),
	amountMinor: bigint('amount_minor', { mode: 'number' }).notNull().default(0),
	currency: char('currency', { length: 3 }).notNull().default('BRL'),
	version: integer('version').notNull().default(0)
}, (t) => [
	uniqueIndex('commissions_workspace_code_uq').on(t.workspaceId, t.code),
	uniqueIndex('commissions_id_capacity_pool_uq').on(t.id, t.capacityPoolId),
	uniqueIndex('commissions_id_workspace_uq').on(t.id, t.workspaceId),
	index('commissions_workspace_status_idx').on(t.workspaceId, t.status),
	foreignKey({ name: 'commissions_pool_workspace_fk', columns: [t.capacityPoolId, t.workspaceId], foreignColumns: [capacityPools.id, capacityPools.workspaceId] }).onDelete('restrict'),
	foreignKey({ name: 'commissions_client_workspace_fk', columns: [t.clientId, t.workspaceId], foreignColumns: [clients.id, clients.workspaceId] }).onDelete('restrict'),
	check('commissions_status_check', sql`${t.status} in ('draft','quoted','active','in_review','delivered','closed','cancelled')`),
	check('commissions_amount_non_negative', sql`${t.amountMinor} >= 0`),
	check('commissions_currency_check', sql`${t.currency} ~ '^[A-Z]{3}$'`)
]);

// CD-GOV-006B · persisted projects with tasks. Progress is derived from task
// states, never stored, so it cannot disagree with the tasks.
export const projects = app.table('projects', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	workspaceId: bigint('workspace_id', { mode: 'number' }).notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
	clientId: bigint('client_id', { mode: 'number' }),
	commissionId: bigint('commission_id', { mode: 'number' }),
	name: text('name').notNull(),
	description: text('description'),
	status: text('status').notNull().default('planned'),
	priority: text('priority').notNull().default('medium'),
	dueAt: date('due_at'),
	version: integer('version').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => [
	uniqueIndex('projects_id_workspace_uq').on(t.id, t.workspaceId),
	index('projects_workspace_status_idx').on(t.workspaceId, t.status),
	foreignKey({ name: 'projects_client_workspace_fk', columns: [t.clientId, t.workspaceId], foreignColumns: [clients.id, clients.workspaceId] }).onDelete('restrict'),
	foreignKey({ name: 'projects_commission_workspace_fk', columns: [t.commissionId, t.workspaceId], foreignColumns: [commissions.id, commissions.workspaceId] }).onDelete('restrict'),
	check('projects_status_check', sql`${t.status} in ('planned','active','paused','completed','cancelled')`),
	check('projects_priority_check', sql`${t.priority} in ('low','medium','high','urgent')`),
	check('projects_name_length', sql`length(${t.name}) between 1 and 160`)
]);

export const projectTasks = app.table('project_tasks', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	projectId: bigint('project_id', { mode: 'number' }).notNull(),
	workspaceId: bigint('workspace_id', { mode: 'number' }).notNull(),
	title: text('title').notNull(),
	status: text('status').notNull().default('todo'),
	position: integer('position').notNull().default(0),
	version: integer('version').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => [
	index('project_tasks_project_status_idx').on(t.projectId, t.status),
	foreignKey({ name: 'project_tasks_project_workspace_fk', columns: [t.projectId, t.workspaceId], foreignColumns: [projects.id, projects.workspaceId] }).onDelete('cascade'),
	check('project_tasks_status_check', sql`${t.status} in ('todo','doing','blocked','done')`),
	check('project_tasks_title_length', sql`length(${t.title}) between 1 and 200`)
]);

export const slotReservations = app.table('slot_reservations', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	capacityPoolId: bigint('capacity_pool_id', { mode: 'number' }).notNull().references(() => capacityPools.id, { onDelete: 'restrict' }),
	commissionId: bigint('commission_id', { mode: 'number' }).notNull(),
	requestId: text('request_id').notNull(),
	payloadHash: text('payload_hash').notNull(),
	status: text('status').notNull().default('held'),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	cancelledAt: timestamp('cancelled_at', { withTimezone: true })
}, (t) => [
	uniqueIndex('slot_reservations_pool_request_uq').on(t.capacityPoolId, t.requestId),
	index('slot_reservations_pool_status_idx').on(t.capacityPoolId, t.status),
	foreignKey({ name: 'slot_reservations_commission_pool_fk', columns: [t.commissionId, t.capacityPoolId], foreignColumns: [commissions.id, commissions.capacityPoolId] }).onDelete('restrict'),
	check('slot_reservations_status_check', sql`${t.status} in ('held','confirmed','cancelled')`),
	check('slot_reservations_cancelled_check', sql`(${t.status} = 'cancelled') = (${t.cancelledAt} IS NOT NULL)`)
]);

export const auditEvents = app.table('audit_events', {
	id: bigserial('id', { mode: 'number' }).primaryKey(),
	workspaceId: bigint('workspace_id', { mode: 'number' }).references(() => workspaces.id, { onDelete: 'set null' }),
	actorUserId: text('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
	action: text('action').notNull(),
	entity: text('entity').notNull(),
	entityId: text('entity_id'),
	detail: jsonb('detail'),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => [index('audit_events_workspace_created_idx').on(t.workspaceId, t.createdAt)]);
