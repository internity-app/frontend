"use client";

import React, { useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import { MessageSquare } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useChatStore } from "@/stores/useChatStore";
import {
  useChatRoomsQuery,
  useChatMessagesQuery,
  useChatFiltersQuery,
} from "@/hooks/queries/global/chatQueries";
import {
  useSendMessageMutation,
  useUpdateMessageMutation,
  useDeleteMessageMutation,
  useBatchDeleteMessagesMutation,
  useTogglePinMutation,
  useMuteRoomMutation,
  useMarkRoomAsReadMutation,
} from "@/hooks/mutations/global/chatMutations";
import { useChatRealtime } from "@/hooks/useChatRealtime";
import PermissionGate from "@/components/auth/PermissionGate";
import ChatRoomList from "./_components/ChatRoomList";
import ChatRoomHeader from "./_components/ChatRoomHeader";
import ChatMessageList from "./_components/ChatMessageList";
import ChatMessageInput from "./_components/ChatMessageInput";
import { ChatMessage } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { getRecipientInfo } from "@/lib/chatUtils";
import { ROLE_IDS } from "@/constants/roles";

const CreateChatModal = dynamic(() => import("./_components/CreateChatModal"), {
  ssr: false,
});

const GroupManagementModal = dynamic(
  () => import("./_components/GroupManagementModal"),
  { ssr: false }
);

const ChatFilterModal = dynamic(
  () => import("./_components/ChatFilterModal"),
  { ssr: false }
);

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
    if (hasRole(ROLE_IDS.SUPER_ADMIN)) return true;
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

  // Local modal states
  const [isGroupInfoModalOpen, setIsGroupInfoModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);

  // Queries
  const { data: rooms = [], isLoading: isLoadingRooms } = useChatRoomsQuery(
    DEFAULT_PAGE_SIZE,
    !authLoading && !!currentUser
  );

  const { data: chatFilters = [] } = useChatFiltersQuery(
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

  // Realtime hook (WebSocket subscriptions, message reception, online status & typing indicator)
  const { sendTypingWhisper, typingUserNames, isUserOnline } = useChatRealtime(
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
  const togglePinMutation = useTogglePinMutation(activeRoomId || 0);
  const muteRoomMutation = useMuteRoomMutation(activeRoomId || 0);
  const markRoomAsReadMutation = useMarkRoomAsReadMutation(activeRoomId || 0);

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

  const handleTogglePin = useCallback(() => {
    if (!activeRoom) return;
    togglePinMutation.mutate(!activeRoom.is_pinned);
  }, [activeRoom, togglePinMutation]);

  const handleToggleMute = useCallback(() => {
    if (!activeRoom) return;
    muteRoomMutation.mutate(
      activeRoom.is_muted ? null : new Date(Date.now() + 86400000 * 365).toISOString()
    );
  }, [activeRoom, muteRoomMutation]);

  const handleMarkAsRead = useCallback(() => {
    if (!activeRoom) return;
    markRoomAsReadMutation.mutate();
  }, [activeRoom, markRoomAsReadMutation]);

  const isCounterpartOnline = useMemo(() => {
    if (!activeRoom || activeRoom.type === "group") return false;
    const recipient = getRecipientInfo(activeRoom, currentUser);
    return isUserOnline(recipient.id);
  }, [activeRoom, currentUser, isUserOnline]);

  return (
    <PermissionGate canAccess={isAllowed}>
      <div className="flex h-[calc(100vh-120px)] w-full overflow-hidden rounded-lg bg-white shadow-sm border border-slate-200 relative">
        {/* Sidebar / Room List Pane */}
        <div
          className={`absolute md:relative z-20 h-full w-full md:w-80 lg:w-96 transition-transform duration-300 bg-white shrink-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        >
          <ChatRoomList
            rooms={rooms}
            filters={chatFilters}
            activeRoomId={activeRoomId}
            onSelectRoom={handleSelectRoom}
            isLoading={isLoadingRooms}
            isReadOnly={isReadOnly}
            currentUser={currentUser}
            onNewChat={() => setIsNewChatModalOpen(true)}
            onManageFilters={() => setIsFilterModalOpen(true)}
            isUserOnline={isUserOnline}
          />
        </div>

        {/* Active Chat Conversation Area */}
        <div className="flex-1 flex flex-col h-full min-w-0 bg-slate-50/20 relative z-10">
          {activeRoom ? (
            <>
              {/* Active Room Header */}
              <ChatRoomHeader
                room={activeRoom}
                currentUser={currentUser}
                isWsActive={isWsActive}
                typingUserNames={typingUserNames}
                isOnline={isCounterpartOnline}
                onBack={handleBackToSidebar}
                onClearRoomMessages={handleClearRoomMessages}
                isClearingMessages={batchDeleteMessagesMutation.isPending}
                canDeleteMessage={canDelete || !isReadOnly}
                onTogglePin={handleTogglePin}
                onToggleMute={handleToggleMute}
                onMarkAsRead={handleMarkAsRead}
                onOpenGroupInfo={
                  activeRoom.type === "group"
                    ? () => setIsGroupInfoModalOpen(true)
                    : undefined
                }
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
              <div className="w-16 h-16 rounded-lg bg-teal-internity/10 text-teal-internity flex items-center justify-center mb-3">
                <MessageSquare size={32} />
              </div>
              <h3 className="text-base font-bold text-navy-internity">Pilih Percakapan</h3>
              <p className="text-slate-500 max-w-sm mt-1 leading-relaxed">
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

      {/* Modal Kelola Grup */}
      {activeRoom && activeRoom.type === "group" && (
        <GroupManagementModal
          isOpen={isGroupInfoModalOpen}
          onClose={() => setIsGroupInfoModalOpen(false)}
          roomId={activeRoom.id}
          currentUser={currentUser}
        />
      )}

      {/* Modal Kelola Folder Filter */}
      {!isReadOnly && (
        <ChatFilterModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          rooms={rooms}
        />
      )}
    </PermissionGate>
  );
}
