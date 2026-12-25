import { pgEnum } from 'drizzle-orm/pg-core';

export const accessScopeEnum = pgEnum('access_scope', [
  'ALL',
  'FACULTY',
  'UNIT',
  'ASSIGNED',
  'PIC',
]);

export const unitTypeEnum = pgEnum('unit_type', [
  'UNIVERSITY',
  'POSTGRADUATE',
  'FACULTY',
  'PRODI',
  'INSTITUTE',
  'BUREAU',
  'UPT',
]);

export const genderEnum = pgEnum('gender', ['L', 'P']);
export const semesterEnum = pgEnum('semester', ['GANJIL', 'GENAP']);

export const documentScopeEnum = pgEnum('document_scope', [
  'BUKU_SPMI',
  'DOKUMEN_INDUK',
  'DOKUMEN_AKREDITASI',
  'BUKTI_AMI_LED',
  'BUKTI_AMI_RTL',
]);

export const storageDriverEnum = pgEnum('storage_driver', ['LOCAL', 'S3']);

export const amiScheduleStatusEnum = pgEnum('ami_schedule_status', [
  'DRAFT',
  'LED_OPEN',
  'LED_SUBMITTED',
  'AUDIT_IN_PROGRESS',
  'RTM_OPEN',
  'CLOSED',
]);

export const amiAssignmentRoleEnum = pgEnum('ami_assignment_role', [
  'AUDITOR_1',
  'AUDITOR_2',
  'OBSERVER',
]);

export const ledStatusEnum = pgEnum('led_status', ['DRAFT', 'SUBMITTED']);

export const amiFindingTypeEnum = pgEnum('ami_finding_type', [
  'SESUAI',
  'OBSERVASI',
  'KTS_MINOR',
  'KTS_MAYOR',
]);

export const rtlVerificationStatusEnum = pgEnum('rtl_verification_status', [
  'PLANNED',
  'SUBMITTED',
  'REVISION_REQUIRED',
  'VERIFIED_CLOSED',
]);

export const respondentGroupEnum = pgEnum('respondent_group', [
  'MAHASISWA',
  'DOSEN',
  'TENDIK',
  'ALUMNI',
  'STAKEHOLDER',
]);

export const surveyChoiceEnum = pgEnum('survey_choice', [
  'A',
  'B',
  'C',
  'D',
  'E',
]);

export const asesorRoleEnum = pgEnum('asesor_role', ['ASESOR_1', 'ASESOR_2']);

export const accreditationDocSourceEnum = pgEnum('accreditation_doc_source', [
  'MANUAL',
  'REFERENSI_SPMI',
  'REFERENSI_INDUK',
]);
