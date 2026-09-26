"use client";
import Image from "next/image";

import React, { useState, useRef, useEffect } from "react";
import { Send, Paperclip, X, FileText, Loader2 } from "lucide-react";
import { ChatMessage } from "@/types";
import { toast } from "@/lib/toast";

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

  useEffect(() => {
    if (editingMessage) {
      textareaRef.current?.focus();
    }
  }, [editingMessage]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  }, [text]);

  useEffect(() => {
    return () => {
      selectedFiles.forEach((item) => {
        if (item.preview) URL.revokeObjectURL(item.preview);
      });
    };
  }, [selectedFiles]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);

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
      selectedFiles.forEach(({ file }) => {
        formData.append("attachments[]", file);
      });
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
    <div className="bg-white border-t border-slate-200 px-4 py-3 shrink-0 flex flex-col gap-2">
      {editingMessage && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-50 border-l-4 border-amber-500 rounded-md shadow-sm text-xs text-navy-internity">
          <div className="truncate flex-1">
            <span className="font-semibold text-amber-500 block mb-0.5">Edit Pesan</span>
            <span className="truncate text-slate-500 block">
              {editingMessage.message}
            </span>
          </div>
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            title="Batal edit"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {selectedFiles.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-3 border border-slate-100">
          <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
            <span className="font-medium">
              Lampiran ({selectedFiles.length}/5)
            </span>
            <button
              type="button"
              onClick={clearAllFiles}
              className="text-red-500 hover:text-red-600 cursor-pointer font-medium"
            >
              Hapus semua
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {selectedFiles.map((item, index) => (
              <div
                key={`${item.file.name}-${index}`}
                className="flex flex-col gap-1 p-2 bg-slate-50 rounded-lg border border-slate-200 shrink-0 max-w-30 relative group"
              >
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="absolute -top-1.5 -right-1.5 bg-white border border-slate-200 text-slate-500 hover:text-red-500 rounded-full p-0.5 z-10 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Hapus lampiran"
                >
                  <X size={12} />
                </button>

                <div className="w-full aspect-square bg-white rounded-md flex items-center justify-center overflow-hidden border border-slate-100">
                  {item.preview ? (
                    <Image
                      src={item.preview}
                      alt={item.file.name}
                      width={100}
                      height={100}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FileText size={24} className="text-slate-400" />
                  )}
                </div>
                <span
                  className="text-[10px] text-slate-600 truncate text-center w-full"
                  title={item.file.name}
                >
                  {item.file.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-end gap-2 relative">
        {!editingMessage && (
          <>
            <input
              type="file"
              multiple
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileSelect}
              disabled={disabled || isSending}
            />
            <button
              type="button"
              disabled={disabled || isSending}
              onClick={() => fileInputRef.current?.click()}
              className="w-11 h-11 flex items-center justify-center text-slate-500 hover:text-navy-internity hover:bg-slate-100 rounded-full transition-colors disabled:opacity-50 shrink-0"
              title="Lampirkan berkas"
            >
              <Paperclip size={22} className="-rotate-45" />
            </button>
          </>
        )}

        <div className="flex-1 bg-slate-100 flex items-end rounded-2xl relative border border-transparent focus-within:border-teal-internity focus-within:bg-white focus-within:shadow-sm transition-all">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            disabled={disabled || isSending}
            placeholder={
              disabled
                ? "Anda tidak memiliki akses..."
                : editingMessage
                ? "Edit pesan Anda..."
                : "Ketik pesan..."
            }
            className="w-full bg-transparent border-none rounded-2xl focus:ring-0 resize-none px-4 py-3 text-[15px] leading-5.5 text-navy-internity disabled:text-slate-400 max-h-30 scrollbar-thin scrollbar-thumb-slate-300"
            rows={1}
          />
        </div>

        <button
          type="submit"
          disabled={(!text.trim() && selectedFiles.length === 0) || disabled || isSending}
          className="w-11 h-11 flex items-center justify-center bg-teal-internity text-white rounded-full hover:bg-teal-hover-internity transition-colors disabled:bg-slate-200 disabled:text-slate-400 shrink-0 shadow-sm"
          title="Kirim pesan"
        >
          {isSending ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <Send size={20} />
          )}
        </button>
      </form>
    </div>
  );
}
