import { useQuery } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";

export function useDefenseAssessmentsQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.defenseAssessments(params),
    queryFn: async () => {
      const res = await assessmentService.getSchoolAssessments(params);
      return res.data;
    },
    enabled,
  });
}

export function useDefenseAssessmentDetailQuery(id: number | string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.defenseAssessmentDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentService.getSchoolAssessmentById(id);
      return res.data?.data || res.data;
    },
    enabled: enabled && Boolean(id),
  });
}
