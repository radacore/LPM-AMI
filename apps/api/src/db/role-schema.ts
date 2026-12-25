import { relations } from 'drizzle-orm';
import { pgTable, serial, timestamp, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth-schema';
import { accessScopeEnum } from './enums';
import { roleMenuAccesses } from './sidebar-menu-schema';

export const roleAccesses = pgTable('role_accesses', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  defaultScope: accessScopeEnum('default_scope').default('UNIT').notNull(),
  description: varchar('description', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const roleAccessesRelations = relations(roleAccesses, ({ many }) => ({
  users: many(user),
  roleMenuAccesses: many(roleMenuAccesses),
}));

export type RoleAccessRecord = typeof roleAccesses.$inferSelect;
export type NewRoleAccessRecord = typeof roleAccesses.$inferInsert;
