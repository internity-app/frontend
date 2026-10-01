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
  useClearChatMutation,
  useTogglePinMutation,
  useMuteRoomMutation,
  useMarkRoomAsReadMutation,
} from "@/hooks/mutations/global/chatMutations";
import { useChatRealtime } from "@/hooks/useChatRealtime";
import { useDebounce } from "@/hooks/useDebounce";
import PermissionGate from "@/components/auth/PermissionGate";
import AlertModal from "@/components/ui/AlertModal";
import ChatRoomList from "./_components/ChatRoomList";
import ChatRoomHeader from "./_components/ChatRoomHeader";
import ChatMessageList from "./_components/ChatMessageList";
import ChatMessageInput from "./_components/ChatMessageInput";
import { ChatMessage } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { getRecipientInfo } from "@/lib/chatUtils";

const CreateChatModal = dynamic(() => import("./_components/CreateChatModal"), {
  ssr: false,
});

const GroupManagementModal = dynamic(
  () => import("./_components/GroupManagementModal"),
  { ssr: false }
);

const ContactInfoModal = dynamic(
  () => import("./_components/ContactInfoModal"),
  { ssr: false }
);

const ChatFilterModal = dynamic(
  () => import("./_components/ChatFilterModal"),
  { ssr: false }
);

export default function ChatsPage() {
  const { user: currentUser, isLoading: authLoading } = useAuthStore();

  const isAllowed = Boolean(currentUser);
  const isReadOnly = !isAllowed;
  const activeRoomId = useChatStore((state) => state.activeRoomId);
  const isWsActive = useChatStore((state) => state.isWsActive);
  const sidebarOpen = useChatStore((state) => state.sidebarOpen);
  const isNewChatModalOpen = useChatStore((state) => state.isNewChatModalOpen);
  const setIsNewChatModalOpen = useChatStore((state) => state.setIsNewChatModalOpen);
  const setActiveRoomId = useChatStore((state) => state.setActiveRoomId);
  const setSidebarOpen = useChatStore((state) => state.setSidebarOpen);
  const [isGroupInfoModalOpen, setIsGroupInfoModalOpen] = useState(false);
  const [isContactInfoModalOpen, setIsContactInfoModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<number[]>([]);
  const [deleteAlert, setDeleteAlert] = useState<{ isOpen: boolean; type: "single" | "batch"; id?: number }>({ isOpen: false, type: "single" });
  const [searchMessageQuery, setSearchMessageQuery] = useState("");
  const debouncedSearch = useDebounce(searchMessageQuery, 500);
  const { data: rooms = [], isLoading: isLoadingRooms } = useChatRoomsQuery(
    DEFAULT_PAGE_SIZE,
    !authLoading && !!currentUser
  );

  const { data: chatFilters = [] } = useChatFiltersQuery(
    !authLoading && !!currentUser
  );

  const { data: rawMessages = [], isLoading: isLoadingMessages } = useChatMessagesQuery(
    activeRoomId,
    isWsActive,
    {
      per_page: 50,
      search: debouncedSearch.trim().length >= 3 ? debouncedSearch.trim() : undefined,
    }
  );
  const activeRoom = useMemo(() => {
    return rooms.find((r) => r.id === activeRoomId) || null;
  }, [rooms, activeRoomId]);
  const chronologicalMessages = useMemo(() => {
    return [...rawMessages].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }, [rawMessages]);
  const { sendTypingWhisper, typingUserNames, isUserOnline } = useChatRealtime(
    rooms,
    activeRoomId,
    currentUser
  );
  const sendMessageMutation = useSendMessageMutation(activeRoomId);
  const updateMessageMutation = useUpdateMessageMutation(activeRoomId, () => {
    setEditingMessage(null);
  });
  const deleteMessageMutation = useDeleteMessageMutation(activeRoomId);
  const batchDeleteMessagesMutation = useBatchDeleteMessagesMutation(() => {
    setIsSelectionMode(false);
    setSelectedMessageIds([]);
  });
  const clearChatMutation = useClearChatMutation(activeRoomId || 0);
  const togglePinMutation = useTogglePinMutation(activeRoomId || 0);
  const muteRoomMutation = useMuteRoomMutation(activeRoomId || 0);
  const markRoomAsReadMutation = useMarkRoomAsReadMutation(activeRoomId || 0);
  const handleSelectRoom = useCallback(
    (roomId: number) => {
      setActiveRoomId(roomId);
      setEditingMessage(null);
      setSearchMessageQuery("");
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
    setSearchMessageQuery("");
    setIsSelectionMode(false);
    setSelectedMessageIds([]);
  }, [setSidebarOpen, setActiveRoomId]);

  const handleSelectMessage = useCallback((messageId: number) => {
    setSelectedMessageIds((prev) => {
      if (prev.includes(messageId)) {
        const next = prev.filter((id) => id !== messageId);
        if (next.length === 0) setIsSelectionMode(false);
        return next;
      }
      return [...prev, messageId];
    });
  }, []);

  const handleLongPressMessage = useCallback((messageId: number) => {
    if (!isSelectionMode) {
      setIsSelectionMode(true);
      setSelectedMessageIds([messageId]);
    }
  }, [isSelectionMode]);

  const handleBatchDelete = useCallback(() => {
    if (selectedMessageIds.length > 0) {
      setDeleteAlert({ isOpen: true, type: "batch" });
    }
  }, [selectedMessageIds]);

  const handleCancelSelection = useCallback(() => {
    setIsSelectionMode(false);
    setSelectedMessageIds([]);
  }, []);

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
      setDeleteAlert({ isOpen: true, type: "single", id: messageId });
    },
    [activeRoomId]
  );

  const executeDelete = useCallback(() => {
    if (deleteAlert.type === "batch" && selectedMessageIds.length > 0) {
      batchDeleteMessagesMutation.mutate(selectedMessageIds, {
        onSuccess: () => setDeleteAlert({ isOpen: false, type: "single" })
      });
    } else if (deleteAlert.type === "single" && deleteAlert.id) {
      deleteMessageMutation.mutate(deleteAlert.id, {
        onSuccess: () => setDeleteAlert({ isOpen: false, type: "single" })
      });
    }
  }, [deleteAlert, selectedMessageIds, batchDeleteMessagesMutation, deleteMessageMutation]);

  const handleClearRoomMessages = useCallback(() => {
    if (!activeRoomId) return;
    clearChatMutation.mutate();
  }, [activeRoomId, clearChatMutation]);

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

  const { mutate: markRoomAsRead } = markRoomAsReadMutation;

  const handleMarkAsRead = useCallback(() => {
    if (!activeRoom) return;
    markRoomAsRead();
  }, [activeRoom, markRoomAsRead]);
  React.useEffect(() => {
    if (activeRoom && activeRoom.unread_count > 0) {
      markRoomAsRead();
    }
  }, [activeRoom, markRoomAsRead]);

  const isCounterpartOnline = useMemo(() => {
    if (!activeRoom || activeRoom.type === "group") return false;
    const recipient = getRecipientInfo(activeRoom, currentUser);
    return isUserOnline(recipient.id);
  }, [activeRoom, currentUser, isUserOnline]);

  return (
    <PermissionGate canAccess={isAllowed}>
      <div className="flex h-[calc(100vh-120px)] w-full overflow-hidden rounded-lg bg-white shadow-sm border border-slate-200 relative">
        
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

        
        <div className="flex-1 flex flex-col h-full min-w-0 bg-slate-50/30 relative z-10">
          {activeRoom ? (
            <>
              
              <ChatRoomHeader
                room={activeRoom}
                currentUser={currentUser}
                isWsActive={isWsActive}
                typingUserNames={typingUserNames}
                isOnline={isCounterpartOnline}
                onBack={handleBackToSidebar}
                onClearRoomMessages={handleClearRoomMessages}
                isClearingMessages={clearChatMutation.isPending}
                canDeleteMessage={!isReadOnly}
                onTogglePin={handleTogglePin}
                onToggleMute={handleToggleMute}
                onMarkAsRead={handleMarkAsRead}
                onOpenInfo={() => {
                  if (activeRoom.type === "group") setIsGroupInfoModalOpen(true);
                  else setIsContactInfoModalOpen(true);
                }}
                searchQuery={searchMessageQuery}
                onSearchChange={setSearchMessageQuery}
                isSelectionMode={isSelectionMode}
                selectedCount={selectedMessageIds.length}
                onCancelSelection={handleCancelSelection}
                onBatchDelete={handleBatchDelete}
                isBatchDeleting={batchDeleteMessagesMutation.isPending}
              />

              
              <ChatMessageList
                messages={chronologicalMessages}
                isLoading={isLoadingMessages}
                currentUser={currentUser}
                isGroup={activeRoom.type === "group"}
                onEditMessage={!isReadOnly ? (msg) => setEditingMessage(msg) : undefined}
                onDeleteMessage={!isReadOnly ? handleDeleteMessage : undefined}
                isSelectionMode={isSelectionMode}
                selectedMessageIds={selectedMessageIds}
                onSelectMessage={handleSelectMessage}
                onLongPressMessage={!isReadOnly ? handleLongPressMessage : undefined}
              />

              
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

      
      {activeRoom && activeRoom.type === "group" && (
        <GroupManagementModal
          isOpen={isGroupInfoModalOpen}
          onClose={() => setIsGroupInfoModalOpen(false)}
          roomId={activeRoom.id}
          currentUser={currentUser}
        />
      )}

      {activeRoom && activeRoom.type === "private" && (
        <ContactInfoModal
          isOpen={isContactInfoModalOpen}
          onClose={() => setIsContactInfoModalOpen(false)}
          room={activeRoom}
          currentUser={currentUser}
        />
      )}

      
      {!isReadOnly && (
        <ChatFilterModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          rooms={rooms}
        />
      )}

      {/* Delete Confirmation AlertModal */}
      <AlertModal
        isOpen={deleteAlert.isOpen}
        onClose={() => setDeleteAlert({ isOpen: false, type: "single" })}
        onConfirm={executeDelete}
        title="Konfirmasi Hapus"
        message={
          deleteAlert.type === "batch"
            ? `Yakin ingin menghapus ${selectedMessageIds.length} pesan terpilih secara permanen? Tindakan ini tidak dapat dibatalkan.`
            : "Yakin ingin menghapus pesan ini secara permanen? Tindakan ini tidak dapat dibatalkan."
        }
        confirmText="Hapus Pesan"
        cancelText="Batal"
        type="error"
        showCancel={true}
        isLoading={batchDeleteMessagesMutation.isPending || deleteMessageMutation.isPending}
      />
    </PermissionGate>
  );
}

