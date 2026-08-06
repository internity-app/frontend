import { useQuery } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";

export function useCompanyTemplatesQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.companyTemplates(params),
    queryFn: async () => {
      const res = await assessmentService.getCompanyTemplates(params);
      return res.data;
    },
    enabled,
  });
}

export function useCompanyTemplateDetailQuery(id: number | string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.companyTemplateDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await assessmentService.getCompanyTemplateById(id);
      return res.data?.data || res.data;
    },
    enabled: enabled && Boolean(id),
  });
}
