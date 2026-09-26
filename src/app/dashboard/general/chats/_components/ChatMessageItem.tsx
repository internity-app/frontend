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
        className={`group flex flex-col mb-2 ${
          isOwn ? "items-end" : "items-start"
        }`}
      >
        {isGroup && !isOwn && message.sender && (
          <div className="flex items-center gap-1.5 mb-0.5 ml-2 text-xs">
            <span className="font-semibold text-navy-internity">
              {message.sender.full_name}
            </span>
            {renderRoleBadge(message.sender.role_type)}
          </div>
        )}

        <div
          className={`flex items-end gap-1 max-w-[85%] sm:max-w-[75%] md:max-w-[65%] ${
            isOwn ? "flex-row" : "flex-row-reverse"
          }`}
        >
          {(canEdit || canDelete) && (
            <div className="relative opacity-0 group-hover:opacity-100 transition-opacity shrink-0 pb-1">
              <button
                type="button"
                onClick={() => setShowMenu((prev) => !prev)}
                className="p-1 rounded-full text-slate-400 hover:text-navy-internity hover:bg-slate-100 transition-colors"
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
                    className={`absolute z-30 bottom-full mb-1 py-1 w-28 bg-white rounded-md shadow-lg border border-slate-200 text-xs ${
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
                        className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-red-600 hover:bg-red-50 cursor-pointer"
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

          <div
            className={`relative px-3 py-2 text-[13px] break-words shadow-sm ${
              isOwn
                ? "bg-teal-internity text-white rounded-2xl rounded-tr-none"
                : "bg-white text-navy-internity rounded-2xl rounded-tl-none border border-slate-200"
            }`}
          >
            {message.attachment && attachmentUrl && (
              <div className="mb-1 mt-1">
                <FileViewer
                  fileUrl={attachmentUrl}
                  fileName={message.attachment.file_name}
                  fileSize={message.attachment.file_size}
                  variant="button"
                />
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-end sm:gap-3">
              {message.message && (
                <p className="whitespace-pre-wrap leading-relaxed pb-1 sm:pb-0">
                  {message.message}
                </p>
              )}

              <div
                className={`flex items-center justify-end gap-1 mt-auto pt-1 text-[10px] select-none shrink-0 ${
                  isOwn ? "text-white/80" : "text-slate-400"
                }`}
              >
                {message.is_edited && (
                  <span className="italic mr-0.5">(diedit)</span>
                )}
                <span>{formatMessageTime(message.created_at)}</span>
                {isOwn && (
                  <span title={message.read_at ? "Dibaca" : message.delivered_at ? "Terkirim" : "Terkirim ke Server"}>
                    {message.read_at || message.status === 'read' ? (
                      <CheckCheck size={14} className="text-white drop-shadow-sm" />
                    ) : message.delivered_at || message.status === 'delivered' ? (
                      <CheckCheck size={14} className="text-white/60" />
                    ) : (
                      <Check size={14} className="text-white/60" />
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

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
