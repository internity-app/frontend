import { useQuery } from "@tanstack/react-query";
import { authService } from "@/services/global/authService";

export function useVerifyInvitationQuery(token: string) {
  return useQuery({
    queryKey: ["verify-invitation", token],
    queryFn: async () => {
      const res = await authService.verifyInvitationToken(token);
      return res.data;
    },
    enabled: Boolean(token),
    retry: false, // Don't retry if token is invalid/expired
  });
}
