import {
  RESPONDENT_GROUP_LABELS,
  type RespondentGroup,
  RoleAccess,
} from '@workspace/shared';
import { and, asc, desc, eq, inArray, or } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { ConflictError, NotFoundError } from '@/common/errors/app-error';
import { authPlugin, resolveAllowedUnitIds } from '@/common/middleware/auth';
import {
  academicCycles,
  db,
  orgUnits,
  surveyPeriods,
  surveyQuestions,
  surveyResponseAnswers,
  surveyResponses,
  surveyTemplates,
} from '@/db';
import { jsonResponse } from '@/internal/presenter/json';

const CHOICE_SCORES: Record<'A' | 'B' | 'C' | 'D' | 'E', number> = {
  A: 5,
  B: 4,
  C: 3,
  D: 2,
  E: 1,
};

export const surveyHandler = new Elysia({ prefix: '/internal/surveys' })
  .use(authPlugin)
  .get(
    '/templates',
    async ({ currentUser, set }) => {
      const allowedUnits = await resolveAllowedUnitIds(currentUser!);
      const scopeWhere =
        allowedUnits === null
          ? undefined
          : allowedUnits.length > 0
            ? or(
                inArray(surveyTemplates.unitId, allowedUnits),
                inArray(orgUnits.unitType, ['UNIVERSITY', 'INSTITUTE']),
              )
            : inArray(orgUnits.unitType, ['UNIVERSITY', 'INSTITUTE']);

      const templates = await db
        .select({
          tpl: surveyTemplates,
          unitName: orgUnits.name,
        })
        .from(surveyTemplates)
        .innerJoin(orgUnits, eq(surveyTemplates.unitId, orgUnits.id))
        .where(scopeWhere)
        .orderBy(desc(surveyTemplates.createdAt));

      const questions = await db
        .select()
        .from(surveyQuestions)
        .orderBy(asc(surveyQuestions.sortOrder));

      return jsonResponse({
        set,
        message: 'Survey templates retrieved',
        data: templates.map((r) => {
          const qs = questions.filter((q) => q.templateId === r.tpl.id);
          return {
            id: r.tpl.id,
            unit_id: r.tpl.unitId,
            unit_name: r.unitName,
            category_name: r.tpl.categoryName,
            code: r.tpl.code,
            title: r.tpl.title,
            description: r.tpl.description,
            is_active: r.tpl.isActive,
            questions_count: qs.length,
            questions: qs.map((q) => ({
              id: q.id,
              template_id: q.templateId,
              sort_order: q.sortOrder,
              question_text: q.questionText,
              option_a: q.optionA,
              option_b: q.optionB,
              option_c: q.optionC,
              option_d: q.optionD,
              option_e: q.optionE,
            })),
          };
        }),
      });
    },
    { isAuth: true },
  )
  .post(
    '/templates',
    async ({ currentUser, body, set }) => {
      const [created] = await db
        .insert(surveyTemplates)
        .values({
          unitId: body.unit_id || currentUser!.unit_id!,
          categoryName: body.category_name.trim(),
          code: body.code.trim(),
          title: body.title.trim(),
          description: body.description?.trim() || null,
          isActive: true,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Master kuesioner berhasil ditambahkan',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [
        RoleAccess.SUPER_ADMIN,
        RoleAccess.ADMIN_LPM,
        RoleAccess.UPM,
        RoleAccess.GKM,
      ],
      body: t.Object({
        unit_id: t.Optional(t.String()),
        category_name: t.String({ minLength: 2 }),
        code: t.String({ minLength: 2 }),
        title: t.String({ minLength: 2 }),
        description: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .post(
    '/templates/:id/questions',
    async ({ params, body, set }) => {
      const [created] = await db
        .insert(surveyQuestions)
        .values({
          templateId: params.id,
          sortOrder: body.sort_order ?? 1,
          questionText: body.question_text.trim(),
          optionA: body.option_a.trim(),
          optionB: body.option_b.trim(),
          optionC: body.option_c?.trim() || null,
          optionD: body.option_d?.trim() || null,
          optionE: body.option_e?.trim() || null,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Pertanyaan berhasil ditambahkan',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [
        RoleAccess.SUPER_ADMIN,
        RoleAccess.ADMIN_LPM,
        RoleAccess.UPM,
        RoleAccess.GKM,
      ],
      body: t.Object({
        sort_order: t.Optional(t.Number()),
        question_text: t.String({ minLength: 3 }),
        option_a: t.String({ minLength: 1 }),
        option_b: t.String({ minLength: 1 }),
        option_c: t.Optional(t.Nullable(t.String())),
        option_d: t.Optional(t.Nullable(t.String())),
        option_e: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .get(
    '/periods',
    async ({ currentUser, set }) => {
      const allowedUnits = await resolveAllowedUnitIds(currentUser!);
      const scopeWhere =
        allowedUnits === null
          ? undefined
          : allowedUnits.length > 0
            ? or(
                inArray(surveyPeriods.unitId, allowedUnits),
                inArray(orgUnits.unitType, ['UNIVERSITY', 'INSTITUTE']),
              )
            : inArray(orgUnits.unitType, ['UNIVERSITY', 'INSTITUTE']);

      const periods = await db
        .select({
          p: surveyPeriods,
          cycleYear: academicCycles.yearLabel,
          cycleSem: academicCycles.semester,
          unitName: orgUnits.name,
          tplTitle: surveyTemplates.title,
        })
        .from(surveyPeriods)
        .innerJoin(academicCycles, eq(surveyPeriods.cycleId, academicCycles.id))
        .innerJoin(orgUnits, eq(surveyPeriods.unitId, orgUnits.id))
        .innerJoin(
          surveyTemplates,
          eq(surveyPeriods.templateId, surveyTemplates.id),
        )
        .where(scopeWhere)
        .orderBy(desc(surveyPeriods.createdAt));

      const responses = await db.select().from(surveyResponses);

      return jsonResponse({
        set,
        message: 'Survey periods retrieved',
        data: periods.map((row) => {
          const periodResps = responses.filter(
            (r) => r.periodId === row.p.id,
          );
          return {
            id: row.p.id,
            cycle_id: row.p.cycleId,
            cycle_label: `${row.cycleYear} (${row.cycleSem})`,
            unit_id: row.p.unitId,
            unit_name: row.unitName,
            template_id: row.p.templateId,
            template_title: row.tplTitle,
            target_respondents: row.p.targetRespondents,
            is_active: row.p.isActive,
            responses_count: periodResps.length,
            already_submitted: periodResps.some(
              (r) => r.respondentUserId === currentUser!.id,
            ),
          };
        }),
      });
    },
    { isAuth: true },
  )
  .post(
    '/periods',
    async ({ currentUser, body, set }) => {
      const [created] = await db
        .insert(surveyPeriods)
        .values({
          cycleId: body.cycle_id,
          unitId: body.unit_id || currentUser!.unit_id!,
          templateId: body.template_id,
          targetRespondents: body.target_respondents as RespondentGroup[],
          isActive: body.is_active ?? true,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Periode survei berhasil dibuat',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [
        RoleAccess.SUPER_ADMIN,
        RoleAccess.ADMIN_LPM,
        RoleAccess.UPM,
        RoleAccess.GKM,
      ],
      body: t.Object({
        cycle_id: t.String(),
        unit_id: t.Optional(t.String()),
        template_id: t.String(),
        target_respondents: t.Array(t.String()),
        is_active: t.Optional(t.Boolean()),
      }),
    },
  )
  .post(
    '/periods/:id/respond',
    async ({ params, currentUser, body, set }) => {
      const existing = await db
        .select()
        .from(surveyResponses)
        .where(
          and(
            eq(surveyResponses.periodId, params.id),
            eq(surveyResponses.respondentUserId, currentUser!.id),
          ),
        )
        .limit(1);

      if (existing.length > 0) {
        throw new ConflictError(
          'Anda sudah mengisi survei pada periode ini',
        );
      }

      const [resp] = await db
        .insert(surveyResponses)
        .values({
          periodId: params.id,
          respondentUserId: currentUser!.id,
          respondentGroup: body.respondent_group,
        })
        .returning();

      if (body.answers.length > 0) {
        await db.insert(surveyResponseAnswers).values(
          body.answers.map((a) => ({
            responseId: resp.id,
            questionId: a.question_id,
            choice: a.choice,
            score: CHOICE_SCORES[a.choice],
          })),
        );
      }

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Terima kasih! Jawaban survei Anda telah tersimpan.',
      });
    },
    {
      isAuth: true,
      hasRole: [
        RoleAccess.RESPONDEN,
        RoleAccess.GKM,
        RoleAccess.KAPRODI,
        RoleAccess.UPM,
        RoleAccess.PIMPINAN_PIC,
      ],
      body: t.Object({
        respondent_group: t.Union([
          t.Literal('MAHASISWA'),
          t.Literal('DOSEN'),
          t.Literal('TENDIK'),
          t.Literal('ALUMNI'),
          t.Literal('STAKEHOLDER'),
        ]),
        answers: t.Array(
          t.Object({
            question_id: t.String(),
            choice: t.Union([
              t.Literal('A'),
              t.Literal('B'),
              t.Literal('C'),
              t.Literal('D'),
              t.Literal('E'),
            ]),
          }),
        ),
      }),
    },
  )
  .get(
    '/periods/:id/recap',
    async ({ params, set }) => {
      const [row] = await db
        .select({
          p: surveyPeriods,
          cycleYear: academicCycles.yearLabel,
          cycleSem: academicCycles.semester,
          unitName: orgUnits.name,
          tplTitle: surveyTemplates.title,
        })
        .from(surveyPeriods)
        .innerJoin(academicCycles, eq(surveyPeriods.cycleId, academicCycles.id))
        .innerJoin(orgUnits, eq(surveyPeriods.unitId, orgUnits.id))
        .innerJoin(
          surveyTemplates,
          eq(surveyPeriods.templateId, surveyTemplates.id),
        )
        .where(eq(surveyPeriods.id, params.id))
        .limit(1);

      if (!row) throw new NotFoundError('Periode survei tidak ditemukan');

      const [questions, responses] = await Promise.all([
        db
          .select()
          .from(surveyQuestions)
          .where(eq(surveyQuestions.templateId, row.p.templateId))
          .orderBy(asc(surveyQuestions.sortOrder)),
        db
          .select()
          .from(surveyResponses)
          .where(eq(surveyResponses.periodId, params.id)),
      ]);

      const allAnswers = await db.select().from(surveyResponseAnswers);
      const respIdSet = new Set(responses.map((r) => r.id));
      const periodAnswers = allAnswers.filter((a) =>
        respIdSet.has(a.responseId),
      );

      const totalResp = responses.length;
      const groups: RespondentGroup[] = [
        'MAHASISWA',
        'DOSEN',
        'TENDIK',
        'ALUMNI',
        'STAKEHOLDER',
      ];
      const byGroup = groups.map((g) => {
        const count = responses.filter((r) => r.respondentGroup === g).length;
        return {
          group: g,
          label: RESPONDENT_GROUP_LABELS[g],
          count,
          percent: totalResp > 0 ? Math.round((count / totalResp) * 100) : 0,
        };
      });

      const choices: ('A' | 'B' | 'C' | 'D' | 'E')[] = [
        'A',
        'B',
        'C',
        'D',
        'E',
      ];
      const totalAns = periodAnswers.length;
      const byChoice = choices.map((c) => {
        const count = periodAnswers.filter((a) => a.choice === c).length;
        return {
          choice: c,
          count,
          percent: totalAns > 0 ? Math.round((count / totalAns) * 100) : 0,
        };
      });

      const avgScore =
        totalAns > 0
          ? Number(
              (
                periodAnswers.reduce((acc, a) => acc + a.score, 0) / totalAns
              ).toFixed(2),
            )
          : 0;

      const qRecap = questions.map((q) => {
        const qAns = periodAnswers.filter((a) => a.questionId === q.id);
        const counts = {
          A: qAns.filter((a) => a.choice === 'A').length,
          B: qAns.filter((a) => a.choice === 'B').length,
          C: qAns.filter((a) => a.choice === 'C').length,
          D: qAns.filter((a) => a.choice === 'D').length,
          E: qAns.filter((a) => a.choice === 'E').length,
        };
        const average =
          qAns.length > 0
            ? Number(
                (qAns.reduce((s, a) => s + a.score, 0) / qAns.length).toFixed(2),
              )
            : 0;
        return {
          question_id: q.id,
          sort_order: q.sortOrder,
          question_text: q.questionText,
          counts,
          average,
        };
      });

      return jsonResponse({
        set,
        message: 'Rekap survei retrieved',
        data: {
          period: {
            id: row.p.id,
            cycle_id: row.p.cycleId,
            cycle_label: `${row.cycleYear} (${row.cycleSem})`,
            unit_id: row.p.unitId,
            unit_name: row.unitName,
            template_id: row.p.templateId,
            template_title: row.tplTitle,
            target_respondents: row.p.targetRespondents,
            is_active: row.p.isActive,
          },
          total_respondents: totalResp,
          average_score: avgScore,
          by_group: byGroup,
          by_choice: byChoice,
          questions: qRecap,
        },
      });
    },
    { isAuth: true },
  );
