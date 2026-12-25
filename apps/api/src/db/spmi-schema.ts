import type { YearlyTargetItem } from '@workspace/shared';
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { semesterEnum } from './enums';
import { orgUnits } from './org-schema';

export const academicCycles = pgTable(
  'academic_cycles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    yearLabel: varchar('year_label', { length: 30 }).notNull(),
    semester: semesterEnum('semester').notNull(),
    skNumber: varchar('sk_number', { length: 120 }),
    startDate: date('start_date'),
    endDate: date('end_date'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex('academic_cycles_year_sem_uidx').on(t.yearLabel, t.semester),
  ],
);

export const spmiVersions = pgTable('spmi_versions', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: varchar('code', { length: 30 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  effectiveYear: integer('effective_year'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const spmiCategories = pgTable('spmi_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: varchar('code', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 180 }).notNull(),
  groupType: varchar('group_type', { length: 50 }).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
});

export const spmiStandards = pgTable(
  'spmi_standards',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    unitId: uuid('unit_id')
      .notNull()
      .references(() => orgUnits.id, { onDelete: 'cascade' }),
    versionId: uuid('version_id')
      .notNull()
      .references(() => spmiVersions.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => spmiCategories.id, { onDelete: 'restrict' }),
    code: varchar('code', { length: 80 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    sortOrder: integer('sort_order').default(1).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index('spmi_standards_unit_ver_idx').on(t.unitId, t.versionId)],
);

export const spmiStandardItems = pgTable(
  'spmi_standard_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    standardId: uuid('standard_id')
      .notNull()
      .references(() => spmiStandards.id, { onDelete: 'cascade' }),
    itemNumber: integer('item_number').default(1).notNull(),
    statement: text('statement').notNull(),
    strategy: text('strategy'),
    yearlyTargets: jsonb('yearly_targets')
      .$type<YearlyTargetItem[]>()
      .default([])
      .notNull(),
    workPlan: text('work_plan'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index('spmi_items_standard_idx').on(t.standardId)],
);
