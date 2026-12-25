import type {
  AcademicCycleDto,
  AccreditationAuditDto,
  AccreditationCategoryDto,
  AccreditationCriteriaDto,
  AccreditationPeriodDocumentDto,
  AccreditationPeriodDto,
  AmiEvaluationDto,
  AmiScheduleDto,
  DashboardSummaryDto,
  DocumentCategoryDto,
  DocumentDto,
  OrgUnitDto,
  PositionDto,
  SpmiCategoryDto,
  SpmiStandardDto,
  SpmiVersionDto,
  SurveyPeriodDto,
  SurveyRecapDto,
  SurveyTemplateDto,
  UserDto,
} from "@workspace/shared"

import { apiFetch } from "@/lib/api-client"

export interface MasterBootstrapDto {
  units: OrgUnitDto[]
  positions: PositionDto[]
  cycles: AcademicCycleDto[]
  versions: SpmiVersionDto[]
  spmi_categories: SpmiCategoryDto[]
  document_categories: DocumentCategoryDto[]
  accreditation_categories: AccreditationCategoryDto[]
}

export async function resolveIdentity(identifier: string) {
  const res = await apiFetch<{ email: string }>("/internal/auth/resolve-identity", {
    method: "POST",
    body: JSON.stringify({ identifier }),
  })
  return res.data!
}

export async function fetchDashboardSummary() {
  const res = await apiFetch<DashboardSummaryDto>("/internal/dashboard/summary")
  return res.data!
}

export async function markNotificationRead(id: string) {
  return apiFetch(`/internal/notifications/${id}/read`, { method: "PATCH" })
}

export async function fetchProfile() {
  const res = await apiFetch<UserDto>("/internal/profile")
  return res.data!
}

export async function updateProfile(payload: {
  name?: string
  gender?: "L" | "P" | null
  phone?: string | null
  address?: string | null
  password?: string
}) {
  return apiFetch("/internal/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function fetchMasterBootstrap() {
  const res = await apiFetch<MasterBootstrapDto>("/internal/master/bootstrap")
  return res.data!
}

export async function createCycle(payload: {
  year_label: string
  semester: "GANJIL" | "GENAP"
  sk_number?: string
}) {
  return apiFetch("/internal/master/cycles", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function createVersion(payload: {
  code: string
  name: string
  effective_year?: number
}) {
  return apiFetch("/internal/master/versions", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function fetchSpmiStandards(params?: {
  unit_id?: string
  version_id?: string
  search?: string
}) {
  const qs = new URLSearchParams()
  if (params?.unit_id) qs.set("unit_id", params.unit_id)
  if (params?.version_id) qs.set("version_id", params.version_id)
  if (params?.search) qs.set("search", params.search)
  const suffix = qs.toString() ? `?${qs.toString()}` : ""
  const res = await apiFetch<SpmiStandardDto[]>(`/internal/spmi/standards${suffix}`)
  return res.data ?? []
}

export async function createSpmiStandard(payload: {
  unit_id?: string
  version_id: string
  category_id: string
  code: string
  name: string
  sort_order?: number
}) {
  return apiFetch("/internal/spmi/standards", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function deleteSpmiStandard(id: string) {
  return apiFetch(`/internal/spmi/standards/${id}`, { method: "DELETE" })
}

export async function createSpmiItem(
  standardId: string,
  payload: {
    item_number: number
    statement: string
    strategy?: string
    work_plan?: string
    yearly_targets?: { year: string; label?: string; target: string }[]
  }
) {
  return apiFetch(`/internal/spmi/standards/${standardId}/items`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function fetchDocuments(params?: {
  doc_scope?: string
  unit_id?: string
  search?: string
  for_reference?: boolean
}) {
  const qs = new URLSearchParams()
  if (params?.doc_scope) qs.set("doc_scope", params.doc_scope)
  if (params?.unit_id) qs.set("unit_id", params.unit_id)
  if (params?.search) qs.set("search", params.search)
  if (params?.for_reference) qs.set("for_reference", "true")
  const suffix = qs.toString() ? `?${qs.toString()}` : ""
  const res = await apiFetch<DocumentDto[]>(`/internal/documents${suffix}`)
  return res.data ?? []
}

export async function uploadDocument(formData: FormData) {
  const res = await apiFetch<DocumentDto>("/internal/documents", {
    method: "POST",
    body: formData,
  })
  return res.data!
}

export async function deleteDocument(id: string) {
  return apiFetch(`/internal/documents/${id}`, { method: "DELETE" })
}

export async function fetchAmiSchedules() {
  const res = await apiFetch<AmiScheduleDto[]>("/internal/ami/schedules")
  return res.data ?? []
}

export async function fetchAmiEvaluations(scheduleId: string) {
  const res = await apiFetch<AmiEvaluationDto[]>(
    `/internal/ami/schedules/${scheduleId}/evaluations`
  )
  return res.data ?? []
}

export async function saveAmiLed(
  evaluationId: string,
  payload: {
    target_achievement?: string | null
    realization_narrative?: string | null
    realization_percent?: number | null
    led_status: "DRAFT" | "SUBMITTED"
    document_ids?: string[]
  }
) {
  return apiFetch(`/internal/ami/evaluations/${evaluationId}/led`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function submitAllAmiLed(scheduleId: string) {
  return apiFetch(`/internal/ami/schedules/${scheduleId}/submit-all`, {
    method: "POST",
  })
}

export async function saveAmiAudit(
  evaluationId: string,
  payload: {
    checklist_notes?: string | null
    observation_notes?: string | null
    finding_type: "SESUAI" | "OBSERVASI" | "KTS_MINOR" | "KTS_MAYOR"
    finding_description?: string | null
    root_cause?: string | null
    recommendation?: string | null
    improvement_opportunity?: string | null
  }
) {
  return apiFetch(`/internal/ami/evaluations/${evaluationId}/audit`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function saveAmiRtl(
  evaluationId: string,
  payload: {
    action_plan: string
    pic_position_id: string
    planned_date: string
    execution_result?: string | null
    executed_date?: string | null
    document_ids?: string[]
  }
) {
  return apiFetch(`/internal/ami/evaluations/${evaluationId}/rtl`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function verifyAmiRtl(
  rtlId: string,
  payload: {
    verification_status: "VERIFIED_CLOSED" | "REVISION_REQUIRED"
    verifier_notes?: string | null
  }
) {
  return apiFetch(`/internal/ami/rtls/${rtlId}/verify`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function saveAmiImprovement(
  evaluationId: string,
  payload: {
    improvement_plan: string
    pic_position_id: string
    planned_date: string
  }
) {
  return apiFetch(`/internal/ami/evaluations/${evaluationId}/improvement`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function saveObserverNotes(scheduleId: string, notes: string) {
  return apiFetch(`/internal/ami/schedules/${scheduleId}/observer-notes`, {
    method: "PUT",
    body: JSON.stringify({ observer_notes: notes }),
  })
}

export async function fetchSurveyTemplates() {
  const res = await apiFetch<SurveyTemplateDto[]>("/internal/surveys/templates")
  return res.data ?? []
}

export async function createSurveyTemplate(payload: {
  unit_id?: string
  category_name: string
  code: string
  title: string
  description?: string
}) {
  return apiFetch("/internal/surveys/templates", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function createSurveyQuestion(
  templateId: string,
  payload: {
    sort_order?: number
    question_text: string
    option_a: string
    option_b: string
    option_c?: string
    option_d?: string
    option_e?: string
  }
) {
  return apiFetch(`/internal/surveys/templates/${templateId}/questions`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function createSurveyPeriod(payload: {
  cycle_id: string
  unit_id?: string
  template_id: string
  target_respondents: (
    | "MAHASISWA"
    | "DOSEN"
    | "TENDIK"
    | "ALUMNI"
    | "STAKEHOLDER"
  )[]
  is_active?: boolean
}) {
  return apiFetch("/internal/surveys/periods", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function fetchSurveyPeriods() {
  const res = await apiFetch<SurveyPeriodDto[]>("/internal/surveys/periods")
  return res.data ?? []
}

export async function submitSurveyResponse(
  periodId: string,
  payload: {
    respondent_group: "MAHASISWA" | "DOSEN" | "TENDIK" | "ALUMNI" | "STAKEHOLDER"
    answers: { question_id: string; choice: "A" | "B" | "C" | "D" | "E" }[]
  }
) {
  return apiFetch(`/internal/surveys/periods/${periodId}/respond`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function fetchSurveyRecap(periodId: string) {
  const res = await apiFetch<SurveyRecapDto>(
    `/internal/surveys/periods/${periodId}/recap`
  )
  return res.data!
}

export async function fetchAccreditationCategories() {
  const res = await apiFetch<AccreditationCategoryDto[]>(
    "/internal/accreditation/categories"
  )
  return res.data ?? []
}

export async function createAccreditationCategory(payload: {
  code: string
  name: string
  agency: string
  degree_level?: string
  description?: string
}) {
  return apiFetch("/internal/accreditation/categories", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function fetchAccreditationCriteria(categoryId: string) {
  const res = await apiFetch<AccreditationCriteriaDto[]>(
    `/internal/accreditation/categories/${categoryId}/criteria`
  )
  return res.data ?? []
}

export async function createAccreditationCriteria(
  categoryId: string,
  payload: {
    criteria_group: string
    item_code: string
    sub_element?: string
    weight?: number
    description: string
    score_4_desc?: string
    score_3_desc?: string
    score_2_desc?: string
    score_1_desc?: string
  }
) {
  return apiFetch(`/internal/accreditation/categories/${categoryId}/criteria`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function fetchAccreditationPeriods() {
  const res = await apiFetch<AccreditationPeriodDto[]>(
    "/internal/accreditation/periods"
  )
  return res.data ?? []
}

export async function createAccreditationPeriod(payload: {
  unit_id?: string
  category_id: string
  ts_year: string
  ts_1_year?: string
  ts_2_year?: string
}) {
  return apiFetch("/internal/accreditation/periods", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function fetchAccreditationPeriodDocuments(periodId: string) {
  const res = await apiFetch<AccreditationPeriodDocumentDto[]>(
    `/internal/accreditation/periods/${periodId}/documents`
  )
  return res.data ?? []
}

export async function attachAccreditationPeriodDocument(
  periodId: string,
  payload: {
    ts_slot: number
    criteria_group: string
    document_id: string
    source_type: "MANUAL" | "REFERENSI_SPMI" | "REFERENSI_INDUK"
  }
) {
  return apiFetch(`/internal/accreditation/periods/${periodId}/documents`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function removeAccreditationPeriodDocument(linkId: string) {
  return apiFetch(`/internal/accreditation/period-documents/${linkId}`, {
    method: "DELETE",
  })
}

export async function fetchAccreditationAudits() {
  const res = await apiFetch<AccreditationAuditDto[]>(
    "/internal/accreditation/audits"
  )
  return res.data ?? []
}

export interface AccreditationAuditScoreItem {
  criteria_id: string
  criteria_group: string
  item_code: string
  description: string
  weight: number
  score: number | null
  weighted_score: number
  notes: string | null
  rtl_plan: string | null
  improvement_plan: string | null
}

export async function fetchAccreditationAuditScores(auditId: string) {
  const res = await apiFetch<AccreditationAuditScoreItem[]>(
    `/internal/accreditation/audits/${auditId}/scores`
  )
  return res.data ?? []
}

export async function saveAccreditationAuditScore(
  auditId: string,
  payload: {
    criteria_id: string
    score: number
    notes?: string
    rtl_plan?: string
    improvement_plan?: string
  }
) {
  return apiFetch(`/internal/accreditation/audits/${auditId}/scores`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export interface XlsxImportResult {
  imported: number
  updated: number
  skipped: number
  errors: string[]
}

export async function uploadXlsxImport(
  endpoint: string,
  file: File
): Promise<XlsxImportResult> {
  const form = new FormData()
  form.append("file", file)
  const res = await apiFetch<XlsxImportResult>(endpoint, {
    method: "POST",
    body: form,
  })
  return res.data ?? { imported: 0, updated: 0, skipped: 0, errors: [] }
}
