import {
  RESPONDENT_GROUP_LABELS,
  type RespondentGroup,
  ROLE_ACCESS_LABELS,
  RoleAccess,
} from '@workspace/shared';
import { desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { Elysia } from 'elysia';
import { authPlugin, resolveAllowedUnitIds } from '@/common/middleware/auth';
import {
  accreditationAudits,
  accreditationAuditScores,
  accreditationCategories,
  accreditationCriteria,
  accreditationPeriodDocuments,
  accreditationPeriods,
  amiAssignments,
  amiEvaluations,
  amiRtls,
  amiSchedules,
  db,
  documents,
  notifications,
  orgUnits,
  positions,
  sidebarMenus,
  spmiStandardItems,
  spmiStandards,
  surveyPeriods,
  surveyResponseAnswers,
  surveyResponses,
  surveyTemplates,
  user,
} from '@/db';
import { jsonResponse } from '@/internal/presenter/json';

export const dashboardHandler = new Elysia({ prefix: '/internal' })
  .use(authPlugin)
  .get(
    '/dashboard/summary',
    async ({ currentUser, set }) => {
      const allowedUnits = await resolveAllowedUnitIds(currentUser!);
      const role = currentUser!.role_access;

      const [
        allUnits,
        allStandards,
        allItems,
        allDocs,
        userCountRow,
        allSchedules,
        allAssignments,
        allEvals,
        allRtls,
        allPositions,
        allAccredPeriods,
        allAccredCats,
        allAccredAudits,
        allAccredScores,
        allAccredCrits,
        allAccredPeriodDocs,
        activeSurveyCountRow,
        allSurveyResps,
        allSurveyAnswers,
        notifRows,
        allUsersList,
        allMenusCountRow,
        activeSurveyRows,
      ] = await Promise.all([
        db.select().from(orgUnits),
        db.select().from(spmiStandards).where(isNull(spmiStandards.deletedAt)),
        db.select().from(spmiStandardItems),
        db.select().from(documents).where(isNull(documents.deletedAt)),
        db.select({ count: sql<number>`count(*)` }).from(user),
        db.select().from(amiSchedules).orderBy(desc(amiSchedules.auditDate)),
        db.select().from(amiAssignments),
        db.select().from(amiEvaluations),
        db.select().from(amiRtls),
        db.select().from(positions),
        db.select().from(accreditationPeriods),
        db.select().from(accreditationCategories),
        db.select().from(accreditationAudits).orderBy(desc(accreditationAudits.auditDate)),
        db.select().from(accreditationAuditScores),
        db.select().from(accreditationCriteria),
        db.select().from(accreditationPeriodDocuments),
        db
          .select({ count: sql<number>`count(*)` })
          .from(surveyPeriods)
          .where(eq(surveyPeriods.isActive, true)),
        db.select().from(surveyResponses),
        db.select().from(surveyResponseAnswers),
        db
          .select()
          .from(notifications)
          .where(eq(notifications.userId, currentUser!.id))
          .orderBy(desc(notifications.createdAt))
          .limit(8),
        db.select().from(user).orderBy(desc(user.createdAt)),
        db.select({ count: sql<number>`count(*)` }).from(sidebarMenus),
        db
          .select({
            id: surveyPeriods.id,
            unitId: surveyPeriods.unitId,
            title: surveyTemplates.title,
          })
          .from(surveyPeriods)
          .innerJoin(
            surveyTemplates,
            eq(surveyPeriods.templateId, surveyTemplates.id),
          )
          .where(eq(surveyPeriods.isActive, true)),
      ]);

      const unitMap = new Map(allUnits.map((u) => [u.id, u]));
      const posMap = new Map(allPositions.map((p) => [p.id, p.name]));
      const accredCatMap = new Map(allAccredCats.map((c) => [c.id, c.name]));

      const userUnit = currentUser!.unit_id
        ? unitMap.get(currentUser!.unit_id)
        : null;

      // Determine visible schedules based on role
      let scopedSchedules = allSchedules;
      if (role === RoleAccess.AUDITOR || role === RoleAccess.OBSERVER) {
        const assignedIds = new Set(
          allAssignments
            .filter((a) => a.userId === currentUser!.id)
            .map((a) => a.scheduleId),
        );
        scopedSchedules = allSchedules.filter((s) => assignedIds.has(s.id));
      } else if (allowedUnits !== null) {
        scopedSchedules = allSchedules.filter((s) =>
          allowedUnits.includes(s.unitId),
        );
      }

      const scopedSchedIds = new Set(scopedSchedules.map((s) => s.id));
      const scopedEvals = allEvals.filter((e) =>
        scopedSchedIds.has(e.scheduleId),
      );
      const scopedEvalIds = new Set(scopedEvals.map((e) => e.id));
      const scopedRtls = allRtls.filter((r) =>
        scopedEvalIds.has(r.evaluationId),
      );

      const scopedStandards =
        allowedUnits === null
          ? allStandards
          : allStandards.filter((s) => allowedUnits.includes(s.unitId));
      const scopedStdIds = new Set(scopedStandards.map((s) => s.id));
      const scopedItems = allItems.filter((i) =>
        scopedStdIds.has(i.standardId),
      );

      const scopedDocs =
        allowedUnits === null
          ? allDocs
          : allDocs.filter((d) => allowedUnits.includes(d.unitId));

      const totalEvals = scopedEvals.length;
      const submittedEvals = scopedEvals.filter(
        (e) => e.ledStatus === 'SUBMITTED',
      ).length;
      const findingBreakdown = {
        sesuai: scopedEvals.filter((e) => e.findingType === 'SESUAI').length,
        observasi: scopedEvals.filter((e) => e.findingType === 'OBSERVASI')
          .length,
        kts_minor: scopedEvals.filter((e) => e.findingType === 'KTS_MINOR')
          .length,
        kts_mayor: scopedEvals.filter((e) => e.findingType === 'KTS_MAYOR')
          .length,
      };

      const verifiedRtls = scopedRtls.filter(
        (r) => r.verificationStatus === 'VERIFIED_CLOSED',
      ).length;
      const pendingVerifyRtls = scopedRtls.filter(
        (r) => r.verificationStatus === 'SUBMITTED',
      ).length;
      const openFindings = Math.max(
        0,
        findingBreakdown.observasi +
          findingBreakdown.kts_minor +
          findingBreakdown.kts_mayor -
          verifiedRtls,
      );

      // Per-Prodi Performance Matrix (for LPM, Super Admin, UPM, etc.)
      const prodiUnits = allUnits.filter((u) => {
        if (u.unitType !== 'PRODI') return false;
        if (allowedUnits === null) return true;
        return allowedUnits.includes(u.id);
      });

      const evalBySched = new Map<string, typeof allEvals>();
      for (const e of allEvals) {
        const list = evalBySched.get(e.scheduleId) ?? [];
        list.push(e);
        evalBySched.set(e.scheduleId, list);
      }
      const rtlByEval = new Map(allRtls.map((r) => [r.evaluationId, r]));

      const unitPerformance = prodiUnits.map((prodi) => {
        const unitStds = allStandards.filter((s) => s.unitId === prodi.id);
        const unitScheds = allSchedules.filter((s) => s.unitId === prodi.id);
        const unitEvals = unitScheds.flatMap(
          (s) => evalBySched.get(s.id) ?? [],
        );
        const unitRtls = unitEvals
          .map((e) => rtlByEval.get(e.id))
          .filter((r): r is NonNullable<typeof r> => Boolean(r));

        const period = allAccredPeriods.find((p) => p.unitId === prodi.id);
        const audit = period
          ? allAccredAudits.find((a) => a.periodId === period.id)
          : undefined;
        const scores = audit
          ? allAccredScores.filter((s) => s.auditId === audit.id)
          : [];
        const crits = period
          ? allAccredCrits.filter((c) => c.categoryId === period.categoryId)
          : [];
        const pDocs = period
          ? allAccredPeriodDocs.filter((d) => d.periodId === period.id)
          : [];

        return {
          unit_id: prodi.id,
          unit_name: prodi.name,
          unit_code: prodi.code,
          standards_count: unitStds.length,
          led_pct:
            unitEvals.length > 0
              ? Math.round(
                  (unitEvals.filter((e) => e.ledStatus === 'SUBMITTED').length /
                    unitEvals.length) *
                    100,
                )
              : 0,
          sesuai: unitEvals.filter((e) => e.findingType === 'SESUAI').length,
          observasi: unitEvals.filter((e) => e.findingType === 'OBSERVASI')
            .length,
          kts_minor: unitEvals.filter((e) => e.findingType === 'KTS_MINOR')
            .length,
          kts_mayor: unitEvals.filter((e) => e.findingType === 'KTS_MAYOR')
            .length,
          rtl_total: unitRtls.length,
          rtl_submitted: unitRtls.filter(
            (r) => r.verificationStatus === 'SUBMITTED',
          ).length,
          rtl_verified: unitRtls.filter(
            (r) => r.verificationStatus === 'VERIFIED_CLOSED',
          ).length,
          accred_category: period
            ? (accredCatMap.get(period.categoryId) ?? null)
            : null,
          accred_score: Number(
            scores.reduce((sum, x) => sum + Number(x.weightedScore), 0).toFixed(2),
          ),
          accred_max: Number(
            crits.reduce((sum, x) => sum + Number(x.weight) * 4, 0).toFixed(2),
          ),
          accred_docs: pDocs.length,
        };
      });

      // RTL by PIC Position
      const picStatsMap = new Map<
        string,
        { open_count: number; submitted_count: number; verified_count: number }
      >();
      for (const r of scopedRtls) {
        const name = posMap.get(r.picPositionId) ?? 'Lainnya';
        const cur = picStatsMap.get(name) ?? {
          open_count: 0,
          submitted_count: 0,
          verified_count: 0,
        };
        if (r.verificationStatus === 'VERIFIED_CLOSED') cur.verified_count++;
        else if (r.verificationStatus === 'SUBMITTED') cur.submitted_count++;
        else cur.open_count++;
        picStatsMap.set(name, cur);
      }
      const rtlByPic = Array.from(picStatsMap.entries()).map(
        ([position_name, counts]) => ({
          position_name,
          ...counts,
        }),
      );

      // Survey Overview
      const totalSurveyResps = allSurveyResps.length;
      const surveyAvgScore =
        allSurveyAnswers.length > 0
          ? Number(
              (
                allSurveyAnswers.reduce((s, a) => s + a.score, 0) /
                allSurveyAnswers.length
              ).toFixed(2),
            )
          : 0;
      const groups: RespondentGroup[] = [
        'MAHASISWA',
        'DOSEN',
        'TENDIK',
        'ALUMNI',
        'STAKEHOLDER',
      ];
      const surveyByGroup = groups.map((g) => {
        const count = allSurveyResps.filter(
          (r) => r.respondentGroup === g,
        ).length;
        return {
          group: g,
          label: RESPONDENT_GROUP_LABELS[g],
          count,
          percent:
            totalSurveyResps > 0
              ? Math.round((count / totalSurveyResps) * 100)
              : 0,
        };
      });

      // Smart Role-Specific Action Items
      const actionItems: {
        id: string;
        badge: string;
        title: string;
        subtitle: string;
        link_url: string;
        tone: 'emerald' | 'amber' | 'rose';
      }[] = [];

      if (pendingVerifyRtls > 0) {
        actionItems.push({
          id: 'verify-rtl',
          badge: 'Verifikasi TL',
          title: `${pendingVerifyRtls} Bukti Tindak Lanjut Menunggu Verifikasi`,
          subtitle: 'Periksa kelengkapan bukti TL agar temuan AMI dapat ditutup',
          link_url: '/ami',
          tone: 'amber',
        });
      }
      if (findingBreakdown.kts_mayor > 0) {
        actionItems.push({
          id: 'kts-mayor',
          badge: 'Prioritas Tinggi',
          title: `${findingBreakdown.kts_mayor} Temuan KTs Mayor Perlu Tindak Lanjut`,
          subtitle: 'Pantau realisasi RTL bersama PIC sebelum batas waktu RTM',
          link_url: '/ami',
          tone: 'rose',
        });
      }
      if (totalEvals - submittedEvals > 0) {
        actionItems.push({
          id: 'draft-led',
          badge: 'Evaluasi Diri',
          title: `${totalEvals - submittedEvals} Indikator LED Masih Berstatus Draft`,
          subtitle: 'Lengkapi narasi realisasi dan dokumen pendukung sebelum audit',
          link_url: '/ami',
          tone: 'emerald',
        });
      }

      const upcomingEvents = [
        ...scopedSchedules.slice(0, 5).map((s) => ({
          id: s.id,
          title: `Audit Mutu Internal — ${unitMap.get(s.unitId)?.name ?? '-'}`,
          date: s.auditDate,
          type: 'AMI' as const,
          unit_name: unitMap.get(s.unitId)?.name ?? '-',
        })),
        ...allAccredAudits.slice(0, 3).map((a) => {
          const p = allAccredPeriods.find((x) => x.id === a.periodId);
          const uName = p ? (unitMap.get(p.unitId)?.name ?? '-') : '-';
          return {
            id: a.id,
            title: `Audit Akreditasi — ${uName}`,
            date: a.auditDate,
            type: 'AKREDITASI' as const,
            unit_name: uName,
          };
        }),
      ];

      // System overview for Super Admin
      const roleCountMap = new Map<number, number>();
      for (const u of allUsersList) {
        roleCountMap.set(u.roleAccess, (roleCountMap.get(u.roleAccess) ?? 0) + 1);
      }
      const usersByRole = Array.from(roleCountMap.entries())
        .map(([role_id, count]) => ({
          role_id,
          role_name: ROLE_ACCESS_LABELS[role_id] ?? `Role ${role_id}`,
          count,
        }))
        .sort((a, b) => b.count - a.count);

      const unitTypeCounts = new Map<string, number>();
      for (const u of allUnits) {
        unitTypeCounts.set(u.unitType, (unitTypeCounts.get(u.unitType) ?? 0) + 1);
      }

      const systemOverview =
        role === RoleAccess.SUPER_ADMIN
          ? {
              users_by_role: usersByRole,
              recent_users: allUsersList.slice(0, 6).map((u) => ({
                id: u.id,
                name: u.name,
                identity_number: u.identityNumber,
                role_name: ROLE_ACCESS_LABELS[u.roleAccess] ?? 'User',
                unit_name: u.unitId ? (unitMap.get(u.unitId)?.name ?? null) : null,
                status: u.status,
              })),
              units_summary: Array.from(unitTypeCounts.entries()).map(
                ([type, count]) => ({ type, count }),
              ),
              total_menus: Number(allMenusCountRow[0]?.count ?? 0),
            }
          : undefined;

      const respondentSurveys = activeSurveyRows.map((s) => ({
        id: s.id,
        title: s.title,
        unit_name: unitMap.get(s.unitId)?.name ?? '-',
        cycle_label: '2025-2026 (GANJIL)',
        already_submitted: allSurveyResps.some(
          (r) =>
            r.periodId === s.id && r.respondentUserId === currentUser!.id,
        ),
      }));

      return jsonResponse({
        set,
        message: 'Dashboard summary retrieved',
        data: {
          role_label: ROLE_ACCESS_LABELS[role] ?? 'Pengguna',
          role_access: role,
          unit_name: userUnit?.name ?? null,
          kpis: {
            total_standards: scopedStandards.length,
            total_indicators: scopedItems.length,
            total_documents: scopedDocs.length,
            total_users: Number(userCountRow[0]?.count ?? 0),
            total_units: allUnits.length,
            ami_led_progress_pct:
              totalEvals > 0
                ? Math.round((submittedEvals / totalEvals) * 100)
                : 0,
            ami_open_findings: openFindings,
            ami_verified_rtls: verifiedRtls,
            ami_pending_verify_rtls: pendingVerifyRtls,
            active_surveys: Number(activeSurveyCountRow[0]?.count ?? 0),
            survey_avg_score: surveyAvgScore,
            survey_respondents: totalSurveyResps,
          },
          finding_breakdown: findingBreakdown,
          unit_performance: unitPerformance,
          rtl_by_pic: rtlByPic,
          survey_by_group: surveyByGroup,
          action_items: actionItems,
          upcoming_events: upcomingEvents,
          system_overview: systemOverview,
          respondent_surveys: respondentSurveys,
          recent_notifications: notifRows.map((n) => ({
            id: n.id,
            title: n.title,
            message: n.message,
            link_url: n.linkUrl,
            is_read: n.isRead,
            created_at: n.createdAt.toISOString(),
          })),
        },
      });
    },
    {
      isAuth: true,
      detail: { tags: ['Dashboard'], summary: 'Get role-scoped executive dashboard summary' },
    },
  )
  .patch(
    '/notifications/:id/read',
    async ({ params, currentUser, set }) => {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.id, params.id));

      return jsonResponse({
        set,
        message: 'Notifikasi ditandai sudah dibaca',
        data: { id: params.id, userId: currentUser!.id },
      });
    },
    { isAuth: true },
  );
