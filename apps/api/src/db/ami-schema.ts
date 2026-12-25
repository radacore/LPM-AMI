import {
  date,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { user } from './auth-schema';
import { documents } from './document-schema';
import {
  amiAssignmentRoleEnum,
  amiFindingTypeEnum,
  amiScheduleStatusEnum,
  ledStatusEnum,
  rtlVerificationStatusEnum,
} from './enums';
import { orgUnits, positions } from './org-schema';
import { academicCycles, spmiStandardItems, spmiVersions } from './spmi-schema';

export const amiSchedules = pgTable(
  'ami_schedules',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    cycleId: uuid('cycle_id')
      .notNull()
      .references(() => academicCycles.id, { onDelete: 'restrict' }),
    unitId: uuid('unit_id')
      .notNull()
      .references(() => orgUnits.id, { onDelete: 'restrict' }),
    versionId: uuid('version_id')
      .notNull()
      .references(() => spmiVersions.id, { onDelete: 'restrict' }),
    auditDate: date('audit_date').notNull(),
    skAuditorUrl: text('sk_auditor_url'),
    kodeEtikUrl: text('kode_etik_url'),
    deliveryLetterPath: text('delivery_letter_path'),
    status: amiScheduleStatusEnum('status').default('LED_OPEN').notNull(),
    observerNotes: text('observer_notes'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex('ami_schedules_cycle_unit_uidx').on(t.cycleId, t.unitId),
    index('ami_schedules_unit_idx').on(t.unitId),
  ],
);

export const amiAssignments = pgTable(
  'ami_assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    scheduleId: uuid('schedule_id')
      .notNull()
      .references(() => amiSchedules.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: amiAssignmentRoleEnum('role').notNull(),
  },
  (t) => [index('ami_assignments_sched_idx').on(t.scheduleId)],
);

export const amiEvaluations = pgTable(
  'ami_evaluations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    scheduleId: uuid('schedule_id')
      .notNull()
      .references(() => amiSchedules.id, { onDelete: 'cascade' }),
    standardItemId: uuid('standard_item_id')
      .notNull()
      .references(() => spmiStandardItems.id, { onDelete: 'restrict' }),
    targetAchievement: text('target_achievement'),
    realizationNarrative: text('realization_narrative'),
    realizationPercent: numeric('realization_percent', {
      precision: 5,
      scale: 2,
    }),
    ledStatus: ledStatusEnum('led_status').default('DRAFT').notNull(),
    ledSubmittedBy: varchar('led_submitted_by', { length: 36 }).references(
      () => user.id,
      { onDelete: 'set null' },
    ),
    ledSubmittedAt: timestamp('led_submitted_at', { withTimezone: true }),
    checklistNotes: text('checklist_notes'),
    observationNotes: text('observation_notes'),
    findingType: amiFindingTypeEnum('finding_type'),
    findingDescription: text('finding_description'),
    rootCause: text('root_cause'),
    recommendation: text('recommendation'),
    improvementOpportunity: text('improvement_opportunity'),
    auditedBy: varchar('audited_by', { length: 36 }).references(() => user.id, {
      onDelete: 'set null',
    }),
    auditedAt: timestamp('audited_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex('ami_eval_schedule_item_uidx').on(
      t.scheduleId,
      t.standardItemId,
    ),
    index('ami_eval_finding_type_idx').on(t.scheduleId, t.findingType),
  ],
);

export const amiEvaluationDocuments = pgTable('ami_evaluation_documents', {
  id: uuid('id').defaultRandom().primaryKey(),
  evaluationId: uuid('evaluation_id')
    .notNull()
    .references(() => amiEvaluations.id, { onDelete: 'cascade' }),
  documentId: uuid('document_id')
    .notNull()
    .references(() => documents.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const amiRtls = pgTable('ami_rtls', {
  id: uuid('id').defaultRandom().primaryKey(),
  evaluationId: uuid('evaluation_id')
    .notNull()
    .unique()
    .references(() => amiEvaluations.id, { onDelete: 'cascade' }),
  actionPlan: text('action_plan').notNull(),
  picPositionId: uuid('pic_position_id')
    .notNull()
    .references(() => positions.id, { onDelete: 'restrict' }),
  picUserId: varchar('pic_user_id', { length: 36 }).references(() => user.id, {
    onDelete: 'set null',
  }),
  plannedDate: date('planned_date').notNull(),
  executionResult: text('execution_result'),
  executedDate: date('executed_date'),
  verificationStatus: rtlVerificationStatusEnum('verification_status')
    .default('PLANNED')
    .notNull(),
  verifiedBy: varchar('verified_by', { length: 36 }).references(() => user.id, {
    onDelete: 'set null',
  }),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  verifierNotes: text('verifier_notes'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const amiRtlDocuments = pgTable('ami_rtl_documents', {
  id: uuid('id').defaultRandom().primaryKey(),
  rtlId: uuid('rtl_id')
    .notNull()
    .references(() => amiRtls.id, { onDelete: 'cascade' }),
  documentId: uuid('document_id')
    .notNull()
    .references(() => documents.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const amiImprovements = pgTable('ami_improvements', {
  id: uuid('id').defaultRandom().primaryKey(),
  evaluationId: uuid('evaluation_id')
    .notNull()
    .unique()
    .references(() => amiEvaluations.id, { onDelete: 'cascade' }),
  improvementPlan: text('improvement_plan').notNull(),
  picPositionId: uuid('pic_position_id')
    .notNull()
    .references(() => positions.id, { onDelete: 'restrict' }),
  plannedDate: date('planned_date').notNull(),
  status: varchar('status', { length: 40 }).default('PLANNED').notNull(),
  createdBy: varchar('created_by', { length: 36 }).references(() => user.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});
