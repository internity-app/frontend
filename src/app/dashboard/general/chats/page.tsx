"use client";

import React, { useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import { MessageSquare } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useChatStore } from "@/stores/useChatStore";
import { useChatRoomsQuery, useChatMessagesQuery } from "@/hooks/queries/useChatQueries";
import {
  useSendMessageMutation,
  useUpdateMessageMutation,
  useDeleteMessageMutation,
  useBatchDeleteMessagesMutation,
} from "@/hooks/mutations/useChatMutations";
import { useChatRealtime } from "@/hooks/useChatRealtime";
import PermissionGate from "@/components/auth/PermissionGate";
import ChatRoomList from "./_components/ChatRoomList";
import ChatRoomHeader from "./_components/ChatRoomHeader";
import ChatMessageList from "./_components/ChatMessageList";
import ChatMessageInput from "./_components/ChatMessageInput";
import { ChatMessage } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

const CreateChatModal = dynamic(() => import("./_components/CreateChatModal"), {
  ssr: false,
});

export default function ChatsPage() {
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuthStore();

  const isAllowed = useMemo(() => {
    if (!currentUser) return false;
    return hasPermission("chat-messenger:read");
  }, [currentUser, hasPermission]);

  const canCreate = useMemo(() => {
    return hasPermission("chat-messenger:create");
  }, [hasPermission]);

  const canDelete = useMemo(() => {
    return hasPermission("chat-messenger:delete");
  }, [hasPermission]);

  const isReadOnly = useMemo(() => {
    if (hasRole("Super Admin")) return true;
    return !canCreate;
  }, [hasRole, canCreate]);

  // Store states
  const activeRoomId = useChatStore((state) => state.activeRoomId);
  const isWsActive = useChatStore((state) => state.isWsActive);
  const sidebarOpen = useChatStore((state) => state.sidebarOpen);
  const isNewChatModalOpen = useChatStore((state) => state.isNewChatModalOpen);
  const setIsNewChatModalOpen = useChatStore((state) => state.setIsNewChatModalOpen);
  const setActiveRoomId = useChatStore((state) => state.setActiveRoomId);
  const setSidebarOpen = useChatStore((state) => state.setSidebarOpen);

  // Local state
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);

  // Queries
  const { data: rooms = [], isLoading: isLoadingRooms } = useChatRoomsQuery(
    DEFAULT_PAGE_SIZE,
    !authLoading && !!currentUser
  );

  const { data: rawMessages = [], isLoading: isLoadingMessages } = useChatMessagesQuery(
    activeRoomId,
    50,
    isWsActive
  );

  // Active room data
  const activeRoom = useMemo(() => {
    return rooms.find((r) => r.id === activeRoomId) || null;
  }, [rooms, activeRoomId]);

  // Chronological messages (oldest first, newest at the bottom)
  const chronologicalMessages = useMemo(() => {
    return [...rawMessages].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }, [rawMessages]);

  // Realtime hook (WebSocket subscriptions, message reception & typing indicator)
  const { sendTypingWhisper, typingUserNames } = useChatRealtime(
    rooms,
    activeRoomId,
    currentUser
  );

  // Mutations
  const sendMessageMutation = useSendMessageMutation(activeRoomId);
  const updateMessageMutation = useUpdateMessageMutation(activeRoomId, () => {
    setEditingMessage(null);
  });
  const deleteMessageMutation = useDeleteMessageMutation(activeRoomId);
  const batchDeleteMessagesMutation = useBatchDeleteMessagesMutation(activeRoomId);

  // Handlers
  const handleSelectRoom = useCallback(
    (roomId: number) => {
      setActiveRoomId(roomId);
      setEditingMessage(null);
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        setSidebarOpen(false);
      }
    },
    [setActiveRoomId, setSidebarOpen]
  );

  const handleBackToSidebar = useCallback(() => {
    setSidebarOpen(true);
    setActiveRoomId(null);
    setEditingMessage(null);
  }, [setSidebarOpen, setActiveRoomId]);

  const handleSendMessage = useCallback(
    async (formData: FormData) => {
      if (!activeRoomId) return;
      await sendMessageMutation.mutateAsync(formData);
    },
    [activeRoomId, sendMessageMutation]
  );

  const handleUpdateMessage = useCallback(
    async (id: number, message: string) => {
      if (!activeRoomId) return;
      await updateMessageMutation.mutateAsync({ id, message });
    },
    [activeRoomId, updateMessageMutation]
  );

  const handleDeleteMessage = useCallback(
    (messageId: number) => {
      if (!activeRoomId) return;
      deleteMessageMutation.mutate(messageId);
    },
    [activeRoomId, deleteMessageMutation]
  );

  const handleClearRoomMessages = useCallback(() => {
    if (!activeRoomId || chronologicalMessages.length === 0) return;
    const ids = chronologicalMessages.map((m) => m.id);
    batchDeleteMessagesMutation.mutate(ids);
  }, [activeRoomId, chronologicalMessages, batchDeleteMessagesMutation]);

  return (
    <PermissionGate canAccess={isAllowed}>
      <div className="flex h-[calc(100vh-120px)] w-full overflow-hidden rounded-lg bg-white shadow-sm border border-border relative">
        {/* Sidebar / Room List Pane */}
        <div
          className={`absolute md:relative z-20 h-full w-full md:w-80 lg:w-96 transition-transform duration-300 bg-white shrink-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        >
          <ChatRoomList
            rooms={rooms}
            activeRoomId={activeRoomId}
            onSelectRoom={handleSelectRoom}
            isLoading={isLoadingRooms}
            isReadOnly={isReadOnly}
            currentUser={currentUser}
            onNewChat={() => setIsNewChatModalOpen(true)}
          />
        </div>

        {/* Active Chat Conversation Area */}
        <div className="flex-1 flex flex-col h-full min-w-0 bg-bg/20 relative z-10">
          {activeRoom ? (
            <>
              {/* Active Room Header */}
              <ChatRoomHeader
                room={activeRoom}
                currentUser={currentUser}
                isWsActive={isWsActive}
                typingUserNames={typingUserNames}
                onBack={handleBackToSidebar}
                onClearRoomMessages={handleClearRoomMessages}
                isClearingMessages={batchDeleteMessagesMutation.isPending}
                canDeleteMessage={canDelete || !isReadOnly}
              />

              {/* Message List */}
              <ChatMessageList
                messages={chronologicalMessages}
                isLoading={isLoadingMessages}
                currentUser={currentUser}
                isGroup={activeRoom.type === "group"}
                onEditMessage={!isReadOnly ? (msg) => setEditingMessage(msg) : undefined}
                onDeleteMessage={!isReadOnly || canDelete ? handleDeleteMessage : undefined}
                canDeleteMessage={canDelete}
              />

              {/* Message Input Bar */}
              <ChatMessageInput
                onSendMessage={handleSendMessage}
                onUpdateMessage={handleUpdateMessage}
                editingMessage={editingMessage}
                onCancelEdit={() => setEditingMessage(null)}
                isSending={sendMessageMutation.isPending || updateMessageMutation.isPending}
                onTyping={sendTypingWhisper}
                disabled={isReadOnly}
              />
            </>
          ) : (
            /* Empty State when no room is selected */
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <div className="w-16 h-16 rounded-lg bg-teal/10 text-teal flex items-center justify-center mb-3">
                <MessageSquare size={32} />
              </div>
              <h3 className="text-base font-bold text-navy">Pilih Percakapan</h3>
              <p className="text-xs text-muted max-w-sm mt-1 leading-relaxed">
                Pilih salah satu kontak atau obrolan grup dari menu di sebelah kiri untuk melihat
                riwayat pesan dan mulai mengirim pesan secara real-time.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal Mulai Chat Baru */}
      {!isReadOnly && currentUser && (
        <CreateChatModal
          isOpen={isNewChatModalOpen}
          onClose={() => setIsNewChatModalOpen(false)}
          onChatCreated={(roomId) => {
            handleSelectRoom(roomId);
            setIsNewChatModalOpen(false);
          }}
        />
      )}
    </PermissionGate>
  );
}
