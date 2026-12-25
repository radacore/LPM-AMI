import { RoleAccess } from '@workspace/shared';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { ForbiddenError } from '@/common/errors/app-error';
import { authPlugin, resolveAllowedUnitIds } from '@/common/middleware/auth';
import {
  academicCycles,
  accreditationAuditAssignments,
  accreditationAuditScores,
  accreditationAudits,
  accreditationCategories,
  accreditationCriteria,
  accreditationPeriodDocuments,
  accreditationPeriods,
  db,
  documentCategories,
  documents,
  orgUnits,
  user,
} from '@/db';
import { jsonResponse } from '@/internal/presenter/json';

export const accreditationHandler = new Elysia({
  prefix: '/internal/accreditation',
})
  .use(authPlugin)
  .get(
    '/categories',
    async ({ set }) => {
      const cats = await db
        .select()
        .from(accreditationCategories)
        .orderBy(asc(accreditationCategories.code));
      const crits = await db.select().from(accreditationCriteria);

      return jsonResponse({
        set,
        message: 'Kategori akreditasi retrieved',
        data: cats.map((c) => ({
          id: c.id,
          code: c.code,
          name: c.name,
          agency: c.agency,
          degree_level: c.degreeLevel,
          description: c.description,
          criteria_count: crits.filter((x) => x.categoryId === c.id).length,
        })),
      });
    },
    { isAuth: true },
  )
  .post(
    '/categories',
    async ({ body, set }) => {
      const [created] = await db
        .insert(accreditationCategories)
        .values({
          code: body.code.trim(),
          name: body.name.trim(),
          agency: body.agency.trim(),
          degreeLevel: body.degree_level?.trim() || null,
          description: body.description?.trim() || null,
          isActive: true,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Kategori akreditasi berhasil ditambahkan',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM],
      body: t.Object({
        code: t.String({ minLength: 2 }),
        name: t.String({ minLength: 2 }),
        agency: t.String({ minLength: 2 }),
        degree_level: t.Optional(t.Nullable(t.String())),
        description: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .get(
    '/categories/:id/criteria',
    async ({ params, set }) => {
      const rows = await db
        .select()
        .from(accreditationCriteria)
        .where(eq(accreditationCriteria.categoryId, params.id))
        .orderBy(asc(accreditationCriteria.itemCode));

      return jsonResponse({
        set,
        message: 'Kriteria akreditasi retrieved',
        data: rows.map((r) => ({
          id: r.id,
          category_id: r.categoryId,
          criteria_group: r.criteriaGroup,
          item_code: r.itemCode,
          sub_element: r.subElement,
          weight: Number(r.weight),
          description: r.description,
          score_4_desc: r.score4Desc,
          score_3_desc: r.score3Desc,
          score_2_desc: r.score2Desc,
          score_1_desc: r.score1Desc,
          required_docs_note: r.requiredDocsNote,
        })),
      });
    },
    { isAuth: true },
  )
  .post(
    '/categories/:id/criteria',
    async ({ params, body, set }) => {
      const [created] = await db
        .insert(accreditationCriteria)
        .values({
          categoryId: params.id,
          criteriaGroup: body.criteria_group.trim(),
          itemCode: body.item_code.trim(),
          subElement: body.sub_element?.trim() || null,
          weight: String(body.weight ?? 1),
          description: body.description.trim(),
          score4Desc: body.score_4_desc ?? null,
          score3Desc: body.score_3_desc ?? null,
          score2Desc: body.score_2_desc ?? null,
          score1Desc: body.score_1_desc ?? null,
          requiredDocsNote: body.required_docs_note ?? null,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Kriteria akreditasi berhasil ditambahkan',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM],
      body: t.Object({
        criteria_group: t.String({ minLength: 2 }),
        item_code: t.String({ minLength: 1 }),
        sub_element: t.Optional(t.Nullable(t.String())),
        weight: t.Optional(t.Number()),
        description: t.String({ minLength: 3 }),
        score_4_desc: t.Optional(t.Nullable(t.String())),
        score_3_desc: t.Optional(t.Nullable(t.String())),
        score_2_desc: t.Optional(t.Nullable(t.String())),
        score_1_desc: t.Optional(t.Nullable(t.String())),
        required_docs_note: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .get(
    '/periods',
    async ({ currentUser, set }) => {
      const allowedUnits = await resolveAllowedUnitIds(currentUser!);
      if (allowedUnits !== null && allowedUnits.length === 0) {
        return jsonResponse({
          set,
          message: 'Periode akreditasi retrieved',
          data: [],
        });
      }
      const whereClause =
        allowedUnits !== null
          ? inArray(accreditationPeriods.unitId, allowedUnits)
          : undefined;

      const rows = await db
        .select({
          p: accreditationPeriods,
          unitName: orgUnits.name,
          catName: accreditationCategories.name,
        })
        .from(accreditationPeriods)
        .innerJoin(orgUnits, eq(accreditationPeriods.unitId, orgUnits.id))
        .innerJoin(
          accreditationCategories,
          eq(accreditationPeriods.categoryId, accreditationCategories.id),
        )
        .where(whereClause)
        .orderBy(desc(accreditationPeriods.createdAt));

      const docs = await db.select().from(accreditationPeriodDocuments);

      return jsonResponse({
        set,
        message: 'Periode akreditasi retrieved',
        data: rows.map((r) => ({
          id: r.p.id,
          unit_id: r.p.unitId,
          unit_name: r.unitName,
          category_id: r.p.categoryId,
          category_name: r.catName,
          ts_year: r.p.tsYear,
          ts_1_year: r.p.ts1Year,
          ts_2_year: r.p.ts2Year,
          ts_3_year: r.p.ts3Year,
          ts_4_year: r.p.ts4Year,
          status: r.p.status,
          documents_count: docs.filter((d) => d.periodId === r.p.id).length,
        })),
      });
    },
    { isAuth: true },
  )
  .post(
    '/periods',
    async ({ currentUser, body, set }) => {
      const [created] = await db
        .insert(accreditationPeriods)
        .values({
          unitId: body.unit_id || currentUser!.unit_id!,
          categoryId: body.category_id,
          tsYear: body.ts_year,
          ts1Year: body.ts_1_year || null,
          ts2Year: body.ts_2_year || null,
          ts3Year: body.ts_3_year || null,
          ts4Year: body.ts_4_year || null,
          createdBy: currentUser!.id,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Periode dokumen akreditasi berhasil dibuat',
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
        RoleAccess.KAPRODI,
      ],
      body: t.Object({
        unit_id: t.Optional(t.String()),
        category_id: t.String(),
        ts_year: t.String(),
        ts_1_year: t.Optional(t.Nullable(t.String())),
        ts_2_year: t.Optional(t.Nullable(t.String())),
        ts_3_year: t.Optional(t.Nullable(t.String())),
        ts_4_year: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .get(
    '/periods/:id/documents',
    async ({ params, set }) => {
      const rows = await db
        .select({
          link: accreditationPeriodDocuments,
          doc: documents,
          catName: documentCategories.name,
          unitName: orgUnits.name,
        })
        .from(accreditationPeriodDocuments)
        .innerJoin(
          documents,
          eq(accreditationPeriodDocuments.documentId, documents.id),
        )
        .innerJoin(
          documentCategories,
          eq(documents.categoryId, documentCategories.id),
        )
        .innerJoin(orgUnits, eq(documents.unitId, orgUnits.id))
        .where(eq(accreditationPeriodDocuments.periodId, params.id))
        .orderBy(desc(accreditationPeriodDocuments.createdAt));

      return jsonResponse({
        set,
        message: 'Dokumen periode akreditasi retrieved',
        data: rows.map((r) => ({
          id: r.link.id,
          period_id: r.link.periodId,
          ts_slot: r.link.tsSlot,
          criteria_group: r.link.criteriaGroup,
          source_type: r.link.sourceType,
          document: {
            id: r.doc.id,
            unit_id: r.doc.unitId,
            unit_name: r.unitName,
            category_id: r.doc.categoryId,
            category_name: r.catName,
            version_id: r.doc.versionId,
            doc_scope: r.doc.docScope,
            code: r.doc.code,
            title: r.doc.title,
            description: r.doc.description,
            external_url: r.doc.externalUrl,
            storage_driver: r.doc.storageDriver,
            file_path: r.doc.filePath,
            file_name: r.doc.fileName,
            file_size_bytes: r.doc.fileSizeBytes,
            is_active: r.doc.isActive,
            created_at: r.doc.createdAt.toISOString(),
          },
        })),
      });
    },
    { isAuth: true },
  )
  .post(
    '/periods/:id/documents',
    async ({ params, currentUser, body, set }) => {
      const [created] = await db
        .insert(accreditationPeriodDocuments)
        .values({
          periodId: params.id,
          tsSlot: body.ts_slot ?? 0,
          criteriaGroup: body.criteria_group,
          documentId: body.document_id,
          sourceType: body.source_type ?? 'MANUAL',
          createdBy: currentUser!.id,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Dokumen akreditasi berhasil ditautkan',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [
        RoleAccess.ADMIN_LPM,
        RoleAccess.UPM,
        RoleAccess.GKM,
        RoleAccess.KAPRODI,
      ],
      body: t.Object({
        ts_slot: t.Optional(t.Number()),
        criteria_group: t.String(),
        document_id: t.String(),
        source_type: t.Optional(
          t.Union([
            t.Literal('MANUAL'),
            t.Literal('REFERENSI_SPMI'),
            t.Literal('REFERENSI_INDUK'),
          ]),
        ),
      }),
    },
  )
  .delete(
    '/period-documents/:id',
    async ({ params, set }) => {
      await db
        .delete(accreditationPeriodDocuments)
        .where(eq(accreditationPeriodDocuments.id, params.id));

      return jsonResponse({
        set,
        message: 'Tautan dokumen berhasil dihapus',
      });
    },
    {
      isAuth: true,
      hasRole: [
        RoleAccess.ADMIN_LPM,
        RoleAccess.UPM,
        RoleAccess.GKM,
        RoleAccess.KAPRODI,
      ],
    },
  )
  .get(
    '/audits',
    async ({ currentUser, set }) => {
      const allowedUnits = await resolveAllowedUnitIds(currentUser!);

      const allAudits = await db
        .select({
          audit: accreditationAudits,
          period: accreditationPeriods,
          unitName: orgUnits.name,
          catName: accreditationCategories.name,
          cycleYear: academicCycles.yearLabel,
          cycleSem: academicCycles.semester,
        })
        .from(accreditationAudits)
        .innerJoin(
          accreditationPeriods,
          eq(accreditationAudits.periodId, accreditationPeriods.id),
        )
        .innerJoin(orgUnits, eq(accreditationPeriods.unitId, orgUnits.id))
        .innerJoin(
          accreditationCategories,
          eq(accreditationPeriods.categoryId, accreditationCategories.id),
        )
        .innerJoin(
          academicCycles,
          eq(accreditationAudits.cycleId, academicCycles.id),
        )
        .orderBy(desc(accreditationAudits.auditDate));

      const [assignments, scores, crits] = await Promise.all([
        db
          .select({ a: accreditationAuditAssignments, userName: user.name })
          .from(accreditationAuditAssignments)
          .innerJoin(user, eq(accreditationAuditAssignments.userId, user.id)),
        db.select().from(accreditationAuditScores),
        db.select().from(accreditationCriteria),
      ]);

      let audits = allAudits;
      if (currentUser!.role_access === RoleAccess.ASESOR) {
        const assignedAuditIds = new Set(
          assignments
            .filter((x) => x.a.userId === currentUser!.id)
            .map((x) => x.a.auditId),
        );
        audits = audits.filter((row) => assignedAuditIds.has(row.audit.id));
      } else if (allowedUnits !== null) {
        audits = audits.filter((row) =>
          allowedUnits.includes(row.period.unitId),
        );
      }

      return jsonResponse({
        set,
        message: 'Audit akreditasi retrieved',
        data: audits.map((row) => {
          const asg = assignments.filter((x) => x.a.auditId === row.audit.id);
          const sc = scores.filter((s) => s.auditId === row.audit.id);
          const catCrits = crits.filter(
            (c) => c.categoryId === row.period.categoryId,
          );
          return {
            id: row.audit.id,
            period_id: row.audit.periodId,
            unit_name: row.unitName,
            category_name: row.catName,
            ts_year: row.period.tsYear,
            cycle_label: `${row.cycleYear} (${row.cycleSem})`,
            audit_date: row.audit.auditDate,
            status: row.audit.status,
            asesor_1_name:
              asg.find((x) => x.a.role === 'ASESOR_1')?.userName ?? null,
            asesor_2_name:
              asg.find((x) => x.a.role === 'ASESOR_2')?.userName ?? null,
            total_weighted_score: Number(
              sc.reduce((s, x) => s + Number(x.weightedScore), 0).toFixed(2),
            ),
            max_weighted_score: Number(
              catCrits.reduce((s, x) => s + Number(x.weight) * 4, 0).toFixed(2),
            ),
          };
        }),
      });
    },
    { isAuth: true },
  )
  .get(
    '/audits/:id/scores',
    async ({ params, currentUser, set }) => {
      const [auditRow] = await db
        .select({
          audit: accreditationAudits,
          categoryId: accreditationPeriods.categoryId,
          unitId: accreditationPeriods.unitId,
        })
        .from(accreditationAudits)
        .innerJoin(
          accreditationPeriods,
          eq(accreditationAudits.periodId, accreditationPeriods.id),
        )
        .where(eq(accreditationAudits.id, params.id))
        .limit(1);

      if (!auditRow) {
        return jsonResponse({ set, message: 'OK', data: [] });
      }

      if (currentUser!.role_access === RoleAccess.ASESOR) {
        const [asg] = await db
          .select()
          .from(accreditationAuditAssignments)
          .where(
            and(
              eq(accreditationAuditAssignments.auditId, params.id),
              eq(accreditationAuditAssignments.userId, currentUser!.id),
            ),
          )
          .limit(1);
        if (!asg) {
          throw new ForbiddenError(
            'Anda tidak ditugaskan pada audit akreditasi ini',
          );
        }
      } else {
        const allowedUnits = await resolveAllowedUnitIds(currentUser!);
        if (allowedUnits !== null && !allowedUnits.includes(auditRow.unitId)) {
          throw new ForbiddenError(
            'Anda tidak memiliki akses ke audit akreditasi unit ini',
          );
        }
      }

      const [crits, scores] = await Promise.all([
        db
          .select()
          .from(accreditationCriteria)
          .where(eq(accreditationCriteria.categoryId, auditRow.categoryId))
          .orderBy(asc(accreditationCriteria.itemCode)),
        db
          .select()
          .from(accreditationAuditScores)
          .where(eq(accreditationAuditScores.auditId, params.id)),
      ]);

      const scoreMap = new Map(scores.map((s) => [s.criteriaId, s]));

      return jsonResponse({
        set,
        message: 'Skor audit akreditasi retrieved',
        data: crits.map((c) => {
          const s = scoreMap.get(c.id);
          return {
            criteria_id: c.id,
            criteria_group: c.criteriaGroup,
            item_code: c.itemCode,
            description: c.description,
            weight: Number(c.weight),
            score: s?.score ?? null,
            weighted_score: s ? Number(s.weightedScore) : 0,
            notes: s?.notes ?? null,
            rtl_plan: s?.rtlPlan ?? null,
            improvement_plan: s?.improvementPlan ?? null,
          };
        }),
      });
    },
    { isAuth: true },
  )
  .put(
    '/audits/:id/scores',
    async ({ params, currentUser, body, set }) => {
      const [asg] = await db
        .select()
        .from(accreditationAuditAssignments)
        .where(
          and(
            eq(accreditationAuditAssignments.auditId, params.id),
            eq(accreditationAuditAssignments.userId, currentUser!.id),
          ),
        )
        .limit(1);

      if (!asg) {
        throw new ForbiddenError(
          'Anda tidak ditugaskan sebagai Asesor pada audit akreditasi ini',
        );
      }

      const [crit] = await db
        .select()
        .from(accreditationCriteria)
        .where(eq(accreditationCriteria.id, body.criteria_id))
        .limit(1);

      const weight = crit ? Number(crit.weight) : 1;
      const weightedScore = (weight * body.score).toFixed(2);

      const [existing] = await db
        .select()
        .from(accreditationAuditScores)
        .where(
          and(
            eq(accreditationAuditScores.auditId, params.id),
            eq(accreditationAuditScores.criteriaId, body.criteria_id),
          ),
        )
        .limit(1);

      if (existing) {
        await db
          .update(accreditationAuditScores)
          .set({
            score: body.score,
            weightedScore,
            notes: body.notes ?? null,
            rtlPlan: body.rtl_plan ?? null,
            improvementPlan: body.improvement_plan ?? null,
            assessedBy: currentUser!.id,
            updatedAt: new Date(),
          })
          .where(eq(accreditationAuditScores.id, existing.id));
      } else {
        await db.insert(accreditationAuditScores).values({
          auditId: params.id,
          criteriaId: body.criteria_id,
          score: body.score,
          weightedScore,
          notes: body.notes ?? null,
          rtlPlan: body.rtl_plan ?? null,
          improvementPlan: body.improvement_plan ?? null,
          assessedBy: currentUser!.id,
        });
      }

      return jsonResponse({
        set,
        message: 'Penilaian asesor berhasil disimpan',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.ASESOR],
      body: t.Object({
        criteria_id: t.String(),
        score: t.Number({ minimum: 1, maximum: 4 }),
        notes: t.Optional(t.Nullable(t.String())),
        rtl_plan: t.Optional(t.Nullable(t.String())),
        improvement_plan: t.Optional(t.Nullable(t.String())),
      }),
    },
  );
