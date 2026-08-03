import { useAuthStore } from "@/stores/useAuthStore";

export const getAccessToken = (): string | null => {
  return useAuthStore.getState().accessToken;
};

export const setAccessToken = (token: string | null): void => {
  useAuthStore.getState().setAccessToken(token);
};

export const clearAccessToken = (): void => {
  useAuthStore.getState().clearAuth();
};


