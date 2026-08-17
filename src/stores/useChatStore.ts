import { create } from "zustand";

interface ChatState {
  activeRoomId: number | null;
  sidebarOpen: boolean;
  isNewChatModalOpen: boolean;
  isWsActive: boolean;
  
  setActiveRoomId: (id: number | null) => void;
  setSidebarOpen: (open: boolean) => void;
  setIsNewChatModalOpen: (open: boolean) => void;
  setIsWsActive: (active: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  activeRoomId: null,
  sidebarOpen: true,
  isNewChatModalOpen: false,
  isWsActive: false,
  
  setActiveRoomId: (id) => {
    set(() => {
      // Auto close sidebar on mobile when a room is selected
      if (id !== null && typeof window !== "undefined" && window.innerWidth < 768) {
        return { activeRoomId: id, sidebarOpen: false };
      }
      return { activeRoomId: id };
    });
  },
  
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setIsNewChatModalOpen: (open) => set({ isNewChatModalOpen: open }),
  setIsWsActive: (active) => set({ isWsActive: active }),
}));
