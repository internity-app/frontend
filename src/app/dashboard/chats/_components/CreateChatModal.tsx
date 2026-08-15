/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { User as UserIcon, Loader2, Users, CheckSquare, Square, X } from "lucide-react";
import { User } from "@/types";
import { chatService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import Modal from "@/components/ui/Modal";
import SearchInput from "@/components/ui/SearchInput";
import Button from "@/components/ui/Button";
import { toast } from "@/lib/toast";
import { renderRoleBadge } from "./chatUtils";
import { useAuth } from "@/context/AuthContext";
import { useDebounce } from "@/hooks/useDebounce";

interface CreateChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChatCreated: (roomId: number) => void;
}

export default function CreateChatModal({
  isOpen,
  onClose,
  onChatCreated,
}: CreateChatModalProps) {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"private" | "group">("private");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  
  const [contacts, setContacts] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Group States
  const [groupName, setGroupName] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Mutations
  const createPrivateMutation = useMutation<{ data: { data?: { id: number }; id?: number } }, Error, number>({
    mutationFn: (recipientId) => chatService.createPrivateRoom({ recipient_id: recipientId }),
    onSuccess: (res) => {
      const room = res.data?.data || res.data;
      if (room && room.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
        onChatCreated(room.id);
        handleClose();
      }
    },
    onError: () => toast.error("Gagal memulai percakapan pribadi."),
  });

  const createGroupMutation = useMutation<{ data: { data?: { id: number }; id?: number } }, Error, { name: string; member_ids: number[] }>({
    mutationFn: (data) => chatService.createGroupRoom(data),
    onSuccess: (res) => {
      const room = res.data?.data || res.data;
      if (room && room.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.chats() });
        onChatCreated(room.id);
        handleClose();
      }
    },
    onError: () => toast.error("Gagal membuat obrolan grup."),
  });

  const handleClose = () => {
    setSearch("");
    setContacts([]);
    setSelectedIds(new Set());
    setGroupName("");
    setActiveTab("private");
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    if (debouncedSearch.trim().length < 2) {
      (async () => setContacts([]))();
      return;
    }

    const fetchContacts = async () => {
      try {
        setIsLoading(true);
        // Perbaikan param search: langsung mengirim { search: ... } karena di chatService sudah di-wrap { params }
        const res = await chatService.getContacts({ search: debouncedSearch.trim() });
        const allUsers = res.data?.data || res.data || [];
        
        // Logika filtering dihilangkan seutuhnya karena backend (ChatService->searchContacts) sudah menangani otorisasi & relasi (Student, Mentor, dll).
        setContacts(allUsers);
      } catch (err: unknown) {
        if ((err as { response?: { status?: number } })?.response?.status === 422) {
          toast.info("Pencarian kontak tidak valid.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchContacts();
  }, [debouncedSearch, isOpen, currentUser]);

  const handleStartGroup = () => {
    if (!groupName.trim()) {
      toast.error("Nama grup tidak boleh kosong.");
      return;
    }
    if (selectedIds.size < 1) {
      toast.error("Pilih minimal 1 anggota untuk grup.");
      return;
    }
    createGroupMutation.mutate({ name: groupName.trim(), member_ids: Array.from(selectedIds) });
  };

  const toggleSelection = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!isOpen) return null;

  const isSubmitting = createPrivateMutation.isPending || createGroupMutation.isPending;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Buat Obrolan Baru" size="lg">
      <div className="flex border-b border-border mb-4">
        <button
          onClick={() => setActiveTab("private")}
          className={`flex-1 py-3 text-sm font-bold border-b-2 transition-all ${activeTab === "private" ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-navy hover:bg-bg/50"}`}
        >
          <UserIcon size={16} className="inline mr-2" />
          Chat Pribadi
        </button>
        <button
          onClick={() => setActiveTab("group")}
          className={`flex-1 py-3 text-sm font-bold border-b-2 transition-all ${activeTab === "group" ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-navy hover:bg-bg/50"}`}
        >
          <Users size={16} className="inline mr-2" />
          Grup Chat
        </button>
      </div>

      <div className="space-y-4">
        {activeTab === "group" && (
          <div>
            <label className="block text-sm font-bold text-navy mb-1.5">Nama Grup</label>
            <input
              type="text"
              placeholder="Masukkan nama grup..."
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-bold text-navy mb-1.5">
            {activeTab === "private" ? "Cari Kontak" : "Cari Anggota Grup"}
          </label>
          <SearchInput
            placeholder="Ketik min. 2 huruf..."
            value={search}
            onChange={setSearch}
          />
        </div>

        {activeTab === "group" && selectedIds.size > 0 && (
          <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
            {Array.from(selectedIds).map(id => {
              const u = contacts.find(c => c.id === id);
              return (
                <span key={id} className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary/10 text-primary text-xs font-bold rounded-full">
                  {u ? u.full_name : `User #${id}`}
                  <X size={14} className="cursor-pointer hover:text-red-500" onClick={() => toggleSelection(id)} />
                </span>
              );
            })}
          </div>
        )}

        <div className="max-h-75 overflow-y-auto border border-border rounded-lg bg-bg/20 custom-sidebar-scroll">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : search.trim().length < 2 ? (
            <div className="text-center py-10 text-sm text-text-muted">
              Ketik nama minimal 2 huruf.
            </div>
          ) : contacts.length === 0 ? (
            <div className="text-center py-10 text-sm text-text-muted italic">
              Kontak tidak ditemukan.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  onClick={() => activeTab === "private" ? createPrivateMutation.mutate(contact.id) : toggleSelection(contact.id)}
                  className={`flex items-center gap-4 p-3 hover:bg-white cursor-pointer transition ${isSubmitting && activeTab === "private" ? "opacity-50 pointer-events-none" : ""}`}
                >
                  {activeTab === "group" && (
                    <div className="text-text-muted">
                      {selectedIds.has(contact.id) ? <CheckSquare size={20} className="text-primary" /> : <Square size={20} />}
                    </div>
                  )}

                  {contact.avatar ? (
                    <img src={contact.avatar} alt={contact.full_name} className="w-10 h-10 rounded-full object-cover shadow-sm" />
                  ) : (
                    <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center shadow-sm">
                      <UserIcon size={18} />
                    </div>
                  )}
                  
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-navy truncate text-sm">{contact.full_name}</h4>
                    <span className="text-xs text-text-muted truncate">@{contact.username}</span>
                  </div>
                  
                  <div className="shrink-0 flex">
                    {contact.roles && contact.roles.length > 0 && renderRoleBadge(contact.roles[0])}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {activeTab === "group" && (
          <div className="flex justify-end pt-2">
            <Button
              variant="solid"
              onClick={handleStartGroup}
              disabled={isSubmitting || selectedIds.size === 0 || !groupName.trim()}
              className="px-6 py-2 rounded-xl shadow-md bg-linear-to-r from-primary to-teal-500 text-white font-bold"
            >
              {createGroupMutation.isPending ? <Loader2 size={16} className="animate-spin inline mr-2" /> : <Users size={16} className="inline mr-2" />}
              Buat Grup
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
