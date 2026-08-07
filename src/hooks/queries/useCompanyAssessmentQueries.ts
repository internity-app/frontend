import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { assessmentService } from "@/services";

export function useCompanyAssessmentsQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.companyAssessments(params),
    queryFn: async () => {
      const res = await assessmentService.getCompanyAssessments(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCompanyAssessmentDetailQuery(id: number | string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.companyAssessmentDetail(id),
    queryFn: async () => {
      const res = await assessmentService.getCompanyAssessmentById(id);
      return res.data;
    },
    enabled: enabled && Boolean(id),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCompanyTemplatesQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.companyTemplates(params),
    queryFn: async () => {
      const res = await assessmentService.getCompanyTemplates(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
