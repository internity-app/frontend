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
  Search,
  X,
} from "lucide-react";
import { ChatRoom, User } from "@/types";
import { getRecipientInfo } from "@/lib/chatUtils";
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
  onOpenInfo?: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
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
  onOpenInfo,
  searchQuery = "",
  onSearchChange,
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
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            className="md:hidden p-1.5 text-slate-500 hover:text-navy-internity hover:bg-slate-100 rounded-full shrink-0 transition-colors"
            title="Kembali"
          >
            <ArrowLeft size={20} />
          </button>

          <div
            className={`relative shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-semibold text-white overflow-hidden ${
              isGroup ? "bg-amber-500" : "bg-teal-internity"
            }`}
          >
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={displayName || "Avatar"}
                fill
                className="object-cover"
                unoptimized
              />
            ) : isGroup ? (
              <Users size={20} />
            ) : (
              <span className="text-sm">{initials}</span>
            )}
          </div>

          <div className="flex flex-col min-w-0">
            <h3 className="font-semibold text-navy-internity text-[15px] truncate leading-tight">
              {displayName}
            </h3>
            
            <div className="text-xs truncate h-4 mt-0.5">
              {typingUserNames.length > 0 ? (
                <span className="text-teal-internity font-medium animate-pulse">
                  {typingUserNames.join(", ")} sedang mengetik...
                </span>
              ) : isGroup ? (
                <span className="text-slate-500">
                  {memberCount} anggota
                </span>
              ) : isOnline ? (
                <span className="text-teal-internity font-medium">Online</span>
              ) : (
                <span className="text-slate-500">Offline</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 text-slate-500" ref={dropdownRef}>
          {onSearchChange && (
            <div className="relative hidden sm:flex items-center">
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari pesan..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-40 lg:w-56 h-8 pl-8 pr-7 py-1 text-xs bg-slate-100 border-transparent rounded-full focus:bg-white focus:border-teal-internity focus:ring-1 focus:ring-teal-internity transition-all outline-none text-navy-internity"
                />
                {searchQuery && (
                  <button
                    onClick={() => onSearchChange("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="p-2 rounded-full hover:bg-slate-100 hover:text-navy-internity transition-colors"
            title="Menu Utama"
          >
            <MoreVertical size={20} />
          </button>

          {isDropdownOpen && (
            <div className="absolute top-14 right-4 z-50 w-48 bg-white rounded-md shadow-lg border border-gray-100 py-1.5 text-sm">
              {onOpenInfo && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onOpenInfo();
                  }}
                  className="w-full px-4 py-2 text-left flex items-center gap-3 hover:bg-gray-50 text-gray-800"
                >
                  <Settings size={16} />
                  <span>{isGroup ? "Info Grup" : "Info Kontak"}</span>
                </button>
              )}

              {onTogglePin && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onTogglePin();
                  }}
                  className="w-full px-4 py-2 text-left flex items-center gap-3 hover:bg-gray-50 text-gray-800"
                >
                  <Pin size={16} className={room.is_pinned ? "text-gray-800 fill-gray-800" : ""} />
                  <span>{room.is_pinned ? "Lepas sematan" : "Sematkan"}</span>
                </button>
              )}

              {onToggleMute && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onToggleMute();
                  }}
                  className="w-full px-4 py-2 text-left flex items-center gap-3 hover:bg-gray-50 text-gray-800"
                >
                  {room.is_muted ? <Bell size={16} /> : <BellOff size={16} />}
                  <span>{room.is_muted ? "Bunyikan notifikasi" : "Bisukan notifikasi"}</span>
                </button>
              )}

              {onMarkAsRead && room.unread_count > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onMarkAsRead();
                  }}
                  className="w-full px-4 py-2 text-left flex items-center gap-3 hover:bg-gray-50 text-gray-800"
                >
                  <CheckCheck size={16} />
                  <span>Tandai dibaca</span>
                </button>
              )}

              {canDeleteMessage && onClearRoomMessages && (
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    setIsAlertOpen(true);
                  }}
                  className="w-full px-4 py-2 text-left flex items-center gap-3 hover:bg-gray-50 text-red-600"
                >
                  <Trash2 size={16} />
                  <span>Bersihkan chat</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <AlertModal
        isOpen={isAlertOpen}
        onClose={() => setIsAlertOpen(false)}
        onConfirm={() => {
          onClearRoomMessages?.();
          setIsAlertOpen(false);
        }}
        title="Bersihkan Semua Pesan"
        message="Apakah Anda yakin ingin menghapus SEMUA riwayat pesan di percakapan ini? Tindakan ini tidak dapat dibatalkan dan pesan akan terhapus untuk kedua belah pihak."
        confirmText="Ya, Bersihkan"
        cancelText="Batal"
        isLoading={isClearingMessages}
      />
    </>
  );
}
