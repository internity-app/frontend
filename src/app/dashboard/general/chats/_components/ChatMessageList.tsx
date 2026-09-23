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
  canDeleteMessage: boolean;
}

export default function ChatMessageList({
  messages,
  isLoading,
  currentUser,
  isGroup,
  activeRoomId,
  onEditMessage,
  onDeleteMessage,
  canDeleteMessage,
}: ChatMessageListProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const isInitialScrollDoneRef = useRef(false);
  const prevRoomIdRef = useRef<number | null | undefined>(activeRoomId);

  // Group messages by date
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

  // Scroll to bottom
  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    bottomRef.current?.scrollIntoView({ behavior });
  };

  // Detect scroll position
  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowScrollBottom(distanceFromBottom > 150);
  };

  // Reset initial scroll on room switch
  useEffect(() => {
    if (prevRoomIdRef.current !== activeRoomId) {
      prevRoomIdRef.current = activeRoomId;
      isInitialScrollDoneRef.current = false;
    }
  }, [activeRoomId]);

  // Instant scroll on initial load, smooth scroll on new messages if near bottom
  useEffect(() => {
    if (isLoading) return;

    if (!isInitialScrollDoneRef.current) {
      if (messages.length > 0) {
        // Immediate scroll to bottom without lag
        requestAnimationFrame(() => {
          scrollToBottom("auto");
          isInitialScrollDoneRef.current = true;
        });
      }
      return;
    }

    const container = scrollContainerRef.current;
    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;

    // If user is near bottom, scroll smoothly on new messages
    if (distanceFromBottom <= 200) {
      scrollToBottom("smooth");
    }
  }, [messages.length, isLoading]);

  return (
    <div className="relative flex-1 h-full min-h-0 bg-slate-50/20">
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto px-4 py-4 space-y-4 scrollbar-thin"
      >
        {isLoading ? (
          <div className="space-y-4 py-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`h-12 rounded-lg bg-border/40 animate-pulse ${
                    i % 2 === 0 ? "w-48" : "w-64"
                  }`}
                />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-12 h-12 rounded-full bg-white shadow-xs border border-slate-200 flex items-center justify-center text-slate-500 mb-2">
              <MessageSquare size={22} />
            </div>
            <p className="text-sm font-semibold text-navy-internity">Belum ada pesan</p>
            <p className="text-xs text-slate-500 max-w-xs mt-1">
              Kirim sapaan atau pesan pertama untuk memulai percakapan ini.
            </p>
          </div>
        ) : (
          <>
            {groupedMessages.map((group, groupIdx) => (
              <div key={groupIdx} className="space-y-2">
                {/* Date Divider */}
                <div className="flex items-center justify-center my-3">
                  <span className="px-3 py-1 rounded-full bg-white text-slate-500 text-[11px] font-medium border border-slate-200 shadow-xs select-none">
                    {group.date}
                  </span>
                </div>

                {/* Messages in this date group */}
                {group.items.map((message) => {
                  const isOwn = message.sender?.id === currentUser?.id;
                  return (
                    <ChatMessageItem
                      key={message.id}
                      message={message}
                      isOwn={isOwn}
                      currentUser={currentUser}
                      isGroup={isGroup}
                      onEdit={onEditMessage}
                      onDelete={onDeleteMessage}
                      canDeleteMessage={canDeleteMessage}
                    />
                  );
                })}
              </div>
            ))}
            <div ref={bottomRef} className="h-1" />
          </>
        )}
      </div>

      {/* Floating Scroll-to-Bottom Button */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={() => scrollToBottom("smooth")}
          className="absolute bottom-4 right-4 z-10 w-9 h-9 rounded-full bg-white text-navy-internity border border-slate-200 shadow-md flex items-center justify-center hover:bg-slate-50 hover:text-teal-internity transition-all animate-fade-in"
          title="Ke pesan terbaru"
        >
          <ArrowDown size={16} />
        </button>
      )}
    </div>
  );
}
