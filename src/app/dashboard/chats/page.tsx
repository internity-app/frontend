"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { chatService } from "@/services/chatService";
import { queryKeys } from "@/constants/queryKeys";
import { getEcho } from "@/lib/echo";
import PermissionGate from "@/components/auth/PermissionGate";
import { getAccessToken } from "@/lib/authToken";
import { ChatRoom, ChatMessage } from "@/types";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";

import ChatSidebar from "./_components/ChatSidebar";
import ChatArea from "./_components/ChatArea";
import CreateChatModal from "./_components/CreateChatModal";

export default function ChatsPage() {
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  
  const isAllowed = useMemo(() => {
    if (!currentUser) return false;
    return hasPermission("chat-messenger:read");
  }, [currentUser, hasPermission]);

  const isReadOnly = useMemo(() => {
    if (hasRole("Super Admin")) return true;
    return !hasPermission("chat-messenger:create");
  }, [hasRole, hasPermission]);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const [activeRoomId, setActiveRoomId] = useState<number | null>(null);
  const [isWsActive, setIsWsActive] = useState(false);
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Queries
  const { data: rooms = [], isLoading: isLoadingRooms } = useQuery<ChatRoom[]>({
    queryKey: queryKeys.chats({ per_page: 50 }),
    queryFn: async () => {
      const res = await chatService.getRooms({ params: { page: 1, per_page: 50 } });
      const raw = res.data;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.data)) return raw.data;
      return [];
    },
    enabled: !authLoading && !!currentUser,
    refetchInterval: 10000, // Selalu polling tiap 10 detik untuk mendeteksi chat baru
  });

  const { data: messages = [], isLoading: isLoadingMessages } = useQuery<ChatMessage[]>({
    queryKey: queryKeys.chatMessages(activeRoomId || 0, { per_page: 100 }),
    queryFn: async () => {
      if (!activeRoomId) return [];
      const res = await chatService.getRoomMessages(activeRoomId, { params: { page: 1, per_page: 100 } });
      const raw = res.data;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.data)) return raw.data;
      return [];
    },
    enabled: !!activeRoomId,
    refetchInterval: isWsActive ? false : 5000,
  });

  // WebSocket Setup
  useEffect(() => {
    const token = getAccessToken();
    const echo = getEcho(token);
    
    if (echo && echo.connector && echo.connector.pusher) {
      const pusher = echo.connector.pusher;
      
      // Initial state
      setIsWsActive(pusher.connection.state === "connected");
      
      // Listeners
      const handleConnected = () => setIsWsActive(true);
      const handleDisconnected = () => setIsWsActive(false);
      
      pusher.connection.bind("connected", handleConnected);
      pusher.connection.bind("disconnected", handleDisconnected);
      pusher.connection.bind("unavailable", handleDisconnected);
      pusher.connection.bind("failed", handleDisconnected);
      
      return () => {
        pusher.connection.unbind("connected", handleConnected);
        pusher.connection.unbind("disconnected", handleDisconnected);
        pusher.connection.unbind("unavailable", handleDisconnected);
        pusher.connection.unbind("failed", handleDisconnected);
      };
    } else {
      setIsWsActive(false);
    }
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    const echo = getEcho(token);
    if (!echo || rooms.length === 0) return;

    const subscriptions = rooms.map((room) => {
      const channelName = `chat.room.${room.id}`;
      const channel = echo.private(channelName);
      
      channel.listen(".App.Events.MessageSent", () => {
        // Invalidate message list if this room is the active one (handled gracefully by React Query if active)
        queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(room.id) });
        // Always invalidate the room list so sidebar updates latest message and order
        queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      });

      return { name: channelName, channel };
    });

    return () => {
      subscriptions.forEach(({ name }) => {
        if (echo) echo.leave(name);
      });
    };
  }, [rooms, queryClient]);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeRoomId]);

  const activeRoom = useMemo(() => {
    return rooms.find((r) => r.id === activeRoomId) || null;
  }, [rooms, activeRoomId]);

  const chronologicalMessages = useMemo(() => {
    return [...messages].reverse();
  }, [messages]);

  const handleRoomSelect = (id: number | null) => {
    setActiveRoomId(id);
    if (id !== null && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <PermissionGate canAccess={isAllowed}>
      <div className="flex h-[calc(100vh-120px)] w-full overflow-hidden rounded-2xl bg-white shadow-sm border border-border relative">
        <div className={`absolute md:relative z-20 h-full w-full md:w-80 transition-transform duration-300 bg-white ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"} md:block`}>
          <ChatSidebar
            rooms={rooms}
            activeRoomId={activeRoomId}
            setActiveRoomId={handleRoomSelect}
            isLoadingRooms={isLoadingRooms}
            isReadOnly={isReadOnly}
            currentUser={currentUser}
            onNewChat={() => setIsNewChatModalOpen(true)}
          />
        </div>
        
        <div className="flex-1 w-full h-full relative z-10 bg-bg/20">
          <ChatArea
            activeRoom={activeRoom}
            activeRoomId={activeRoomId}
            messages={chronologicalMessages}
            isLoadingMessages={isLoadingMessages}
            isReadOnly={isReadOnly}
            currentUser={currentUser}
            messagesEndRef={messagesEndRef}
            isWsActive={isWsActive}
            onBack={() => setSidebarOpen(true)}
            showAlert={showAlert}
          />
        </div>
      </div>

      <CreateChatModal
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        onChatCreated={(roomId) => {
          queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
          handleRoomSelect(roomId);
        }}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant === "danger" ? "error" : alertConfig.variant}
        showCancel={alertConfig.showCancel}
        cancelText={alertConfig.cancelText}
        confirmText={alertConfig.confirmText}
        onConfirm={alertConfig.onConfirm}
      />
    </PermissionGate>
  );
}
