import type { RespondentGroup } from '@workspace/shared';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { user } from './auth-schema';
import { respondentGroupEnum, surveyChoiceEnum } from './enums';
import { orgUnits } from './org-schema';
import { academicCycles } from './spmi-schema';

export const surveyTemplates = pgTable('survey_templates', {
  id: uuid('id').defaultRandom().primaryKey(),
  unitId: uuid('unit_id')
    .notNull()
    .references(() => orgUnits.id, { onDelete: 'cascade' }),
  categoryName: varchar('category_name', { length: 150 }).notNull(),
  code: varchar('code', { length: 60 }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const surveyQuestions = pgTable(
  'survey_questions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    templateId: uuid('template_id')
      .notNull()
      .references(() => surveyTemplates.id, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').default(1).notNull(),
    questionText: text('question_text').notNull(),
    optionA: text('option_a').notNull(),
    optionB: text('option_b').notNull(),
    optionC: text('option_c'),
    optionD: text('option_d'),
    optionE: text('option_e'),
  },
  (t) => [index('survey_questions_tpl_idx').on(t.templateId)],
);

export const surveyPeriods = pgTable(
  'survey_periods',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    cycleId: uuid('cycle_id')
      .notNull()
      .references(() => academicCycles.id, { onDelete: 'restrict' }),
    unitId: uuid('unit_id')
      .notNull()
      .references(() => orgUnits.id, { onDelete: 'cascade' }),
    templateId: uuid('template_id')
      .notNull()
      .references(() => surveyTemplates.id, { onDelete: 'cascade' }),
    targetRespondents: jsonb('target_respondents')
      .$type<RespondentGroup[]>()
      .default(['MAHASISWA'])
      .notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index('survey_periods_unit_idx').on(t.unitId, t.isActive)],
);

export const surveyResponses = pgTable(
  'survey_responses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    periodId: uuid('period_id')
      .notNull()
      .references(() => surveyPeriods.id, { onDelete: 'cascade' }),
    respondentUserId: varchar('respondent_user_id', { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    respondentGroup: respondentGroupEnum('respondent_group').notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex('survey_resp_period_user_uidx').on(
      t.periodId,
      t.respondentUserId,
    ),
    index('survey_resp_group_idx').on(t.periodId, t.respondentGroup),
  ],
);

export const surveyResponseAnswers = pgTable(
  'survey_response_answers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    responseId: uuid('response_id')
      .notNull()
      .references(() => surveyResponses.id, { onDelete: 'cascade' }),
    questionId: uuid('question_id')
      .notNull()
      .references(() => surveyQuestions.id, { onDelete: 'cascade' }),
    choice: surveyChoiceEnum('choice').notNull(),
    score: smallint('score').notNull(),
  },
  (t) => [index('survey_ans_q_choice_idx').on(t.questionId, t.choice)],
);
