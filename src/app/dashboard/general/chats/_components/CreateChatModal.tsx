"use client";

import React, { useState } from "react";
import { Users, User as UserIcon, CheckSquare, Square, Loader2 } from "lucide-react";
import { User } from "@/types";
import { useChatContactsQuery } from "@/hooks/queries/global/chatQueries";
import {
  useCreatePrivateRoomMutation,
  useCreateGroupRoomMutation,
} from "@/hooks/mutations/global/chatMutations";
import { useDebounce } from "@/hooks/useDebounce";
import { renderRoleBadge } from "@/lib/chatUtils";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createChatGroupSchema, CreateChatGroupInput } from "@/schemas";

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
  const [activeTab, setActiveTab] = useState<"private" | "group">("private");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<CreateChatGroupInput>({
    resolver: zodResolver(createChatGroupSchema),
    defaultValues: {
      name: "",
      member_ids: [],
    },
  });

  const watchedMemberIds = useWatch({ control, name: "member_ids" }) || [];

  const getContactRole = (contact: User) => {
    if (!contact.roles || contact.roles.length === 0) return "User";
    const firstRole = contact.roles[0];
    return typeof firstRole === "string" ? firstRole : firstRole.name;
  };

  const handleClose = () => {
    setSearch("");
    reset();
    setActiveTab("private");
    onClose();
  };

  // Queries & Mutations
  const { data: contacts = [], isLoading: isLoadingContacts } = useChatContactsQuery(
    debouncedSearch.trim(),
    isOpen
  );

  const createPrivateMutation = useCreatePrivateRoomMutation((room) => {
    onChatCreated(room.id);
    handleClose();
  });

  const createGroupMutation = useCreateGroupRoomMutation((room) => {
    onChatCreated(room.id);
    handleClose();
  });

  const handleToggleMember = (id: number) => {
    const current = watchedMemberIds;
    const next = current.includes(id) ? current.filter((mId) => mId !== id) : [...current, id];
    setValue("member_ids", next, { shouldValidate: true });
  };

  const handleCreatePrivate = (contact: User) => {
    if (createPrivateMutation.isPending) return;
    createPrivateMutation.mutate({ recipient_id: contact.id });
  };

  const onSubmitGroup = (data: CreateChatGroupInput) => {
    if (createGroupMutation.isPending) return;
    createGroupMutation.mutate(data);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Mulai Percakapan Baru"
      size="md"
    >
      <div className="space-y-4">
        {/* Tab Switching */}
        <div className="flex rounded-lg bg-slate-50 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab("private")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "private"
                ? "bg-white text-teal-internity shadow-xs"
                : "text-slate-500 hover:text-navy-internity"
            }`}
          >
            <UserIcon size={14} />
            <span>Pesan Pribadi</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("group")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "group"
                ? "bg-white text-teal-internity shadow-xs"
                : "text-slate-500 hover:text-navy-internity"
            }`}
          >
            <Users size={14} />
            <span>Buat Grup</span>
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "private" ? (
          <div className="space-y-3">
            {/* Search */}
            <div>
              <Input
                value={search}
                maxLength={100}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama kontak atau email..."
              />
            </div>

            {/* Contacts list */}
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-200/60 border border-slate-200 rounded-lg">
              {isLoadingContacts ? (
                <div className="p-4 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 size={16} className="animate-spin text-teal-internity" />
                  <span>Memuat kontak...</span>
                </div>
              ) : contacts.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  <UserIcon size={24} className="mx-auto mb-2 text-slate-500/60" />
                  <p className="font-medium text-navy-internity">Tidak ada kontak ditemukan</p>
                  <p className="mt-0.5">Coba cari dengan nama atau kata kunci lain.</p>
                </div>
              ) : (
                contacts.map((contact) => (
                  <button
                    key={contact.id}
                    type="button"
                    disabled={createPrivateMutation.isPending}
                    onClick={() => handleCreatePrivate(contact)}
                    className="w-full text-left p-3 flex items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors disabled:opacity-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-teal-internity/15 text-teal-internity flex items-center justify-center font-bold text-xs shrink-0">
                        {contact.full_name
                          ?.split(" ")
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase() || "U"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-navy-internity truncate">
                          {contact.full_name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {contact.email}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0">
                      {renderRoleBadge(getContactRole(contact))}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit(onSubmitGroup)} className="space-y-3">
            {/* Group Name */}
            <div>
              <label className="block text-xs font-semibold text-navy-internity mb-1">
                Nama Grup <span className="text-red-600">*</span>
              </label>
              <Input
                {...register("name")}
                placeholder="Contoh: Tim PKL Batch 1"
                error={errors.name?.message}
              />
            </div>

            {/* Search contacts for group */}
            <div>
              <label className="block text-xs font-semibold text-navy-internity mb-1">
                Pilih Anggota ({watchedMemberIds.length} dipilih) <span className="text-red-600">*</span>
              </label>
              <Input
                value={search}
                maxLength={100}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari anggota untuk ditambahkan..."
              />
              {errors.member_ids?.message && (
                <p className="text-xs text-red-600 mt-1">{errors.member_ids.message}</p>
              )}
            </div>

            {/* Multi-select contacts */}
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-200/60 border border-slate-200 rounded-lg">
              {isLoadingContacts ? (
                <div className="p-4 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 size={16} className="animate-spin text-teal-internity" />
                  <span>Memuat kontak...</span>
                </div>
              ) : contacts.length === 0 ? (
                <div className="p-6 text-center text-slate-500 text-xs">
                  Tidak ada kontak yang dapat dipilih.
                </div>
              ) : (
                contacts.map((contact) => {
                  const isChecked = watchedMemberIds.includes(contact.id);
                  return (
                    <div
                      key={contact.id}
                      onClick={() => handleToggleMember(contact.id)}
                      className={`p-2.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-50/60 transition-colors ${
                        isChecked ? "bg-teal-internity/5" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="text-teal-internity shrink-0">
                          {isChecked ? (
                            <CheckSquare size={16} className="text-teal-internity" />
                          ) : (
                            <Square size={16} className="text-slate-500" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-navy-internity truncate">
                            {contact.full_name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {contact.email}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0">
                        {renderRoleBadge(getContactRole(contact))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClose}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="teal-internity"
                size="sm"
                isLoading={createGroupMutation.isPending}
                disabled={createGroupMutation.isPending}
              >
                Buat Grup
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
