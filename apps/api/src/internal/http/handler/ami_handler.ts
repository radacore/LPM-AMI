import { RoleAccess } from '@workspace/shared';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { ForbiddenError, NotFoundError } from '@/common/errors/app-error';
import { authPlugin, resolveAllowedUnitIds } from '@/common/middleware/auth';
import {
  academicCycles,
  amiAssignments,
  amiEvaluationDocuments,
  amiEvaluations,
  amiImprovements,
  amiRtlDocuments,
  amiRtls,
  amiSchedules,
  db,
  documentCategories,
  documents,
  orgUnits,
  positions,
  spmiStandardItems,
  spmiStandards,
  user,
} from '@/db';
import { jsonResponse } from '@/internal/presenter/json';

export const amiHandler = new Elysia({ prefix: '/internal/ami' })
  .use(authPlugin)
  .get(
    '/schedules',
    async ({ currentUser, set }) => {
      const allowedUnits = await resolveAllowedUnitIds(currentUser!);

      let schedules = await db
        .select({
          sched: amiSchedules,
          cycleYear: academicCycles.yearLabel,
          cycleSem: academicCycles.semester,
          unitName: orgUnits.name,
          unitCode: orgUnits.code,
        })
        .from(amiSchedules)
        .innerJoin(academicCycles, eq(amiSchedules.cycleId, academicCycles.id))
        .innerJoin(orgUnits, eq(amiSchedules.unitId, orgUnits.id))
        .orderBy(desc(amiSchedules.auditDate));

      const allAssignments = await db
        .select({
          a: amiAssignments,
          userName: user.name,
        })
        .from(amiAssignments)
        .innerJoin(user, eq(amiAssignments.userId, user.id));

      const assignBySched = new Map<
        string,
        { id: string; user_id: string; user_name: string; role: string }[]
      >();
      for (const row of allAssignments) {
        const list = assignBySched.get(row.a.scheduleId) ?? [];
        list.push({
          id: row.a.id,
          user_id: row.a.userId,
          user_name: row.userName,
          role: row.a.role,
        });
        assignBySched.set(row.a.scheduleId, list);
      }

      if (
        currentUser!.role_access === RoleAccess.AUDITOR ||
        currentUser!.role_access === RoleAccess.OBSERVER
      ) {
        const assignedSchedIds = new Set(
          allAssignments
            .filter((x) => x.a.userId === currentUser!.id)
            .map((x) => x.a.scheduleId),
        );
        schedules = schedules.filter((s) => assignedSchedIds.has(s.sched.id));
      } else if (allowedUnits !== null) {
        schedules = schedules.filter((s) =>
          allowedUnits.includes(s.sched.unitId),
        );
      }

      const allEvals = await db.select().from(amiEvaluations);
      const allRtls = await db.select().from(amiRtls);
      const rtlByEval = new Map(allRtls.map((r) => [r.evaluationId, r]));

      return jsonResponse({
        set,
        message: 'AMI schedules retrieved',
        data: schedules.map((s) => {
          const evs = allEvals.filter((e) => e.scheduleId === s.sched.id);
          const rtls = evs
            .map((e) => rtlByEval.get(e.id))
            .filter((r): r is NonNullable<typeof r> => Boolean(r));
          return {
            id: s.sched.id,
            cycle_id: s.sched.cycleId,
            cycle_label: `${s.cycleYear} (${s.cycleSem})`,
            unit_id: s.sched.unitId,
            unit_name: s.unitName,
            unit_code: s.unitCode,
            version_id: s.sched.versionId,
            audit_date: s.sched.auditDate,
            sk_auditor_url: s.sched.skAuditorUrl,
            kode_etik_url: s.sched.kodeEtikUrl,
            status: s.sched.status,
            observer_notes: s.sched.observerNotes,
            assignments: assignBySched.get(s.sched.id) ?? [],
            stats: {
              total: evs.length,
              led_submitted: evs.filter((e) => e.ledStatus === 'SUBMITTED')
                .length,
              sesuai: evs.filter((e) => e.findingType === 'SESUAI').length,
              observasi: evs.filter((e) => e.findingType === 'OBSERVASI')
                .length,
              kts_minor: evs.filter((e) => e.findingType === 'KTS_MINOR')
                .length,
              kts_mayor: evs.filter((e) => e.findingType === 'KTS_MAYOR')
                .length,
              rtl_planned: rtls.length,
              rtl_verified: rtls.filter(
                (r) => r.verificationStatus === 'VERIFIED_CLOSED',
              ).length,
            },
          };
        }),
      });
    },
    { isAuth: true },
  )
  .post(
    '/schedules',
    async ({ body, set }) => {
      const [created] = await db
        .insert(amiSchedules)
        .values({
          cycleId: body.cycle_id,
          unitId: body.unit_id,
          versionId: body.version_id,
          auditDate: body.audit_date,
          skAuditorUrl: body.sk_auditor_url || null,
          kodeEtikUrl: body.kode_etik_url || null,
          status: 'LED_OPEN',
        })
        .returning();

      if (body.assignments?.length) {
        await db.insert(amiAssignments).values(
          body.assignments.map((a) => ({
            scheduleId: created.id,
            userId: a.user_id,
            role: a.role,
          })),
        );
      }

      // Auto-populate evaluations from standard items of this unit & version
      const stds = await db
        .select({ id: spmiStandards.id })
        .from(spmiStandards)
        .where(eq(spmiStandards.unitId, body.unit_id));

      if (stds.length > 0) {
        const items = await db
          .select({ id: spmiStandardItems.id })
          .from(spmiStandardItems)
          .where(
            inArray(
              spmiStandardItems.standardId,
              stds.map((s) => s.id),
            ),
          );
        if (items.length > 0) {
          await db.insert(amiEvaluations).values(
            items.map((item) => ({
              scheduleId: created.id,
              standardItemId: item.id,
              ledStatus: 'DRAFT' as const,
            })),
          );
        }
      }

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Jadwal AMI berhasil dibuat',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM],
      body: t.Object({
        cycle_id: t.String(),
        unit_id: t.String(),
        version_id: t.String(),
        audit_date: t.String(),
        sk_auditor_url: t.Optional(t.Nullable(t.String())),
        kode_etik_url: t.Optional(t.Nullable(t.String())),
        assignments: t.Optional(
          t.Array(
            t.Object({
              user_id: t.String(),
              role: t.Union([
                t.Literal('AUDITOR_1'),
                t.Literal('AUDITOR_2'),
                t.Literal('OBSERVER'),
              ]),
            }),
          ),
        ),
      }),
    },
  )
  .get(
    '/schedules/:id/evaluations',
    async ({ params, currentUser, set }) => {
      const [sched] = await db
        .select()
        .from(amiSchedules)
        .where(eq(amiSchedules.id, params.id))
        .limit(1);

      if (!sched) throw new NotFoundError('Jadwal AMI tidak ditemukan');

      if (
        currentUser!.role_access === RoleAccess.AUDITOR ||
        currentUser!.role_access === RoleAccess.OBSERVER
      ) {
        const [asg] = await db
          .select()
          .from(amiAssignments)
          .where(
            and(
              eq(amiAssignments.scheduleId, sched.id),
              eq(amiAssignments.userId, currentUser!.id),
            ),
          )
          .limit(1);
        if (!asg) {
          throw new ForbiddenError('Anda tidak ditugaskan pada jadwal AMI ini');
        }
      } else {
        const allowedUnits = await resolveAllowedUnitIds(currentUser!);
        if (allowedUnits !== null && !allowedUnits.includes(sched.unitId)) {
          throw new ForbiddenError(
            'Anda tidak memiliki akses ke jadwal AMI unit ini',
          );
        }
      }

      const evalRows = await db
        .select({
          ev: amiEvaluations,
          item: spmiStandardItems,
          std: spmiStandards,
        })
        .from(amiEvaluations)
        .innerJoin(
          spmiStandardItems,
          eq(amiEvaluations.standardItemId, spmiStandardItems.id),
        )
        .innerJoin(
          spmiStandards,
          eq(spmiStandardItems.standardId, spmiStandards.id),
        )
        .where(eq(amiEvaluations.scheduleId, params.id))
        .orderBy(asc(spmiStandards.sortOrder), asc(spmiStandardItems.itemNumber));

      const evalIds = evalRows.map((r) => r.ev.id);

      const [evDocs, rtls, imps, allPositions] = await Promise.all([
        evalIds.length > 0
          ? db
              .select({
                link: amiEvaluationDocuments,
                doc: documents,
                catName: documentCategories.name,
                unitName: orgUnits.name,
              })
              .from(amiEvaluationDocuments)
              .innerJoin(
                documents,
                eq(amiEvaluationDocuments.documentId, documents.id),
              )
              .innerJoin(
                documentCategories,
                eq(documents.categoryId, documentCategories.id),
              )
              .innerJoin(orgUnits, eq(documents.unitId, orgUnits.id))
              .where(inArray(amiEvaluationDocuments.evaluationId, evalIds))
          : [],
        evalIds.length > 0
          ? db
              .select()
              .from(amiRtls)
              .where(inArray(amiRtls.evaluationId, evalIds))
          : [],
        evalIds.length > 0
          ? db
              .select()
              .from(amiImprovements)
              .where(inArray(amiImprovements.evaluationId, evalIds))
          : [],
        db.select().from(positions),
      ]);

      const posMap = new Map(allPositions.map((p) => [p.id, p.name]));
      const rtlIds = rtls.map((r) => r.id);
      const rtlDocs =
        rtlIds.length > 0
          ? await db
              .select({
                link: amiRtlDocuments,
                doc: documents,
                catName: documentCategories.name,
                unitName: orgUnits.name,
              })
              .from(amiRtlDocuments)
              .innerJoin(documents, eq(amiRtlDocuments.documentId, documents.id))
              .innerJoin(
                documentCategories,
                eq(documents.categoryId, documentCategories.id),
              )
              .innerJoin(orgUnits, eq(documents.unitId, orgUnits.id))
              .where(inArray(amiRtlDocuments.rtlId, rtlIds))
          : [];

      const mapDoc = (d: {
        doc: typeof documents.$inferSelect;
        catName: string;
        unitName: string;
      }) => ({
        id: d.doc.id,
        unit_id: d.doc.unitId,
        unit_name: d.unitName,
        category_id: d.doc.categoryId,
        category_name: d.catName,
        version_id: d.doc.versionId,
        doc_scope: d.doc.docScope,
        code: d.doc.code,
        title: d.doc.title,
        description: d.doc.description,
        external_url: d.doc.externalUrl,
        storage_driver: d.doc.storageDriver,
        file_path: d.doc.filePath,
        file_name: d.doc.fileName,
        file_size_bytes: d.doc.fileSizeBytes,
        is_active: d.doc.isActive,
        created_at: d.doc.createdAt.toISOString(),
      });

      const rtlByEval = new Map(rtls.map((r) => [r.evaluationId, r]));
      const impByEval = new Map(imps.map((i) => [i.evaluationId, i]));

      return jsonResponse({
        set,
        message: 'AMI evaluations retrieved',
        data: evalRows.map((r) => {
          const rtl = rtlByEval.get(r.ev.id);
          const imp = impByEval.get(r.ev.id);
          return {
            id: r.ev.id,
            schedule_id: r.ev.scheduleId,
            standard_item_id: r.ev.standardItemId,
            standard_code: r.std.code,
            standard_name: r.std.name,
            item_number: r.item.itemNumber,
            statement: r.item.statement,
            strategy: r.item.strategy,
            yearly_targets: r.item.yearlyTargets,
            work_plan: r.item.workPlan,
            target_achievement: r.ev.targetAchievement,
            realization_narrative: r.ev.realizationNarrative,
            realization_percent: r.ev.realizationPercent
              ? Number(r.ev.realizationPercent)
              : null,
            led_status: r.ev.ledStatus,
            led_submitted_at: r.ev.ledSubmittedAt?.toISOString() ?? null,
            checklist_notes: r.ev.checklistNotes,
            observation_notes: r.ev.observationNotes,
            finding_type: r.ev.findingType,
            finding_description: r.ev.findingDescription,
            root_cause: r.ev.rootCause,
            recommendation: r.ev.recommendation,
            improvement_opportunity: r.ev.improvementOpportunity,
            documents: evDocs
              .filter((d) => d.link.evaluationId === r.ev.id)
              .map(mapDoc),
            rtl: rtl
              ? {
                  id: rtl.id,
                  evaluation_id: rtl.evaluationId,
                  action_plan: rtl.actionPlan,
                  pic_position_id: rtl.picPositionId,
                  pic_position_name: posMap.get(rtl.picPositionId) ?? '-',
                  planned_date: rtl.plannedDate,
                  execution_result: rtl.executionResult,
                  executed_date: rtl.executedDate,
                  verification_status: rtl.verificationStatus,
                  verifier_notes: rtl.verifierNotes,
                  documents: rtlDocs
                    .filter((d) => d.link.rtlId === rtl.id)
                    .map(mapDoc),
                }
              : null,
            improvement: imp
              ? {
                  id: imp.id,
                  evaluation_id: imp.evaluationId,
                  improvement_plan: imp.improvementPlan,
                  pic_position_id: imp.picPositionId,
                  pic_position_name: posMap.get(imp.picPositionId) ?? '-',
                  planned_date: imp.plannedDate,
                  status: imp.status,
                }
              : null,
          };
        }),
      });
    },
    { isAuth: true },
  )
  .put(
    '/evaluations/:id/led',
    async ({ params, currentUser, body, set }) => {
      const submitNow = body.led_status === 'SUBMITTED';
      await db
        .update(amiEvaluations)
        .set({
          targetAchievement: body.target_achievement ?? null,
          realizationNarrative: body.realization_narrative ?? null,
          realizationPercent:
            body.realization_percent !== undefined &&
            body.realization_percent !== null
              ? String(body.realization_percent)
              : null,
          ledStatus: submitNow ? 'SUBMITTED' : 'DRAFT',
          ledSubmittedBy: submitNow ? currentUser!.id : undefined,
          ledSubmittedAt: submitNow ? new Date() : undefined,
          updatedAt: new Date(),
        })
        .where(eq(amiEvaluations.id, params.id));

      if (body.document_ids !== undefined) {
        await db
          .delete(amiEvaluationDocuments)
          .where(eq(amiEvaluationDocuments.evaluationId, params.id));
        if (body.document_ids.length > 0) {
          await db.insert(amiEvaluationDocuments).values(
            Array.from(new Set(body.document_ids)).map((docId) => ({
              evaluationId: params.id,
              documentId: docId,
            })),
          );
        }
      }

      return jsonResponse({
        set,
        message: submitNow
          ? 'Evaluasi Diri berhasil disubmit'
          : 'Draf Evaluasi Diri berhasil disimpan',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.GKM, RoleAccess.KAPRODI],
      body: t.Object({
        target_achievement: t.Optional(t.Nullable(t.String())),
        realization_narrative: t.Optional(t.Nullable(t.String())),
        realization_percent: t.Optional(t.Nullable(t.Number())),
        led_status: t.Optional(
          t.Union([t.Literal('DRAFT'), t.Literal('SUBMITTED')]),
        ),
        document_ids: t.Optional(t.Array(t.String())),
      }),
    },
  )
  .post(
    '/schedules/:id/submit-all',
    async ({ params, currentUser, set }) => {
      await db
        .update(amiEvaluations)
        .set({
          ledStatus: 'SUBMITTED',
          ledSubmittedBy: currentUser!.id,
          ledSubmittedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(amiEvaluations.scheduleId, params.id));

      await db
        .update(amiSchedules)
        .set({ status: 'LED_SUBMITTED', updatedAt: new Date() })
        .where(eq(amiSchedules.id, params.id));

      return jsonResponse({
        set,
        message: 'Seluruh Evaluasi Diri berhasil disubmit sekaligus',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.GKM, RoleAccess.KAPRODI],
    },
  )
  .put(
    '/evaluations/:id/audit',
    async ({ params, currentUser, body, set }) => {
      await db
        .update(amiEvaluations)
        .set({
          checklistNotes: body.checklist_notes ?? null,
          observationNotes: body.observation_notes ?? null,
          findingType: body.finding_type,
          findingDescription: body.finding_description ?? null,
          rootCause: body.root_cause ?? null,
          recommendation: body.recommendation ?? null,
          improvementOpportunity: body.improvement_opportunity ?? null,
          auditedBy: currentUser!.id,
          auditedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(amiEvaluations.id, params.id));

      return jsonResponse({
        set,
        message: 'Hasil penilaian audit berhasil disimpan',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.AUDITOR],
      body: t.Object({
        checklist_notes: t.Optional(t.Nullable(t.String())),
        observation_notes: t.Optional(t.Nullable(t.String())),
        finding_type: t.Union([
          t.Literal('SESUAI'),
          t.Literal('OBSERVASI'),
          t.Literal('KTS_MINOR'),
          t.Literal('KTS_MAYOR'),
        ]),
        finding_description: t.Optional(t.Nullable(t.String())),
        root_cause: t.Optional(t.Nullable(t.String())),
        recommendation: t.Optional(t.Nullable(t.String())),
        improvement_opportunity: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .put(
    '/evaluations/:id/rtl',
    async ({ params, body, set }) => {
      const [existing] = await db
        .select()
        .from(amiRtls)
        .where(eq(amiRtls.evaluationId, params.id))
        .limit(1);

      const nextStatus =
        body.execution_result && body.execution_result.trim().length > 0
          ? 'SUBMITTED'
          : 'PLANNED';

      let rtlId: string;
      if (existing) {
        await db
          .update(amiRtls)
          .set({
            actionPlan: body.action_plan,
            picPositionId: body.pic_position_id,
            plannedDate: body.planned_date,
            executionResult: body.execution_result ?? existing.executionResult,
            executedDate: body.executed_date ?? existing.executedDate,
            verificationStatus:
              existing.verificationStatus === 'VERIFIED_CLOSED'
                ? 'VERIFIED_CLOSED'
                : nextStatus,
            updatedAt: new Date(),
          })
          .where(eq(amiRtls.id, existing.id));
        rtlId = existing.id;
      } else {
        const [created] = await db
          .insert(amiRtls)
          .values({
            evaluationId: params.id,
            actionPlan: body.action_plan,
            picPositionId: body.pic_position_id,
            plannedDate: body.planned_date,
            executionResult: body.execution_result ?? null,
            executedDate: body.executed_date ?? null,
            verificationStatus: nextStatus,
          })
          .returning({ id: amiRtls.id });
        rtlId = created.id;
      }

      if (body.document_ids !== undefined) {
        await db
          .delete(amiRtlDocuments)
          .where(eq(amiRtlDocuments.rtlId, rtlId));
        if (body.document_ids.length > 0) {
          await db.insert(amiRtlDocuments).values(
            Array.from(new Set(body.document_ids)).map((docId) => ({
              rtlId,
              documentId: docId,
            })),
          );
        }
      }

      return jsonResponse({
        set,
        message: 'RTL & Hasil Tindak Lanjut berhasil disimpan',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.GKM, RoleAccess.KAPRODI, RoleAccess.PIMPINAN_PIC],
      body: t.Object({
        action_plan: t.String({ minLength: 3 }),
        pic_position_id: t.String({ minLength: 1 }),
        planned_date: t.String({ minLength: 4 }),
        execution_result: t.Optional(t.Nullable(t.String())),
        executed_date: t.Optional(t.Nullable(t.String())),
        document_ids: t.Optional(t.Array(t.String())),
      }),
    },
  )
  .put(
    '/rtls/:id/verify',
    async ({ params, currentUser, body, set }) => {
      await db
        .update(amiRtls)
        .set({
          verificationStatus: body.verification_status,
          verifierNotes: body.verifier_notes ?? null,
          verifiedBy: currentUser!.id,
          verifiedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(amiRtls.id, params.id));

      return jsonResponse({
        set,
        message: 'Verifikasi RTL berhasil disimpan',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.AUDITOR, RoleAccess.ADMIN_LPM],
      body: t.Object({
        verification_status: t.Union([
          t.Literal('VERIFIED_CLOSED'),
          t.Literal('REVISION_REQUIRED'),
        ]),
        verifier_notes: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .put(
    '/evaluations/:id/improvement',
    async ({ params, currentUser, body, set }) => {
      const [existing] = await db
        .select()
        .from(amiImprovements)
        .where(eq(amiImprovements.evaluationId, params.id))
        .limit(1);

      if (existing) {
        await db
          .update(amiImprovements)
          .set({
            improvementPlan: body.improvement_plan,
            picPositionId: body.pic_position_id,
            plannedDate: body.planned_date,
            updatedAt: new Date(),
          })
          .where(eq(amiImprovements.id, existing.id));
      } else {
        await db.insert(amiImprovements).values({
          evaluationId: params.id,
          improvementPlan: body.improvement_plan,
          picPositionId: body.pic_position_id,
          plannedDate: body.planned_date,
          createdBy: currentUser!.id,
        });
      }

      return jsonResponse({
        set,
        message: 'Rencana Peningkatan berhasil disimpan',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.GKM, RoleAccess.KAPRODI, RoleAccess.PIMPINAN_PIC],
      body: t.Object({
        improvement_plan: t.String({ minLength: 3 }),
        pic_position_id: t.String({ minLength: 1 }),
        planned_date: t.String({ minLength: 4 }),
      }),
    },
  )
  .put(
    '/schedules/:id/observer-notes',
    async ({ params, body, set }) => {
      await db
        .update(amiSchedules)
        .set({ observerNotes: body.observer_notes, updatedAt: new Date() })
        .where(eq(amiSchedules.id, params.id));

      return jsonResponse({
        set,
        message: 'Catatan observer berhasil disimpan',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.OBSERVER],
      body: t.Object({
        observer_notes: t.String(),
      }),
    },
  );
