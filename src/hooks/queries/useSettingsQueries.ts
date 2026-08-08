import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";

export function useMasterSignatureQuery() {
  return useQuery<string | null>({
    queryKey: queryKeys.signature(),
    queryFn: async () => {
      const res = await systemService.getSignature();
      return res.data?.file_path || null;
    },
  });
}
