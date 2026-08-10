import { api } from "@/lib/api";

export const chatService = {
  getRooms: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/chats/rooms", { params });
  },

  getRoomMessages: async (roomId: number | string, params?: Record<string, unknown>) => {
    return await api.get(`/v1/chats/rooms/${roomId}/messages`, { params });
  },

  getContacts: async (params?: Record<string, unknown>) => {
    return await api.get("/v1/chats/contacts", { params });
  },

  createPrivateRoom: async (data: { recipient_id: number | string }) => {
    return await api.post("/v1/chats/rooms/private", data);
  },

  sendMessage: async (roomId: number | string, data: FormData) => {
    return await api.post(`/v1/chats/rooms/${roomId}/messages`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },
};
