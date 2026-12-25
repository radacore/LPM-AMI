export const RoleAccess = {
  SUPER_ADMIN: 1,
  ADMIN_LPM: 2,
  UPM: 3,
  GKM: 4,
  KAPRODI: 5,
  PIMPINAN_PIC: 6,
  AUDITOR: 7,
  OBSERVER: 8,
  ASESOR: 9,
  RESPONDEN: 10,
  // Legacy alias kept for starter-kit compatibility
  ADMIN: 2,
  USER: 10,
} as const

export type RoleAccess = (typeof RoleAccess)[keyof typeof RoleAccess]

export const UserStatus = {
  ACTIVE: 1,
  SUSPENDED: 2,
  INACTIVE: 3,
} as const

export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus]

export const ROLE_ACCESS_LABELS: Record<number, string> = {
  [RoleAccess.SUPER_ADMIN]: "Super Admin",
  [RoleAccess.ADMIN_LPM]: "Admin LPM",
  [RoleAccess.UPM]: "UPM Fakultas",
  [RoleAccess.GKM]: "GKM Prodi",
  [RoleAccess.KAPRODI]: "Kaprodi",
  [RoleAccess.PIMPINAN_PIC]: "Pimpinan / PIC",
  [RoleAccess.AUDITOR]: "Auditor Internal",
  [RoleAccess.OBSERVER]: "Observer AMI",
  [RoleAccess.ASESOR]: "Asesor Akreditasi",
  [RoleAccess.RESPONDEN]: "Responden Survei",
}

export const USER_STATUS_LABELS: Record<number, string> = {
  [UserStatus.ACTIVE]: "Aktif",
  [UserStatus.SUSPENDED]: "Ditangguhkan",
  [UserStatus.INACTIVE]: "Nonaktif",
}

export const AccessScope = {
  ALL: "ALL",
  FACULTY: "FACULTY",
  UNIT: "UNIT",
  ASSIGNED: "ASSIGNED",
  PIC: "PIC",
} as const
export type AccessScope = (typeof AccessScope)[keyof typeof AccessScope]

export const UnitType = {
  UNIVERSITY: "UNIVERSITY",
  POSTGRADUATE: "POSTGRADUATE",
  FACULTY: "FACULTY",
  PRODI: "PRODI",
  INSTITUTE: "INSTITUTE",
  BUREAU: "BUREAU",
  UPT: "UPT",
} as const
export type UnitType = (typeof UnitType)[keyof typeof UnitType]

export const UNIT_TYPE_LABELS: Record<UnitType, string> = {
  UNIVERSITY: "Universitas",
  POSTGRADUATE: "Pascasarjana",
  FACULTY: "Fakultas",
  PRODI: "Program Studi",
  INSTITUTE: "Lembaga",
  BUREAU: "Biro",
  UPT: "UPT / Lab",
}

export const DocumentScope = {
  BUKU_SPMI: "BUKU_SPMI",
  DOKUMEN_INDUK: "DOKUMEN_INDUK",
  DOKUMEN_AKREDITASI: "DOKUMEN_AKREDITASI",
  BUKTI_AMI_LED: "BUKTI_AMI_LED",
  BUKTI_AMI_RTL: "BUKTI_AMI_RTL",
} as const
export type DocumentScope = (typeof DocumentScope)[keyof typeof DocumentScope]

export const AmiFindingType = {
  SESUAI: "SESUAI",
  OBSERVASI: "OBSERVASI",
  KTS_MINOR: "KTS_MINOR",
  KTS_MAYOR: "KTS_MAYOR",
} as const
export type AmiFindingType = (typeof AmiFindingType)[keyof typeof AmiFindingType]

export const AMI_FINDING_LABELS: Record<AmiFindingType, string> = {
  SESUAI: "Sesuai (S)",
  OBSERVASI: "Observasi (OB)",
  KTS_MINOR: "KTs Minor",
  KTS_MAYOR: "KTs Mayor",
}

export const RtlVerificationStatus = {
  PLANNED: "PLANNED",
  SUBMITTED: "SUBMITTED",
  REVISION_REQUIRED: "REVISION_REQUIRED",
  VERIFIED_CLOSED: "VERIFIED_CLOSED",
} as const
export type RtlVerificationStatus =
  (typeof RtlVerificationStatus)[keyof typeof RtlVerificationStatus]

export const RespondentGroup = {
  MAHASISWA: "MAHASISWA",
  DOSEN: "DOSEN",
  TENDIK: "TENDIK",
  ALUMNI: "ALUMNI",
  STAKEHOLDER: "STAKEHOLDER",
} as const
export type RespondentGroup =
  (typeof RespondentGroup)[keyof typeof RespondentGroup]

export const RESPONDENT_GROUP_LABELS: Record<RespondentGroup, string> = {
  MAHASISWA: "Mahasiswa",
  DOSEN: "Dosen",
  TENDIK: "Tendik",
  ALUMNI: "Alumni",
  STAKEHOLDER: "Stakeholder / Mitra",
}

export const ACCREDITATION_CRITERIA_GROUPS = [
  "Kondisi Eksternal",
  "Profil UPPS",
  "Kriteria VMTS",
  "Tata Pamong, Tata Kelola, dan Kerjasama",
  "Kriteria Kemahasiswaan",
  "Kriteria SDM",
  "Kriteria Keuangan dan Sarpras",
  "Kriteria Pendidikan",
  "Kriteria Penelitian",
  "Kriteria Pengabdian Masyarakat",
  "Kriteria Luaran dan Capaian Tri Darma",
  "Suplemen UPPS/PS",
  "Analisis Pengembangan UPPS/PS",
] as const
