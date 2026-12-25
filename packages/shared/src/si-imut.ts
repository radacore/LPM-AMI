import type {
  AmiFindingType,
  DocumentScope,
  RespondentGroup,
  RtlVerificationStatus,
  UnitType,
} from "./enums"

export interface OrgUnitDto {
  id: string
  parent_id: string | null
  code: string
  name: string
  unit_type: UnitType
  sk_number: string | null
  is_active: boolean
}

export interface PositionDto {
  id: string
  code: string
  name: string
  level: number
}

export interface AcademicCycleDto {
  id: string
  year_label: string
  semester: "GANJIL" | "GENAP"
  sk_number: string | null
  start_date: string | null
  end_date: string | null
  is_active: boolean
}

export interface SpmiVersionDto {
  id: string
  code: string
  name: string
  effective_year: number | null
  is_active: boolean
}

export interface SpmiCategoryDto {
  id: string
  code: string
  name: string
  group_type: string
  sort_order: number
}

export interface YearlyTargetItem {
  year: string
  label?: string
  target: string
}

export interface SpmiStandardItemDto {
  id: string
  standard_id: string
  item_number: number
  statement: string
  strategy: string | null
  yearly_targets: YearlyTargetItem[]
  work_plan: string | null
  is_active: boolean
}

export interface SpmiStandardDto {
  id: string
  unit_id: string
  unit_name?: string
  version_id: string
  version_name?: string
  category_id: string
  category_name?: string
  code: string
  name: string
  sort_order: number
  is_active: boolean
  items_count?: number
  items?: SpmiStandardItemDto[]
}

export interface DocumentCategoryDto {
  id: string
  code: string
  name: string
  group_name: string | null
}

export interface DocumentDto {
  id: string
  unit_id: string
  unit_name?: string
  category_id: string
  category_name?: string
  version_id: string | null
  doc_scope: DocumentScope
  code: string | null
  title: string
  description: string | null
  external_url: string | null
  storage_driver: "LOCAL" | "S3"
  file_path: string | null
  file_name: string | null
  file_size_bytes: number | null
  is_active: boolean
  created_at: string
}

export interface AmiAssignmentDto {
  id: string
  user_id: string
  user_name: string
  role: "AUDITOR_1" | "AUDITOR_2" | "OBSERVER"
}

export interface AmiScheduleDto {
  id: string
  cycle_id: string
  cycle_label?: string
  unit_id: string
  unit_name?: string
  unit_code?: string
  version_id: string
  audit_date: string
  sk_auditor_url: string | null
  kode_etik_url: string | null
  status: string
  observer_notes: string | null
  assignments: AmiAssignmentDto[]
  stats?: {
    total: number
    led_submitted: number
    sesuai: number
    observasi: number
    kts_minor: number
    kts_mayor: number
    rtl_planned: number
    rtl_verified: number
  }
}

export interface AmiRtlDto {
  id: string
  evaluation_id: string
  action_plan: string
  pic_position_id: string
  pic_position_name?: string
  planned_date: string
  execution_result: string | null
  executed_date: string | null
  verification_status: RtlVerificationStatus
  verifier_notes: string | null
  documents: DocumentDto[]
}

export interface AmiImprovementDto {
  id: string
  evaluation_id: string
  improvement_plan: string
  pic_position_id: string
  pic_position_name?: string
  planned_date: string
  status: string
}

export interface AmiEvaluationDto {
  id: string
  schedule_id: string
  standard_item_id: string
  standard_code: string
  standard_name: string
  item_number: number
  statement: string
  strategy: string | null
  yearly_targets: YearlyTargetItem[]
  work_plan: string | null
  target_achievement: string | null
  realization_narrative: string | null
  realization_percent: number | null
  led_status: "DRAFT" | "SUBMITTED"
  led_submitted_at: string | null
  checklist_notes: string | null
  observation_notes: string | null
  finding_type: AmiFindingType | null
  finding_description: string | null
  root_cause: string | null
  recommendation: string | null
  improvement_opportunity: string | null
  documents: DocumentDto[]
  rtl: AmiRtlDto | null
  improvement: AmiImprovementDto | null
}

export interface SurveyQuestionDto {
  id: string
  template_id: string
  sort_order: number
  question_text: string
  option_a: string
  option_b: string
  option_c: string | null
  option_d: string | null
  option_e: string | null
}

export interface SurveyTemplateDto {
  id: string
  unit_id: string
  unit_name?: string
  category_name: string
  code: string
  title: string
  description: string | null
  is_active: boolean
  questions_count?: number
  questions?: SurveyQuestionDto[]
}

export interface SurveyPeriodDto {
  id: string
  cycle_id: string
  cycle_label?: string
  unit_id: string
  unit_name?: string
  template_id: string
  template_title?: string
  target_respondents: RespondentGroup[]
  is_active: boolean
  responses_count?: number
  already_submitted?: boolean
}

export interface SurveyRecapDto {
  period: SurveyPeriodDto
  total_respondents: number
  average_score: number
  by_group: {
    group: RespondentGroup
    label: string
    count: number
    percent: number
  }[]
  by_choice: {
    choice: "A" | "B" | "C" | "D" | "E"
    count: number
    percent: number
  }[]
  questions: {
    question_id: string
    sort_order: number
    question_text: string
    counts: Record<"A" | "B" | "C" | "D" | "E", number>
    average: number
  }[]
}

export interface AccreditationCategoryDto {
  id: string
  code: string
  name: string
  agency: string
  degree_level: string | null
  description: string | null
  criteria_count?: number
}

export interface AccreditationCriteriaDto {
  id: string
  category_id: string
  criteria_group: string
  item_code: string
  sub_element: string | null
  weight: number
  description: string
  score_4_desc: string | null
  score_3_desc: string | null
  score_2_desc: string | null
  score_1_desc: string | null
  required_docs_note: string | null
}

export interface AccreditationPeriodDto {
  id: string
  unit_id: string
  unit_name?: string
  category_id: string
  category_name?: string
  ts_year: string
  ts_1_year: string | null
  ts_2_year: string | null
  ts_3_year: string | null
  ts_4_year: string | null
  status: string
  documents_count?: number
}

export interface AccreditationPeriodDocumentDto {
  id: string
  period_id: string
  ts_slot: number
  criteria_group: string
  source_type: "MANUAL" | "REFERENSI_SPMI" | "REFERENSI_INDUK"
  document: DocumentDto
}

export interface AccreditationAuditDto {
  id: string
  period_id: string
  unit_name: string
  category_name: string
  ts_year: string
  cycle_label: string
  audit_date: string
  status: string
  asesor_1_name: string | null
  asesor_2_name: string | null
  total_weighted_score: number
  max_weighted_score: number
}

export interface DashboardUnitPerformanceDto {
  unit_id: string
  unit_name: string
  unit_code: string
  standards_count: number
  led_pct: number
  sesuai: number
  observasi: number
  kts_minor: number
  kts_mayor: number
  rtl_total: number
  rtl_submitted: number
  rtl_verified: number
  accred_category: string | null
  accred_score: number
  accred_max: number
  accred_docs: number
}

export interface DashboardSummaryDto {
  role_label: string
  role_access: number
  unit_name: string | null
  kpis: {
    total_standards: number
    total_indicators: number
    total_documents: number
    total_users: number
    total_units: number
    ami_led_progress_pct: number
    ami_open_findings: number
    ami_verified_rtls: number
    ami_pending_verify_rtls: number
    active_surveys: number
    survey_avg_score: number
    survey_respondents: number
  }
  finding_breakdown: {
    sesuai: number
    observasi: number
    kts_minor: number
    kts_mayor: number
  }
  unit_performance: DashboardUnitPerformanceDto[]
  rtl_by_pic: {
    position_name: string
    open_count: number
    submitted_count: number
    verified_count: number
  }[]
  survey_by_group: {
    group: RespondentGroup
    label: string
    count: number
    percent: number
  }[]
  action_items: {
    id: string
    badge: string
    title: string
    subtitle: string
    link_url: string
    tone: "emerald" | "amber" | "rose"
  }[]
  upcoming_events: {
    id: string
    title: string
    date: string
    type: "AMI" | "AKREDITASI" | "RTL"
    unit_name: string
  }[]
  system_overview?: {
    users_by_role: { role_id: number; role_name: string; count: number }[]
    recent_users: {
      id: string
      name: string
      identity_number: string | null
      role_name: string
      unit_name: string | null
      status: number
    }[]
    units_summary: { type: string; count: number }[]
    total_menus: number
  }
  respondent_surveys?: {
    id: string
    title: string
    unit_name: string
    cycle_label: string
    already_submitted: boolean
  }[]
  recent_notifications: {
    id: string
    title: string
    message: string
    link_url: string | null
    is_read: boolean
    created_at: string
  }[]
}
