import { useQuery } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";

export function useSchoolTemplatesQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.schoolTemplates(params),
    queryFn: async () => {
      const res = await assessmentService.getSchoolTemplates(params);
      return res.data;
    },
    enabled,
  });
}

export function useSchoolTemplateDetailQuery(id: number | string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.schoolTemplateDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentService.getSchoolTemplateById(id);
      return res.data?.data || res.data;
    },
    enabled: enabled && Boolean(id),
  });
}
