"use client";

import React, { useState } from "react";
import { Edit2, Trash2, FileText, Download, MoreVertical, Check, CheckCheck } from "lucide-react";
import { ChatMessage, User } from "@/types";
import { formatMessageTime, renderRoleBadge } from "@/lib/chatUtils";
import { getStorageUrl } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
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

  const isImageAttachment = (fileName: string) => {
    return /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName);
  };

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
          <span className="font-semibold text-navy">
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
              className="p-1 rounded-full text-muted hover:text-navy hover:bg-bg transition-colors"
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
                  className={`absolute z-30 bottom-full mb-1 py-1 w-28 bg-white rounded-sm shadow-lg border border-border text-xs ${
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
                      className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-navy hover:bg-bg cursor-pointer"
                    >
                      <Edit2 size={13} className="text-amber" />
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
                      className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-danger hover:bg-danger/10 cursor-pointer"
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
              ? "bg-teal text-white rounded-br-none"
              : "bg-white text-navy border border-border/80 rounded-bl-none"
          }`}
        >
          {/* Attachment Preview */}
          {message.attachment && (
            <div className="mb-2">
              {isImageAttachment(message.attachment.file_name) ? (
                <button
                  type="button"
                  onClick={() => setPreviewImageUrl(attachmentUrl)}
                  className="block overflow-hidden rounded-sm border border-white/20 relative max-w-xs hover:opacity-95 transition-opacity"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={attachmentUrl}
                    alt={message.attachment.file_name}
                    className="max-h-60 w-auto object-cover rounded-sm"
                  />
                </button>
              ) : (
                <a
                  href={attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={message.attachment.file_name}
                  className={`flex items-center gap-2 p-2.5 rounded-sm border transition-colors ${
                    isOwn
                      ? "bg-white/10 border-white/20 text-white hover:bg-white/20"
                      : "bg-bg border-border text-navy hover:bg-border/40"
                  }`}
                >
                  <FileText size={18} className="shrink-0" />
                  <span className="truncate max-w-[150px] font-medium">
                    {message.attachment.file_name}
                  </span>
                  <Download size={14} className="shrink-0 ml-auto" />
                </a>
              )}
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
              isOwn ? "text-white/80" : "text-muted"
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
            <span className="text-sm text-text-muted">Gagal memuat gambar</span>
          )}
        </div>
      </Modal>
    </>
  );
}
