import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { SchoolProfile } from "@/types";
import { profileService } from "@/services";

export function useSchoolProfileQuery(options?: { enabled?: boolean }) {
  return useQuery<SchoolProfile | null>({
    queryKey: queryKeys.schoolProfile(),
    queryFn: async () => {
      const res = await profileService.getProfile();
      return res.data || null;
    },
    ...options,
  });
}



