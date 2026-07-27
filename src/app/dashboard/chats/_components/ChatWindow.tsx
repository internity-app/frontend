"use client";

import React from "react";
import { Send, Paperclip, FileText, Download, X, Loader2 } from "lucide-react";
import { ChatRoom, ChatMessage, User } from "@/types";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";

interface ChatWindowProps {
  activeRoomId: number | null;
  setActiveRoomId: (id: number | null) => void;
  activeRoom: ChatRoom | null;
  activeRoomRecipient: { id?: number; full_name?: string; role_type?: string | null } | null;
  isWsActive: boolean;
  isLoadingMessages: boolean;
  chronologicalMessages: ChatMessage[];
  currentUser: User | null;
  formatMessageTime: (dateStr: string) => string;
  formatMessageDate: (dateStr: string) => string;
  getFileUrl: (filePath: string) => string;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  selectedFile: File | null;
  setSelectedFile: (file: File | null) => void;
  isReadOnly: boolean;
  handleSendMessage: (e: React.FormEvent) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  messageText: string;
  setMessageText: (text: string) => void;
  isSendingMessage: boolean;
  renderRoleBadge: (roleType: string | null) => React.ReactNode;
}

export default function ChatWindow({
  activeRoomId,
  setActiveRoomId,
  activeRoom,
  activeRoomRecipient,
  isWsActive,
  isLoadingMessages,
  chronologicalMessages,
  currentUser,
  formatMessageTime,
  formatMessageDate,
  getFileUrl,
  messagesEndRef,
  selectedFile,
  setSelectedFile,
  isReadOnly,
  handleSendMessage,
  fileInputRef,
  handleFileChange,
  messageText,
  setMessageText,
  isSendingMessage,
  renderRoleBadge,
}: ChatWindowProps) {
  if (!activeRoomId) {
    return (
      <div className="flex-1 border border-zinc-200 rounded-lg bg-zinc-50 flex flex-col items-center justify-center p-8 text-center text-zinc-400 select-none">
        <div className="p-4 rounded-full bg-zinc-100 border border-zinc-200/50 mb-3 shadow-inner">
          <Send size={36} className="text-zinc-300" />
        </div>
        <h3 className="font-bold text-zinc-600 mb-1 text-base">Portal Konsultasi PKL</h3>
        <p className="text-xs text-zinc-500 max-w-xs leading-normal">
          Pilih salah satu ruang obrolan di sidebar kiri atau buat pesan baru untuk berkonsultasi mengenai teknis magang.
        </p>
      </div>
    );
  }

  // Group messages by date
  let lastDateLabel = "";

  return (
    <div className="flex-1 border border-zinc-200 rounded-lg bg-white shadow-sm flex flex-col h-full overflow-hidden">
      {/* Header Room */}
      <div className="px-5 py-4 border-b border-zinc-100 bg-zinc-50/50 flex items-center justify-between shadow-sm">
        <div className="min-w-0">
          <h3 className="font-bold text-zinc-950 text-base truncate max-w-md">
            {activeRoomRecipient?.full_name || "Obrolan"}
          </h3>
          <div className="flex items-center gap-2 mt-0.5">
            {activeRoomRecipient?.role_type && renderRoleBadge(activeRoomRecipient.role_type)}
            <Badge variant={isWsActive ? "success" : "warning"}>
              {isWsActive ? "Terhubung" : "Terputus"}
            </Badge>
          </div>
        </div>
        {isReadOnly && (
          <span className="text-xs font-bold text-rose-600 border border-rose-200 bg-rose-50 px-2 py-0.5 rounded uppercase">
            Mode Pantau (Read-Only)
          </span>
        )}
      </div>

      {/* Message Area */}
      <div className="flex-1 overflow-y-auto p-4 bg-zinc-50 space-y-4">
        {isLoadingMessages && chronologicalMessages.length === 0 ? (
          <div className="flex py-24 justify-center items-center gap-2 text-zinc-400 text-xs">
            <Loader2 size={20} className="animate-spin text-zinc-500" />
            <span>Memuat pesan...</span>
          </div>
        ) : chronologicalMessages.length === 0 ? (
          <div className="text-center py-24 text-zinc-400 italic text-xs select-none">
            Belum ada pesan obrolan di ruangan ini. Mulai percakapan sekarang.
          </div>
        ) : (
          chronologicalMessages.map((msg: ChatMessage) => {
            const isMe = msg.sender?.id === currentUser?.id;
            const dateLabel = formatMessageDate(msg.created_at);
            const showDateHeader = dateLabel !== lastDateLabel;
            lastDateLabel = dateLabel;

            return (
              <div key={msg.id} className="space-y-3">
                {showDateHeader && (
                  <div className="flex justify-center my-3 select-none">
                    <span className="bg-zinc-200/70 border border-zinc-300/20 px-3 py-1 rounded-full text-[10px] font-bold text-zinc-500 uppercase tracking-wide">
                      {dateLabel}
                    </span>
                  </div>
                )}
                <div className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[70%] rounded-lg p-3 border shadow-sm ${
                      isMe
                        ? "bg-zinc-900 border-zinc-800 text-white rounded-tr-none"
                        : "bg-white border-zinc-200 text-zinc-900 rounded-tl-none"
                    }`}
                  >
                    {!isMe && (
                      <span className="block text-[10px] font-bold text-zinc-400 mb-1 select-none">
                        {msg.sender?.full_name}
                      </span>
                    )}

                    {/* Text Message */}
                    {msg.message && (
                      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
                        {msg.message}
                      </p>
                    )}

                    {/* Attachment Message */}
                    {msg.attachment && (
                      <div
                        className={`mt-2 flex items-center gap-2.5 p-2 rounded border border-transparent ${
                          isMe ? "bg-zinc-800/80" : "bg-zinc-50"
                        }`}
                      >
                        <FileText size={20} className="text-zinc-400 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <span
                            className="block text-xs font-bold truncate"
                            title={msg.attachment.file_name}
                          >
                            {msg.attachment.file_name}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => msg.attachment && window.open(getFileUrl(msg.attachment.file_path), "_blank")}
                          title="Unduh lampiran"
                        >
                          <Download size={14} />
                        </Button>
                      </div>
                    )}

                    <span className="block text-[9px] font-mono mt-1 text-right text-zinc-400 select-none">
                      {formatMessageTime(msg.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      {!isReadOnly && (
        <form onSubmit={handleSendMessage} className="p-3 border-t border-zinc-100 bg-white space-y-2.5">
          {/* File preview alert */}
          {selectedFile && (
            <div className="flex items-center justify-between bg-zinc-50 border border-zinc-200 px-3 py-1.5 rounded-md text-xs">
              <span className="font-semibold text-zinc-700 truncate max-w-sm flex items-center gap-1.5">
                <FileText size={14} className="text-zinc-500" />
                {selectedFile.name}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setSelectedFile(null)}
              >
                <X size={14} />
              </Button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.zip"
            />
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => fileInputRef.current?.click()}
              title="Lampirkan berkas (Maks 10MB)"
            >
              <Paperclip size={16} />
            </Button>

            <Input
              placeholder="Ketik pesan..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              disabled={isSendingMessage}
            />

            <Button
              type="submit"
              variant="solid"
              size="icon-sm"
              disabled={isSendingMessage || (!messageText.trim() && !selectedFile)}
              title="Kirim Pesan"
            >
              {isSendingMessage ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
