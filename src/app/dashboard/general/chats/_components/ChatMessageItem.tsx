"use client";

import React, { useState } from "react";
import { Edit2, Trash2, MoreVertical, Check, CheckCheck, CheckSquare } from "lucide-react";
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
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onSelectToggle?: () => void;
  onLongPress?: () => void;
}

export default function ChatMessageItem({
  message,
  isOwn,
  isGroup,
  onEdit,
  onDelete,
  isSelectionMode,
  isSelected,
  onSelectToggle,
  onLongPress,
}: ChatMessageItemProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);

  const handleTouchStart = () => {
    if (!onLongPress) return;
    timerRef.current = setTimeout(() => {
      onLongPress();
    }, 600); // 600ms for long press
  };

  const handleTouchEnd = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleWrapperClick = (e: React.MouseEvent) => {
    if (isSelectionMode && onSelectToggle) {
      e.preventDefault();
      e.stopPropagation();
      onSelectToggle();
    }
  };

  if (message.message_type === "system") {
    return (
      <div className="flex justify-center my-4 w-full">
        <div className="px-4 py-1.5 bg-slate-200/80 text-xs font-medium text-slate-600 rounded-full text-center max-w-sm shadow-sm">
          {message.message}
        </div>
      </div>
    );
  }

  const attachmentUrl = message.attachment?.file_path
    ? getStorageUrl(message.attachment.file_path)
    : "";

  const isDeleted = message.is_deleted;
  const canEdit = isOwn && Boolean(onEdit) && Boolean(message.message) && !isDeleted;
  const canDelete = isOwn && Boolean(onDelete) && !isDeleted;

  return (
    <>
      <div
        className={`group flex items-end gap-2 mb-3 ${
          isOwn ? "justify-end" : "justify-start"
        }`}
        onClickCapture={handleWrapperClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleTouchStart}
        onMouseUp={handleTouchEnd}
        onMouseLeave={handleTouchEnd}
      >
        {isSelectionMode && !isOwn && (
          <div className="shrink-0 transition-opacity self-center mr-1">
            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? "border-teal-500 bg-teal-500 text-white shadow-sm" : "border-slate-300"}`}>
              {isSelected && <Check size={12} strokeWidth={3} />}
            </div>
          </div>
        )}

        <div className={`flex flex-col max-w-xs sm:max-w-md md:max-w-lg lg:max-w-xl ${isOwn ? "items-end" : "items-start"}`}>
          {isGroup && !isOwn && message.sender && (
            <div className="flex items-center gap-1.5 mb-1 ml-1 text-xs">
              <span className="font-semibold text-teal-700">
                {message.sender.full_name}
              </span>
              {renderRoleBadge(message.sender.role_type)}
            </div>
          )}

          <div className={`flex items-start gap-1 ${isOwn ? "flex-row" : "flex-row-reverse"}`}>
            
            {/* 3 Dots Menu */}
            {(canEdit || canDelete || Boolean(onLongPress)) && (
              <div className={`relative transition-opacity shrink-0 pt-1 ${isSelectionMode ? "opacity-0 pointer-events-none" : "opacity-0 group-hover:opacity-100"}`}>
                <button
                  type="button"
                  onClick={() => {
                    if (isSelectionMode) return;
                    setShowMenu((prev) => !prev);
                  }}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  title="Pilihan pesan"
                >
                  <MoreVertical size={16} />
                </button>

                {showMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setShowMenu(false)}
                    />
                    <div
                      className={`absolute z-30 top-8 py-1 w-32 bg-white rounded-md shadow-lg border border-slate-200 text-sm ${
                        isOwn ? "right-0" : "left-0"
                      }`}
                    >
                      {Boolean(onLongPress) && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowMenu(false);
                            onLongPress?.();
                          }}
                          className="w-full px-4 py-2 flex items-center gap-3 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <CheckSquare size={16} className="text-teal-600" />
                          <span>Pilih</span>
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowMenu(false);
                            onEdit?.(message);
                          }}
                          className="w-full px-4 py-2 flex items-center gap-3 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit2 size={16} className="text-amber-500" />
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
                          className="w-full px-4 py-2 flex items-center gap-3 text-left text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 size={16} />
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
              className={`relative px-4 py-2 text-sm break-words shadow-sm transition-colors ${
                isDeleted
                  ? "bg-slate-100 text-slate-500 rounded-2xl border border-slate-200 italic shadow-none"
                  : isOwn
                  ? "bg-teal-600 text-white rounded-2xl rounded-tr-sm"
                  : "bg-white text-slate-800 rounded-2xl rounded-tl-sm border border-slate-200"
              } ${isSelectionMode ? "pointer-events-none opacity-90" : ""}`}
            >
              {message.attachment && attachmentUrl && !isDeleted && (
                <div className="mb-2 mt-1">
                  <FileViewer
                    fileUrl={attachmentUrl}
                    fileName={message.attachment.file_name}
                    fileSize={message.attachment.file_size}
                    variant="button"
                  />
                </div>
              )}

              {message.message && (
                <div className="whitespace-pre-wrap leading-relaxed">
                  {message.message}
                </div>
              )}

              {/* Timestamp & Read Status inside the bubble, right-aligned at the bottom */}
              <div
                className={`flex items-center justify-end gap-1 mt-1 text-xs select-none shrink-0 float-right ml-4 ${
                  isOwn ? "text-teal-100" : "text-slate-400"
                }`}
              >
                {message.is_edited && (
                  <span className="italic mr-1 text-xs">(diedit)</span>
                )}
                <span className="text-xs">{formatMessageTime(message.created_at)}</span>
                {isOwn && !isDeleted && (
                  <span className="ml-0.5" title={message.read_at ? "Dibaca" : message.delivered_at ? "Terkirim" : "Terkirim ke Server"}>
                    {message.read_at || message.status === 'read' ? (
                      <CheckCheck size={14} className="text-blue-300 drop-shadow-sm" />
                    ) : message.delivered_at || message.status === 'delivered' ? (
                      <CheckCheck size={14} className="text-teal-200" />
                    ) : (
                      <Check size={14} className="text-teal-200" />
                    )}
                  </span>
                )}
              </div>
              <div className="clear-both"></div>
            </div>

          </div>
        </div>

        {isSelectionMode && isOwn && (
          <div className="shrink-0 transition-opacity self-center ml-1">
            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? "border-teal-500 bg-teal-500 text-white shadow-sm" : "border-slate-300"}`}>
              {isSelected && <Check size={12} strokeWidth={3} />}
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={!!previewImageUrl}
        onClose={() => setPreviewImageUrl(null)}
        title="Lampiran Gambar"
      >
        <div className="flex flex-col items-center justify-center p-4 min-h-75">
          {previewImageUrl ? (
            <div className="relative w-full max-w-2xl aspect-auto min-h-100">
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
