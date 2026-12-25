import { randomUUID } from 'node:crypto';
import { RoleAccess, UserStatus } from '@workspace/shared';
import { hashPassword } from 'better-auth/crypto';
import { asc, eq } from 'drizzle-orm';
import { Elysia } from 'elysia';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '@/common/errors/app-error';
import { authPlugin, resolveAllowedUnitIds } from '@/common/middleware/auth';
import {
  account,
  accreditationCategories,
  accreditationCriteria,
  amiEvaluations,
  amiSchedules,
  db,
  orgUnits,
  roleAccesses,
  spmiStandardItems,
  spmiStandards,
  surveyQuestions,
  surveyTemplates,
  user,
} from '@/db';
import { jsonResponse } from '@/internal/presenter/json';
import { buildWorkbookBuffer, parseXlsxFile } from '@/lib/xlsx';

function xlsxDownloadResponse(bytes: Uint8Array, filename: string) {
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}

async function extractUploadedFile(request: Request): Promise<File> {
  const form = await request.formData();
  const maybeFile = form.get('file');
  if (!(maybeFile instanceof File) || maybeFile.size === 0) {
    throw new BadRequestError('File Excel (.xlsx) wajib diunggah');
  }
  return maybeFile;
}

export const importHandler = new Elysia({ prefix: '/internal/import' })
  .use(authPlugin)

  // =========================================================================
  // 1. BUTIR STANDAR SPMI
  // =========================================================================
  .get(
    '/templates/spmi-items',
    async () => {
      const buf = await buildWorkbookBuffer(
        'Butir_SPMI',
        [
          { header: 'no_butir', key: 'no_butir', width: 12 },
          { header: 'pernyataan_standar', key: 'pernyataan_standar', width: 48 },
          { header: 'strategi', key: 'strategi', width: 38 },
          { header: 'target_2024', key: 'target_2024', width: 15 },
          { header: 'target_2025', key: 'target_2025', width: 15 },
          { header: 'target_2026', key: 'target_2026', width: 15 },
          { header: 'target_2027', key: 'target_2027', width: 15 },
          { header: 'target_2028', key: 'target_2028', width: 15 },
          { header: 'rencana_kerja', key: 'rencana_kerja', width: 36 },
        ],
        [
          {
            no_butir: 10,
            pernyataan_standar:
              'KPS memastikan minimal 85% lulusan memiliki masa studi tepat waktu <= 4 tahun.',
            strategi: 'Monitoring PA setiap semester dan percepatan bimbingan tugas akhir.',
            target_2024: '75%',
            target_2025: '80%',
            target_2026: '85%',
            target_2027: '88%',
            target_2028: '90%',
            rencana_kerja: 'Evaluasi akademik mahasiswa semester 6 & 7 setiap akhir semester.',
          },
        ],
      );
      return xlsxDownloadResponse(buf, 'template_butir_spmi.xlsx');
    },
    { isAuth: true },
  )
  .post(
    '/spmi-items/:standardId',
    async ({ params, currentUser, request, set }) => {
      const [std] = await db
        .select()
        .from(spmiStandards)
        .where(eq(spmiStandards.id, params.standardId))
        .limit(1);

      if (!std) throw new NotFoundError('Standar SPMI tidak ditemukan');

      const allowedUnits = await resolveAllowedUnitIds(currentUser!);
      if (allowedUnits !== null && !allowedUnits.includes(std.unitId)) {
        throw new ForbiddenError('Anda tidak memiliki akses ke standar unit ini');
      }

      const file = await extractUploadedFile(request);
      const rows = await parseXlsxFile(file);

      const existing = await db
        .select({ itemNumber: spmiStandardItems.itemNumber })
        .from(spmiStandardItems)
        .where(eq(spmiStandardItems.standardId, std.id));
      let nextNum =
        existing.reduce((m, r) => Math.max(m, r.itemNumber), 0) + 1;

      let imported = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (const { rowNumber, data } of rows) {
        const statement = data.pernyataan_standar || data.statement || '';
        if (!statement) {
          skipped++;
          errors.push(`Baris ${rowNumber}: kolom pernyataan_standar kosong.`);
          continue;
        }

        const rawNum = Number(data.no_butir || data.item_number);
        const itemNumber =
          Number.isFinite(rawNum) && rawNum > 0 ? Math.floor(rawNum) : nextNum++;

        const yearlyTargets: { year: string; target: string }[] = [];
        for (const yr of ['2024', '2025', '2026', '2027', '2028']) {
          const val = data[`target_${yr}`];
          if (val) yearlyTargets.push({ year: yr, target: val });
        }

        await db.insert(spmiStandardItems).values({
          standardId: std.id,
          itemNumber,
          statement,
          strategy: data.strategi || data.strategy || null,
          yearlyTargets,
          workPlan: data.rencana_kerja || data.work_plan || null,
          isActive: true,
        });
        imported++;
      }

      return jsonResponse({
        set,
        message: `Import selesai: ${imported} butir ditambahkan${skipped ? `, ${skipped} dilewati` : ''}.`,
        data: { imported, updated: 0, skipped, errors },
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

  // =========================================================================
  // 2. KRITERIA / INSTRUMEN AKREDITASI
  // =========================================================================
  .get(
    '/templates/accreditation-criteria',
    async () => {
      const buf = await buildWorkbookBuffer(
        'Kriteria_Akreditasi',
        [
          { header: 'kelompok_kriteria', key: 'kelompok_kriteria', width: 32 },
          { header: 'kode_butir', key: 'kode_butir', width: 14 },
          { header: 'sub_elemen', key: 'sub_elemen', width: 24 },
          { header: 'bobot', key: 'bobot', width: 10 },
          { header: 'deskripsi', key: 'deskripsi', width: 46 },
          { header: 'rubrik_skor_4', key: 'rubrik_skor_4', width: 32 },
          { header: 'rubrik_skor_3', key: 'rubrik_skor_3', width: 32 },
          { header: 'rubrik_skor_2', key: 'rubrik_skor_2', width: 32 },
          { header: 'rubrik_skor_1', key: 'rubrik_skor_1', width: 32 },
          { header: 'dokumen_wajib', key: 'dokumen_wajib', width: 32 },
        ],
        [
          {
            kelompok_kriteria: 'Kriteria 6: Pendidikan',
            kode_butir: 'C6.2',
            sub_elemen: 'Integrasi Penelitian',
            bobot: 2.5,
            deskripsi:
              'Integrasi hasil penelitian dan PkM dosen ke dalam materi pembelajaran mata kuliah.',
            rubrik_skor_4: '>= 50% mata kuliah mengintegrasikan hasil penelitian/PkM.',
            rubrik_skor_3: '30% - 49% mata kuliah mengintegrasikan hasil penelitian/PkM.',
            rubrik_skor_2: '10% - 29% mata kuliah mengintegrasikan hasil penelitian/PkM.',
            rubrik_skor_1: '< 10% mata kuliah mengintegrasikan hasil penelitian/PkM.',
            dokumen_wajib: 'RPS, Daftar Publikasi Dosen, Bukti Materi Kuliah',
          },
        ],
      );
      return xlsxDownloadResponse(buf, 'template_kriteria_akreditasi.xlsx');
    },
    { isAuth: true },
  )
  .post(
    '/accreditation-criteria/:categoryId',
    async ({ params, request, set }) => {
      const [cat] = await db
        .select()
        .from(accreditationCategories)
        .where(eq(accreditationCategories.id, params.categoryId))
        .limit(1);

      if (!cat) throw new NotFoundError('Kategori akreditasi tidak ditemukan');

      const file = await extractUploadedFile(request);
      const rows = await parseXlsxFile(file);

      let imported = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (const { rowNumber, data } of rows) {
        const criteriaGroup =
          data.kelompok_kriteria || data.criteria_group || '';
        const itemCode = data.kode_butir || data.item_code || '';
        const description = data.deskripsi || data.description || '';

        if (!criteriaGroup || !itemCode || !description) {
          skipped++;
          errors.push(
            `Baris ${rowNumber}: kolom kelompok_kriteria, kode_butir, dan deskripsi wajib diisi.`,
          );
          continue;
        }

        const rawWeight = Number(data.bobot || data.weight || 1);
        const weight =
          Number.isFinite(rawWeight) && rawWeight > 0 ? rawWeight : 1;

        await db.insert(accreditationCriteria).values({
          categoryId: cat.id,
          criteriaGroup,
          itemCode,
          subElement: data.sub_elemen || data.sub_element || null,
          weight: String(weight),
          description,
          score4Desc: data.rubrik_skor_4 || null,
          score3Desc: data.rubrik_skor_3 || null,
          score2Desc: data.rubrik_skor_2 || null,
          score1Desc: data.rubrik_skor_1 || null,
          requiredDocsNote: data.dokumen_wajib || null,
        });
        imported++;
      }

      return jsonResponse({
        set,
        message: `Import selesai: ${imported} kriteria ditambahkan${skipped ? `, ${skipped} dilewati` : ''}.`,
        data: { imported, updated: 0, skipped, errors },
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.ADMIN_LPM],
    },
  )

  // =========================================================================
  // 3. DATA PENGGUNA MASSAL (NIM / NIDN)
  // =========================================================================
  .get(
    '/templates/users',
    async () => {
      const [roles, units] = await Promise.all([
        db.select().from(roleAccesses).orderBy(asc(roleAccesses.id)),
        db.select().from(orgUnits).orderBy(asc(orgUnits.code)),
      ]);

      const buf = await buildWorkbookBuffer(
        'Data_Pengguna',
        [
          { header: 'nim_nidn', key: 'nim_nidn', width: 18 },
          { header: 'nama_lengkap', key: 'nama_lengkap', width: 30 },
          { header: 'email', key: 'email', width: 32 },
          { header: 'kode_role', key: 'kode_role', width: 18 },
          { header: 'kode_unit', key: 'kode_unit', width: 20 },
          { header: 'password', key: 'password', width: 18 },
        ],
        [
          {
            nim_nidn: '202501001',
            nama_lengkap: 'Budi Santoso (Mahasiswa)',
            email: 'budi.202501001@unimerz.ac.id',
            kode_role: 'RESPONDEN',
            kode_unit: units.find((u) => u.unitType === 'PRODI')?.code ?? 'ILKOM-S1',
            password: '12345678',
          },
          {
            nim_nidn: '0911223344',
            nama_lengkap: 'Dr. Rina Wijaya (Auditor)',
            email: 'rina.wijaya@unimerz.ac.id',
            kode_role: 'AUDITOR',
            kode_unit: units[0]?.code ?? 'UNIV',
            password: '12345678',
          },
        ],
        [
          {
            name: 'Referensi_Role',
            columns: [
              { header: 'kode_role', key: 'kode_role', width: 20 },
              { header: 'nama_role', key: 'nama_role', width: 26 },
              { header: 'keterangan', key: 'keterangan', width: 52 },
            ],
            rows: roles.map((r) => ({
              kode_role: r.code,
              nama_role: r.name,
              keterangan: r.description ?? '',
            })),
          },
          {
            name: 'Referensi_Unit',
            columns: [
              { header: 'kode_unit', key: 'kode_unit', width: 22 },
              { header: 'nama_unit', key: 'nama_unit', width: 36 },
              { header: 'tipe', key: 'tipe', width: 16 },
            ],
            rows: units.map((u) => ({
              kode_unit: u.code,
              nama_unit: u.name,
              tipe: u.unitType,
            })),
          },
        ],
      );
      return xlsxDownloadResponse(buf, 'template_pengguna_qalibra.xlsx');
    },
    { isAuth: true, hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM] },
  )
  .post(
    '/users',
    async ({ request, set }) => {
      const file = await extractUploadedFile(request);
      const rows = await parseXlsxFile(file);

      const [roles, units, existingUsers] = await Promise.all([
        db.select().from(roleAccesses),
        db.select().from(orgUnits),
        db
          .select({
            email: user.email,
            identityNumber: user.identityNumber,
          })
          .from(user),
      ]);

      const roleByCode = new Map(roles.map((r) => [r.code.toUpperCase(), r.id]));
      const unitByCode = new Map(
        units.map((u) => [u.code.toUpperCase(), u.id]),
      );
      const seenEmails = new Set(
        existingUsers.map((u) => u.email.toLowerCase()),
      );
      const seenIdentities = new Set(
        existingUsers
          .map((u) => u.identityNumber?.toLowerCase())
          .filter((x): x is string => Boolean(x)),
      );

      let imported = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (const { rowNumber, data } of rows) {
        const identity = (data.nim_nidn || data.identity_number || '').trim();
        const name = (data.nama_lengkap || data.name || '').trim();
        const email = (data.email || '').trim().toLowerCase();
        const roleCode = (data.kode_role || data.role || 'RESPONDEN')
          .trim()
          .toUpperCase();
        const unitCode = (data.kode_unit || data.unit || '')
          .trim()
          .toUpperCase();
        const rawPassword = (data.password || '12345678').trim();

        if (!name || !email) {
          skipped++;
          errors.push(`Baris ${rowNumber}: nama_lengkap dan email wajib diisi.`);
          continue;
        }
        if (seenEmails.has(email)) {
          skipped++;
          errors.push(`Baris ${rowNumber}: email "${email}" sudah terdaftar.`);
          continue;
        }
        if (identity && seenIdentities.has(identity.toLowerCase())) {
          skipped++;
          errors.push(
            `Baris ${rowNumber}: NIM/NIDN "${identity}" sudah terdaftar.`,
          );
          continue;
        }

        const roleId = roleByCode.get(roleCode);
        if (!roleId) {
          skipped++;
          errors.push(
            `Baris ${rowNumber}: kode_role "${roleCode}" tidak valid (cek sheet Referensi_Role).`,
          );
          continue;
        }

        const unitId = unitCode ? unitByCode.get(unitCode) ?? null : null;
        if (unitCode && !unitId) {
          skipped++;
          errors.push(
            `Baris ${rowNumber}: kode_unit "${unitCode}" tidak ditemukan (cek sheet Referensi_Unit).`,
          );
          continue;
        }

        const userId = randomUUID();
        const hashedPassword = await hashPassword(
          rawPassword.length >= 6 ? rawPassword : '12345678',
        );

        await db.insert(user).values({
          id: userId,
          name,
          email,
          emailVerified: true,
          identityNumber: identity || null,
          roleAccess: roleId,
          unitId,
          status: UserStatus.ACTIVE,
        });

        await db.insert(account).values({
          id: randomUUID(),
          accountId: userId,
          providerId: 'credential',
          userId,
          password: hashedPassword,
        });

        seenEmails.add(email);
        if (identity) seenIdentities.add(identity.toLowerCase());
        imported++;
      }

      return jsonResponse({
        set,
        message: `Import selesai: ${imported} pengguna berhasil dibuat${skipped ? `, ${skipped} dilewati` : ''}.`,
        data: { imported, updated: 0, skipped, errors },
      });
    },
    { isAuth: true, hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM] },
  )

  // =========================================================================
  // 4. PERTANYAAN KUESIONER SURVEI
  // =========================================================================
  .get(
    '/templates/survey-questions',
    async () => {
      const buf = await buildWorkbookBuffer(
        'Pertanyaan_Survei',
        [
          { header: 'no_urut', key: 'no_urut', width: 10 },
          { header: 'pertanyaan', key: 'pertanyaan', width: 48 },
          { header: 'opsi_a', key: 'opsi_a', width: 18 },
          { header: 'opsi_b', key: 'opsi_b', width: 18 },
          { header: 'opsi_c', key: 'opsi_c', width: 18 },
          { header: 'opsi_d', key: 'opsi_d', width: 18 },
          { header: 'opsi_e', key: 'opsi_e', width: 18 },
        ],
        [
          {
            no_urut: 1,
            pertanyaan:
              'Kejelasan penyampaian Rencana Pembelajaran Semester (RPS) pada awal perkuliahan.',
            opsi_a: 'Sangat Baik',
            opsi_b: 'Baik',
            opsi_c: 'Cukup',
            opsi_d: 'Kurang',
            opsi_e: 'Sangat Kurang',
          },
          {
            no_urut: 2,
            pertanyaan:
              'Ketersediaan sarana laboratorium dan akses jaringan internet pendukung praktikum.',
            opsi_a: 'Sangat Baik',
            opsi_b: 'Baik',
            opsi_c: 'Cukup',
            opsi_d: 'Kurang',
            opsi_e: 'Sangat Kurang',
          },
        ],
      );
      return xlsxDownloadResponse(buf, 'template_pertanyaan_survei.xlsx');
    },
    { isAuth: true },
  )
  .post(
    '/survey-questions/:templateId',
    async ({ params, currentUser, request, set }) => {
      const [tpl] = await db
        .select()
        .from(surveyTemplates)
        .where(eq(surveyTemplates.id, params.templateId))
        .limit(1);

      if (!tpl) throw new NotFoundError('Master kuesioner tidak ditemukan');

      const allowedUnits = await resolveAllowedUnitIds(currentUser!);
      if (allowedUnits !== null && !allowedUnits.includes(tpl.unitId)) {
        throw new ForbiddenError(
          'Anda tidak memiliki akses ke master kuesioner unit ini',
        );
      }

      const file = await extractUploadedFile(request);
      const rows = await parseXlsxFile(file);

      const existing = await db
        .select({ sortOrder: surveyQuestions.sortOrder })
        .from(surveyQuestions)
        .where(eq(surveyQuestions.templateId, tpl.id));
      let nextOrder =
        existing.reduce((m, r) => Math.max(m, r.sortOrder), 0) + 1;

      let imported = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (const { rowNumber, data } of rows) {
        const questionText = data.pertanyaan || data.question_text || '';
        const optionA = data.opsi_a || data.option_a || 'Sangat Baik';
        const optionB = data.opsi_b || data.option_b || 'Baik';

        if (!questionText) {
          skipped++;
          errors.push(`Baris ${rowNumber}: kolom pertanyaan kosong.`);
          continue;
        }

        const rawOrder = Number(data.no_urut || data.sort_order);
        const sortOrder =
          Number.isFinite(rawOrder) && rawOrder > 0
            ? Math.floor(rawOrder)
            : nextOrder++;

        await db.insert(surveyQuestions).values({
          templateId: tpl.id,
          sortOrder,
          questionText,
          optionA,
          optionB,
          optionC: data.opsi_c || data.option_c || 'Cukup',
          optionD: data.opsi_d || data.option_d || 'Kurang',
          optionE: data.opsi_e || data.option_e || 'Sangat Kurang',
        });
        imported++;
      }

      return jsonResponse({
        set,
        message: `Import selesai: ${imported} pertanyaan ditambahkan${skipped ? `, ${skipped} dilewati` : ''}.`,
        data: { imported, updated: 0, skipped, errors },
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.ADMIN_LPM, RoleAccess.UPM, RoleAccess.GKM],
    },
  )

  // =========================================================================
  // 5. DRAF EVALUASI DIRI (LED) AMI (OFFLINE EXCEL -> IMPORT SEBAGAI DRAFT)
  // =========================================================================
  .get(
    '/templates/ami-led/:scheduleId',
    async ({ params, currentUser }) => {
      const [sched] = await db
        .select()
        .from(amiSchedules)
        .where(eq(amiSchedules.id, params.scheduleId))
        .limit(1);

      if (!sched) throw new NotFoundError('Jadwal AMI tidak ditemukan');

      const allowedUnits = await resolveAllowedUnitIds(currentUser!);
      if (allowedUnits !== null && !allowedUnits.includes(sched.unitId)) {
        throw new ForbiddenError('Anda tidak memiliki akses ke jadwal AMI ini');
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
        .where(eq(amiEvaluations.scheduleId, sched.id))
        .orderBy(
          asc(spmiStandards.sortOrder),
          asc(spmiStandardItems.itemNumber),
        );

      const buf = await buildWorkbookBuffer(
        'Draf_LED_AMI',
        [
          { header: 'evaluation_id', key: 'evaluation_id', width: 38 },
          { header: 'standar_spmi', key: 'standar_spmi', width: 28 },
          { header: 'no_butir', key: 'no_butir', width: 10 },
          { header: 'pernyataan_standar', key: 'pernyataan_standar', width: 46 },
          { header: 'status_led', key: 'status_led', width: 14 },
          { header: 'target_capaian', key: 'target_capaian', width: 26 },
          { header: 'narasi_realisasi', key: 'narasi_realisasi', width: 48 },
          { header: 'persen_realisasi', key: 'persen_realisasi', width: 18 },
        ],
        evalRows.map((r) => ({
          evaluation_id: r.ev.id,
          standar_spmi: r.std.name,
          no_butir: r.item.itemNumber,
          pernyataan_standar: r.item.statement,
          status_led: r.ev.ledStatus,
          target_capaian: r.ev.targetAchievement ?? '',
          narasi_realisasi: r.ev.realizationNarrative ?? '',
          persen_realisasi:
            r.ev.realizationPercent !== null
              ? Number(r.ev.realizationPercent)
              : null,
        })),
      );

      return xlsxDownloadResponse(buf, 'template_draf_led_ami.xlsx');
    },
    { isAuth: true, hasRole: [RoleAccess.GKM, RoleAccess.KAPRODI] },
  )
  .post(
    '/ami-led/:scheduleId',
    async ({ params, currentUser, request, set }) => {
      const [sched] = await db
        .select()
        .from(amiSchedules)
        .where(eq(amiSchedules.id, params.scheduleId))
        .limit(1);

      if (!sched) throw new NotFoundError('Jadwal AMI tidak ditemukan');

      const allowedUnits = await resolveAllowedUnitIds(currentUser!);
      if (allowedUnits !== null && !allowedUnits.includes(sched.unitId)) {
        throw new ForbiddenError('Anda tidak memiliki akses ke jadwal AMI ini');
      }

      const file = await extractUploadedFile(request);
      const rows = await parseXlsxFile(file);

      const evals = await db
        .select()
        .from(amiEvaluations)
        .where(eq(amiEvaluations.scheduleId, sched.id));
      const evalMap = new Map(evals.map((e) => [e.id, e]));

      let updated = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (const { rowNumber, data } of rows) {
        const evalId = (data.evaluation_id || '').trim();
        const ev = evalMap.get(evalId);
        if (!ev) {
          skipped++;
          errors.push(
            `Baris ${rowNumber}: evaluation_id tidak cocok dengan jadwal AMI ini.`,
          );
          continue;
        }

        if (ev.ledStatus === 'SUBMITTED') {
          skipped++;
          errors.push(
            `Baris ${rowNumber}: indikator sudah berstatus SUBMITTED, dilewati agar tidak menimpa data final.`,
          );
          continue;
        }

        const targetAchievement = (data.target_capaian || '').trim() || null;
        const realizationNarrative =
          (data.narasi_realisasi || '').trim() || null;
        const rawPct = (data.persen_realisasi || '').trim();

        let realizationPercent: string | null = ev.realizationPercent;
        if (rawPct !== '') {
          const num = Number(rawPct.replace('%', '').replace(',', '.'));
          if (!Number.isFinite(num) || num < 0 || num > 100) {
            skipped++;
            errors.push(
              `Baris ${rowNumber}: persen_realisasi "${rawPct}" harus angka 0–100.`,
            );
            continue;
          }
          realizationPercent = String(num);
        }

        // Skip rows where user didn't fill anything at all
        if (!targetAchievement && !realizationNarrative && rawPct === '') {
          skipped++;
          continue;
        }

        await db
          .update(amiEvaluations)
          .set({
            targetAchievement,
            realizationNarrative,
            realizationPercent,
            ledStatus: 'DRAFT', // Selalu simpan sebagai DRAFT; lampirkan bukti & submit di aplikasi
            updatedAt: new Date(),
          })
          .where(eq(amiEvaluations.id, ev.id));

        updated++;
      }

      return jsonResponse({
        set,
        message: `Import Draf LED selesai: ${updated} indikator diperbarui sebagai DRAFT${skipped ? `, ${skipped} dilewati` : ''}. Lengkapi dokumen bukti sebelum klik Submit.`,
        data: { imported: 0, updated, skipped, errors },
      });
    },
    { isAuth: true, hasRole: [RoleAccess.GKM, RoleAccess.KAPRODI] },
  );
