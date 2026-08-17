"use client";
import dynamic from "next/dynamic";

import React, { useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useChatRoomsQuery, useChatMessagesQuery } from "@/hooks/queries/useChatQueries";
import { useChatWebSocket } from "@/hooks/useChatWebSocket";
import { useChatStore } from "@/stores/useChatStore";
import PermissionGate from "@/components/auth/PermissionGate";

import ChatSidebar from "./_components/ChatSidebar";
import ChatArea from "./_components/ChatArea";
const CreateChatModal = dynamic(() => import("./_components/CreateChatModal"), { ssr: false });

const CHAT_ROOMS_PER_PAGE = 50;
const CHAT_MESSAGES_PER_PAGE = 100;

export default function ChatsPage() {
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuthStore();
  
  const isAllowed = useMemo(() => {
    if (!currentUser) return false;
    return hasPermission("chat-messenger:read");
  }, [currentUser, hasPermission]);

  const isReadOnly = useMemo(() => {
    if (hasRole("Super Admin")) return true;
    return !hasPermission("chat-messenger:create");
  }, [hasRole, hasPermission]);

  // Global Chat State
  const activeRoomId = useChatStore((state) => state.activeRoomId);
  const isWsActive = useChatStore((state) => state.isWsActive);
  const sidebarOpen = useChatStore((state) => state.sidebarOpen);
  const isNewChatModalOpen = useChatStore((state) => state.isNewChatModalOpen);
  const setIsNewChatModalOpen = useChatStore((state) => state.setIsNewChatModalOpen);
  const setActiveRoomId = useChatStore((state) => state.setActiveRoomId);

  // Queries
  const { data: rooms = [], isLoading: isLoadingRooms } = useChatRoomsQuery(CHAT_ROOMS_PER_PAGE, !authLoading && !!currentUser);
  const { data: messages = [], isLoading: isLoadingMessages } = useChatMessagesQuery(activeRoomId, CHAT_MESSAGES_PER_PAGE, isWsActive);

  // Initialize WebSocket logic
  useChatWebSocket(rooms);

  const activeRoom = useMemo(() => {
    return rooms.find((r) => r.id === activeRoomId) || null;
  }, [rooms, activeRoomId]);

  const chronologicalMessages = useMemo(() => {
    return [...messages].reverse();
  }, [messages]);

  return (
    <PermissionGate canAccess={isAllowed}>
      <div className="flex h-[calc(100vh-120px)] w-full overflow-hidden rounded-2xl bg-white shadow-sm border border-border relative">
        <div className={`absolute md:relative z-20 h-full w-full md:w-80 transition-transform duration-300 bg-white ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"} md:block`}>
          <ChatSidebar
            rooms={rooms}
            activeRoomId={activeRoomId}
            setActiveRoomId={setActiveRoomId}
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
          />
        </div>
      </div>
      
      {!isReadOnly && currentUser && (
        <CreateChatModal
          isOpen={isNewChatModalOpen}
          onClose={() => setIsNewChatModalOpen(false)}
          onChatCreated={(roomId) => {
            setActiveRoomId(roomId);
            setIsNewChatModalOpen(false);
          }}
        />
      )}
    </PermissionGate>
  );
}
