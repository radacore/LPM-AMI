import { randomUUID } from 'node:crypto';
import { RoleAccess, UserStatus } from '@workspace/shared';
import { hashPassword } from 'better-auth/crypto';
import { and, eq, isNull } from 'drizzle-orm';
import {
  academicCycles,
  account,
  accreditationAuditAssignments,
  accreditationAudits,
  accreditationCategories,
  accreditationCriteria,
  accreditationPeriods,
  amiAssignments,
  amiEvaluations,
  amiImprovements,
  amiRtls,
  amiSchedules,
  db,
  documentCategories,
  documents,
  notifications,
  orgUnits,
  positions,
  roleAccesses,
  roleMenuAccesses,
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
  userPositions,
} from '@/db';

const ROLES = [
  {
    id: RoleAccess.SUPER_ADMIN,
    code: 'SUPER_ADMIN',
    name: 'Super Admin',
    defaultScope: 'ALL' as const,
    description: 'Akses penuh manajemen sistem, user, role, dan struktur organisasi',
  },
  {
    id: RoleAccess.ADMIN_LPM,
    code: 'ADMIN_LPM',
    name: 'Admin LPM',
    defaultScope: 'ALL' as const,
    description: 'Pengelola SPMI, siklus, standar master, jadwal AMI & akreditasi universitas',
  },
  {
    id: RoleAccess.UPM,
    code: 'UPM',
    name: 'UPM Fakultas',
    defaultScope: 'FACULTY' as const,
    description: 'Koordinator penjaminan mutu tingkat fakultas / pascasarjana',
  },
  {
    id: RoleAccess.GKM,
    code: 'GKM',
    name: 'GKM Prodi',
    defaultScope: 'UNIT' as const,
    description: 'Gugus Kendali Mutu prodi — pengelola LED, RTL, TL, dan dokumen akreditasi',
  },
  {
    id: RoleAccess.KAPRODI,
    code: 'KAPRODI',
    name: 'Kaprodi',
    defaultScope: 'UNIT' as const,
    description: 'Ketua Program Studi — pemantau, peninjau, dan penanggung jawab mutu prodi',
  },
  {
    id: RoleAccess.PIMPINAN_PIC,
    code: 'PIMPINAN_PIC',
    name: 'Pimpinan / PIC',
    defaultScope: 'PIC' as const,
    description: 'Pimpinan unit (Rektor/WR/Dekan/Kepala Biro/UPT) penanggung jawab tindak lanjut',
  },
  {
    id: RoleAccess.AUDITOR,
    code: 'AUDITOR',
    name: 'Auditor Internal',
    defaultScope: 'ASSIGNED' as const,
    description: 'Auditor AMI — melakukan desk evaluation, temuan PLOR, dan verifikasi TL',
  },
  {
    id: RoleAccess.OBSERVER,
    code: 'OBSERVER',
    name: 'Observer AMI',
    defaultScope: 'ASSIGNED' as const,
    description: 'Pemantau pelaksanaan Audit Mutu Internal',
  },
  {
    id: RoleAccess.ASESOR,
    code: 'ASESOR',
    name: 'Asesor Akreditasi',
    defaultScope: 'ASSIGNED' as const,
    description: 'Asesor internal penilaian dokumen dan simulasi skor akreditasi',
  },
  {
    id: RoleAccess.RESPONDEN,
    code: 'RESPONDEN',
    name: 'Responden Survei',
    defaultScope: 'UNIT' as const,
    description: 'Mahasiswa, dosen, tendik, alumni, dan stakeholder pengisi survei kinerja',
  },
];

const ALL_STAFF_ROLES = [
  RoleAccess.SUPER_ADMIN,
  RoleAccess.ADMIN_LPM,
  RoleAccess.UPM,
  RoleAccess.GKM,
  RoleAccess.KAPRODI,
  RoleAccess.PIMPINAN_PIC,
  RoleAccess.AUDITOR,
  RoleAccess.OBSERVER,
  RoleAccess.ASESOR,
];

interface SeedMenu {
  title: string;
  sectionLabel?: string;
  path: string | null;
  icon: string | null;
  sortOrder: number;
  roles: number[];
  children?: SeedMenu[];
}

const MENUS: SeedMenu[] = [
  {
    title: 'Dashboard',
    path: '/',
    icon: 'DashboardSquare01Icon',
    sortOrder: 1,
    roles: [...ALL_STAFF_ROLES, RoleAccess.RESPONDEN],
  },
  {
    title: 'Master SPMI',
    sectionLabel: 'LPM / UPM / GKM',
    path: null,
    icon: 'Layers01Icon',
    sortOrder: 2,
    roles: [
      RoleAccess.SUPER_ADMIN,
      RoleAccess.ADMIN_LPM,
      RoleAccess.UPM,
      RoleAccess.GKM,
      RoleAccess.KAPRODI,
      RoleAccess.AUDITOR,
      RoleAccess.ASESOR,
    ],
    children: [
      {
        title: 'Siklus & Versi SPMI',
        path: '/spmi/cycles',
        icon: null,
        sortOrder: 1,
        roles: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM],
      },
      {
        title: 'Standar SPMI',
        path: '/spmi/standards',
        icon: null,
        sortOrder: 2,
        roles: [
          RoleAccess.SUPER_ADMIN,
          RoleAccess.ADMIN_LPM,
          RoleAccess.UPM,
          RoleAccess.GKM,
          RoleAccess.KAPRODI,
          RoleAccess.AUDITOR,
        ],
      },
      {
        title: 'Instrumen Akreditasi',
        path: '/accreditation/instruments',
        icon: null,
        sortOrder: 3,
        roles: [
          RoleAccess.SUPER_ADMIN,
          RoleAccess.ADMIN_LPM,
          RoleAccess.UPM,
          RoleAccess.GKM,
          RoleAccess.KAPRODI,
          RoleAccess.ASESOR,
        ],
      },
    ],
  },
  {
    title: 'Pusat Dokumen',
    sectionLabel: 'DOKUMEN',
    path: '/documents',
    icon: 'Activity01Icon',
    sortOrder: 3,
    roles: ALL_STAFF_ROLES,
  },
  {
    title: 'Audit Mutu Internal',
    sectionLabel: 'PENJAMINAN MUTU',
    path: '/ami',
    icon: 'Shield01Icon',
    sortOrder: 4,
    roles: [
      RoleAccess.SUPER_ADMIN,
      RoleAccess.ADMIN_LPM,
      RoleAccess.UPM,
      RoleAccess.GKM,
      RoleAccess.KAPRODI,
      RoleAccess.PIMPINAN_PIC,
      RoleAccess.AUDITOR,
      RoleAccess.OBSERVER,
    ],
  },
  {
    title: 'Audit Akreditasi',
    sectionLabel: 'PENJAMINAN MUTU',
    path: '/accreditation/audits',
    icon: 'Layers01Icon',
    sortOrder: 5,
    roles: [
      RoleAccess.SUPER_ADMIN,
      RoleAccess.ADMIN_LPM,
      RoleAccess.UPM,
      RoleAccess.GKM,
      RoleAccess.KAPRODI,
      RoleAccess.ASESOR,
    ],
  },
  {
    title: 'Survei Kinerja',
    sectionLabel: 'PENJAMINAN MUTU',
    path: '/surveys',
    icon: 'Activity01Icon',
    sortOrder: 6,
    roles: [...ALL_STAFF_ROLES, RoleAccess.RESPONDEN],
  },
  {
    title: 'Manajemen Akses',
    sectionLabel: 'SISTEM',
    path: null,
    icon: 'UserMultipleIcon',
    sortOrder: 7,
    roles: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM],
    children: [
      {
        title: 'Daftar Pengguna',
        path: '/users',
        icon: null,
        sortOrder: 1,
        roles: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM],
      },
      {
        title: 'Role & Hak Akses',
        path: '/users/roles',
        icon: null,
        sortOrder: 2,
        roles: [RoleAccess.SUPER_ADMIN],
      },
      {
        title: 'Kelola Menu Sidebar',
        path: '/sidebar-menus',
        icon: null,
        sortOrder: 3,
        roles: [RoleAccess.SUPER_ADMIN],
      },
    ],
  },
  {
    title: 'Profil Akun',
    sectionLabel: 'SISTEM',
    path: '/profile',
    icon: 'UserIcon',
    sortOrder: 8,
    roles: [...ALL_STAFF_ROLES, RoleAccess.RESPONDEN],
  },
];

async function ensureMenu(item: SeedMenu, parentId: number | null) {
  const existing = await db
    .select()
    .from(sidebarMenus)
    .where(
      and(
        parentId === null
          ? isNull(sidebarMenus.parentId)
          : eq(sidebarMenus.parentId, parentId),
        eq(sidebarMenus.title, item.title),
      ),
    )
    .limit(1);

  let menuId = existing[0]?.id;
  if (!menuId) {
    const [inserted] = await db
      .insert(sidebarMenus)
      .values({
        parentId,
        sectionLabel: item.sectionLabel ?? null,
        title: item.title,
        path: item.path,
        icon: item.icon,
        sortOrder: item.sortOrder,
        isActive: true,
      })
      .returning({ id: sidebarMenus.id });
    menuId = inserted.id;
  }

  for (const roleId of item.roles) {
    await db
      .insert(roleMenuAccesses)
      .values({
        roleAccessId: roleId,
        sidebarMenuId: menuId,
        canView: true,
        canCreate: [
          RoleAccess.SUPER_ADMIN,
          RoleAccess.ADMIN_LPM,
          RoleAccess.UPM,
          RoleAccess.GKM,
          RoleAccess.KAPRODI,
        ].includes(roleId as any),
        canUpdate: [
          RoleAccess.SUPER_ADMIN,
          RoleAccess.ADMIN_LPM,
          RoleAccess.UPM,
          RoleAccess.GKM,
          RoleAccess.KAPRODI,
          RoleAccess.AUDITOR,
          RoleAccess.ASESOR,
        ].includes(roleId as any),
        canDelete: [
          RoleAccess.SUPER_ADMIN,
          RoleAccess.ADMIN_LPM,
          RoleAccess.GKM,
        ].includes(roleId as any),
        canApprove: [
          RoleAccess.SUPER_ADMIN,
          RoleAccess.ADMIN_LPM,
          RoleAccess.KAPRODI,
          RoleAccess.AUDITOR,
        ].includes(roleId as any),
      })
      .onConflictDoNothing();
  }

  if (item.children) {
    for (const child of item.children) {
      await ensureMenu(child, menuId);
    }
  }
}

async function ensureUser(input: {
  identityNumber: string;
  name: string;
  email: string;
  password: string;
  roleAccess: number;
  unitId: string | null;
  facultyId?: string | null;
  prodiId?: string | null;
}) {
  const existing = await db
    .select()
    .from(user)
    .where(eq(user.email, input.email))
    .limit(1);

  const userId = existing[0]?.id ?? randomUUID();
  if (existing.length === 0) {
    await db.insert(user).values({
      id: userId,
      identityNumber: input.identityNumber,
      name: input.name,
      email: input.email,
      emailVerified: true,
      roleAccess: input.roleAccess,
      unitId: input.unitId,
      homebaseFacultyId: input.facultyId ?? null,
      homebaseProdiId: input.prodiId ?? null,
      status: UserStatus.ACTIVE,
    });
  }

  const existingAcc = await db
    .select()
    .from(account)
    .where(
      and(eq(account.userId, userId), eq(account.providerId, 'credential')),
    )
    .limit(1);

  if (existingAcc.length === 0) {
    const hashedPassword = await hashPassword(input.password);
    await db.insert(account).values({
      id: randomUUID(),
      accountId: userId,
      providerId: 'credential',
      userId,
      password: hashedPassword,
    });
  }
  return userId;
}

async function seed() {
  console.log('🌱 Seeding SI-IMUT v2 PostgreSQL database...');

  // 1. Roles
  for (const r of ROLES) {
    await db.insert(roleAccesses).values(r).onConflictDoNothing();
  }

  // 2. Org Units
  const ensureUnit = async (
    code: string,
    name: string,
    unitType:
      | 'UNIVERSITY'
      | 'POSTGRADUATE'
      | 'FACULTY'
      | 'PRODI'
      | 'INSTITUTE'
      | 'BUREAU'
      | 'UPT',
    parentId: string | null = null,
    skNumber: string | null = null,
  ) => {
    const [ex] = await db
      .select()
      .from(orgUnits)
      .where(eq(orgUnits.code, code))
      .limit(1);
    if (ex) return ex.id;
    const [ins] = await db
      .insert(orgUnits)
      .values({ code, name, unitType, parentId, skNumber })
      .returning({ id: orgUnits.id });
    return ins.id;
  };

  const univId = await ensureUnit(
    '091056',
    'Universitas Megarezky',
    'UNIVERSITY',
    null,
    '750/KPT/I/2018',
  );
  const lpmId = await ensureUnit('LPM-01', 'Lembaga Penjaminan Mutu (LPM)', 'INSTITUTE', univId);
  const fikomId = await ensureUnit('FIKOM', 'Fakultas Ilmu Komputer', 'FACULTY', univId);
  const fikesId = await ensureUnit('FIKES', 'Fakultas Keperawatan & Kebidanan', 'FACULTY', univId);
  const ilkomId = await ensureUnit(
    '55201',
    'Prodi S1 Ilmu Komputer',
    'PRODI',
    fikomId,
    '1194/KPT/I/2018',
  );
  await ensureUnit('57201', 'Prodi S1 Sistem Informasi', 'PRODI', fikomId);
  await ensureUnit('14201', 'Prodi S1 Keperawatan', 'PRODI', fikesId);

  // 3. Positions (21 leadership roles)
  const posList = [
    ['REKTOR', 'Rektor', 1],
    ['WR1', 'Wakil Rektor I (Akademik)', 2],
    ['WR2', 'Wakil Rektor II (Keuangan & SDM)', 2],
    ['WR3', 'Wakil Rektor III (Kemahasiswaan)', 2],
    ['WR4', 'Wakil Rektor IV (Kerjasama)', 2],
    ['DIR_PASCA', 'Direktur Pascasarjana', 3],
    ['KA_LPM', 'Kepala LPM', 3],
    ['KA_LPPM', 'Kepala LPPM', 3],
    ['DEKAN', 'Dekan', 3],
    ['WD1', 'Wakil Dekan I', 4],
    ['WD2', 'Wakil Dekan II', 4],
    ['KAPRODI', 'Ketua Program Studi', 5],
    ['KA_BIRO_AKD', 'Kepala Biro Akademik', 4],
    ['KA_BIRO_UMUM', 'Kepala Biro Umum', 4],
    ['KA_UPT_TIK', 'Kepala UPT TIK', 5],
    ['KA_UPT_PERPUS', 'Kepala UPT Perpustakaan', 5],
    ['KA_UPT_BAHASA', 'Kepala UPT Bahasa', 5],
    ['KA_LAB', 'Kepala Laboratorium', 6],
  ] as const;

  const posMap = new Map<string, string>();
  for (const [code, name, level] of posList) {
    const [ex] = await db
      .select()
      .from(positions)
      .where(eq(positions.code, code))
      .limit(1);
    if (ex) {
      posMap.set(code, ex.id);
    } else {
      const [ins] = await db
        .insert(positions)
        .values({ code, name, level })
        .returning({ id: positions.id });
      posMap.set(code, ins.id);
    }
  }

  // 4. Demo Users for ALL roles (password: 12345678)
  await ensureUser({
    identityNumber: '000001',
    name: 'Super Admin SI-IMUT',
    email: 'admin@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.SUPER_ADMIN,
    unitId: univId,
  });
  await ensureUser({
    identityNumber: '010001',
    name: 'Dr. Kepala LPM',
    email: 'lpm@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.ADMIN_LPM,
    unitId: lpmId,
  });
  await ensureUser({
    identityNumber: '020001',
    name: 'Ketua UPM FIKOM',
    email: 'upm.fikom@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.UPM,
    unitId: fikomId,
    facultyId: fikomId,
  });
  const gkmUserId = await ensureUser({
    identityNumber: '050297',
    name: 'Rahmat Dani S',
    email: 'gkm.ilkom@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.GKM,
    unitId: ilkomId,
    facultyId: fikomId,
    prodiId: ilkomId,
  });
  await ensureUser({
    identityNumber: '050100',
    name: 'Dr. Kaprodi Ilmu Komputer',
    email: 'kaprodi.ilkom@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.KAPRODI,
    unitId: ilkomId,
    facultyId: fikomId,
    prodiId: ilkomId,
  });
  const dekanUserId = await ensureUser({
    identityNumber: '030001',
    name: 'Dekan Fakultas Ilmu Komputer',
    email: 'dekan.fikom@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.PIMPINAN_PIC,
    unitId: fikomId,
    facultyId: fikomId,
  });
  const auditor1Id = await ensureUser({
    identityNumber: '070001',
    name: 'Alfyan Rahim, S.Kep.,Ns.,MSN',
    email: 'auditor1@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.AUDITOR,
    unitId: lpmId,
  });
  const auditor2Id = await ensureUser({
    identityNumber: '070002',
    name: 'Thaslifa, M.Kom',
    email: 'auditor2@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.AUDITOR,
    unitId: lpmId,
  });
  const observerId = await ensureUser({
    identityNumber: '080001',
    name: 'Andi Rosdiana',
    email: 'observer1@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.OBSERVER,
    unitId: lpmId,
  });
  const asesorId = await ensureUser({
    identityNumber: '090001',
    name: 'Dr. Asesor LAM-INFOKOM',
    email: 'asesor1@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.ASESOR,
    unitId: lpmId,
  });
  const mhsUserId = await ensureUser({
    identityNumber: '22055201001',
    name: 'Budi Santoso (Mahasiswa)',
    email: 'mhs001@unimerz.ac.id',
    password: '12345678',
    roleAccess: RoleAccess.RESPONDEN,
    unitId: ilkomId,
    facultyId: fikomId,
    prodiId: ilkomId,
  });

  // Assign Dekan position
  const existingPos = await db
    .select()
    .from(userPositions)
    .where(eq(userPositions.userId, dekanUserId))
    .limit(1);
  if (existingPos.length === 0 && posMap.get('DEKAN')) {
    await db.insert(userPositions).values({
      userId: dekanUserId,
      positionId: posMap.get('DEKAN')!,
      unitId: fikomId,
    });
  }

  // 5. Sidebar Menus
  for (const menu of MENUS) {
    await ensureMenu(menu, null);
  }

  // 6. Cycles & Versions
  const ensureCycle = async (
    yearLabel: string,
    semester: 'GANJIL' | 'GENAP',
    skNumber: string,
  ) => {
    const [ex] = await db
      .select()
      .from(academicCycles)
      .where(
        and(
          eq(academicCycles.yearLabel, yearLabel),
          eq(academicCycles.semester, semester),
        ),
      )
      .limit(1);
    if (ex) return ex.id;
    const [ins] = await db
      .insert(academicCycles)
      .values({ yearLabel, semester, skNumber, isActive: true })
      .returning({ id: academicCycles.id });
    return ins.id;
  };
  const cycle2425 = await ensureCycle('2024-2025', 'GANJIL', '750/KPT/I/2018');
  const cycle2526 = await ensureCycle('2025-2026', 'GANJIL', '750/KPT/I/2018');

  const ensureVersion = async (code: string, name: string, year: number) => {
    const [ex] = await db
      .select()
      .from(spmiVersions)
      .where(eq(spmiVersions.code, code))
      .limit(1);
    if (ex) return ex.id;
    const [ins] = await db
      .insert(spmiVersions)
      .values({ code, name, effectiveYear: year, isActive: true })
      .returning({ id: spmiVersions.id });
    return ins.id;
  };
  const v1Id = await ensureVersion('V1', 'Versi Master (V1)', 2024);
  await ensureVersion('V2', 'Versi Revisi 2025 (V2)', 2025);

  // 7. SPMI Categories
  const spmiCatData = [
    ['KEB-SPMI', 'Kebijakan SPMI', 'KEBIJAKAN', 1],
    ['STD-PDD', 'Standar Pendidikan', 'STANDAR', 2],
    ['STD-PNL', 'Standar Penelitian', 'STANDAR', 3],
    ['STD-PKM', 'Standar Pengabdian Masyarakat', 'STANDAR', 4],
    ['STD-TMB-AKD', 'Standar Tambahan Bidang Akademik', 'STANDAR', 5],
    ['MAN-SPMI', 'Manual SPMI', 'MANUAL', 6],
    ['FRM-SPMI', 'Formulir SPMI', 'FORMULIR', 7],
  ] as const;
  const spmiCatMap = new Map<string, string>();
  for (const [code, name, groupType, sortOrder] of spmiCatData) {
    const [ex] = await db
      .select()
      .from(spmiCategories)
      .where(eq(spmiCategories.code, code))
      .limit(1);
    if (ex) spmiCatMap.set(code, ex.id);
    else {
      const [ins] = await db
        .insert(spmiCategories)
        .values({ code, name, groupType, sortOrder })
        .returning({ id: spmiCategories.id });
      spmiCatMap.set(code, ins.id);
    }
  }

  // 8. Document Categories
  const docCatData = [
    ['DOK-KEB', 'Kebijakan SPMI', 'SPMI', 1],
    ['DOK-STD', 'Standar SPMI', 'SPMI', 2],
    ['DOK-MAN', 'Manual & Pedoman SPMI', 'SPMI', 3],
    ['DOK-FRM', 'Formulir SPMI', 'SPMI', 4],
    ['DOK-SK', 'SK & Peraturan Akademik', 'Tata Pamong', 5],
    ['DOK-KUR', 'Dokumen Kurikulum & RPS', 'Pendidikan', 6],
    ['DOK-PNL', 'Laporan Penelitian & Publikasi', 'Penelitian', 7],
    ['DOK-PKM', 'Laporan PKM & Luaran', 'PKM', 8],
    ['DOK-LAIN', 'Dokumen Pendukung Lainnya', 'Umum', 9],
  ] as const;
  const docCatMap = new Map<string, string>();
  for (const [code, name, groupName, sortOrder] of docCatData) {
    const [ex] = await db
      .select()
      .from(documentCategories)
      .where(eq(documentCategories.code, code))
      .limit(1);
    if (ex) docCatMap.set(code, ex.id);
    else {
      const [ins] = await db
        .insert(documentCategories)
        .values({ code, name, groupName, sortOrder })
        .returning({ id: documentCategories.id });
      docCatMap.set(code, ins.id);
    }
  }

  // 9. Sample Documents (Buku SPMI & Dokumen Induk)
  const existingDocs = await db.select().from(documents).limit(1);
  if (existingDocs.length === 0) {
    await db.insert(documents).values([
      {
        unitId: univId,
        categoryId: docCatMap.get('DOK-KEB')!,
        versionId: v1Id,
        docScope: 'BUKU_SPMI',
        code: 'LPM.091056/KEB/2024',
        title: 'Kebijakan SPMI Universitas Megarezky 2024',
        externalUrl: 'https://drive.google.com/file/d/kebijakan-spmi-2024',
        uploadedBy: gkmUserId,
      },
      {
        unitId: univId,
        categoryId: docCatMap.get('DOK-MAN')!,
        versionId: v1Id,
        docScope: 'BUKU_SPMI',
        code: 'LPM.091056/MAN/2024',
        title: 'Pedoman Penerapan Siklus PPEPP SPMI 2024',
        externalUrl: 'https://drive.google.com/file/d/manual-spmi-2024',
        uploadedBy: gkmUserId,
      },
      {
        unitId: univId,
        categoryId: docCatMap.get('DOK-SK')!,
        docScope: 'DOKUMEN_INDUK',
        code: 'STATUTA-UNIMERZ-2024',
        title: 'Statuta & Renstra Universitas Megarezky 2024-2029',
        externalUrl: 'https://drive.google.com/file/d/statuta-unimerz',
        uploadedBy: gkmUserId,
      },
      {
        unitId: ilkomId,
        categoryId: docCatMap.get('DOK-KUR')!,
        docScope: 'DOKUMEN_INDUK',
        code: 'KUR-ILKOM-2024',
        title: 'Buku Kurikulum OBE Prodi S1 Ilmu Komputer 2024',
        externalUrl: 'https://drive.google.com/file/d/kurikulum-obe-ilkom',
        uploadedBy: gkmUserId,
      },
    ]);
  }

  // 10. SPMI Standards & Items for Prodi S1 Ilmu Komputer
  const existingStds = await db.select().from(spmiStandards).limit(1);
  const itemIds: string[] = [];
  if (existingStds.length === 0) {
    const stdDefs = [
      {
        code: 'LPM.091056/SLPD',
        name: 'Standar Luaran Pendidikan',
        cat: 'STD-PDD',
        items: [
          {
            num: 2,
            stmt: 'Prodi memastikan minimal 50% lulusan menyelesaikan studi tepat waktu dengan IPK >= 3.25.',
            strategy: 'Monitoring PA berkala, bimbingan skripsi terstruktur sejak semester 7.',
            targets: [
              { year: '2023-2024', label: 'Baseline', target: '30%' },
              { year: '2024-2025', target: '50%' },
              { year: '2025-2026', target: '80%' },
              { year: '2026-2027', target: '100%' },
            ],
            plan: 'Evaluasi kelulusan tepat waktu tiap akhir semester.',
          },
          {
            num: 5,
            stmt: 'Minimal 60% lulusan memperoleh pekerjaan pertama dalam waktu <= 6 bulan sesuai bidang keilmuan.',
            strategy: 'Tracer study rutin dan penguatan jejaring mitra industri IT.',
            targets: [
              { year: '2023-2024', label: 'Baseline', target: '40%' },
              { year: '2024-2025', target: '60%' },
              { year: '2025-2026', target: '75%' },
            ],
            plan: 'Pelaksanaan tracer study dan job fair fakultas.',
          },
          {
            num: 18,
            stmt: 'Setiap mata kuliah memiliki RPS berbasis OBE yang dimutakhirkan setiap tahun akademik.',
            strategy: 'Workshop penyusunan RPS OBE sebelum awal semester.',
            targets: [
              { year: '2024-2025', target: '100%' },
              { year: '2025-2026', target: '100%' },
            ],
            plan: 'Review dan pengesahan RPS oleh Kaprodi & GKM.',
          },
        ],
      },
      {
        code: 'LPM.091056/SLPN',
        name: 'Standar Luaran Penelitian',
        cat: 'STD-PNL',
        items: [
          {
            num: 4,
            stmt: 'Setiap dosen tetap menghasilkan minimal 1 publikasi ilmiah pada jurnal terakreditasi SINTA setiap tahun.',
            strategy: 'Klinik penulisan artikel dan insentif publikasi LPPM.',
            targets: [
              { year: '2024-2025', target: '80%' },
              { year: '2025-2026', target: '100%' },
            ],
            plan: 'Pendampingan submit jurnal SINTA 1-4.',
          },
        ],
      },
      {
        code: 'LPM.091056/SLPKM',
        name: 'Standar Luaran PKM',
        cat: 'STD-PKM',
        items: [
          {
            num: 4,
            stmt: 'Setiap kegiatan Pengabdian kepada Masyarakat melibatkan mahasiswa dan menghasilkan luaran HKI/artikel.',
            strategy: 'Integrasi PKM dosen dengan KKN/Magang mahasiswa.',
            targets: [
              { year: '2024-2025', target: '75%' },
              { year: '2025-2026', target: '100%' },
            ],
            plan: 'Monitoring luaran PKM semester Ganjil & Genap.',
          },
        ],
      },
      {
        code: 'LPM.091056/SSI',
        name: 'Standar Sistem Informasi',
        cat: 'STD-TMB-AKD',
        items: [
          {
            num: 3,
            stmt: 'Layanan akademik, perpustakaan digital, dan LMS tersedia dengan uptime >= 99%.',
            strategy: 'Pemeliharaan server berkala oleh UPT TIK.',
            targets: [
              { year: '2024-2025', target: '99%' },
              { year: '2025-2026', target: '99.5%' },
            ],
            plan: 'Audit infrastruktur TI semesteran.',
          },
        ],
      },
    ];

    let sort = 1;
    for (const s of stdDefs) {
      const [stdRow] = await db
        .insert(spmiStandards)
        .values({
          unitId: ilkomId,
          versionId: v1Id,
          categoryId: spmiCatMap.get(s.cat)!,
          code: s.code,
          name: s.name,
          sortOrder: sort++,
          isActive: true,
        })
        .returning({ id: spmiStandards.id });

      for (const it of s.items) {
        const [itRow] = await db
          .insert(spmiStandardItems)
          .values({
            standardId: stdRow.id,
            itemNumber: it.num,
            statement: it.stmt,
            strategy: it.strategy,
            yearlyTargets: it.targets,
            workPlan: it.plan,
          })
          .returning({ id: spmiStandardItems.id });
        itemIds.push(itRow.id);
      }
    }
  }

  // 11. AMI Schedule + Evaluations + RTL + Improvement
  const existingAmi = await db.select().from(amiSchedules).limit(1);
  if (existingAmi.length === 0 && itemIds.length >= 6) {
    const [sched] = await db
      .insert(amiSchedules)
      .values({
        cycleId: cycle2425,
        unitId: ilkomId,
        versionId: v1Id,
        auditDate: '2025-10-06',
        skAuditorUrl: 'https://drive.google.com/file/d/sk-auditor-ami-2025',
        kodeEtikUrl: 'https://drive.google.com/file/d/kode-etik-auditor',
        status: 'RTM_OPEN',
      })
      .returning();

    await db.insert(amiAssignments).values([
      { scheduleId: sched.id, userId: auditor1Id, role: 'AUDITOR_1' },
      { scheduleId: sched.id, userId: auditor2Id, role: 'AUDITOR_2' },
      { scheduleId: sched.id, userId: observerId, role: 'OBSERVER' },
    ]);

    const [ev0, ev1, ev2, ev3, ev4, ev5] = await db
      .insert(amiEvaluations)
      .values([
        {
          scheduleId: sched.id,
          standardItemId: itemIds[0],
          targetAchievement: '50% lulusan tepat waktu',
          realizationNarrative: 'Tercapai 42% lulusan tepat waktu pada tahun 2024-2025.',
          realizationPercent: '50.00',
          ledStatus: 'SUBMITTED',
          ledSubmittedBy: gkmUserId,
          ledSubmittedAt: new Date(),
          checklistNotes: 'Data yudisium diperiksa, bukti bimbingan skripsi masih parsial.',
          observationNotes: 'Sebagian mahasiswa semester 8 belum memiliki jadwal seminar proposal.',
          findingType: 'KTS_MAYOR',
          findingDescription: 'Persentase kelulusan tepat waktu belum mencapai target 50% dan log bimbingan skripsi belum terdokumentasi penuh.',
          rootCause: 'Belum ada sistem monitoring progres skripsi otomatis di prodi.',
          recommendation: 'Menerapkan jadwal bimbingan skripsi wajib minimal 8x per semester dan monitoring bulanan.',
          auditedBy: auditor1Id,
          auditedAt: new Date(),
        },
        {
          scheduleId: sched.id,
          standardItemId: itemIds[1],
          targetAchievement: '60% serapan lulusan <= 6 bulan',
          realizationNarrative: 'Data tracer study baru mencakup 45% alumni.',
          realizationPercent: '45.00',
          ledStatus: 'SUBMITTED',
          ledSubmittedBy: gkmUserId,
          ledSubmittedAt: new Date(),
          findingType: 'OBSERVASI',
          findingDescription: 'Response rate tracer study alumni masih di bawah target.',
          rootCause: 'Kontak alumni belum terpusat di database prodi.',
          recommendation: 'Integrasikan pendataan alumni saat pendaftaran yudisium.',
          auditedBy: auditor1Id,
          auditedAt: new Date(),
        },
        {
          scheduleId: sched.id,
          standardItemId: itemIds[2],
          targetAchievement: '100% RPS berbasis OBE',
          realizationNarrative: 'Seluruh 48 mata kuliah sudah memiliki RPS OBE tervalidasi.',
          realizationPercent: '100.00',
          ledStatus: 'SUBMITTED',
          ledSubmittedBy: gkmUserId,
          ledSubmittedAt: new Date(),
          findingType: 'SESUAI',
          improvementOpportunity: 'Dapat ditingkatkan dengan integrasi studi kasus industri (PBL/CBL) pada seluruh MK inti.',
          auditedBy: auditor1Id,
          auditedAt: new Date(),
        },
        {
          scheduleId: sched.id,
          standardItemId: itemIds[3],
          targetAchievement: '80% dosen publikasi SINTA',
          realizationNarrative: '72% dosen tetap telah mempublikasikan artikel di SINTA 2-4.',
          realizationPercent: '72.00',
          ledStatus: 'SUBMITTED',
          ledSubmittedBy: gkmUserId,
          ledSubmittedAt: new Date(),
          findingType: 'OBSERVASI',
          findingDescription: '2 dosen tetap masih dalam tahap review artikel.',
          rootCause: 'Waktu tunggu review jurnal cukup panjang.',
          recommendation: 'Jadwalkan submit artikel minimal 6 bulan sebelum akhir tahun akademik.',
          auditedBy: auditor1Id,
          auditedAt: new Date(),
        },
        {
          scheduleId: sched.id,
          standardItemId: itemIds[4],
          targetAchievement: '75% PKM melibatkan mahasiswa & luaran HKI',
          realizationNarrative: 'Belum seluruh laporan PKM melampirkan sertifikat HKI.',
          realizationPercent: '55.00',
          ledStatus: 'SUBMITTED',
          ledSubmittedBy: gkmUserId,
          ledSubmittedAt: new Date(),
          findingType: 'KTS_MAYOR',
          findingDescription: 'Luaran HKI dari kegiatan PKM belum terdokumentasi di repositori prodi.',
          rootCause: 'Belum ada checklist pengumpulan bukti luaran PKM.',
          recommendation: 'Wajibkan unggah sertifikat HKI/artikel PKM ke Pusat Dokumen SI-IMUT.',
          auditedBy: auditor1Id,
          auditedAt: new Date(),
        },
        {
          scheduleId: sched.id,
          standardItemId: itemIds[5],
          targetAchievement: '99% uptime LMS & SIAKAD',
          realizationNarrative: 'Uptime tercatat 99.4% sepanjang tahun akademik.',
          realizationPercent: '100.00',
          ledStatus: 'SUBMITTED',
          ledSubmittedBy: gkmUserId,
          ledSubmittedAt: new Date(),
          findingType: 'SESUAI',
          improvementOpportunity: 'Penambahan fitur analitik kehadiran otomatis di LMS.',
          auditedBy: auditor1Id,
          auditedAt: new Date(),
        },
      ])
      .returning();

    // Pre-fill RTL for ev0 (PLANNED) and ev1 (VERIFIED_CLOSED)
    await db.insert(amiRtls).values([
      {
        evaluationId: ev0.id,
        actionPlan:
          '1. Membuat kartu kendali bimbingan skripsi digital.\n2. Menetapkan jadwal seminar proposal kolektif bulan Maret.\n3. Evaluasi progres mahasiswa semester 8 bersama Dekan & Kaprodi.',
        picPositionId: posMap.get('DEKAN')!,
        plannedDate: '2026-03-31',
        verificationStatus: 'PLANNED',
      },
      {
        evaluationId: ev1.id,
        actionPlan:
          'Mewajibkan pengisian formulir tracer study sebelum pengambilan ijazah dan menyebar survei alumni via WhatsApp Blast.',
        picPositionId: posMap.get('KAPRODI')!,
        plannedDate: '2026-02-28',
        executionResult:
          'Formulir tracer study telah terintegrasi pada proses yudisium; response rate meningkat menjadi 78%.',
        executedDate: '2026-02-20',
        verificationStatus: 'VERIFIED_CLOSED',
        verifiedBy: auditor1Id,
        verifiedAt: new Date(),
        verifierNotes: 'Bukti lengkap dan target tercapai. Temuan ditutup.',
      },
    ]);

    // Pre-fill Improvement for ev2 (SESUAI)
    await db.insert(amiImprovements).values({
      evaluationId: ev2.id,
      improvementPlan:
        'Meningkatkan standar RPS OBE agar minimal 50% mata kuliah inti menerapkan Project-Based Learning bersama mitra industri.',
      picPositionId: posMap.get('KAPRODI')!,
      plannedDate: '2026-08-15',
      createdBy: gkmUserId,
    });

    // Also create upcoming 2025-2026 schedule (LED_OPEN)
    const [sched2] = await db
      .insert(amiSchedules)
      .values({
        cycleId: cycle2526,
        unitId: ilkomId,
        versionId: v1Id,
        auditDate: '2026-10-20',
        status: 'LED_OPEN',
      })
      .returning();
    await db.insert(amiAssignments).values([
      { scheduleId: sched2.id, userId: auditor2Id, role: 'AUDITOR_1' },
      { scheduleId: sched2.id, userId: observerId, role: 'OBSERVER' },
    ]);
    await db.insert(amiEvaluations).values(
      itemIds.map((itId) => ({
        scheduleId: sched2.id,
        standardItemId: itId,
        ledStatus: 'DRAFT' as const,
      })),
    );
  }

  // 12. Accreditation Categories, Criteria, Period & Audit
  const existingAccred = await db.select().from(accreditationCategories).limit(1);
  if (existingAccred.length === 0) {
    const [lamInfokom] = await db
      .insert(accreditationCategories)
      .values([
        { code: '01 LAM-INFOKOM', name: 'IAPS Sarjana LAM-INFOKOM', agency: 'LAM-INFOKOM', degreeLevel: 'S1', description: 'Instrumen Akreditasi Program Studi Sarjana Informatika & Komputer' },
        { code: '01 BAN-PT', name: 'IAPT BAN-PT 9 Kriteria', agency: 'BAN-PT', degreeLevel: 'Institusi', description: 'Instrumen Akreditasi Perguruan Tinggi' },
        { code: '02 BAN-PT', name: 'IAPS Sarjana BAN-PT', agency: 'BAN-PT', degreeLevel: 'S1', description: 'Instrumen Akreditasi Program Studi Sarjana BAN-PT' },
        { code: '01 LAM-PTKes', name: 'IAPS Sarjana LAM-PTKes', agency: 'LAM-PTKes', degreeLevel: 'S1', description: 'Instrumen Akreditasi Kesehatan' },
      ])
      .returning();

    await db.insert(accreditationCriteria).values([
      {
        categoryId: lamInfokom.id,
        criteriaGroup: 'Kriteria VMTS',
        itemCode: 'C1.1',
        subElement: 'Kesesuaian VMTS',
        weight: '2.50',
        description: 'Kejelasan dan kerealistikan Visi, Misi, Tujuan, dan Strategi UPPS/PS.',
        score4Desc: 'Sangat jelas, realistis, dan melibatkan seluruh pemangku kepentingan.',
        score3Desc: 'Jelas dan melibatkan sebagian besar pemangku kepentingan.',
        score2Desc: 'Cukup jelas namun keterlibatan pemangku kepentingan terbatas.',
        score1Desc: 'Kurang jelas dan tidak terdokumentasi.',
      },
      {
        categoryId: lamInfokom.id,
        criteriaGroup: 'Kriteria Pendidikan',
        itemCode: 'C6.1',
        subElement: 'Kurikulum OBE',
        weight: '4.00',
        description: 'Keterlibatan pemangku kepentingan dalam evaluasi dan pemutakhiran kurikulum OBE.',
        score4Desc: 'Evaluasi kurikulum berkala melibatkan DUDI, alumni, dan pakar.',
        score3Desc: 'Evaluasi kurikulum melibatkan sebagian pemangku kepentingan.',
        score2Desc: 'Evaluasi dilakukan internal prodi saja.',
        score1Desc: 'Belum ada evaluasi kurikulum berkala.',
      },
      {
        categoryId: lamInfokom.id,
        criteriaGroup: 'Kriteria Luaran dan Capaian Tri Darma',
        itemCode: 'C9.1',
        subElement: 'Masa Studi & Kelulusan',
        weight: '3.50',
        description: 'Rata-rata masa studi dan persentase kelulusan tepat waktu mahasiswa.',
        score4Desc: 'Kelulusan tepat waktu >= 60%.',
        score3Desc: 'Kelulusan tepat waktu 45% - 59%.',
        score2Desc: 'Kelulusan tepat waktu 30% - 44%.',
        score1Desc: 'Kelulusan tepat waktu < 30%.',
      },
    ]);

    const [period] = await db
      .insert(accreditationPeriods)
      .values({
        unitId: ilkomId,
        categoryId: lamInfokom.id,
        tsYear: '2025-2026',
        ts1Year: '2024-2025',
        ts2Year: '2023-2024',
        createdBy: gkmUserId,
      })
      .returning();

    const [audit] = await db
      .insert(accreditationAudits)
      .values({
        periodId: period.id,
        cycleId: cycle2526,
        auditDate: '2026-11-12',
        status: 'IN_PROGRESS',
      })
      .returning();

    await db.insert(accreditationAuditAssignments).values({
      auditId: audit.id,
      userId: asesorId,
      role: 'ASESOR_1',
    });
  }

  // 13. Surveys & Sample Responses
  const existingSurvey = await db.select().from(surveyTemplates).limit(1);
  if (existingSurvey.length === 0) {
    const [tpl] = await db
      .insert(surveyTemplates)
      .values({
        unitId: univId,
        categoryName: 'Kriteria VMTS',
        code: '01-VMTS',
        title: 'Monev Pemahaman Visi, Misi, Tujuan & Sasaran (VMTS)',
        description: 'Survei tingkat pemahaman sivitas akademika terhadap VMTS Universitas dan Prodi.',
      })
      .returning();

    const qs = await db
      .insert(surveyQuestions)
      .values([
        {
          templateId: tpl.id,
          sortOrder: 1,
          questionText: 'Seberapa baik Anda memahami Visi dan Misi Program Studi / Universitas?',
          optionA: 'Sangat Paham',
          optionB: 'Paham',
          optionC: 'Cukup Paham',
          optionD: 'Kurang Paham',
          optionE: 'Tidak Paham',
        },
        {
          templateId: tpl.id,
          sortOrder: 2,
          questionText: 'Seberapa efektif sosialisasi VMTS melalui website, ruang kuliah, dan kegiatan akademik?',
          optionA: 'Sangat Efektif',
          optionB: 'Efektif',
          optionC: 'Cukup Efektif',
          optionD: 'Kurang Efektif',
          optionE: 'Tidak Efektif',
        },
        {
          templateId: tpl.id,
          sortOrder: 3,
          questionText: 'Sejauh mana kurikulum dan proses pembelajaran mencerminkan pencapaian VMTS Prodi?',
          optionA: 'Sangat Sesuai',
          optionB: 'Sesuai',
          optionC: 'Cukup Sesuai',
          optionD: 'Kurang Sesuai',
          optionE: 'Tidak Sesuai',
        },
      ])
      .returning();

    const [sp] = await db
      .insert(surveyPeriods)
      .values({
        cycleId: cycle2526,
        unitId: ilkomId,
        templateId: tpl.id,
        targetRespondents: ['MAHASISWA', 'DOSEN', 'TENDIK', 'ALUMNI'],
        isActive: true,
      })
      .returning();

    // Seed 2 responses (GKM as DOSEN, Dekan as DOSEN) so Mahasiswa can still test submitting!
    const [r1] = await db
      .insert(surveyResponses)
      .values({
        periodId: sp.id,
        respondentUserId: gkmUserId,
        respondentGroup: 'DOSEN',
      })
      .returning();
    const [r2] = await db
      .insert(surveyResponses)
      .values({
        periodId: sp.id,
        respondentUserId: dekanUserId,
        respondentGroup: 'DOSEN',
      })
      .returning();

    await db.insert(surveyResponseAnswers).values([
      { responseId: r1.id, questionId: qs[0].id, choice: 'A', score: 5 },
      { responseId: r1.id, questionId: qs[1].id, choice: 'B', score: 4 },
      { responseId: r1.id, questionId: qs[2].id, choice: 'A', score: 5 },
      { responseId: r2.id, questionId: qs[0].id, choice: 'A', score: 5 },
      { responseId: r2.id, questionId: qs[1].id, choice: 'A', score: 5 },
      { responseId: r2.id, questionId: qs[2].id, choice: 'B', score: 4 },
    ]);
  }

  // 14. Notifications
  const existingNotif = await db.select().from(notifications).limit(1);
  if (existingNotif.length === 0) {
    await db.insert(notifications).values([
      {
        userId: gkmUserId,
        title: 'Temuan AMI 2024-2025 Menunggu Tindak Lanjut',
        message: 'Terdapat 2 temuan KTs Mayor pada Prodi S1 Ilmu Komputer yang membutuhkan bukti pelaksanaan RTL.',
        linkUrl: '/ami',
      },
      {
        userId: mhsUserId,
        title: 'Survei Pemahaman VMTS 2025-2026 Dibuka',
        message: 'Silakan isi kuesioner Monev Pemahaman VMTS menggunakan akun NIM Anda.',
        linkUrl: '/surveys',
      },
    ]);
  }

  console.log('✅ Seed completed successfully!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
