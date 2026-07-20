import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useCreateSchoolUserMutation = (accountType: "student" | "supervisor" | "guardian") => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      let endpoint = "/v1/school/students";
      if (accountType === "supervisor") {
        endpoint = "/v1/school/supervisors";
      } else if (accountType === "guardian") {
        endpoint = "/v1/school/guardians";
      }
      const res = await api.post(endpoint, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["allUsersList"] });
    }
  });
};

export const useUpdateSchoolUserMutation = (accountType: "student" | "supervisor" | "guardian") => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string | number; data: any }) => {
      let endpoint = `/v1/school/students/${id}`;
      if (accountType === "supervisor") {
        endpoint = `/v1/school/supervisors/${id}`;
      } else if (accountType === "guardian") {
        endpoint = `/v1/school/guardians/${id}`;
      }
      const res = await api.put(endpoint, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["allUsersList"] });
      queryClient.invalidateQueries({ queryKey: ["userDetail"] });
    }
  });
};
