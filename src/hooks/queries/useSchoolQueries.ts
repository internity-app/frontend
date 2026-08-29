import { useQuery } from "@tanstack/react-query";
import { schoolService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { SchoolProfile } from "@/types";

export function useSchoolProfileQuery() {
  return useQuery<SchoolProfile | null>({
    queryKey: queryKeys.schoolProfile(),
    queryFn: async () => {
      const res = await schoolService.getProfile();
      return res.data || null;
    },
  });
}