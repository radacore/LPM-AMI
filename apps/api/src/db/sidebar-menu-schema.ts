import { relations } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  integer,
  pgTable,
  serial,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { roleAccesses } from './role-schema';

export const sidebarMenus = pgTable('sidebar_menus', {
  id: serial('id').primaryKey(),
  parentId: integer('parent_id').references(
    (): AnyPgColumn => sidebarMenus.id,
    { onDelete: 'cascade' },
  ),
  sectionLabel: varchar('section_label', { length: 80 }),
  title: varchar('title', { length: 100 }).notNull(),
  path: varchar('path', { length: 255 }),
  icon: varchar('icon', { length: 100 }),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const roleMenuAccesses = pgTable(
  'role_menu_accesses',
  {
    id: serial('id').primaryKey(),
    roleAccessId: integer('role_access_id')
      .notNull()
      .references(() => roleAccesses.id, { onDelete: 'cascade' }),
    sidebarMenuId: integer('sidebar_menu_id')
      .notNull()
      .references(() => sidebarMenus.id, { onDelete: 'cascade' }),
    canView: boolean('can_view').notNull().default(true),
    canCreate: boolean('can_create').notNull().default(false),
    canUpdate: boolean('can_update').notNull().default(false),
    canDelete: boolean('can_delete').notNull().default(false),
    canApprove: boolean('can_approve').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex('role_menu_accesses_role_menu_idx').on(
      table.roleAccessId,
      table.sidebarMenuId,
    ),
  ],
);

export const sidebarMenusRelations = relations(
  sidebarMenus,
  ({ one, many }) => ({
    parent: one(sidebarMenus, {
      fields: [sidebarMenus.parentId],
      references: [sidebarMenus.id],
      relationName: 'sidebar_menu_hierarchy',
    }),
    children: many(sidebarMenus, {
      relationName: 'sidebar_menu_hierarchy',
    }),
    roleMenuAccesses: many(roleMenuAccesses),
  }),
);

export const roleMenuAccessesRelations = relations(
  roleMenuAccesses,
  ({ one }) => ({
    roleAccess: one(roleAccesses, {
      fields: [roleMenuAccesses.roleAccessId],
      references: [roleAccesses.id],
    }),
    sidebarMenu: one(sidebarMenus, {
      fields: [roleMenuAccesses.sidebarMenuId],
      references: [sidebarMenus.id],
    }),
  }),
);

export type SidebarMenuRecord = typeof sidebarMenus.$inferSelect;
export type NewSidebarMenuRecord = typeof sidebarMenus.$inferInsert;
export type RoleMenuAccessRecord = typeof roleMenuAccesses.$inferSelect;
export type NewRoleMenuAccessRecord = typeof roleMenuAccesses.$inferInsert;
