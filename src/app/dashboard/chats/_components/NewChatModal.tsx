"use client";

import React from "react";
import { X, Search, User as UserIcon, Loader2 } from "lucide-react";
import { User } from "@/types";

interface NewChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  contactSearchQuery: string;
  setContactSearchQuery: (query: string) => void;
  isLoadingUsers: boolean;
  filteredContacts: User[];
  onStartChat: (recipientId: number) => void;
  isCreating: boolean;
  renderRoleBadge: (roleType: string | null) => React.ReactNode;
}

export default function NewChatModal({
  isOpen,
  onClose,
  contactSearchQuery,
  setContactSearchQuery,
  isLoadingUsers,
  filteredContacts,
  onStartChat,
  isCreating,
  renderRoleBadge,
}: NewChatModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white rounded-lg border border-zinc-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 bg-zinc-50">
          <h2 className="text-base font-bold text-zinc-950">Mulai Obrolan Baru</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer">
            <X size={18} />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Cari kontak sekolah..."
              value={contactSearchQuery}
              onChange={(e) => setContactSearchQuery(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-2 text-sm text-zinc-950 outline-none focus:border-zinc-500 transition"
            />
            <Search className="absolute left-3 top-2.5 text-zinc-400" size={14} />
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 pr-1">
            {isLoadingUsers ? (
              <div className="flex py-12 justify-center items-center gap-2 text-zinc-400 text-sm">
                <Loader2 size={16} className="animate-spin" />
                <span>Memuat data kontak...</span>
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="text-center py-12 text-zinc-400 italic text-sm">
                Kontak tidak ditemukan atau tidak tersedia.
              </div>
            ) : (
              filteredContacts.map((contact) => (
                <div
                  key={contact.id}
                  onClick={() => !isCreating && onStartChat(contact.id)}
                  className={`flex items-center gap-3 py-2.5 px-2 hover:bg-zinc-50 rounded-md cursor-pointer transition ${
                    isCreating ? "opacity-50 pointer-events-none" : ""
                  }`}
                >
                  {contact.avatar ? (
                    <img
                      src={contact.avatar}
                      alt={contact.full_name}
                      className="h-9 w-9 rounded-full object-cover border border-zinc-100"
                    />
                  ) : (
                    <div className="h-9 w-9 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-600 flex items-center justify-center font-bold text-xs select-none">
                      <UserIcon size={14} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-zinc-900 block truncate text-sm">
                      {contact.full_name}
                    </span>
                    <span className="text-xs text-zinc-400 block truncate">
                      @{contact.username}
                    </span>
                  </div>
                  <div className="shrink-0">
                    {contact.roles && contact.roles.length > 0 && renderRoleBadge(contact.roles[0].name)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
