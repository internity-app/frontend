"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import { ArrowDown, MessageSquare } from "lucide-react";
import { ChatMessage, User } from "@/types";
import { formatMessageDate } from "@/lib/chatUtils";
import ChatMessageItem from "./ChatMessageItem";

interface ChatMessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
  currentUser: User | null;
  isGroup: boolean;
  activeRoomId?: number | null;
  onEditMessage?: (message: ChatMessage) => void;
  onDeleteMessage?: (messageId: number) => void;
  isSelectionMode?: boolean;
  selectedMessageIds?: number[];
  onSelectMessage?: (messageId: number) => void;
  onLongPressMessage?: (messageId: number) => void;
}

export default function ChatMessageList({
  messages,
  isLoading,
  currentUser,
  isGroup,
  activeRoomId,
  onEditMessage,
  onDeleteMessage,
  isSelectionMode,
  selectedMessageIds = [],
  onSelectMessage,
  onLongPressMessage,
}: ChatMessageListProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const isInitialScrollDoneRef = useRef(false);
  const prevRoomIdRef = useRef<number | null | undefined>(activeRoomId);

  const groupedMessages = useMemo(() => {
    const groups: { date: string; items: ChatMessage[] }[] = [];
    let currentDate = "";
    let currentGroup: ChatMessage[] = [];

    messages.forEach((msg) => {
      const msgDate = formatMessageDate(msg.created_at);
      if (msgDate !== currentDate) {
        if (currentGroup.length > 0) {
          groups.push({ date: currentDate, items: currentGroup });
        }
        currentDate = msgDate;
        currentGroup = [msg];
      } else {
        currentGroup.push(msg);
      }
    });

    if (currentGroup.length > 0) {
      groups.push({ date: currentDate, items: currentGroup });
    }

    return groups;
  }, [messages]);

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    const container = scrollContainerRef.current;
    if (container) {
      if (behavior === "smooth") {
        container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      } else {
        container.scrollTop = container.scrollHeight;
      }
    }
  };

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowScrollBottom(distanceFromBottom > 150);
  };

  useEffect(() => {
    if (prevRoomIdRef.current !== activeRoomId) {
      prevRoomIdRef.current = activeRoomId;
      isInitialScrollDoneRef.current = false;
    }
  }, [activeRoomId]);

  useEffect(() => {
    if (isLoading) return;

    if (!isInitialScrollDoneRef.current) {
      if (messages.length > 0) {
        isInitialScrollDoneRef.current = true;
        // Gunakan timeout kecil untuk memastikan DOM image placeholder sudah terender
        setTimeout(() => {
          scrollToBottom("auto");
        }, 50);
      }
      return;
    }

    const container = scrollContainerRef.current;
    if (container) {
      const lastMessage = messages[messages.length - 1];
      const isOwnMessage = lastMessage?.sender?.id === currentUser?.id;
      
      // Jika pesan baru dari diri sendiri ATAU posisi scroll sudah dekat bawah (< 500px)
      const isNearBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight < 500;
        
      if (isNearBottom || isOwnMessage) {
        scrollToBottom("smooth");
      }
    }
  }, [messages, isLoading, currentUser]);

  if (isLoading && messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-0 bg-transparent opacity-60">
        <div className="w-6 h-6 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-2 text-sm text-gray-500">Memuat pesan...</p>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-0 bg-transparent p-6 text-center">
        <div className="w-16 h-16 bg-white/50 rounded-full flex items-center justify-center mb-3 shadow-sm">
          <MessageSquare size={28} className="text-gray-400" />
        </div>
        <h3 className="text-gray-700 font-medium text-sm">Belum ada pesan</h3>
        <p className="text-gray-500 text-xs mt-1 max-w-xs">
          Kirim pesan sekarang untuk memulai percakapan.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 relative flex flex-col bg-slate-50/30">
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      >
        {groupedMessages.map((group, groupIndex) => (
          <div key={`group-${groupIndex}`} className="mb-4">
            <div className="flex justify-center mb-6 sticky top-2 z-10">
              <span className="px-4 py-1.5 bg-white/95 shadow-sm text-xs font-medium text-slate-500 rounded-full backdrop-blur-sm border border-slate-100">
                {group.date}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              {group.items.map((msg) => (
                <ChatMessageItem
                  key={msg.id}
                  message={msg}
                  isOwn={msg.sender?.id === currentUser?.id}
                  currentUser={currentUser}
                  isGroup={isGroup}
                  onEdit={onEditMessage}
                  onDelete={onDeleteMessage}
                  isSelectionMode={isSelectionMode}
                  isSelected={selectedMessageIds.includes(msg.id)}
                  onSelectToggle={() => onSelectMessage && onSelectMessage(msg.id)}
                  onLongPress={() => onLongPressMessage && onLongPressMessage(msg.id)}
                />
              ))}
            </div>
          </div>
        ))}
        <div ref={bottomRef} className="h-1" />
      </div>

      {showScrollBottom && (
        <button
          type="button"
          onClick={() => scrollToBottom()}
          className="absolute bottom-4 right-6 p-2 bg-white text-gray-600 rounded-full shadow-md hover:bg-gray-50 transition-all z-10"
        >
          <ArrowDown size={20} />
        </button>
      )}
    </div>
  );
}
