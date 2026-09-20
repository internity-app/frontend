import { api } from "@/lib/api";
import { PaginatedMeta, QueryParams, Announcement } from "@/types";

export const announcementsAndVacanciesService = {
  getAnnouncements: async (params?: QueryParams) => {
    return await api.get<{ data: Announcement[]; meta?: PaginatedMeta }>("/v1/school/announcements", { params });
  },

  getAnnouncementById: async (id: number | string) => {
    return await api.get<Announcement>(`/v1/school/announcements/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createAnnouncement: async (data: FormData) => {
    return await api.post<{ data: Announcement }>("/v1/school/announcements", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  updateAnnouncement: async (id: number | string, data: FormData) => {
    return await api.post<{ data: Announcement }>(`/v1/school/announcements/${id}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteAnnouncement: async (id: number | string) => {
    return await api.delete<{ message?: string; data?: void }>(`/v1/school/announcements/${id}`);
  },
};
