"use client";

import React, { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Send, Paperclip, FileText, Download, X, MoreVertical, Edit2, Trash2, Loader2, MessageSquareOff, ChevronLeft } from "lucide-react";
import { ChatRoom, ChatMessage, User } from "@/types";
import { chatService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getStorageUrl } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { formatMessageDate, formatMessageTime, getRecipientInfo, renderRoleBadge } from "./chatUtils";
import { APP_CONFIG } from "@/config/appConfig";

interface ChatAreaProps {
  activeRoom: ChatRoom | null;
  activeRoomId: number | null;
  messages: ChatMessage[];
  isLoadingMessages: boolean;
  isReadOnly: boolean;
  currentUser: User | null;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  isWsActive: boolean;
  onBack: () => void;
  showAlert: (config: any) => void;
}

export default function ChatArea({
  activeRoom,
  activeRoomId,
  messages,
  isLoadingMessages,
  isReadOnly,
  currentUser,
  messagesEndRef,
  isWsActive,
  onBack,
  showAlert,
}: ChatAreaProps) {
  const queryClient = useQueryClient();
  const [messageText, setMessageText] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sendMessageMutation = useMutation<unknown, Error, FormData>({
    mutationFn: (data) => chatService.sendMessage(activeRoomId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId!) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
    },
    onError: () => {
      toast.error("Gagal mengirim pesan.");
    },
  });

  const updateMessageMutation = useMutation<unknown, Error, { id: number; message: string }>({
    mutationFn: (data) => chatService.updateMessage(data.id, { message: data.message }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId!) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      setEditingMessage(null);
    },
    onError: () => {
      toast.error("Gagal mengubah pesan.");
    },
  });

  const deleteMessageMutation = useMutation<unknown, Error, number>({
    mutationFn: (id) => chatService.deleteMessage(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages(activeRoomId!) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
      setActiveMenuId(null);
    },
    onError: () => {
      toast.error("Gagal menghapus pesan.");
    },
  });

  if (!activeRoom || !activeRoomId) {
    return (
      <div className="flex-1 h-full bg-bg/20 flex flex-col items-center justify-center p-8 text-center select-none md:flex">
        <div className="w-24 h-24 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-6 shadow-sm">
          <MessageSquareOff size={48} strokeWidth={1.5} />
        </div>
        <h3 className="font-bold text-navy text-xl mb-2">Portal Chat Internity</h3>
        <p className="text-sm text-text-muted max-w-md leading-relaxed">
          Pilih salah satu obrolan dari daftar di sebelah kiri untuk mulai membaca atau mengirim pesan.
        </p>
      </div>
    );
  }

  const recipient = getRecipientInfo(activeRoom, currentUser);
  let lastDateLabel = "";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const validFiles = files.filter(file => {
        if (file.size > APP_CONFIG.maxFileUploadSize) {
          toast.error(`File ${file.name} melebihi batas ukuran (${APP_CONFIG.maxFileUploadSize / 1024 / 1024} MB).`);
          return false;
        }
        return true;
      });
      
      setSelectedFiles(prev => {
        const combined = [...prev, ...validFiles];
        if (combined.length > 5) {
          toast.error("Maksimal 5 file dapat dilampirkan sekaligus.");
          return combined.slice(0, 5);
        }
        return combined;
      });
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (indexToRemove: number) => {
    setSelectedFiles(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() && selectedFiles.length === 0) return;

    if (editingMessage) {
      updateMessageMutation.mutate({ id: editingMessage.id, message: messageText.trim() });
    } else {
      const formData = new FormData();
      if (messageText.trim()) formData.append("message", messageText.trim());
      selectedFiles.forEach(file => {
        formData.append("attachments[]", file);
      });
      
      sendMessageMutation.mutate(formData, {
        onSuccess: () => {
          setMessageText("");
          setSelectedFiles([]);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    showAlert({
      title: "Hapus Pesan",
      message: "Apakah Anda yakin ingin menghapus pesan ini?",
      variant: "danger",
      showCancel: true,
      confirmText: "Hapus",
      onConfirm: () => {
        deleteMessageMutation.mutate(id);
      }
    });
  };

  const isSending = sendMessageMutation.isPending || updateMessageMutation.isPending;

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f8fafc] relative w-full">
      {/* Header */}
      <div className="px-4 py-3 md:px-6 md:py-4 border-b border-border bg-white shadow-sm z-10 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3 md:gap-4">
          <button onClick={onBack} className="md:hidden p-2 rounded-full hover:bg-bg text-navy transition">
            <ChevronLeft size={24} />
          </button>
          <div className="min-w-0">
            <h3 className="font-bold text-navy text-base md:text-lg truncate">{recipient.full_name}</h3>
            <div className="flex items-center gap-3 mt-0.5">
              <div className="hidden sm:block">{renderRoleBadge(recipient.role_type)}</div>
              {/* <span className="flex items-center gap-1.5 text-[10px] md:text-xs text-text-muted font-medium"> */}
                {/* <span className={`w-2 h-2 rounded-full ${isWsActive ? "bg-success" : "bg-warning"}`}></span> */}
                {/* {isWsActive ? "Online (Real-time)" : "Connecting..."} */}
              {/* </span> */}
            </div>
          </div>
        </div>
        {isReadOnly && (
          <span className="text-[10px] md:text-xs font-bold text-rose-600 border border-rose-200 bg-rose-50 px-2 py-1 md:px-2.5 rounded-full uppercase shadow-sm tracking-wide">
            Pantau
          </span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 custom-sidebar-scroll relative">
        {isLoadingMessages && messages.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-text-muted gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="text-sm font-medium">Memuat percakapan...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="bg-white/60 px-4 py-2 rounded-full text-xs font-medium text-text-muted shadow-sm border border-border">
              Belum ada riwayat pesan di ruangan ini.
            </span>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender?.id === currentUser?.id;
            const dateLabel = formatMessageDate(msg.created_at);
            const showDateHeader = dateLabel !== lastDateLabel;
            lastDateLabel = dateLabel;

            return (
              <div key={msg.id} className="space-y-4">
                {showDateHeader && (
                  <div className="flex justify-center sticky top-2 z-10">
                    <span className="bg-white/80 backdrop-blur-sm border border-border shadow-sm px-4 py-1 rounded-full text-[10px] md:text-[11px] font-bold text-text-muted uppercase tracking-wider">
                      {dateLabel}
                    </span>
                  </div>
                )}
                <div className={`flex ${isMe ? "justify-end" : "justify-start"} group`}>
                  <div className={`relative max-w-[85%] md:max-w-[75%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    
                    {!isMe && (
                      <span className="text-[10px] md:text-xs font-bold text-text-muted mb-1 ml-1">
                        {msg.sender?.full_name}
                      </span>
                    )}

                    <div className="flex items-center gap-2">
                      {isMe && !isReadOnly && (
                        <div className="relative">
                          <button
                            onClick={() => setActiveMenuId(activeMenuId === msg.id ? null : msg.id)}
                            className={`p-1.5 rounded-full text-text-muted hover:bg-white hover:text-navy hover:shadow-sm transition opacity-0 group-hover:opacity-100 ${activeMenuId === msg.id ? "opacity-100 bg-white shadow-sm" : ""}`}
                          >
                            <MoreVertical size={16} />
                          </button>
                          
                          {activeMenuId === msg.id && (
                            <div className="absolute right-0 top-full mt-1 bg-white border border-border rounded-lg shadow-lg py-1 w-32 z-20">
                              {!msg.attachment && (
                                <button
                                  onClick={() => {
                                    setEditingMessage(msg);
                                    setMessageText(msg.message || "");
                                    setActiveMenuId(null);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm text-navy hover:bg-bg flex items-center gap-2"
                                >
                                  <Edit2 size={14} /> Edit
                                </button>
                              )}
                              <button
                                onClick={() => handleDelete(msg.id)}
                                disabled={deleteMessageMutation.isPending}
                                className="w-full text-left px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2 disabled:opacity-50"
                              >
                                {deleteMessageMutation.isPending && activeMenuId === msg.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Hapus
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <div
                        className={`px-3 py-2 md:px-4 md:py-2.5 rounded-2xl shadow-sm text-sm leading-relaxed ${
                          isMe
                            ? "bg-linear-to-br from-primary to-teal-600 text-white rounded-tr-sm border border-transparent"
                            : "bg-white text-navy border border-border rounded-tl-sm"
                        }`}
                      >
                        {msg.message && <p className="whitespace-pre-wrap wrap-break-words">{msg.message}</p>}

                        {msg.attachment && (
                          <div className={`mt-2 flex flex-col gap-2 rounded-xl overflow-hidden`}>
                            {msg.attachment.file_path.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                              <img 
                                src={getStorageUrl(msg.attachment.file_path)} 
                                alt={msg.attachment.file_name} 
                                className="max-w-full h-auto rounded-lg max-h-60 object-contain cursor-pointer shadow-sm hover:opacity-90 transition"
                                onClick={() => window.open(getStorageUrl(msg.attachment!.file_path), "_blank")}
                              />
                            ) : (
                              <div className={`flex items-center gap-2 md:gap-3 p-2 rounded-xl border ${isMe ? "bg-black/10 border-transparent" : "bg-bg border-border"}`}>
                                <div className={`p-1.5 md:p-2 rounded-lg ${isMe ? "bg-white/20 text-white" : "bg-white text-primary shadow-sm"}`}>
                                  <FileText size={18} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <span className="block text-xs font-bold truncate max-w-30 md:max-w-37.5">{msg.attachment.file_name}</span>
                                </div>
                                <button
                                  onClick={() => window.open(getStorageUrl(msg.attachment!.file_path), "_blank")}
                                  className={`p-1.5 rounded-full transition ${isMe ? "hover:bg-white/20 text-white" : "hover:bg-primary/10 text-primary"}`}
                                  title="Unduh Lampiran"
                                >
                                  <Download size={16} />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <span className={`text-[9px] md:text-[10px] font-mono mt-1 flex items-center gap-1.5 ${isMe ? "mr-1 text-text-muted" : "ml-1 text-text-muted"}`}>
                      {formatMessageTime(msg.created_at)}
                      {msg.is_edited && <span className="italic opacity-75">(Diedit)</span>}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} className="h-4" />
      </div>

      {/* Input */}
      {!isReadOnly && (
        <div className="p-3 md:p-4 bg-white border-t border-border shrink-0 z-10 shadow-[0_-4px_15px_-5px_rgba(0,0,0,0.05)]">
          {editingMessage && (
            <div className="mb-2 md:mb-3 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between shadow-sm">
              <span className="text-[11px] md:text-xs font-bold text-amber-800 flex items-center gap-2">
                <Edit2 size={14} /> Mengedit pesan...
              </span>
              <button onClick={() => { setEditingMessage(null); setMessageText(""); }} className="p-1 rounded-full text-amber-600 hover:bg-amber-100">
                <X size={14} />
              </button>
            </div>
          )}

          {selectedFiles.length > 0 && !editingMessage && (
            <div className="mb-2 md:mb-3 flex flex-wrap gap-2">
              {selectedFiles.map((f, idx) => (
                <div key={idx} className="px-3 py-1.5 bg-bg border border-border rounded-lg flex items-center justify-between gap-2 max-w-[200px] shadow-sm">
                  <span className="text-xs font-semibold text-navy truncate flex items-center gap-1.5">
                    <FileText size={14} className="text-primary shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </span>
                  <button type="button" onClick={() => removeFile(idx)} className="p-0.5 rounded-full text-text-muted hover:bg-white hover:text-rose-500 shadow-sm transition shrink-0">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleSend} className="flex items-end gap-2 md:gap-3">
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.gif,.txt" multiple />
            
            {!editingMessage && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 md:p-3 bg-bg hover:bg-gray-200 text-navy rounded-full transition shadow-sm shrink-0"
                title="Lampirkan berkas"
              >
                <Paperclip size={18} className="md:w-5 md:h-5" />
              </button>
            )}

            <div className="flex-1 bg-bg border border-border rounded-2xl overflow-hidden shadow-sm transition-all focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary">
              <textarea
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                maxLength={5000}
                placeholder={editingMessage ? "Ubah pesan Anda..." : "Ketik pesan..."}
                className="w-full max-h-32 min-h-10 md:min-h-11 p-2.5 md:p-3 bg-transparent text-sm resize-none focus:outline-none"
                rows={1}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(e);
                  }
                }}
              />
            </div>

            <Button
              type="submit"
              disabled={isSending || (!messageText.trim() && selectedFiles.length === 0)}
              className="rounded-full w-10 h-10 md:w-12 md:h-12 flex items-center justify-center shadow-md bg-linear-to-r from-primary to-teal-500 hover:from-primary hover:to-teal-600 disabled:opacity-50 shrink-0"
            >
              {isSending ? <Loader2 size={18} className="animate-spin text-white" /> : <Send size={18} className="text-white ml-0.5 md:ml-1" />}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
