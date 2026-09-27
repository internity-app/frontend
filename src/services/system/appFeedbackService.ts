import { api } from "@/lib/api";
import { AppFeedback, AppFeedbackQueryParams, PaginatedMeta } from "@/types";
import { CreateAppFeedbackInput, UpdateAppFeedbackStatusInput } from "@/schemas/system/appFeedbackSchema";

export const appFeedbackService = {
  submitFeedback: async (payload: CreateAppFeedbackInput | FormData) => {
    let body: FormData;
    if (payload instanceof FormData) {
      body = payload;
    } else {
      body = new FormData();
      body.append("client_type", payload.client_type);
      body.append("category", payload.category);
      if (payload.title) body.append("title", payload.title);
      body.append("description", payload.description);
      if (payload.screenshot) body.append("screenshot", payload.screenshot);
      if (payload.device_info) body.append("device_info", JSON.stringify(payload.device_info));
      if (payload.logs) body.append("logs", payload.logs);
    }

    return await api.post<AppFeedback>("/v1/app-feedbacks", body, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  getFeedbacks: async (params?: AppFeedbackQueryParams) => {
    return await api.get<{ data: AppFeedback[]; meta?: PaginatedMeta }>("/v1/system/app-feedbacks", {
      params,
    });
  },

  getFeedbackById: async (id: number | string) => {
    return await api.get<AppFeedback>(`/v1/system/app-feedbacks/${id}`);
  },

  getUserFeedbacks: async (params?: AppFeedbackQueryParams) => {
    return await api.get<{ data: AppFeedback[]; meta?: PaginatedMeta }>("/v1/app-feedbacks", {
      params,
    });
  },

  getUserFeedbackById: async (id: number | string) => {
    return await api.get<AppFeedback>(`/v1/app-feedbacks/${id}`);
  },

  updateStatus: async (id: number | string, payload: UpdateAppFeedbackStatusInput) => {
    return await api.patch<AppFeedback>(`/v1/system/app-feedbacks/${id}/status`, payload);
  },
};
