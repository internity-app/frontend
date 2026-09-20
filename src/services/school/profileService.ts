import { api } from "@/lib/api";
import { SchoolProfile, SchoolProfilePayload } from "@/types";

export const profileService = {
  getProfile: async () => {
    return await api.get<SchoolProfile>("/v1/school/profile");
  },

  updateProfile: async (data: SchoolProfilePayload) => {
    return await api.put<SchoolProfile>("/v1/school/profile", data);
  },

};
