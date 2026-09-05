"use client";

import React, { useState } from "react";
import { ArrowLeft, Users, Trash2, Wifi, WifiOff } from "lucide-react";
import { ChatRoom, User } from "@/types";
import { getRecipientInfo, renderRoleBadge } from "@/lib/chatUtils";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";

interface ChatRoomHeaderProps {
  room: ChatRoom;
  currentUser: User | null;
  isWsActive: boolean;
  typingUserNames: string[];
  onBack: () => void;
  onClearRoomMessages?: () => void;
  isClearingMessages?: boolean;
  canDeleteMessage: boolean;
}

export default function ChatRoomHeader({
  room,
  currentUser,
  isWsActive,
  typingUserNames,
  onBack,
  onClearRoomMessages,
  isClearingMessages = false,
  canDeleteMessage,
}: ChatRoomHeaderProps) {
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const isGroup = room.type === "group";
  const recipient = getRecipientInfo(room, currentUser);
  const displayName = isGroup ? room.name || "Grup Chat" : recipient.full_name;
  const memberCount = room.members?.length || 0;

  const initials = displayName
    ?.split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "C";

  return (
    <>
      <div className="h-16 px-4 bg-white border-b border-border flex items-center justify-between gap-3 shrink-0 shadow-xs">
        {/* Left Side: Back Button + Info */}
        <div className="flex items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            className="md:hidden text-navy hover:bg-bg shrink-0"
            title="Kembali ke daftar pesan"
          >
            <ArrowLeft size={18} />
          </Button>

          {/* Avatar */}
          <div
            className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center font-bold text-xs ${
              isGroup ? "bg-amber/15 text-amber" : "bg-teal/15 text-teal"
            }`}
          >
            {isGroup ? <Users size={18} /> : initials}
          </div>

          {/* Text details */}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-navy truncate max-w-[200px] sm:max-w-xs md:max-w-md">
                {displayName}
              </h3>
              {renderRoleBadge(isGroup ? "Grup" : recipient.role_type)}
            </div>

            {/* Subtitle / Status */}
            <div className="flex items-center gap-1.5 text-[11px] text-muted leading-tight">
              {typingUserNames.length > 0 ? (
                <span className="text-teal font-medium flex items-center gap-1 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal" />
                  {typingUserNames.join(", ")} sedang mengetik...
                </span>
              ) : (
                <div className="flex items-center gap-1.5">
                  {isGroup ? (
                    <span>{memberCount} anggota</span>
                  ) : isWsActive ? (
                    <span className="flex items-center gap-1 text-emerald-600 font-medium">
                      <Wifi size={12} />
                      Realtime aktif
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-muted">
                      <WifiOff size={12} />
                      Tersambung
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Actions */}
        <div className="flex items-center gap-1">
          {canDeleteMessage && onClearRoomMessages && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setIsAlertOpen(true)}
              className="text-muted hover:text-danger hover:bg-danger/10"
              title="Bersihkan pesan obrolan ini"
              disabled={isClearingMessages}
            >
              <Trash2 size={16} />
            </Button>
          )}
        </div>
      </div>

      {/* Confirmation Modal to Clear Messages */}
      <AlertModal
        isOpen={isAlertOpen}
        onClose={() => setIsAlertOpen(false)}
        onConfirm={() => {
          setIsAlertOpen(false);
          if (onClearRoomMessages) {
            onClearRoomMessages();
          }
        }}
        title="Bersihkan Percakapan"
        message="Apakah Anda yakin ingin menghapus semua pesan dalam percakapan ini? Tindakan ini tidak dapat dibatalkan."
        type="warning"
        showCancel={true}
        confirmText="Ya, Bersihkan"
        cancelText="Batal"
      />
    </>
  );
}
