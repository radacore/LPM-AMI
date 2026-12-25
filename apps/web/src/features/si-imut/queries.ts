import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import * as api from "./api"

export const siImutKeys = {
  dashboard: ["si-imut", "dashboard"] as const,
  profile: ["si-imut", "profile"] as const,
  bootstrap: ["si-imut", "bootstrap"] as const,
  standards: (params?: { unit_id?: string; version_id?: string; search?: string }) =>
    ["si-imut", "standards", params] as const,
  documents: (params?: { doc_scope?: string; unit_id?: string; search?: string; for_reference?: boolean }) =>
    ["si-imut", "documents", params] as const,
  amiSchedules: ["si-imut", "ami", "schedules"] as const,
  amiEvaluations: (scheduleId: string) =>
    ["si-imut", "ami", "evaluations", scheduleId] as const,
  surveyTemplates: ["si-imut", "surveys", "templates"] as const,
  surveyPeriods: ["si-imut", "surveys", "periods"] as const,
  surveyRecap: (periodId: string) =>
    ["si-imut", "surveys", "recap", periodId] as const,
  accredCategories: ["si-imut", "accred", "categories"] as const,
  accredCriteria: (catId: string) =>
    ["si-imut", "accred", "criteria", catId] as const,
  accredPeriods: ["si-imut", "accred", "periods"] as const,
  accredPeriodDocs: (periodId: string) =>
    ["si-imut", "accred", "period-docs", periodId] as const,
  accredAudits: ["si-imut", "accred", "audits"] as const,
  accredAuditScores: (auditId: string) =>
    ["si-imut", "accred", "audit-scores", auditId] as const,
}

export function useDashboardSummaryQuery() {
  return useQuery({
    queryKey: siImutKeys.dashboard,
    queryFn: api.fetchDashboardSummary,
  })
}

export function useProfileQuery() {
  return useQuery({
    queryKey: siImutKeys.profile,
    queryFn: api.fetchProfile,
  })
}

export function useMasterBootstrapQuery() {
  return useQuery({
    queryKey: siImutKeys.bootstrap,
    queryFn: api.fetchMasterBootstrap,
  })
}

export function useSpmiStandardsQuery(params?: {
  unit_id?: string
  version_id?: string
  search?: string
}) {
  return useQuery({
    queryKey: siImutKeys.standards(params),
    queryFn: () => api.fetchSpmiStandards(params),
  })
}

export function useDocumentsQuery(params?: {
  doc_scope?: string
  unit_id?: string
  search?: string
  for_reference?: boolean
}) {
  return useQuery({
    queryKey: siImutKeys.documents(params),
    queryFn: () => api.fetchDocuments(params),
  })
}

export function useAmiSchedulesQuery() {
  return useQuery({
    queryKey: siImutKeys.amiSchedules,
    queryFn: api.fetchAmiSchedules,
  })
}

export function useAmiEvaluationsQuery(scheduleId: string | null) {
  return useQuery({
    queryKey: siImutKeys.amiEvaluations(scheduleId ?? ""),
    queryFn: () => api.fetchAmiEvaluations(scheduleId!),
    enabled: Boolean(scheduleId),
  })
}

export function useSurveyTemplatesQuery() {
  return useQuery({
    queryKey: siImutKeys.surveyTemplates,
    queryFn: api.fetchSurveyTemplates,
  })
}

export function useSurveyPeriodsQuery() {
  return useQuery({
    queryKey: siImutKeys.surveyPeriods,
    queryFn: api.fetchSurveyPeriods,
  })
}

export function useSurveyRecapQuery(periodId: string | null) {
  return useQuery({
    queryKey: siImutKeys.surveyRecap(periodId ?? ""),
    queryFn: () => api.fetchSurveyRecap(periodId!),
    enabled: Boolean(periodId),
  })
}

export function useAccreditationCategoriesQuery() {
  return useQuery({
    queryKey: siImutKeys.accredCategories,
    queryFn: api.fetchAccreditationCategories,
  })
}

export function useAccreditationCriteriaQuery(categoryId: string | null) {
  return useQuery({
    queryKey: siImutKeys.accredCriteria(categoryId ?? ""),
    queryFn: () => api.fetchAccreditationCriteria(categoryId!),
    enabled: Boolean(categoryId),
  })
}

export function useAccreditationPeriodsQuery() {
  return useQuery({
    queryKey: siImutKeys.accredPeriods,
    queryFn: api.fetchAccreditationPeriods,
  })
}

export function useAccreditationPeriodDocsQuery(periodId: string | null) {
  return useQuery({
    queryKey: siImutKeys.accredPeriodDocs(periodId ?? ""),
    queryFn: () => api.fetchAccreditationPeriodDocuments(periodId!),
    enabled: Boolean(periodId),
  })
}

export function useAccreditationAuditsQuery() {
  return useQuery({
    queryKey: siImutKeys.accredAudits,
    queryFn: api.fetchAccreditationAudits,
  })
}

export function useAccreditationAuditScoresQuery(auditId: string | null) {
  return useQuery({
    queryKey: siImutKeys.accredAuditScores(auditId ?? ""),
    queryFn: () => api.fetchAccreditationAuditScores(auditId!),
    enabled: Boolean(auditId),
  })
}

export function useInvalidateSiImut() {
  const qc = useQueryClient()
  return (key?: readonly unknown[]) =>
    qc.invalidateQueries({ queryKey: key ?? ["si-imut"] })
}

export function useUploadDocumentMutation() {
  const invalidate = useInvalidateSiImut()
  return useMutation({
    mutationFn: api.uploadDocument,
    onSuccess: () => invalidate(["si-imut", "documents"]),
  })
}
