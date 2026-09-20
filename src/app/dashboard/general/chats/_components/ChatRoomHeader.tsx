"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  Users,
  Trash2,
  MoreVertical,
  Pin,
  BellOff,
  Bell,
  CheckCheck,
  Settings,
} from "lucide-react";
import { ChatRoom, User } from "@/types";
import { getRecipientInfo, renderRoleBadge } from "@/lib/chatUtils";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";

interface ChatRoomHeaderProps {
  room: ChatRoom;
  currentUser: User | null;
  isWsActive?: boolean;
  typingUserNames: string[];
  isOnline?: boolean;
  onBack: () => void;
  onClearRoomMessages?: () => void;
  isClearingMessages?: boolean;
  canDeleteMessage: boolean;
  onTogglePin?: () => void;
  onToggleMute?: () => void;
  onMarkAsRead?: () => void;
  onOpenGroupInfo?: () => void;
}

export default function ChatRoomHeader({
  room,
  currentUser,
  typingUserNames,
  isOnline = false,
  onBack,
  onClearRoomMessages,
  isClearingMessages = false,
  canDeleteMessage,
  onTogglePin,
  onToggleMute,
  onMarkAsRead,
  onOpenGroupInfo,
}: ChatRoomHeaderProps) {
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isGroup = room.type === "group";
  const recipient = getRecipientInfo(room, currentUser);
  const displayName = isGroup ? room.name || "Grup Chat" : recipient.full_name;
  const memberCount = room.members?.length || 0;
  const avatarUrl = isGroup ? room.avatar : (room.counterpart?.avatar || recipient.avatar);

  const initials = displayName
    ?.split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "C";

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  return (
    <>
      <div className="h-16 px-4 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 shadow-xs">
        {/* Left Side: Back Button + Info */}
        <div className="flex items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            className="md:hidden text-navy-internity hover:bg-slate-50 shrink-0"
            title="Kembali ke daftar pesan"
          >
            <ArrowLeft size={18} />
          </Button>

          {/* Avatar */}
          <div className="relative shrink-0">
            <div
              className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center font-bold text-xs overflow-hidden ${
                isGroup ? "bg-amber-500/15 text-amber-500" : "bg-teal-internity/15 text-teal-internity"
              }`}
            >
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={displayName}
                  width={40}
                  height={40}
                  className="w-full h-full object-cover"
                  unoptimized
                />
              ) : isGroup ? (
                <Users size={18} />
              ) : (
                initials
              )}
            </div>

            {!isGroup && isOnline && (
              <span
                className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
                title="Online"
              />
            )}
          </div>

          {/* Text details */}
          <div className="min-w-0 flex flex-col justify-center">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold text-navy-internity truncate max-w-[180px] sm:max-w-xs md:max-w-md leading-tight">
                {displayName}
              </h3>
              {room.is_pinned && (
                <Pin size={12} className="text-teal-internity shrink-0" fill="currentColor" />
              )}
              {room.is_muted && (
                <BellOff size={12} className="text-slate-500 shrink-0" />
              )}
            </div>

            {/* Subtitle / Role / Status */}
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 leading-tight mt-0.5">
              {typingUserNames.length > 0 ? (
                <span className="text-teal-internity font-medium flex items-center gap-1 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-internity" />
                  {typingUserNames.join(", ")} sedang mengetik...
                </span>
              ) : isGroup ? (
                <div className="flex items-center gap-1.5">
                  {renderRoleBadge("Grup")}
                  <span>• {memberCount} anggota</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  {renderRoleBadge(recipient.role_type)}
                  {isOnline ? (
                    <span className="text-emerald-500 font-medium flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                      Online
                    </span>
                  ) : (
                    <span>Offline</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Actions */}
        <div className="flex items-center gap-1 relative" ref={dropdownRef}>
          {isGroup && onOpenGroupInfo && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onOpenGroupInfo}
              className="text-slate-500 hover:text-navy-internity hover:bg-slate-50"
              title="Pengaturan & Anggota Grup"
            >
              <Settings size={16} />
            </Button>
          )}

          {/* Dropdown Options Button */}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            className="text-slate-500 hover:text-navy-internity hover:bg-slate-50"
            title="Opsi Percakapan"
          >
            <MoreVertical size={16} />
          </Button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 top-11 z-30 w-48 rounded-lg border border-slate-200 bg-white py-1 shadow-md animate-in fade-in zoom-in-95 duration-100">
              {onTogglePin && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onTogglePin();
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-navy-internity hover:bg-slate-50 flex items-center gap-2"
                >
                  <Pin size={14} className={room.is_pinned ? "text-teal-internity" : "text-slate-500"} />
                  <span>{room.is_pinned ? "Lepas Pin Obrolan" : "Sematkan Obrolan"}</span>
                </button>
              )}

              {onToggleMute && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onToggleMute();
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-navy-internity hover:bg-slate-50 flex items-center gap-2"
                >
                  {room.is_muted ? (
                    <>
                      <Bell size={14} className="text-slate-500" />
                      <span>Bunyikan Notifikasi</span>
                    </>
                  ) : (
                    <>
                      <BellOff size={14} className="text-slate-500" />
                      <span>Bisukan Notifikasi</span>
                    </>
                  )}
                </button>
              )}

              {onMarkAsRead && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onMarkAsRead();
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-navy-internity hover:bg-slate-50 flex items-center gap-2"
                >
                  <CheckCheck size={14} className="text-slate-500" />
                  <span>Tandai Sudah Dibaca</span>
                </button>
              )}

              {isGroup && onOpenGroupInfo && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onOpenGroupInfo();
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-navy-internity hover:bg-slate-50 flex items-center gap-2 border-t border-slate-200/60"
                >
                  <Settings size={14} className="text-slate-500" />
                  <span>Kelola Grup</span>
                </button>
              )}

              {canDeleteMessage && onClearRoomMessages && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    setIsAlertOpen(true);
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-600/10 flex items-center gap-2 border-t border-slate-200/60"
                  disabled={isClearingMessages}
                >
                  <Trash2 size={14} />
                  <span>Bersihkan Percakapan</span>
                </button>
              )}
            </div>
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

