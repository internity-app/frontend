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
import { getRecipientInfo, formatMessageTime } from "@/lib/chatUtils";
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
  const [selectedTab, setSelectedTab] = useState<string>("all");

  const filteredRooms = useMemo(() => {
    let result = [...rooms];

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
              title="Mulai Percakapan Baru"
            >
              <MessageSquarePlus size={15} />
              <span className="ml-1">Baru</span>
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
        <Button
          type="button"
          variant={selectedTab === "all" ? "teal-internity" : "ghost"}
          size="sm"
          onClick={() => setSelectedTab("all")}
          className="whitespace-nowrap"
        >
          Semua
        </Button>

        <Button
          type="button"
          variant={selectedTab === "unread" ? "teal-internity" : "ghost"}
          size="sm"
          onClick={() => setSelectedTab("unread")}
          className="whitespace-nowrap gap-2"
        >
          <span>Belum Dibaca</span>
          {rooms.some((r) => (r.unread_count || 0) > 0) && (
            <span className="w-2 h-2 rounded-full bg-red-600" />
          )}
        </Button>

        <Button
          type="button"
          variant={selectedTab === "group" ? "teal-internity" : "ghost"}
          size="sm"
          onClick={() => setSelectedTab("group")}
          className="whitespace-nowrap"
        >
          Grup
        </Button>

        <Button
          type="button"
          variant={selectedTab === "private" ? "teal-internity" : "ghost"}
          size="sm"
          onClick={() => setSelectedTab("private")}
          className="whitespace-nowrap"
        >
          Pribadi
        </Button>

        {filters.map((filter) => (
          <Button
            key={filter.id}
            type="button"
            variant={selectedTab === `filter_${filter.id}` ? "teal-internity" : "ghost"}
            size="sm"
            onClick={() => setSelectedTab(`filter_${filter.id}`)}
            className="whitespace-nowrap"
          >
            {filter.name}
          </Button>
        ))}
      </div>

      {/* Room List Container */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-200 scrollbar-thin">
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
                className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors relative ${
                  isSelected
                    ? "bg-teal-50 border-l-4 border-teal-600"
                    : "hover:bg-slate-50 border-l-4 border-transparent"
                }`}
              >
                {/* Avatar with Online indicator */}
                <div className="relative shrink-0">
                  <div
                    className={`w-12 h-12 rounded-full shrink-0 flex items-center justify-center font-semibold text-sm transition-transform overflow-hidden ${
                      isGroup
                        ? "bg-amber-100 text-amber-600"
                        : "bg-teal-100 text-teal-600"
                    }`}
                  >
                    {avatarUrl ? (
                      <Image
                        src={avatarUrl}
                        alt={displayName}
                        width={48}
                        height={48}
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
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <span
                        className={`text-sm font-semibold truncate ${
                          isSelected ? "text-teal-700" : "text-slate-800"
                        }`}
                      >
                        {displayName}
                      </span>
                      {room.is_pinned && (
                        <Pin size={14} className="text-teal-600 shrink-0" fill="currentColor" />
                      )}
                      {room.is_muted && (
                        <BellOff size={14} className="text-slate-400 shrink-0" />
                      )}
                    </div>

                    {lastMsg?.created_at && (
                      <span className="text-xs text-slate-400 shrink-0">
                        {formatMessageTime(lastMsg.created_at)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-slate-500 truncate">
                      {lastMsg ? (
                        <>
                          {isGroup && lastMsg.sender_name && (
                            <span className="font-medium text-slate-700">
                              {lastMsg.sender_name.split(" ")[0]}:{" "}
                            </span>
                          )}
                          {lastMsg.message || (lastMsg.attachment ? "📎 Lampiran berkas" : "Pesan baru")}
                        </>
                      ) : (
                        <span className="italic text-slate-400">Belum ada pesan</span>
                      )}
                    </p>

                    <div className="flex items-center gap-1 shrink-0">
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-teal-500 text-white text-xs font-bold flex items-center justify-center min-w-5 h-5">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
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

