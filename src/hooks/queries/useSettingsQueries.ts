import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";

export function useMasterSignatureQuery() {
  return useQuery({
    queryKey: queryKeys.signature(),
    queryFn: async () => {
      const res = await systemService.getSignature();
      const sig = res?.data !== undefined ? res.data : res;
      if (sig && typeof sig === "object" && (sig as Record<string, unknown>).file_path) {
        return (sig as Record<string, unknown>).file_path as string;
      }
      return null;
    },
  });
}
