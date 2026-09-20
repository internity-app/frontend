"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import {
  MessageSquarePlus,
  Users,
  Search,
  MessageSquare,
  Pin,
  BellOff,
  FolderPlus,
} from "lucide-react";
import { ChatRoom, ChatFilter, User } from "@/types";
import { getRecipientInfo, formatMessageTime, renderRoleBadge } from "@/lib/chatUtils";
import Button from "@/components/ui/Button";

interface ChatRoomListProps {
  rooms: ChatRoom[];
  filters?: ChatFilter[];
  activeRoomId: number | null;
  onSelectRoom: (id: number) => void;
  isLoading: boolean;
  isReadOnly: boolean;
  currentUser: User | null;
  onNewChat: () => void;
  onManageFilters?: () => void;
  isUserOnline?: (userId?: number | null) => boolean;
}

export default function ChatRoomList({
  rooms,
  filters = [],
  activeRoomId,
  onSelectRoom,
  isLoading,
  isReadOnly,
  currentUser,
  onNewChat,
  onManageFilters,
  isUserOnline,
}: ChatRoomListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTab, setSelectedTab] = useState<string>("all"); // "all" | "unread" | "group" | "private" | `filter_${id}`

  // Filter and sort rooms
  const filteredRooms = useMemo(() => {
    let result = [...rooms];

    // Apply tab filter
    if (selectedTab === "unread") {
      result = result.filter((r) => (r.unread_count || 0) > 0);
    } else if (selectedTab === "group") {
      result = result.filter((r) => r.type === "group");
    } else if (selectedTab === "private") {
      result = result.filter((r) => r.type === "private");
    } else if (selectedTab.startsWith("filter_")) {
      const filterId = Number(selectedTab.replace("filter_", ""));
      const activeFilter = filters.find((f) => f.id === filterId);
      if (activeFilter && activeFilter.room_ids) {
        result = result.filter((r) => activeFilter.room_ids.includes(r.id));
      }
    }

    // Apply search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter((room) => {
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
    }

    // Sort: Pinned first, then newest message
    return result.sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;

      const timeA = a.last_message?.created_at
        ? new Date(a.last_message.created_at).getTime()
        : new Date(a.created_at).getTime();
      const timeB = b.last_message?.created_at
        ? new Date(b.last_message.created_at).getTime()
        : new Date(b.created_at).getTime();

      return timeB - timeA;
    });
  }, [rooms, filters, selectedTab, searchTerm, currentUser]);

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 select-none">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded bg-teal-internity/10 text-teal-internity flex items-center justify-center">
            <MessageSquare size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-internity leading-tight">Pesan</h2>
            <p className="text-xs text-slate-500">Obrolan & Diskusi PKL</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {onManageFilters && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onManageFilters}
              className="text-slate-500 hover:text-navy-internity hover:bg-slate-50"
              title="Kelola Folder & Kategori Chat"
            >
              <FolderPlus size={16} />
            </Button>
          )}

          {!isReadOnly && (
            <Button
              type="button"
              variant="teal-internity"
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
      </div>

      {/* Search Input */}
      <div className="p-3 border-b border-slate-200/60 bg-slate-50/40">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari obrolan..."
            className="w-full bg-white rounded pl-9 pr-3 py-2 text-xs text-navy-internity placeholder:text-slate-500 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-internity/30 focus:border-teal-internity transition-all"
          />
        </div>
      </div>

      {/* Filter Tabs Bar */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-200/60 overflow-x-auto scrollbar-none bg-white">
        <button
          type="button"
          onClick={() => setSelectedTab("all")}
          className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
            selectedTab === "all"
              ? "bg-teal-internity text-white shadow-xs"
              : "bg-slate-50 text-slate-500 hover:bg-border/60 hover:text-navy-internity"
          }`}
        >
          Semua
        </button>

        <button
          type="button"
          onClick={() => setSelectedTab("unread")}
          className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1 ${
            selectedTab === "unread"
              ? "bg-teal-internity text-white shadow-xs"
              : "bg-slate-50 text-slate-500 hover:bg-border/60 hover:text-navy-internity"
          }`}
        >
          <span>Belum Dibaca</span>
          {rooms.some((r) => (r.unread_count || 0) > 0) && (
            <span className="w-2 h-2 rounded-full bg-red-600" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSelectedTab("group")}
          className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
            selectedTab === "group"
              ? "bg-teal-internity text-white shadow-xs"
              : "bg-slate-50 text-slate-500 hover:bg-border/60 hover:text-navy-internity"
          }`}
        >
          Grup
        </button>

        <button
          type="button"
          onClick={() => setSelectedTab("private")}
          className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
            selectedTab === "private"
              ? "bg-teal-internity text-white shadow-xs"
              : "bg-slate-50 text-slate-500 hover:bg-border/60 hover:text-navy-internity"
          }`}
        >
          Pribadi
        </button>

        {filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => setSelectedTab(`filter_${filter.id}`)}
            className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
              selectedTab === `filter_${filter.id}`
                ? "bg-teal-internity text-white shadow-xs"
                : "bg-slate-50 text-slate-500 hover:bg-border/60 hover:text-navy-internity"
            }`}
          >
            {filter.name}
          </button>
        ))}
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
            <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-500 mb-2">
              <MessageSquare size={22} />
            </div>
            <p className="text-sm font-medium text-navy-internity">Tidak ada obrolan</p>
            <p className="text-xs text-slate-500 mt-1">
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

            const unreadCount = room.unread_count || 0;
            const avatarUrl = isGroup ? room.avatar : (room.counterpart?.avatar || recipient.avatar);
            const isOnline = isGroup ? false : (room.counterpart?.is_online || (isUserOnline ? isUserOnline(recipient.id) : false));

            return (
              <button
                key={room.id}
                type="button"
                onClick={() => onSelectRoom(room.id)}
                className={`w-full text-left p-3.5 flex items-center gap-3 transition-colors relative ${
                  isSelected
                    ? "bg-teal-internity/10 border-l-4 border-l-teal-internity"
                    : "hover:bg-slate-50/60 border-l-4 border-l-transparent"
                }`}
              >
                {/* Avatar with Online indicator */}
                <div className="relative shrink-0">
                  <div
                    className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center font-semibold text-xs transition-transform overflow-hidden ${
                      isGroup
                        ? "bg-amber-500/15 text-amber-500"
                        : "bg-teal-internity/15 text-teal-internity"
                    }`}
                  >
                    {avatarUrl ? (
                      <Image
                        src={avatarUrl}
                        alt={displayName}
                        width={44}
                        height={44}
                        className="w-full h-full object-cover"
                        unoptimized
                      />
                    ) : isGroup ? (
                      <Users size={20} />
                    ) : (
                      initials
                    )}
                  </div>

                  {/* Online Dot */}
                  {!isGroup && isOnline && (
                    <span
                      className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white"
                      title="Sedang Online"
                    />
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-xs font-semibold truncate ${
                          isSelected ? "text-teal-internity" : "text-navy-internity"
                        }`}
                      >
                        {displayName}
                      </span>
                      {room.is_pinned && (
                        <Pin size={12} className="text-teal-internity shrink-0" fill="currentColor" />
                      )}
                      {room.is_muted && (
                        <BellOff size={12} className="text-slate-500 shrink-0" />
                      )}
                    </div>

                    {lastMsg?.created_at && (
                      <span className="text-[10px] text-slate-500 shrink-0">
                        {formatMessageTime(lastMsg.created_at)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-slate-500 truncate max-w-[150px] sm:max-w-[180px]">
                      {lastMsg ? (
                        <>
                          {isGroup && lastMsg.sender_name && (
                            <span className="font-medium text-navy-internity/70">
                              {lastMsg.sender_name.split(" ")[0]}:{" "}
                            </span>
                          )}
                          {lastMsg.message || (lastMsg.attachment ? "📎 Lampiran berkas" : "Pesan baru")}
                        </>
                      ) : (
                        <span className="italic text-slate-500/80">Belum ada pesan</span>
                      )}
                    </p>

                    <div className="flex items-center gap-1 shrink-0">
                      {unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-teal-internity text-white text-[10px] font-bold flex items-center justify-center">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                      <div className="hidden sm:block">
                        {renderRoleBadge(isGroup ? "Grup" : recipient.role_type)}
                      </div>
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

