import {
  boolean,
  date,
  index,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { user } from './auth-schema';
import { documents } from './document-schema';
import { accreditationDocSourceEnum, asesorRoleEnum } from './enums';
import { orgUnits } from './org-schema';
import { academicCycles } from './spmi-schema';

export const accreditationCategories = pgTable('accreditation_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: varchar('code', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 180 }).notNull(),
  agency: varchar('agency', { length: 80 }).notNull(),
  degreeLevel: varchar('degree_level', { length: 50 }),
  description: text('description'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const accreditationCriteria = pgTable(
  'accreditation_criteria',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => accreditationCategories.id, { onDelete: 'cascade' }),
    criteriaGroup: varchar('criteria_group', { length: 150 }).notNull(),
    itemCode: varchar('item_code', { length: 50 }).notNull(),
    subElement: varchar('sub_element', { length: 200 }),
    weight: numeric('weight', { precision: 5, scale: 2 })
      .default('1.00')
      .notNull(),
    description: text('description').notNull(),
    score4Desc: text('score_4_desc'),
    score3Desc: text('score_3_desc'),
    score2Desc: text('score_2_desc'),
    score1Desc: text('score_1_desc'),
    requiredDocsNote: text('required_docs_note'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index('accred_criteria_cat_idx').on(t.categoryId)],
);

export const accreditationPeriods = pgTable(
  'accreditation_periods',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    unitId: uuid('unit_id')
      .notNull()
      .references(() => orgUnits.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => accreditationCategories.id, { onDelete: 'restrict' }),
    tsYear: varchar('ts_year', { length: 20 }).notNull(),
    ts1Year: varchar('ts_1_year', { length: 20 }),
    ts2Year: varchar('ts_2_year', { length: 20 }),
    ts3Year: varchar('ts_3_year', { length: 20 }),
    ts4Year: varchar('ts_4_year', { length: 20 }),
    status: varchar('status', { length: 40 }).default('ACTIVE').notNull(),
    createdBy: varchar('created_by', { length: 36 }).references(() => user.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index('accred_periods_unit_idx').on(t.unitId)],
);

export const accreditationPeriodDocuments = pgTable(
  'accreditation_period_documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    periodId: uuid('period_id')
      .notNull()
      .references(() => accreditationPeriods.id, { onDelete: 'cascade' }),
    tsSlot: smallint('ts_slot').default(0).notNull(),
    criteriaGroup: varchar('criteria_group', { length: 150 }).notNull(),
    documentId: uuid('document_id')
      .notNull()
      .references(() => documents.id, { onDelete: 'cascade' }),
    sourceType: accreditationDocSourceEnum('source_type')
      .default('MANUAL')
      .notNull(),
    createdBy: varchar('created_by', { length: 36 }).references(() => user.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index('accred_period_docs_idx').on(t.periodId, t.tsSlot)],
);

export const accreditationAudits = pgTable('accreditation_audits', {
  id: uuid('id').defaultRandom().primaryKey(),
  periodId: uuid('period_id')
    .notNull()
    .references(() => accreditationPeriods.id, { onDelete: 'cascade' }),
  cycleId: uuid('cycle_id')
    .notNull()
    .references(() => academicCycles.id, { onDelete: 'restrict' }),
  auditDate: date('audit_date').notNull(),
  status: varchar('status', { length: 40 }).default('SCHEDULED').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const accreditationAuditAssignments = pgTable(
  'accreditation_audit_assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    auditId: uuid('audit_id')
      .notNull()
      .references(() => accreditationAudits.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: asesorRoleEnum('role').notNull(),
  },
);

export const accreditationAuditScores = pgTable('accreditation_audit_scores', {
  id: uuid('id').defaultRandom().primaryKey(),
  auditId: uuid('audit_id')
    .notNull()
    .references(() => accreditationAudits.id, { onDelete: 'cascade' }),
  criteriaId: uuid('criteria_id')
    .notNull()
    .references(() => accreditationCriteria.id, { onDelete: 'cascade' }),
  score: smallint('score').notNull(),
  weightedScore: numeric('weighted_score', { precision: 6, scale: 2 })
    .default('0.00')
    .notNull(),
  notes: text('notes'),
  rtlPlan: text('rtl_plan'),
  improvementPlan: text('improvement_plan'),
  assessedBy: varchar('assessed_by', { length: 36 }).references(() => user.id, {
    onDelete: 'set null',
  }),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});
