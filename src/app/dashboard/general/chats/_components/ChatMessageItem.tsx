"use client";

import React, { useState } from "react";
import { Edit2, Trash2, MoreVertical, Check, CheckCheck } from "lucide-react";
import { ChatMessage, User } from "@/types";
import { formatMessageTime, renderRoleBadge } from "@/lib/chatUtils";
import { getStorageUrl } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import FileViewer from "@/components/ui/FileViewer";
import Image from "next/image";

interface ChatMessageItemProps {
  message: ChatMessage;
  isOwn: boolean;
  currentUser: User | null;
  isGroup: boolean;
  onEdit?: (message: ChatMessage) => void;
  onDelete?: (messageId: number) => void;
  canDeleteMessage: boolean;
}

export default function ChatMessageItem({
  message,
  isOwn,
  isGroup,
  onEdit,
  onDelete,
  canDeleteMessage,
}: ChatMessageItemProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const attachmentUrl = message.attachment?.file_path
    ? getStorageUrl(message.attachment.file_path)
    : "";

  const canEdit = isOwn && Boolean(onEdit) && Boolean(message.message);
  const canDelete = (isOwn || canDeleteMessage) && Boolean(onDelete);

  return (
    <>
      <div
      className={`group flex flex-col mb-3 ${
        isOwn ? "items-end" : "items-start"
      }`}
    >
      {/* Sender Header for Group Chats */}
      {isGroup && !isOwn && message.sender && (
        <div className="flex items-center gap-1.5 mb-1 ml-2 text-xs">
          <span className="font-semibold text-navy-internity">
            {message.sender.full_name}
          </span>
          {renderRoleBadge(message.sender.role_type)}
        </div>
      )}

      {/* Message Row: Bubble + Action Button */}
      <div
        className={`flex items-end gap-1 max-w-[85%] sm:max-w-[75%] md:max-w-[65%] ${
          isOwn ? "flex-row" : "flex-row-reverse"
        }`}
      >
        {/* Action Menu (Edit / Delete) */}
        {(canEdit || canDelete) && (
          <div className="relative opacity-0 group-hover:opacity-100 transition-opacity mb-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowMenu((prev) => !prev)}
              className="p-1 rounded-full text-slate-500 hover:text-navy-internity hover:bg-slate-50 transition-colors"
              title="Pilihan pesan"
            >
              <MoreVertical size={14} />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setShowMenu(false)}
                />
                <div
                  className={`absolute z-30 bottom-full mb-1 py-1 w-28 bg-white rounded-sm shadow-lg border border-slate-200 text-xs ${
                    isOwn ? "right-0" : "left-0"
                  }`}
                >
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onEdit?.(message);
                      }}
                      className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-navy-internity hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit2 size={13} className="text-amber-500" />
                      <span>Edit</span>
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onDelete?.(message.id);
                      }}
                      className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-red-600 hover:bg-red-600/10 cursor-pointer"
                    >
                      <Trash2 size={13} />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Bubble */}
        <div
          className={`relative px-4 py-2.5 rounded-sm text-xs break-words shadow-xs ${
            isOwn
              ? "bg-teal-internity text-white rounded-br-none"
              : "bg-white text-navy-internity border border-slate-200/80 rounded-bl-none"
          }`}
        >
          {/* Attachment Preview */}
          {message.attachment && attachmentUrl && (
            <div className="mb-2">
              <FileViewer
                fileUrl={attachmentUrl}
                fileName={message.attachment.file_name}
                fileSize={message.attachment.file_size}
                variant="button"
              />
            </div>
          )}

          {/* Text Message */}
          {message.message && (
            <p className="whitespace-pre-wrap leading-relaxed">
              {message.message}
            </p>
          )}

          {/* Timestamp + Read/Edited Status */}
          <div
            className={`flex items-center justify-end gap-1 mt-1 text-[10px] select-none ${
              isOwn ? "text-white/80" : "text-slate-500"
            }`}
          >
            {message.is_edited && (
              <span className="italic mr-0.5">(diedit)</span>
            )}
            <span>{formatMessageTime(message.created_at)}</span>
            {isOwn && (
              <span title={message.read_at ? "Dibaca" : "Terkirim"}>
                {message.read_at ? (
                  <CheckCheck size={12} className="text-white" />
                ) : (
                  <Check size={12} className="text-white/80" />
                )}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
      
      {/* Image Preview Modal */}
      <Modal
        isOpen={!!previewImageUrl}
        onClose={() => setPreviewImageUrl(null)}
        title="Lampiran Gambar"
      >
        <div className="flex flex-col items-center justify-center p-4 min-h-[300px]">
          {previewImageUrl ? (
            <div className="relative w-full max-w-2xl aspect-auto min-h-[400px]">
              <Image
                src={previewImageUrl}
                alt="Lampiran"
                fill
                className="object-contain rounded-lg"
              />
            </div>
          ) : (
            <span className="text-sm text-slate-500">Gagal memuat gambar</span>
          )}
        </div>
      </Modal>
    </>
  );
}
