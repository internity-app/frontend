import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useCreateAnnouncementMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { title: string; content: string; published_at?: string; attachment_file?: File }) => {
      const formData = new FormData();
      formData.append("title", payload.title);
      formData.append("content", payload.content);
      if (payload.published_at) {
        formData.append("published_at", payload.published_at);
      }
      if (payload.attachment_file) {
        formData.append("attachment_file", payload.attachment_file);
      }

      const res = await api.post("/v1/school/announcements", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
    }
  });
};

export const useUpdateAnnouncementMutation = (id: number | string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { title: string; content: string; published_at?: string; attachment_file?: File | null }) => {
      const formData = new FormData();
      formData.append("_method", "PUT");
      formData.append("title", payload.title);
      formData.append("content", payload.content);
      if (payload.published_at) {
        formData.append("published_at", payload.published_at);
      }
      if (payload.attachment_file instanceof File) {
        formData.append("attachment_file", payload.attachment_file);
      }

      const res = await api.post(`/v1/school/announcements/${id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      queryClient.invalidateQueries({ queryKey: ["announcementDetail", id] });
    }
  });
};

export const useDeleteAnnouncementMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await api.delete(`/v1/school/announcements/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
    }
  });
};
