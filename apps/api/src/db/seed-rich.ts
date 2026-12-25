import { randomUUID } from 'node:crypto';
import { RoleAccess } from '@workspace/shared';
import { hashPassword } from 'better-auth/crypto';
import { and, eq } from 'drizzle-orm';
import {
  academicCycles,
  account,
  accreditationAuditAssignments,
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
  documentCategories,
  documents,
  notifications,
  orgUnits,
  positions,
  sidebarMenus,
  spmiCategories,
  spmiStandardItems,
  spmiStandards,
  spmiVersions,
  surveyPeriods,
  surveyQuestions,
  surveyResponseAnswers,
  surveyResponses,
  surveyTemplates,
  user,
} from '@/db';

/**
 * Enriches the database with rich dummy data for ALL 10 roles,
 * multiple study programs, accreditation scores, survey responses,
 * and updates Dashboard sidebar path to /dashboard (since / is now Public Homepage).
 */
async function seedRichDummy() {
  console.log('🚀 Seeding rich dummy data for all 10 roles...');

  // 1. Update Dashboard sidebar menu path from '/' -> '/dashboard'
  await db
    .update(sidebarMenus)
    .set({ path: '/dashboard' })
    .where(eq(sidebarMenus.title, 'Dashboard'));

  // Lookup core entities
  const units = await db.select().from(orgUnits);
  const unitByCode = new Map(units.map((u) => [u.code, u]));
  const univ = unitByCode.get('091056')!;
  const fikom = unitByCode.get('FIKOM')!;
  const fikes = unitByCode.get('FIKES')!;
  const ilkom = unitByCode.get('55201')!;
  const siProdi = unitByCode.get('57201')!;
  const kepProdi = unitByCode.get('14201')!;

  const cycles = await db.select().from(academicCycles);
  const cycle2425 = cycles.find((c) => c.yearLabel === '2024-2025') ?? cycles[0];
  const cycle2526 = cycles.find((c) => c.yearLabel === '2025-2026') ?? cycles[0];

  const [v1] = await db.select().from(spmiVersions).limit(1);
  const spmiCats = await db.select().from(spmiCategories);
  const docCats = await db.select().from(documentCategories);
  const allPositions = await db.select().from(positions);
  const posByCode = new Map(allPositions.map((p) => [p.code, p]));
  const allUsers = await db.select().from(user);
  const userByEmail = new Map(allUsers.map((u) => [u.email, u]));

  const ensureExtraUser = async (
    identityNumber: string,
    name: string,
    email: string,
    roleAccess: number,
    unitId: string,
  ) => {
    const existing = userByEmail.get(email);
    if (existing) return existing.id;
    const id = randomUUID();
    await db.insert(user).values({
      id,
      identityNumber,
      name,
      email,
      emailVerified: true,
      roleAccess,
      unitId,
      status: 1,
    });
    const hashed = await hashPassword('12345678');
    await db.insert(account).values({
      id: randomUUID(),
      accountId: id,
      providerId: 'credential',
      userId: id,
      password: hashed,
    });
    return id;
  };

  // Extra respondents (Mahasiswa, Tendik, Alumni, Stakeholder) so survey charts have all 5 groups!
  const mhs2Id = await ensureExtraUser(
    '22055201002',
    'Siti Aisyah (Mahasiswa)',
    'mhs002@unimerz.ac.id',
    RoleAccess.RESPONDEN,
    ilkom.id,
  );
  const tendikId = await ensureExtraUser(
    '060001',
    'Hendra Wijaya (Tendik)',
    'tendik01@unimerz.ac.id',
    RoleAccess.RESPONDEN,
    fikom.id,
  );
  const alumniId = await ensureExtraUser(
    '19055201015',
    'Nurul Fadilah (Alumni)',
    'alumni01@unimerz.ac.id',
    RoleAccess.RESPONDEN,
    ilkom.id,
  );
  const mitraId = await ensureExtraUser(
    'MITRA-001',
    'PT Teknologi Nusantara (Stakeholder)',
    'mitra01@unimerz.ac.id',
    RoleAccess.RESPONDEN,
    univ.id,
  );

  const gkmUser = userByEmail.get('gkm.ilkom@unimerz.ac.id')!;
  const auditor1 = userByEmail.get('auditor1@unimerz.ac.id')!;
  const auditor2 = userByEmail.get('auditor2@unimerz.ac.id')!;
  const observer1 = userByEmail.get('observer1@unimerz.ac.id')!;
  const asesor1 = userByEmail.get('asesor1@unimerz.ac.id')!;

  // 2. Add Standards & AMI Schedule for Prodi S1 Sistem Informasi & S1 Keperawatan (so UPM, LPM, Auditor, Observer see multi-unit data!)
  const siStds = await db
    .select()
    .from(spmiStandards)
    .where(eq(spmiStandards.unitId, siProdi.id));

  if (siStds.length === 0) {
    const [stdSi] = await db
      .insert(spmiStandards)
      .values({
        unitId: siProdi.id,
        versionId: v1.id,
        categoryId: spmiCats[1]?.id ?? spmiCats[0].id,
        code: 'LPM.091056/SI-PDD',
        name: 'Standar Proses Pembelajaran S1 Sistem Informasi',
        sortOrder: 1,
      })
      .returning();

    const siItems = await db
      .insert(spmiStandardItems)
      .values([
        {
          standardId: stdSi.id,
          itemNumber: 1,
          statement: 'Minimal 90% perkuliahan terlaksana minimal 14 kali tatap muka per semester.',
          strategy: 'Monitoring absensi dosen melalui SIAKAD setiap minggu.',
          yearlyTargets: [
            { year: '2024-2025', target: '90%' },
            { year: '2025-2026', target: '95%' },
          ],
        },
        {
          standardId: stdSi.id,
          itemNumber: 2,
          statement: 'Seluruh mata kuliah praktikum memiliki modul praktikum yang diperbarui maksimal 2 tahun sekali.',
          strategy: 'Review modul praktikum oleh Kepala Lab & GKM.',
          yearlyTargets: [
            { year: '2024-2025', target: '85%' },
            { year: '2025-2026', target: '100%' },
          ],
        },
      ])
      .returning();

    const [siSched] = await db
      .insert(amiSchedules)
      .values({
        cycleId: cycle2425.id,
        unitId: siProdi.id,
        versionId: v1.id,
        auditDate: '2025-10-14',
        skAuditorUrl: 'https://drive.google.com/file/d/sk-auditor-si',
        kodeEtikUrl: 'https://drive.google.com/file/d/kode-etik-auditor',
        status: 'RTM_OPEN',
      })
      .returning();

    await db.insert(amiAssignments).values([
      { scheduleId: siSched.id, userId: auditor1.id, role: 'AUDITOR_1' },
      { scheduleId: siSched.id, userId: auditor2.id, role: 'AUDITOR_2' },
      { scheduleId: siSched.id, userId: observer1.id, role: 'OBSERVER' },
    ]);

    const [siEv1, siEv2] = await db
      .insert(amiEvaluations)
      .values([
        {
          scheduleId: siSched.id,
          standardItemId: siItems[0].id,
          targetAchievement: '90% kehadiran 14x pertemuan',
          realizationNarrative: 'Tercapai 94% rata-rata keterlaksanaan pertemuan kuliah.',
          realizationPercent: '94.00',
          ledStatus: 'SUBMITTED',
          ledSubmittedBy: gkmUser.id,
          ledSubmittedAt: new Date(),
          findingType: 'SESUAI',
          improvementOpportunity: 'Pertahankan melalui pengingat otomatis SIAKAD.',
          auditedBy: auditor1.id,
          auditedAt: new Date(),
        },
        {
          scheduleId: siSched.id,
          standardItemId: siItems[1].id,
          targetAchievement: '85% modul praktikum terbarukan',
          realizationNarrative: 'Baru 70% modul praktikum yang diperbarui.',
          realizationPercent: '70.00',
          ledStatus: 'SUBMITTED',
          ledSubmittedBy: gkmUser.id,
          ledSubmittedAt: new Date(),
          findingType: 'KTS_MINOR',
          findingDescription: '3 mata kuliah praktikum masih menggunakan modul tahun 2022.',
          rootCause: 'Belum ada jadwal revisi modul rutin sebelum semester berjalan.',
          recommendation: 'Laksanakan workshop revisi modul praktikum bersama Kepala Lab.',
          auditedBy: auditor1.id,
          auditedAt: new Date(),
        },
      ])
      .returning();

    await db.insert(amiRtls).values({
      evaluationId: siEv2.id,
      actionPlan: 'Revisi 3 modul praktikum bersama dosen pengampu dan Kepala Lab TI.',
      picPositionId: (posByCode.get('KA_LAB') ?? allPositions[0]).id,
      plannedDate: '2026-04-15',
      executionResult: 'Ketiga modul praktikum telah direvisi dan disahkan Dekan FIKOM.',
      executedDate: '2026-04-10',
      verificationStatus: 'SUBMITTED',
    });
  }

  // 3. Add More Public/Reference Documents
  const existingDocs = await db.select().from(documents);
  if (existingDocs.length < 7) {
    await db.insert(documents).values([
      {
        unitId: univ.id,
        categoryId: docCats[1]?.id ?? docCats[0].id,
        versionId: v1.id,
        docScope: 'BUKU_SPMI',
        code: 'LPM.091056/STD/2025',
        title: 'Buku 24 Standar SPMI Universitas Megarezky 2025',
        externalUrl: 'https://drive.google.com/file/d/standar-spmi-2025',
        uploadedBy: gkmUser.id,
      },
      {
        unitId: fikom.id,
        categoryId: docCats[4]?.id ?? docCats[0].id,
        docScope: 'DOKUMEN_INDUK',
        code: 'RENSTRA-FIKOM-2025',
        title: 'Renstra & Renop Fakultas Ilmu Komputer 2025-2029',
        externalUrl: 'https://drive.google.com/file/d/renstra-fikom-2025',
        uploadedBy: gkmUser.id,
      },
      {
        unitId: fikes.id,
        categoryId: docCats[4]?.id ?? docCats[0].id,
        docScope: 'DOKUMEN_INDUK',
        code: 'SK-TIM-UPM-FIKES',
        title: 'SK Pembentukan Tim UPM Fakultas Keperawatan & Kebidanan',
        externalUrl: 'https://drive.google.com/file/d/sk-upm-fikes',
        uploadedBy: gkmUser.id,
      },
    ]);
  }

  // 4. Populate Accreditation Audit Scores & Period Documents (so Asesor & Homepage show real scores!)
  const [accredAudit] = await db.select().from(accreditationAudits).limit(1);
  const existingScores = await db.select().from(accreditationAuditScores).limit(1);
  if (accredAudit && existingScores.length === 0) {
    const crits = await db.select().from(accreditationCriteria);
    const sampleScores = [4, 4, 3];
    for (let i = 0; i < crits.length; i++) {
      const c = crits[i];
      const sc = sampleScores[i % sampleScores.length];
      await db.insert(accreditationAuditScores).values({
        auditId: accredAudit.id,
        criteriaId: c.id,
        score: sc,
        weightedScore: (Number(c.weight) * sc).toFixed(2),
        notes: 'Dokumen lengkap dan konsisten dengan borang evaluasi diri.',
        assessedBy: asesor1.id,
      });
    }

    // Attach 2 reference documents to accreditation period
    const [period] = await db.select().from(accreditationPeriods).limit(1);
    const docsNow = await db.select().from(documents).limit(2);
    if (period && docsNow.length >= 2) {
      await db.insert(accreditationPeriodDocuments).values([
        {
          periodId: period.id,
          tsSlot: 0,
          criteriaGroup: 'Kriteria VMTS',
          documentId: docsNow[0].id,
          sourceType: 'REFERENSI_SPMI',
          createdBy: gkmUser.id,
        },
        {
          periodId: period.id,
          tsSlot: 0,
          criteriaGroup: 'Kriteria Pendidikan',
          documentId: docsNow[1].id,
          sourceType: 'REFERENSI_INDUK',
          createdBy: gkmUser.id,
        },
      ]);
    }
  }

  // Add second accreditation period for S1 Keperawatan (LAM-PTKes)
  const allPeriods = await db.select().from(accreditationPeriods);
  if (allPeriods.length < 2) {
    const cats = await db.select().from(accreditationCategories);
    const lamPtkes = cats.find((c) => c.agency === 'LAM-PTKes') ?? cats[0];
    const [p2] = await db
      .insert(accreditationPeriods)
      .values({
        unitId: kepProdi.id,
        categoryId: lamPtkes.id,
        tsYear: '2025-2026',
        ts1Year: '2024-2025',
        createdBy: gkmUser.id,
      })
      .returning();
    const [a2] = await db
      .insert(accreditationAudits)
      .values({
        periodId: p2.id,
        cycleId: cycle2526.id,
        auditDate: '2026-12-05',
        status: 'SCHEDULED',
      })
      .returning();
    await db.insert(accreditationAuditAssignments).values({
      auditId: a2.id,
      userId: asesor1.id,
      role: 'ASESOR_1',
    });
  }

  // 5. Add 2nd Survey Template & Multi-Group Responses (Mahasiswa, Tendik, Alumni, Stakeholder)
  const templates = await db.select().from(surveyTemplates);
  const [firstPeriod] = await db.select().from(surveyPeriods).limit(1);
  if (firstPeriod) {
    const qs = await db
      .select()
      .from(surveyQuestions)
      .where(eq(surveyQuestions.templateId, firstPeriod.templateId));

    const extraResps: [string, 'MAHASISWA' | 'TENDIK' | 'ALUMNI' | 'STAKEHOLDER', ('A' | 'B' | 'C')[]][] = [
      [mhs2Id, 'MAHASISWA', ['A', 'B', 'A']],
      [tendikId, 'TENDIK', ['A', 'A', 'A']],
      [alumniId, 'ALUMNI', ['B', 'B', 'A']],
      [mitraId, 'STAKEHOLDER', ['A', 'B', 'B']],
    ];

    for (const [uid, grp, choices] of extraResps) {
      const ex = await db
        .select()
        .from(surveyResponses)
        .where(
          and(
            eq(surveyResponses.periodId, firstPeriod.id),
            eq(surveyResponses.respondentUserId, uid),
          ),
        )
        .limit(1);
      if (ex.length === 0 && qs.length >= 3) {
        const [r] = await db
          .insert(surveyResponses)
          .values({
            periodId: firstPeriod.id,
            respondentUserId: uid,
            respondentGroup: grp,
          })
          .returning();
        const scoreMap = { A: 5, B: 4, C: 3 };
        await db.insert(surveyResponseAnswers).values(
          qs.slice(0, 3).map((q, idx) => ({
            responseId: r.id,
            questionId: q.id,
            choice: choices[idx],
            score: scoreMap[choices[idx]],
          })),
        );
      }
    }
  }

  if (templates.length < 2) {
    const [tpl2] = await db
      .insert(surveyTemplates)
      .values({
        unitId: fikom.id,
        categoryName: 'Kepuasan Layanan Akademik',
        code: '02-LAYANAN',
        title: 'Survei Kepuasan Layanan Akademik & Fasilitas Lab',
        description: 'Evaluasi kepuasan mahasiswa dan dosen terhadap layanan prodi & laboratorium komputer.',
      })
      .returning();

    await db.insert(surveyQuestions).values([
      {
        templateId: tpl2.id,
        sortOrder: 1,
        questionText: 'Bagaimana kecepatan dan ketepatan layanan administrasi akademik program studi?',
        optionA: 'Sangat Memuaskan',
        optionB: 'Memuaskan',
        optionC: 'Cukup',
        optionD: 'Kurang',
        optionE: 'Sangat Kurang',
      },
      {
        templateId: tpl2.id,
        sortOrder: 2,
        questionText: 'Bagaimana kualitas sarana laboratorium, perangkat komputer, dan koneksi internet kampus?',
        optionA: 'Sangat Baik',
        optionB: 'Baik',
        optionC: 'Cukup',
        optionD: 'Kurang',
        optionE: 'Sangat Kurang',
      },
    ]);

    await db.insert(surveyPeriods).values({
      cycleId: cycle2526.id,
      unitId: ilkom.id,
      templateId: tpl2.id,
      targetRespondents: ['MAHASISWA', 'DOSEN', 'TENDIK'],
      isActive: true,
    });
  }

  // 6. Seed Role-Specific Notifications for EVERY Role!
  const notifSpecs: [string, string, string, string][] = [
    ['admin@unimerz.ac.id', 'Sistem SI-IMUT v2 Aktif', 'Seluruh 10 role dan 7 unit kerja telah tersinkronisasi di PostgreSQL.', '/dashboard'],
    ['lpm@unimerz.ac.id', 'Rekap AMI 2024-2025 Siap Ditinjau', 'Prodi S1 Ilmu Komputer & S1 Sistem Informasi telah menyelesaikan tahap LED & Audit.', '/ami'],
    ['upm.fikom@unimerz.ac.id', 'Monitoring Fakultas Ilmu Komputer', 'Terdapat 1 RTL S1 Sistem Informasi menunggu verifikasi dan 2 temuan KTs Mayor di S1 Ilmu Komputer.', '/ami'],
    ['kaprodi.ilkom@unimerz.ac.id', 'Laporan Progres Mutu S1 Ilmu Komputer', 'Progres LED 2024-2025 mencapai 100%, 1 temuan Observasi sudah ditutup.', '/ami'],
    ['dekan.fikom@unimerz.ac.id', 'Penugasan PIC Tindak Lanjut', 'Anda ditunjuk sebagai PIC untuk temuan Standar Luaran Pendidikan Butir 2 (Target: 31 Mar 2026).', '/ami'],
    ['auditor1@unimerz.ac.id', 'Bukti TL Menunggu Verifikasi', 'Prodi S1 Sistem Informasi telah mengunggah hasil tindak lanjut KTs Minor untuk diverifikasi.', '/ami'],
    ['observer1@unimerz.ac.id', 'Jadwal Observasi AMI 2025-2026', 'Anda ditugaskan sebagai Observer AMI Prodi S1 Ilmu Komputer tanggal 20 Okt 2026.', '/ami'],
    ['asesor1@unimerz.ac.id', 'Penilaian Akreditasi LAM-INFOKOM', 'Skor sementara Prodi S1 Ilmu Komputer telah tercatat — silakan tinjau kelengkapan dokumen TS.', '/accreditation/audits'],
  ];

  for (const [email, title, message, linkUrl] of notifSpecs) {
    const u = userByEmail.get(email);
    if (!u) continue;
    const ex = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, u.id), eq(notifications.title, title)))
      .limit(1);
    if (ex.length === 0) {
      await db.insert(notifications).values({
        userId: u.id,
        title,
        message,
        linkUrl,
      });
    }
  }

  console.log('✅ Rich dummy data for all 10 roles seeded successfully!');
  process.exit(0);
}

seedRichDummy().catch((err) => {
  console.error('❌ Rich seed failed:', err);
  process.exit(1);
});
