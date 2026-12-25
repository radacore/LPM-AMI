import { desc, eq, isNull, sql } from 'drizzle-orm';
import { Elysia } from 'elysia';
import {
  academicCycles,
  accreditationAudits,
  accreditationAuditScores,
  accreditationCategories,
  accreditationCriteria,
  accreditationPeriods,
  amiEvaluations,
  amiRtls,
  amiSchedules,
  db,
  documentCategories,
  documents,
  orgUnits,
  spmiStandardItems,
  spmiStandards,
  surveyPeriods,
  surveyResponseAnswers,
  surveyResponses,
  surveyTemplates,
  user,
} from '@/db';
import { jsonResponse } from '@/internal/presenter/json';

export const publicHandler = new Elysia({ prefix: '/internal/public' }).get(
  '/overview',
  async ({ set }) => {
    const [
      units,
      cycles,
      stdCountRow,
      indCountRow,
      docRows,
      userCountRow,
      evalRows,
      rtlRows,
      amiSchedRows,
      accredPeriodRows,
      accredAuditRows,
      accredScores,
      accredCrits,
      surveyPeriodRows,
      surveyRespRows,
      surveyAnsRows,
    ] = await Promise.all([
      db.select().from(orgUnits),
      db.select().from(academicCycles).orderBy(desc(academicCycles.yearLabel)),
      db
        .select({ count: sql<number>`count(*)` })
        .from(spmiStandards)
        .where(isNull(spmiStandards.deletedAt)),
      db.select({ count: sql<number>`count(*)` }).from(spmiStandardItems),
      db
        .select({
          id: documents.id,
          title: documents.title,
          code: documents.code,
          docScope: documents.docScope,
          externalUrl: documents.externalUrl,
          filePath: documents.filePath,
          unitName: orgUnits.name,
          categoryName: documentCategories.name,
        })
        .from(documents)
        .innerJoin(orgUnits, eq(documents.unitId, orgUnits.id))
        .innerJoin(
          documentCategories,
          eq(documents.categoryId, documentCategories.id),
        )
        .where(isNull(documents.deletedAt))
        .orderBy(desc(documents.createdAt))
        .limit(8),
      db.select({ count: sql<number>`count(*)` }).from(user),
      db
        .select({
          scheduleId: amiEvaluations.scheduleId,
          ledStatus: amiEvaluations.ledStatus,
          findingType: amiEvaluations.findingType,
        })
        .from(amiEvaluations),
      db.select({ status: amiRtls.verificationStatus }).from(amiRtls),
      db
        .select({
          id: amiSchedules.id,
          auditDate: amiSchedules.auditDate,
          status: amiSchedules.status,
          unitName: orgUnits.name,
          cycleYear: academicCycles.yearLabel,
          cycleSem: academicCycles.semester,
        })
        .from(amiSchedules)
        .innerJoin(orgUnits, eq(amiSchedules.unitId, orgUnits.id))
        .innerJoin(academicCycles, eq(amiSchedules.cycleId, academicCycles.id))
        .orderBy(desc(amiSchedules.auditDate))
        .limit(6),
      db
        .select({
          id: accreditationPeriods.id,
          tsYear: accreditationPeriods.tsYear,
          status: accreditationPeriods.status,
          unitName: orgUnits.name,
          categoryName: accreditationCategories.name,
          agency: accreditationCategories.agency,
          categoryId: accreditationPeriods.categoryId,
        })
        .from(accreditationPeriods)
        .innerJoin(orgUnits, eq(accreditationPeriods.unitId, orgUnits.id))
        .innerJoin(
          accreditationCategories,
          eq(accreditationPeriods.categoryId, accreditationCategories.id),
        ),
      db.select().from(accreditationAudits),
      db.select().from(accreditationAuditScores),
      db.select().from(accreditationCriteria),
      db
        .select({
          id: surveyPeriods.id,
          isActive: surveyPeriods.isActive,
          unitName: orgUnits.name,
          title: surveyTemplates.title,
          cycleYear: academicCycles.yearLabel,
          cycleSem: academicCycles.semester,
        })
        .from(surveyPeriods)
        .innerJoin(orgUnits, eq(surveyPeriods.unitId, orgUnits.id))
        .innerJoin(
          surveyTemplates,
          eq(surveyPeriods.templateId, surveyTemplates.id),
        )
        .innerJoin(academicCycles, eq(surveyPeriods.cycleId, academicCycles.id))
        .where(eq(surveyPeriods.isActive, true)),
      db.select().from(surveyResponses),
      db.select().from(surveyResponseAnswers),
    ]);

    const totalEvals = evalRows.length;
    const ledSubmitted = evalRows.filter((e) => e.ledStatus === 'SUBMITTED').length;
    const sesuai = evalRows.filter((e) => e.findingType === 'SESUAI').length;
    const observasi = evalRows.filter((e) => e.findingType === 'OBSERVASI').length;
    const ktsMinor = evalRows.filter((e) => e.findingType === 'KTS_MINOR').length;
    const ktsMayor = evalRows.filter((e) => e.findingType === 'KTS_MAYOR').length;
    const auditedTotal = sesuai + observasi + ktsMinor + ktsMayor;
    const verifiedRtls = rtlRows.filter(
      (r) => r.status === 'VERIFIED_CLOSED',
    ).length;

    const avgSurveyScore =
      surveyAnsRows.length > 0
        ? Number(
            (
              surveyAnsRows.reduce((acc, a) => acc + a.score, 0) /
              surveyAnsRows.length
            ).toFixed(2),
          )
        : 0;

    const activeCycle = cycles.find((c) => c.isActive) ?? cycles[0] ?? null;

    return jsonResponse({
      set,
      message: 'Public overview retrieved',
      data: {
        active_cycle: activeCycle
          ? `${activeCycle.yearLabel} (${activeCycle.semester})`
          : '2025-2026 (GANJIL)',
        stats: {
          total_units: units.length,
          total_faculties: units.filter((u) => u.unitType === 'FACULTY').length,
          total_prodis: units.filter((u) => u.unitType === 'PRODI').length,
          total_standards: Number(stdCountRow[0]?.count ?? 0),
          total_indicators: Number(indCountRow[0]?.count ?? 0),
          total_documents: docRows.length,
          total_users: Number(userCountRow[0]?.count ?? 0),
          led_progress_pct:
            totalEvals > 0 ? Math.round((ledSubmitted / totalEvals) * 100) : 0,
          ami_compliance_pct:
            auditedTotal > 0 ? Math.round((sesuai / auditedTotal) * 100) : 0,
          verified_rtls: verifiedRtls,
          total_rtls: rtlRows.length,
          survey_respondents: surveyRespRows.length,
          survey_avg_score: avgSurveyScore,
        },
        ami_breakdown: {
          sesuai,
          observasi,
          kts_minor: ktsMinor,
          kts_mayor: ktsMayor,
        },
        ami_schedules: amiSchedRows.map((s) => {
          const evs = evalRows.filter((e) => e.scheduleId === s.id);
          const sub = evs.filter((e) => e.ledStatus === 'SUBMITTED').length;
          return {
            id: s.id,
            unit_name: s.unitName,
            cycle_label: `${s.cycleYear} (${s.cycleSem})`,
            audit_date: s.auditDate,
            status: s.status,
            led_pct: evs.length > 0 ? Math.round((sub / evs.length) * 100) : 0,
          };
        }),
        accreditation_summary: accredPeriodRows.map((p) => {
          const audit = accredAuditRows.find((a) => a.periodId === p.id);
          const sc = audit
            ? accredScores.filter((s) => s.auditId === audit.id)
            : [];
          const catCrits = accredCrits.filter(
            (c) => c.categoryId === p.categoryId,
          );
          return {
            id: p.id,
            unit_name: p.unitName,
            category_name: p.categoryName,
            agency: p.agency,
            ts_year: p.tsYear,
            status: p.status,
            weighted_score: Number(
              sc.reduce((sum, x) => sum + Number(x.weightedScore), 0).toFixed(2),
            ),
            max_score: Number(
              catCrits.reduce((sum, x) => sum + Number(x.weight) * 4, 0).toFixed(2),
            ),
          };
        }),
        public_documents: docRows.map((d) => ({
          id: d.id,
          title: d.title,
          code: d.code,
          doc_scope: d.docScope,
          unit_name: d.unitName,
          category_name: d.categoryName,
          external_url: d.externalUrl,
          has_pdf: Boolean(d.filePath),
        })),
        active_surveys: surveyPeriodRows.map((s) => ({
          id: s.id,
          title: s.title,
          unit_name: s.unitName,
          cycle_label: `${s.cycleYear} (${s.cycleSem})`,
          respondents_count: surveyRespRows.filter((r) => r.periodId === s.id)
            .length,
        })),
      },
    });
  },
  {
    detail: {
      tags: ['Public'],
      summary: 'Get public homepage overview stats and transparency data',
    },
  },
);
