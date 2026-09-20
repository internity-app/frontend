"use client";
import Image from "next/image";

import React, { useState, useRef, useEffect } from "react";
import { Send, Paperclip, X, FileText, Loader2 } from "lucide-react";
import { ChatMessage } from "@/types";
import { toast } from "@/lib/toast";
import Button from "@/components/ui/Button";

interface ChatMessageInputProps {
  onSendMessage: (formData: FormData) => Promise<void> | void;
  onUpdateMessage?: (id: number, message: string) => Promise<void> | void;
  editingMessage: ChatMessage | null;
  onCancelEdit: () => void;
  isSending: boolean;
  onTyping: () => void;
  disabled?: boolean;
}

interface SelectedAttachment {
  file: File;
  preview: string | null;
}

export default function ChatMessageInput({
  onSendMessage,
  onUpdateMessage,
  editingMessage,
  onCancelEdit,
  isSending,
  onTyping,
  disabled = false,
}: ChatMessageInputProps) {
  const [text, setText] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<SelectedAttachment[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastTypingCallRef = useRef<number>(0);

  const [prevEditingMessage, setPrevEditingMessage] = useState<ChatMessage | null>(null);

  if (editingMessage !== prevEditingMessage) {
    setPrevEditingMessage(editingMessage);
    if (editingMessage) {
      setText(editingMessage.message || "");
      setSelectedFiles([]);
    } else {
      setText("");
    }
  }

  // Focus textarea when editingMessage changes
  useEffect(() => {
    if (editingMessage) {
      textareaRef.current?.focus();
    }
  }, [editingMessage]);

  // Adjust textarea height
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  }, [text]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      selectedFiles.forEach((item) => {
        if (item.preview) URL.revokeObjectURL(item.preview);
      });
    };
  }, [selectedFiles]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);

    // Throttle typing event (once every 1.5 seconds)
    const now = Date.now();
    if (now - lastTypingCallRef.current > 1500) {
      lastTypingCallRef.current = now;
      onTyping();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = 5 - selectedFiles.length;
    if (remainingSlots <= 0) {
      toast.warning("Maksimal 5 berkas lampiran yang dapat diunggah sekaligus.", "Batas Berkas");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const validNewAttachments: SelectedAttachment[] = [];
    const oversizedFiles: string[] = [];

    for (const file of files) {
      if (validNewAttachments.length >= remainingSlots) {
        break;
      }

      // Max 10MB check
      if (file.size > 10 * 1024 * 1024) {
        oversizedFiles.push(file.name);
        continue;
      }

      let preview: string | null = null;
      if (file.type.startsWith("image/")) {
        preview = URL.createObjectURL(file);
      }

      validNewAttachments.push({ file, preview });
    }

    if (oversizedFiles.length > 0) {
      toast.warning(
        `Berkas berikut melebihi ukuran maksimal 10MB: ${oversizedFiles.join(", ")}`,
        "Ukuran Berkas"
      );
    }

    if (files.length > remainingSlots) {
      toast.info(
        `Hanya ${remainingSlots} berkas pertama yang ditambahkan (maksimal 5 berkas per pesan).`,
        "Info Lampiran"
      );
    }

    if (validNewAttachments.length > 0) {
      setSelectedFiles((prev) => [...prev, ...validNewAttachments]);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeFile = (indexToRemove: number) => {
    setSelectedFiles((prev) => {
      const target = prev[indexToRemove];
      if (target?.preview) {
        URL.revokeObjectURL(target.preview);
      }
      return prev.filter((_, index) => index !== indexToRemove);
    });
  };

  const clearAllFiles = () => {
    selectedFiles.forEach((item) => {
      if (item.preview) URL.revokeObjectURL(item.preview);
    });
    setSelectedFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isSending || disabled) return;

    const trimmedText = text.trim();
    if (!trimmedText && selectedFiles.length === 0) return;

    if (editingMessage) {
      if (onUpdateMessage && trimmedText) {
        await onUpdateMessage(editingMessage.id, trimmedText);
        setText("");
        onCancelEdit();
      }
      return;
    }

    const formData = new FormData();
    if (trimmedText) {
      formData.append("message", trimmedText);
    }

    if (selectedFiles.length > 0) {
      // Append all files as attachments[] array for multi-file support
      selectedFiles.forEach(({ file }) => {
        formData.append("attachments[]", file);
      });
      // Append first file as attachment_file for fallback compatibility
      formData.append("attachment_file", selectedFiles[0].file);
    }

    await onSendMessage(formData);
    setText("");
    clearAllFiles();
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="bg-white border-t border-slate-200 p-3 shrink-0">
      {/* Editing Message Banner */}
      {editingMessage && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 mb-2 bg-amber-500/10 border border-amber-500/20 rounded-sm text-xs text-navy-internity">
          <div className="truncate">
            <span className="font-semibold text-amber-500">Mengedit pesan: </span>
            <span className="truncate italic text-slate-500">
              {editingMessage.message}
            </span>
          </div>
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-slate-500 hover:text-navy-internity p-1 cursor-pointer"
            title="Batal edit"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Multiple Attachments Preview List */}
      {selectedFiles.length > 0 && (
        <div className="mb-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-500 px-0.5">
            <span className="font-medium">
              Lampiran ({selectedFiles.length}/5)
            </span>
            <button
              type="button"
              onClick={clearAllFiles}
              className="text-red-600 hover:underline cursor-pointer font-medium"
            >
              Hapus semua
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {selectedFiles.map((item, index) => (
              <div
                key={`${item.file.name}-${index}`}
                className="flex items-center gap-2 p-1.5 bg-slate-50 rounded-sm border border-slate-200 shrink-0 max-w-[210px]"
              >
                  {item.preview ? (
                    <Image width={36} height={36} unoptimized
                      src={item.preview}
                    alt={item.file.name}
                    className="w-9 h-9 object-cover rounded-xs shrink-0 border border-slate-200"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-xs bg-teal-internity/10 text-teal-internity flex items-center justify-center shrink-0">
                    <FileText size={18} />
                  </div>
                )}
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-medium text-navy-internity truncate leading-tight">
                    {item.file.name}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {(item.file.size / 1024).toFixed(0)} KB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="p-1 text-slate-500 hover:text-red-600 rounded-xs transition-colors shrink-0 cursor-pointer"
                  title="Hapus berkas ini"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input Row */}
      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        {/* Attachment Button */}
        {!editingMessage && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.txt"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || isSending || selectedFiles.length >= 5}
              className="text-slate-500 hover:text-navy-internity hover:bg-slate-50 mb-0.5 shrink-0 rounded-sm cursor-pointer"
              title={
                selectedFiles.length >= 5
                  ? "Batas maksimal 5 berkas tercapai"
                  : "Lampirkan berkas / foto (bisa hingga 5 berkas)"
              }
            >
              <Paperclip size={18} />
            </Button>
          </>
        )}

        {/* Text Input */}
        <div className="flex-1 bg-slate-50/50 rounded-sm border border-slate-200 focus-within:border-teal-internity focus-within:ring-1 focus-within:ring-teal-internity/20 transition-all p-1 flex items-center">
          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            disabled={disabled || isSending}
            placeholder={
              disabled
                ? "Mode hanya lihat (tidak dapat mengirim pesan)"
                : selectedFiles.length > 0
                ? "Tambahkan keterangan untuk berkas (opsional)..."
                : "Ketik pesan... (Tekan Enter untuk kirim, Shift+Enter untuk baris baru)"
            }
            className="w-full bg-transparent resize-none border-none outline-none text-xs text-navy-internity placeholder:text-slate-500 px-2 py-1 max-h-28 overflow-y-auto scrollbar-thin"
          />
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          variant="teal-internity"
          size="icon-sm"
          disabled={
            disabled ||
            isSending ||
            (!text.trim() && selectedFiles.length === 0)
          }
          className="mb-0.5 shrink-0 rounded-sm bg-teal-internity hover:bg-teal-hover-internity text-white cursor-pointer disabled:opacity-50"
          title="Kirim pesan"
        >
          {isSending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Send size={16} />
          )}
        </Button>
      </form>
    </div>
  );
}
