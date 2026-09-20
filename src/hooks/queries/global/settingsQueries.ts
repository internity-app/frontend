import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { authService } from "@/services/global/authService";

export function useMasterSignatureQuery() {
  return useQuery<string | null>({
    queryKey: queryKeys.signature(),
    queryFn: async () => {
      const res = await authService.getSignature();
      return res.data?.file_path || null;
    },
  });
}


