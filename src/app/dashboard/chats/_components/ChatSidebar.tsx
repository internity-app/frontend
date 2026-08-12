"use client";

import React, { useMemo, useState } from "react";
import { MessageSquare, Plus, Search, Users, User as UserIcon } from "lucide-react";
import { ChatRoom, User } from "@/types";
import { getRecipientInfo, formatMessageTime, renderRoleBadge } from "./chatUtils";
import Button from "@/components/ui/Button";

interface ChatSidebarProps {
  rooms: ChatRoom[];
  activeRoomId: number | null;
  setActiveRoomId: (id: number | null) => void;
  isLoadingRooms: boolean;
  isReadOnly: boolean;
  currentUser: User | null;
  onNewChat: () => void;
}

export default function ChatSidebar({
  rooms,
  activeRoomId,
  setActiveRoomId,
  isLoadingRooms,
  isReadOnly,
  currentUser,
  onNewChat,
}: ChatSidebarProps) {
  const [search, setSearch] = useState("");

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      const recipient = getRecipientInfo(room, currentUser);
      return recipient.full_name.toLowerCase().includes(search.toLowerCase());
    });
  }, [rooms, search, currentUser]);

  return (
    <div className="w-80 shrink-0 flex flex-col border-r border-border bg-bg/40 relative">
      <div className="p-4 flex items-center justify-between border-b border-border bg-white/50 backdrop-blur-md sticky top-0 z-10">
        <h2 className="text-lg font-bold text-navy flex items-center gap-2">
          <MessageSquare className="text-primary w-5 h-5" />
          Pesan
        </h2>
        {!isReadOnly && (
          <Button variant="solid" size="icon-sm" onClick={onNewChat} className="rounded-full w-8 h-8 flex items-center justify-center shadow-sm hover:scale-105 transition-transform">
            <Plus size={18} />
          </Button>
        )}
      </div>

      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="text"
            placeholder="Cari pesan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-border rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition shadow-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-sidebar-scroll px-3 pb-4 space-y-1.5">
        {isLoadingRooms ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="text-center py-10 text-sm text-text-muted">
            Belum ada pesan.
          </div>
        ) : (
          filteredRooms.map((room) => {
            const recipient = getRecipientInfo(room, currentUser);
            const isGroup = room.type === "group";
            const isActive = activeRoomId === room.id;
            const lastMsg = room.last_message;

            return (
              <div
                key={room.id}
                onClick={() => setActiveRoomId(room.id)}
                className={`flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-all duration-200 ${
                  isActive ? "bg-white shadow-md border border-primary/20 ring-1 ring-primary/10" : "hover:bg-white/60 border border-transparent hover:shadow-sm"
                }`}
              >
                <div className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center text-white font-bold text-lg shadow-sm ${isGroup ? "bg-linear-to-br from-amber-400 to-orange-500" : "bg-linear-to-br from-primary to-teal-600"}`}>
                  {isGroup ? <Users size={18} /> : <UserIcon size={18} />}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-0.5">
                    <h3 className={`font-bold truncate text-sm ${isActive ? "text-primary" : "text-navy"}`}>
                      {recipient.full_name}
                    </h3>
                    {lastMsg && (
                      <span className={`text-[10px] font-medium whitespace-nowrap ml-2 ${isActive ? "text-primary/70" : "text-text-muted"}`}>
                        {formatMessageTime(lastMsg.created_at)}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className={`text-xs truncate ${isActive ? "text-navy/80 font-medium" : "text-text-muted"}`}>
                      {lastMsg ? (
                        <>
                          {lastMsg.sender_id === currentUser?.id ? "Anda: " : lastMsg.sender_name ? `${lastMsg.sender_name.split(' ')[0]}: ` : ""}
                          {lastMsg.message ? lastMsg.message : (lastMsg.attachment ? "📎 Lampiran" : "Mulai percakapan")}
                        </>
                      ) : "Mulai percakapan"}
                    </p>
                  </div>
                  <div className="mt-2 flex">
                    {renderRoleBadge(recipient.role_type)}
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
