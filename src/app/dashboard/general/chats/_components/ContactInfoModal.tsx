"use client";

import React, { useState } from "react";
import Image from "next/image";
import { User as UserIcon, Image as ImageIcon, Mail, FileText } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { ChatRoom, User, ChatMessage } from "@/types";
import { getRecipientInfo, renderRoleBadge } from "@/lib/chatUtils";
import { useGetRoomMediaQuery } from "@/hooks/queries/global/chatQueries";

interface ContactInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: ChatRoom;
  currentUser: User | null;
}

export default function ContactInfoModal({
  isOpen,
  onClose,
  room,
  currentUser,
}: ContactInfoModalProps) {
  const [activeTab, setActiveTab] = useState<"info" | "media">("info");

  // Only fetch media when media tab is active
  const { data: mediaMessages = [], isLoading: isLoadingMedia } = useGetRoomMediaQuery(
    room.id,
    50,
    isOpen && activeTab === "media"
  );

  const recipient = getRecipientInfo(room, currentUser);

  // Helper to render media preview
  const renderMediaItem = (msg: ChatMessage) => {
    if (!msg.attachment) return null;

    const isImage = msg.attachment.file_name.match(/\.(jpeg|jpg|gif|png|webp)$/i);

    return (
      <div
        key={msg.id}
        className="relative aspect-square rounded-md overflow-hidden bg-slate-100 border border-slate-200"
      >
        {isImage ? (
          <Image
            src={msg.attachment.file_path}
            alt={msg.attachment.file_name}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover cursor-pointer hover:opacity-90 transition-opacity"
            onClick={() => window.open(msg.attachment!.file_path, "_blank")}
            unoptimized
          />
        ) : (
          <div
            className="flex flex-col items-center justify-center h-full p-2 text-center cursor-pointer hover:bg-slate-200 transition-colors"
            onClick={() => window.open(msg.attachment!.file_path, "_blank")}
          >
            <FileText className="text-slate-400 mb-1" size={24} />
            <span className="text-xs text-slate-500 truncate w-full px-1">
              {msg.attachment.file_name}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Info Kontak" size="md">
      <div className="p-0 flex flex-col h-full max-h-[85vh]">
        {/* Header - Contact Info */}
        <div className="p-6 bg-slate-50 flex flex-col items-center justify-center border-b border-slate-200 shrink-0">
          <div className="w-24 h-24 rounded-full bg-teal-internity flex items-center justify-center text-white text-3xl font-semibold overflow-hidden mb-4 shadow-md border-4 border-white">
            {recipient.avatar ? (
              <Image
                src={recipient.avatar}
                alt={recipient.full_name}
                width={96}
                height={96}
                className="object-cover w-full h-full"
                unoptimized
              />
            ) : (
              <span>{recipient.full_name?.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <h2 className="text-lg font-bold text-navy-internity mb-1 text-center">
            {recipient.full_name}
          </h2>
          {recipient.username && (
            <div className="flex items-center gap-1.5 text-sm text-slate-500">
              <Mail size={14} />
              <span>{recipient.username}</span>
            </div>
          )}
          <div className="mt-3">
            {renderRoleBadge(recipient.role_type || "User")}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 px-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("info")}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "info"
                ? "border-teal-internity text-teal-internity"
                : "border-transparent text-slate-500 hover:text-navy-internity"
            }`}
          >
            Profil
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("media")}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "media"
                ? "border-teal-internity text-teal-internity"
                : "border-transparent text-slate-500 hover:text-navy-internity"
            }`}
          >
            Media & Dokumen
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
          {activeTab === "info" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Nama Lengkap
                </label>
                <div className="flex items-center gap-2 text-navy-internity bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <UserIcon size={16} className="text-slate-400" />
                  <span className="text-sm font-medium">{recipient.full_name}</span>
                </div>
              </div>
              {recipient.username && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Username
                  </label>
                  <div className="flex items-center gap-2 text-navy-internity bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <Mail size={16} className="text-slate-400" />
                    <span className="text-sm">{recipient.username}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "media" && (
            <div className="space-y-3">
              {isLoadingMedia ? (
                <div className="flex justify-center p-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-teal-internity border-t-transparent"></div>
                </div>
              ) : mediaMessages.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {mediaMessages.map(renderMediaItem)}
                </div>
              ) : (
                <div className="text-center py-12 text-sm text-slate-500">
                  <ImageIcon size={40} className="mx-auto text-slate-200 mb-3" />
                  <p>Belum ada media atau dokumen yang dikirim dalam obrolan ini.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
