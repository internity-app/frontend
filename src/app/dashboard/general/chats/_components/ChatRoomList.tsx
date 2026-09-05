"use client";

import React, { useState, useMemo } from "react";
import { MessageSquarePlus, Users, Search, MessageSquare } from "lucide-react";
import { ChatRoom, User } from "@/types";
import { getRecipientInfo, formatMessageTime, renderRoleBadge } from "@/lib/chatUtils";
import Button from "@/components/ui/Button";

interface ChatRoomListProps {
  rooms: ChatRoom[];
  activeRoomId: number | null;
  onSelectRoom: (id: number) => void;
  isLoading: boolean;
  isReadOnly: boolean;
  currentUser: User | null;
  onNewChat: () => void;
}

export default function ChatRoomList({
  rooms,
  activeRoomId,
  onSelectRoom,
  isLoading,
  isReadOnly,
  currentUser,
  onNewChat,
}: ChatRoomListProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredRooms = useMemo(() => {
    if (!searchTerm.trim()) return rooms;
    const term = searchTerm.toLowerCase();

    return rooms.filter((room) => {
      if (room.type === "group" && room.name?.toLowerCase().includes(term)) {
        return true;
      }
      const recipient = getRecipientInfo(room, currentUser);
      if (recipient.full_name?.toLowerCase().includes(term)) {
        return true;
      }
      if (room.last_message?.message?.toLowerCase().includes(term)) {
        return true;
      }
      return false;
    });
  }, [rooms, searchTerm, currentUser]);

  return (
    <div className="flex flex-col h-full bg-white border-r border-border select-none">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-teal/10 text-teal flex items-center justify-center">
            <MessageSquare size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy leading-tight">Pesan</h2>
            <p className="text-xs text-muted">Obrolan & Diskusi PKL</p>
          </div>
        </div>

        {!isReadOnly && (
          <Button
            type="button"
            variant="solid"
            size="sm"
            onClick={onNewChat}
            className="flex items-center gap-1.5 shadow-sm text-xs px-2.5 py-1.5"
            title="Mulai Percakapan Baru"
          >
            <MessageSquarePlus size={15} />
            <span>Baru</span>
          </Button>
        )}
      </div>

      {/* Search Input */}
      <div className="p-3 border-b border-border/60 bg-bg/40">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari obrolan..."
            className="w-full bg-white rounded-lg pl-9 pr-3 py-2 text-xs text-navy placeholder:text-muted border border-border focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal transition-all"
          />
        </div>
      </div>

      {/* Room List Container */}
      <div className="flex-1 overflow-y-auto divide-y divide-border/40 scrollbar-thin">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="w-11 h-11 rounded-full bg-border/60 shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 bg-border/60 rounded w-28" />
                  <div className="h-2.5 bg-border/40 rounded w-44" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-bg flex items-center justify-center text-muted mb-2">
              <MessageSquare size={22} />
            </div>
            <p className="text-sm font-medium text-navy">Tidak ada obrolan</p>
            <p className="text-xs text-muted mt-1">
              {searchTerm
                ? "Tidak ada hasil yang sesuai dengan kata kunci."
                : "Mulai percakapan baru dengan menekan tombol 'Baru'."}
            </p>
          </div>
        ) : (
          filteredRooms.map((room) => {
            const isGroup = room.type === "group";
            const recipient = getRecipientInfo(room, currentUser);
            const isSelected = activeRoomId === room.id;
            const displayName = isGroup ? room.name || "Grup Chat" : recipient.full_name;
            const lastMsg = room.last_message;
            const initials = displayName
              ?.split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase() || "C";

            return (
              <button
                key={room.id}
                type="button"
                onClick={() => onSelectRoom(room.id)}
                className={`w-full text-left p-3.5 flex items-center gap-3 transition-colors relative ${
                  isSelected
                    ? "bg-teal/10 border-l-4 border-l-teal"
                    : "hover:bg-bg/60 border-l-4 border-l-transparent"
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center font-semibold text-xs transition-transform ${
                    isGroup
                      ? "bg-amber/15 text-amber"
                      : "bg-teal/15 text-teal"
                  }`}
                >
                  {isGroup ? <Users size={20} /> : initials}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span
                      className={`text-xs font-semibold truncate ${
                        isSelected ? "text-teal" : "text-navy"
                      }`}
                    >
                      {displayName}
                    </span>
                    {lastMsg?.created_at && (
                      <span className="text-[10px] text-muted shrink-0">
                        {formatMessageTime(lastMsg.created_at)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-muted truncate max-w-[170px]">
                      {lastMsg ? (
                        <>
                          {isGroup && lastMsg.sender_name && (
                            <span className="font-medium text-navy/70">
                              {lastMsg.sender_name.split(" ")[0]}:{" "}
                            </span>
                          )}
                          {lastMsg.message || (lastMsg.attachment ? "📎 Lampiran berkas" : "Pesan baru")}
                        </>
                      ) : (
                        <span className="italic text-muted/80">Belum ada pesan</span>
                      )}
                    </p>

                    <div className="shrink-0">
                      {renderRoleBadge(isGroup ? "Grup" : recipient.role_type)}
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
