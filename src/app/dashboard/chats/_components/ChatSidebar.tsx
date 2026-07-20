"use client";

import React from "react";
import { MessageSquare, Plus, Search, User as UserIcon, Loader2 } from "lucide-react";
import { ChatRoom } from "@/types";

interface ChatSidebarProps {
  activeRoomId: number | null;
  setActiveRoomId: (id: number | null) => void;
  isSuperAdmin: boolean;
  setIsNewChatModalOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isLoadingRooms: boolean;
  filteredRooms: ChatRoom[];
  getRecipientInfo: (room: ChatRoom) => { id: number; full_name: string; role_type: string | null };
  formatMessageTime: (dateStr: string) => string;
  renderRoleBadge: (roleType: string | null) => React.ReactNode;
}

export default function ChatSidebar({
  activeRoomId,
  setActiveRoomId,
  isSuperAdmin,
  setIsNewChatModalOpen,
  searchQuery,
  setSearchQuery,
  isLoadingRooms,
  filteredRooms,
  getRecipientInfo,
  formatMessageTime,
  renderRoleBadge,
}: ChatSidebarProps) {
  return (
    <div className="w-80 border border-zinc-200 rounded-lg bg-white shadow-sm flex flex-col h-full overflow-hidden shrink-0">
      {/* Header Sidebar */}
      <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
        <h2 className="text-base font-bold text-zinc-950 flex items-center gap-1.5">
          <MessageSquare size={18} className="text-zinc-500" />
          Daftar Obrolan
        </h2>
        {!isSuperAdmin && (
          <button
            onClick={() => setIsNewChatModalOpen(true)}
            className="p-1.5 rounded-full hover:bg-zinc-100 text-zinc-600 hover:text-zinc-900 border border-zinc-200 transition cursor-pointer"
            title="Obrolan Baru"
          >
            <Plus size={16} />
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="p-3 border-b border-zinc-100">
        <div className="relative">
          <input
            type="text"
            placeholder="Cari obrolan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-1.5 text-xs text-zinc-950 outline-none focus:border-zinc-500 transition"
          />
          <Search className="absolute left-3 top-2.5 text-zinc-400" size={12} />
        </div>
      </div>

      {/* Rooms Feed */}
      <div className="flex-1 overflow-y-auto divide-y divide-zinc-50">
        {isLoadingRooms ? (
          <div className="flex flex-col py-16 justify-center items-center gap-2 text-zinc-400 text-xs">
            <Loader2 size={20} className="animate-spin text-zinc-500" />
            <span>Memuat obrolan...</span>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="text-center py-16 text-zinc-400 italic text-xs">
            Tidak ada obrolan aktif.
          </div>
        ) : (
          filteredRooms.map((room) => {
            const recipient = getRecipientInfo(room);
            const isSelected = room.id === activeRoomId;
            const lastMsg = room.last_message;
            return (
              <div
                key={room.id}
                onClick={() => setActiveRoomId(room.id)}
                className={`p-3.5 flex gap-3 cursor-pointer transition select-none items-start hover:bg-zinc-50 ${
                  isSelected ? "bg-zinc-50 border-r-4 border-r-zinc-900" : ""
                }`}
              >
                <div className="h-10 w-10 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-600 flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
                  <UserIcon size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="font-bold text-zinc-900 text-sm truncate max-w-36 block">
                      {recipient.full_name}
                    </span>
                    {lastMsg && (
                      <span className="text-[10px] text-zinc-400 font-mono shrink-0">
                        {formatMessageTime(lastMsg.created_at)}
                      </span>
                    )}
                  </div>
                  {lastMsg ? (
                    <p className="text-xs text-zinc-500 truncate pr-1">
                      {lastMsg.message || "Mengirim lampiran berkas..."}
                    </p>
                  ) : (
                    <p className="text-xs text-zinc-400 italic">Belum ada pesan.</p>
                  )}
                  <div className="mt-1">
                    {recipient.role_type && renderRoleBadge(recipient.role_type)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
