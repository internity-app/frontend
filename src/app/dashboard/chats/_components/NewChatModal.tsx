"use client";

import React from "react";
import { User as UserIcon, Loader2 } from "lucide-react";
import { User } from "@/types";
import Modal from "@/components/ui/Modal";
import SearchInput from "@/components/ui/SearchInput";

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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Mulai Obrolan Baru"
      size="md"
    >
      <div className="space-y-4">
        <SearchInput
          placeholder="Ketik min. 2 huruf untuk mencari kontak..."
          value={contactSearchQuery}
          onChange={setContactSearchQuery}
        />

        <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 pr-1">
          {isLoadingUsers ? (
            <div className="flex py-12 justify-center items-center gap-2 text-zinc-400 text-sm">
              <Loader2 size={16} className="animate-spin" />
              <span>Memuat data kontak...</span>
            </div>
          ) : !contactSearchQuery || contactSearchQuery.trim().length < 2 ? (
            <div className="text-center py-12 text-zinc-400 text-sm">
              Ketik nama kontak minimal 2 huruf untuk memulai pencarian.
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="text-center py-12 text-zinc-400 italic text-sm">
              Kontak tidak ditemukan untuk &quot;{contactSearchQuery}&quot;.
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
                  {contact.roles && contact.roles.length > 0 && renderRoleBadge(typeof contact.roles[0] === "string" ? contact.roles[0] : contact.roles[0].name)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
