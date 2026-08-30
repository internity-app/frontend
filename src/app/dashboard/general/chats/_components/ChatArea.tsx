"use client";

import React, { useState, useRef, useEffect } from "react";
import AlertModal from "@/components/ui/AlertModal";
import Modal from "@/components/ui/Modal";
import Image from "next/image";
import { Send, Paperclip, FileText, Download, X, MoreVertical, Edit2, Trash2, Loader2, MessageSquareOff, ChevronLeft, CheckSquare } from "lucide-react";
import { ChatRoom, ChatMessage, User } from "@/types";
import { useSendMessageMutation, useUpdateMessageMutation, useDeleteMessageMutation, useBatchDeleteMessagesMutation } from "@/hooks/mutations/useChatMutations";
import { getStorageUrl } from "@/lib/utils";
import Button from "@/components/ui/Button";

import Checkbox from "@/components/ui/Checkbox";
import { formatMessageDate, formatMessageTime, getRecipientInfo, renderRoleBadge } from "./chatUtils";
import { APP_CONFIG } from "@/config/appConfig";
import { useAlertModal } from "@/hooks/useAlertModal";
import { useChatStore } from "@/stores/useChatStore";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sendChatMessageSchema, SendChatMessageFormValues } from "@/schemas";

interface ChatAreaProps {
  activeRoom: ChatRoom | null;
  activeRoomId: number | null;
  messages: ChatMessage[];
  isLoadingMessages: boolean;
  isReadOnly: boolean;
  currentUser: User | null;
  isWsActive?: boolean;
}

export default function ChatArea({
  activeRoom,
  activeRoomId,
  messages,
  isLoadingMessages,
  isReadOnly,
  currentUser,
  isWsActive = false,
}: ChatAreaProps) {
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<number | null>(null);
  const previousRoomIdRef = useRef<number | null>(null);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);

  const handleDownload = async (fileUrl: string, fileName: string) => {
    try {
      const response = await fetch(fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      window.open(fileUrl, "_blank");
    }
  };
  
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const setActiveRoomId = useChatStore((state) => state.setActiveRoomId);
  const onBack = () => setActiveRoomId(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<SendChatMessageFormValues>({
    resolver: zodResolver(sendChatMessageSchema),
    defaultValues: {
      message: "",
      attachments: [],
    },
  });

  const messageText = useWatch({ control, name: "message" }) || "";
  const selectedFiles = useWatch({ control, name: "attachments" }) || [];

  useEffect(() => {
    if (activeRoomId !== previousRoomIdRef.current) {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "instant" });
      }
      previousRoomIdRef.current = activeRoomId;
    }
  }, [messages, activeRoomId, messagesEndRef]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.chat-menu-container')) {
        setActiveMenuId(null);
      }
    };

    if (activeMenuId !== null) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [activeMenuId]);

  const batchDeleteMutation = useBatchDeleteMessagesMutation(activeRoomId, () => {
    setIsSelectionMode(false);
    setSelectedIds(new Set());
    setActiveMenuId(null);
  });

  const sendMessageMutation = useSendMessageMutation(activeRoomId);

  const updateMessageMutation = useUpdateMessageMutation(activeRoomId, () => {
    setEditingMessage(null);
  });

  const deleteMessageMutation = useDeleteMessageMutation(activeRoomId, () => {
    setActiveMenuId(null);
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
          return false;
        }
        return true;
      });
      
      const combined = [...selectedFiles, ...validFiles];
      if (combined.length > 5) {
        setValue("attachments", combined.slice(0, 5), { shouldValidate: true });
      } else {
        setValue("attachments", combined, { shouldValidate: true });
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (indexToRemove: number) => {
    setValue("attachments", selectedFiles.filter((_, idx) => idx !== indexToRemove), { shouldValidate: true });
  };

  const onSubmit = (data: SendChatMessageFormValues) => {
    const text = data.message || "";
    const files = data.attachments || [];

    if (!text.trim() && files.length === 0) return;

    if (editingMessage) {
      updateMessageMutation.mutate({ id: editingMessage.id, message: text.trim() });
    } else {
      const formData = new FormData();
      if (text.trim()) formData.append("message", text.trim());
      files.forEach(file => {
        formData.append("attachments[]", file);
      });
      
      sendMessageMutation.mutate(formData, {
        onSuccess: () => {
          reset({ message: "", attachments: [] });
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      });
    }
  };

  const triggerSubmit = () => {
    handleSubmit(onSubmit)();
  };

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerSubmit();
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

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) return;
    showAlert({
      title: "Hapus Pesan Massal",
      message: `Apakah Anda yakin ingin menghapus ${selectedIds.size} pesan yang dipilih?`,
      variant: "danger",
      showCancel: true,
      confirmText: "Hapus",
      onConfirm: () => {
        batchDeleteMutation.mutate(Array.from(selectedIds));
      }
    });
  };

  const toggleSelection = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const isSending = sendMessageMutation.isPending || updateMessageMutation.isPending;

  return (
    <div className="flex-1 flex flex-col h-full bg-bg relative w-full">
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant === "danger" ? "error" : alertConfig.variant}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        onConfirm={alertConfig.onConfirm}
      />
      <div className="px-4 py-3 md:px-6 md:py-4 border-b border-border bg-white shadow-sm z-10 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3 md:gap-4">
          <Button variant="ghost" size="icon" onClick={onBack} className="md:hidden p-2 rounded-full hover:bg-bg text-navy transition">
            <ChevronLeft size={24} />
          </Button>
          <div className="min-w-0">
            <h3 className="font-bold text-navy text-base md:text-lg truncate">{recipient.full_name}</h3>
            <div className="flex items-center gap-2 mt-0.5">
              <div className="hidden sm:block">{renderRoleBadge(recipient.role_type)}</div>
              {isWsActive ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal bg-teal/10 px-2 py-0.5 rounded-full border border-teal/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal animate-pulse" /> Realtime
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-text-muted bg-bg px-2 py-0.5 rounded-full border border-border">
                  Polling 5s
                </span>
              )}
            </div>
          </div>
        </div>
        {isReadOnly && (
          <span className="text-xs md:text-xs font-bold text-danger border border-danger/20 bg-danger/5 px-2 py-1 md:px-2.5 rounded-full uppercase shadow-sm tracking-wide">
            Pantau
          </span>
        )}
      </div>

      {isSelectionMode && (
        <div className="bg-primary/5 border-b border-primary/20 px-4 py-2 flex items-center justify-between z-10 shadow-sm animate-in slide-in-from-top-2">
          <div className="flex items-center gap-3 text-sm font-medium text-navy">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setIsSelectionMode(false);
                setSelectedIds(new Set());
              }}
              className="p-1 rounded-sm hover:bg-black/5 text-text-muted transition-colors"
            >
              <X size={18} />
            </Button>
            <span>{selectedIds.size} pesan terpilih</span>
          </div>
          <Button
            variant="danger"
            onClick={handleBatchDelete}
            disabled={selectedIds.size === 0 || batchDeleteMutation.isPending}
            className="flex items-center gap-2 px-3 py-1.5 bg-danger text-white text-xs font-bold rounded-lg hover:bg-danger/90 disabled:opacity-50 transition"
          >
            {batchDeleteMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            Hapus Massal
          </Button>
        </div>
      )}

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
                    <span className="bg-white/80 backdrop-blur-sm border border-border shadow-sm px-4 py-1 rounded-full text-xs md:text-xs font-bold text-text-muted uppercase tracking-wider">
                      {dateLabel}
                    </span>
                  </div>
                )}
                <div className={`flex ${isMe ? "justify-end" : "justify-start"} group`}>
                  <div className={`relative max-w-[85%] md:max-w-[75%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    
                    {!isMe && (
                      <span className="text-xs md:text-xs font-bold text-text-muted mb-1 ml-1">
                        {msg.sender?.full_name}
                      </span>
                    )}

                    <div className="flex items-center gap-2">
                      {isSelectionMode && isMe && (
                        <div className="relative z-10 flex items-center h-full mr-2">
                          <Checkbox
                            checked={selectedIds.has(msg.id)}
                            onChange={() => toggleSelection(msg.id)}
                          />
                        </div>
                      )}

                      {isMe && !isReadOnly && !isSelectionMode && (
                        <div className="relative chat-menu-container">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setActiveMenuId(activeMenuId === msg.id ? null : msg.id)}
                            className={`p-1.5 rounded-full text-text-muted hover:bg-white hover:text-navy hover:shadow-sm transition opacity-0 group-hover:opacity-100 ${activeMenuId === msg.id ? "opacity-100 bg-white shadow-sm" : ""}`}
                          >
                            <MoreVertical size={16} />
                          </Button>
                          
                          {activeMenuId === msg.id && (
                            <div className="absolute right-0 bottom-full mb-1 bg-white border border-border rounded-lg shadow-lg py-1 w-32 z-50">
                              {!msg.attachment && (
                                <Button
                                  variant="ghost"
                                  onClick={() => {
                                    setEditingMessage(msg);
                                    setValue("message", msg.message || "");
                                    setActiveMenuId(null);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm text-navy hover:bg-bg flex items-center gap-2"
                                >
                                  <Edit2 size={14} /> Edit
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                onClick={() => {
                                  setIsSelectionMode(true);
                                  toggleSelection(msg.id);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3 py-2 text-sm text-navy hover:bg-bg flex items-center gap-2"
                              >
                                <CheckSquare size={14} /> Pilih
                              </Button>
                              <Button
                                variant="ghost"
                                onClick={() => handleDelete(msg.id)}
                                disabled={deleteMessageMutation.isPending}
                                className="w-full text-left px-3 py-2 text-sm text-danger hover:bg-danger/5 flex items-center gap-2 disabled:opacity-50"
                              >
                                {deleteMessageMutation.isPending && activeMenuId === msg.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Hapus
                              </Button>
                            </div>
                          )}
                        </div>
                      )}

                      <div
                        className={`px-3 py-2 md:px-4 md:py-2.5 rounded-2xl shadow-sm text-sm leading-relaxed ${
                          isMe
                            ? "bg-linear-to-br from-primary to-teal text-white rounded-tr-sm border border-transparent"
                            : "bg-white text-navy border border-border rounded-tl-sm"
                        }`}
                      >
                        {msg.message && <p className="whitespace-pre-wrap wrap-break-words">{msg.message}</p>}

                        {msg.attachment && (
                          <div className={`mt-2 flex flex-col gap-2 rounded-xl overflow-hidden`}>
                            {msg.attachment.file_path.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                              <Image 
                                src={getStorageUrl(msg.attachment.file_path)} 
                                alt={msg.attachment.file_name} 
                                width={300}
                                height={200}
                                unoptimized
                                className="max-w-full h-auto rounded-lg max-h-60 object-contain cursor-pointer shadow-sm hover:opacity-90 transition"
                                onClick={() => setPreviewImage({
                                  url: getStorageUrl(msg.attachment!.file_path),
                                  name: msg.attachment!.file_name
                                })}
                              />
                            ) : (
                              <div className={`flex items-center gap-2 md:gap-3 p-2 rounded-xl border ${isMe ? "bg-black/10 border-transparent" : "bg-bg border-border"}`}>
                                <div className={`p-1.5 md:p-2 rounded-lg ${isMe ? "bg-white/20 text-white" : "bg-white text-primary shadow-sm"}`}>
                                  <FileText size={18} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <span className="block text-xs font-bold truncate max-w-30 md:max-w-37.5">{msg.attachment.file_name}</span>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  type="button"
                                  onClick={() => handleDownload(getStorageUrl(msg.attachment!.file_path), msg.attachment!.file_name)}
                                  className={`p-1.5 rounded-full transition ${isMe ? "hover:bg-white/20 text-white" : "hover:bg-primary/10 text-primary"}`}
                                  title="Unduh Lampiran"
                                >
                                  <Download size={16} />
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <span className={`text-xs md:text-xs font-mono mt-1 flex items-center gap-1.5 ${isMe ? "mr-1 text-text-muted" : "ml-1 text-text-muted"}`}>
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

      {!isReadOnly && (
        <div className="p-3 md:p-4 bg-white border-t border-border shrink-0 z-10 shadow-[0_-4px_15px_-5px_rgba(0,0,0,0.05)]">
          {editingMessage && (
            <div className="mb-2 md:mb-3 px-3 py-2 bg-amber/10 border border-amber/20 rounded-lg flex items-center justify-between shadow-sm">
              <span className="text-xs md:text-xs font-bold text-amber flex items-center gap-2">
                <Edit2 size={14} /> Mengedit pesan...
              </span>
              <Button variant="ghost" size="icon" onClick={() => { setEditingMessage(null); setValue("message", ""); }} className="p-1 rounded-full text-amber hover:bg-amber/20">
                <X size={14} />
              </Button>
            </div>
          )}

          {selectedFiles.length > 0 && !editingMessage && (
            <div className="mb-2 md:mb-3 flex flex-wrap gap-2">
              {selectedFiles.map((f, idx) => (
                <div key={idx} className="px-3 py-1.5 bg-bg border border-border rounded-lg flex items-center justify-between gap-2 max-w-50 shadow-sm">
                  <span className="text-xs font-semibold text-navy truncate flex items-center gap-1.5">
                    <FileText size={14} className="text-primary shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </span>
                  <Button variant="ghost" size="icon" type="button" onClick={() => removeFile(idx)} className="p-0.5 rounded-full text-text-muted hover:bg-white hover:text-danger shadow-sm transition shrink-0">
                    <X size={12} />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={onFormSubmit} className="flex items-end gap-2 md:gap-3 relative">
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.gif,.txt" multiple />
            
            {!editingMessage && (
              <Button
                variant="ghost"
                size="icon"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 md:p-3 bg-bg hover:bg-border/50 text-navy rounded-full transition shadow-sm shrink-0"
                title="Lampirkan berkas"
              >
                <Paperclip size={18} className="md:w-5 md:h-5" />
              </Button>
            )}

            <div className="flex-1 bg-bg border border-border rounded-2xl overflow-hidden shadow-sm transition-all focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary">
              <textarea
                {...register("message")}
                maxLength={5000}
                placeholder={editingMessage ? "Ubah pesan Anda..." : "Ketik pesan..."}
                className="w-full max-h-32 min-h-10 md:min-h-11 p-2.5 md:p-3 bg-transparent text-sm resize-none focus:outline-none"
                rows={1}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    triggerSubmit();
                  }
                }}
              />
            </div>
            {errors.message && (
              <div className="absolute -top-10 left-12 right-16 z-50">
                <span className="inline-block text-xs md:text-xs font-bold text-white bg-danger/90 backdrop-blur-sm px-3 py-1.5 rounded-lg shadow-lg border border-danger">
                  {errors.message.message}
                </span>
              </div>
            )}

            <Button
              type="submit"
              disabled={isSending || (!messageText.trim() && selectedFiles.length === 0)}
              className="rounded-full w-10 h-10 md:w-12 md:h-12 flex items-center justify-center shadow-md bg-linear-to-r from-primary to-teal hover:from-primary hover:to-teal disabled:opacity-50 shrink-0 text-white"
            >
              {isSending ? <Loader2 size={18} className="animate-spin text-white" /> : <Send size={18} className="text-white ml-0.5 md:ml-1" />}
            </Button>
          </form>
        </div>
      )}
      {previewImage && (
        <Modal
          isOpen={!!previewImage}
          onClose={() => setPreviewImage(null)}
          title={previewImage.name}
          size="lg"
        >
          <div className="flex flex-col items-center justify-center p-2 space-y-4">
            <div className="relative w-full max-h-[70vh] flex items-center justify-center bg-black/5 rounded-lg overflow-hidden border border-border">
              <Image
                src={previewImage.url}
                alt={previewImage.name}
                width={800}
                height={600}
                unoptimized
                className="max-w-full max-h-[60vh] object-contain rounded-md"
              />
            </div>
            <div className="flex justify-end gap-3 w-full border-t border-border pt-4">
              <Button
                variant="outline"
                type="button"
                onClick={() => handleDownload(previewImage.url, previewImage.name)}
                className="flex items-center gap-1.5"
              >
                <Download size={16} /> Unduh Gambar
              </Button>
              <Button variant="ghost" type="button" onClick={() => setPreviewImage(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
