"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Users, UserPlus, Shield, ShieldAlert, UserMinus, LogOut, Trash2, Edit2, Camera, Search, Check, RefreshCw, Image as ImageIcon, Save } from "lucide-react";
import { User, ChatMember } from "@/types";
import {
  useChatRoomDetailQuery,
  useChatContactsQuery,
  useGetRoomMediaQuery,
} from "@/hooks/queries/global/chatQueries";
import {
  useUpdateGroupMutation,
  useAddGroupMembersMutation,
  useKickMemberMutation,
  useLeaveGroupMutation,
  useSetMemberRoleMutation,
  useDisbandGroupMutation,
  useTransferGroupOwnershipMutation,
} from "@/hooks/mutations/global/chatMutations";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { renderRoleBadge } from "@/lib/chatUtils";

interface GroupManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: number | string | null;
  currentUser: User | null;
}

export default function GroupManagementModal({
  isOpen,
  onClose,
  roomId,
  currentUser,
}: GroupManagementModalProps) {
  const [activeTab, setActiveTab] = useState<"members" | "add" | "settings" | "media">("members");
  const { data: mediaMessages = [], isLoading: isLoadingMedia } = useGetRoomMediaQuery(roomId, 50, isOpen && activeTab === "media");
  const [groupName, setGroupName] = useState("");
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState<number[]>([]);
  const [memberSearchTerm, setMemberSearchTerm] = useState("");
  const [contactSearchTerm, setContactSearchTerm] = useState("");

  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [selectedNewCreatorId, setSelectedNewCreatorId] = useState<number | "">("");

  // Alert Modal state
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "info" | "warning" | "error" | "success";
    confirmText: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "warning",
    confirmText: "Konfirmasi",
    onConfirm: () => {},
  });

  // Queries
  const { data: roomDetail, isLoading } = useChatRoomDetailQuery(roomId, isOpen && Boolean(roomId));
  const { data: contacts = [], isLoading: isLoadingContacts } = useChatContactsQuery(
    contactSearchTerm,
    isOpen && activeTab === "add"
  );

  // Mutations
  const updateGroupMutation = useUpdateGroupMutation(roomId || 0, () => {
    setActiveTab("members");
  });
  const addMembersMutation = useAddGroupMembersMutation(roomId || 0, () => {
    setSelectedMemberIds([]);
    setActiveTab("members");
  });
  const kickMemberMutation = useKickMemberMutation(roomId || 0);
  const leaveGroupMutation = useLeaveGroupMutation(roomId || 0, () => {
    onClose();
  });
  const setRoleMutation = useSetMemberRoleMutation(roomId || 0);
  const disbandGroupMutation = useDisbandGroupMutation(roomId || 0, () => {
    onClose();
  });
  const transferOwnershipMutation = useTransferGroupOwnershipMutation(roomId || 0);

  const [prevRoomId, setPrevRoomId] = useState<number | string | null>(null);

  // Synchronize the draft when a different room is opened. The room ID guard
  // prevents this from running again while the user edits the form.
  if (roomDetail && roomDetail.id !== prevRoomId) {
    setPrevRoomId(roomDetail.id);
    setGroupName(roomDetail.name || "");
    setSelectedAvatarFile(null);
    setAvatarPreview(roomDetail.avatar || null);
  }

  useEffect(() => {
    return () => {
      if (avatarPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);
  // Safely get members array since backend might return an object when filtered
  const membersArray: ChatMember[] = roomDetail?.members 
    ? (Array.isArray(roomDetail.members) ? roomDetail.members : Object.values(roomDetail.members)) 
    : [];

  // Filter existing members
  const existingMemberIds = membersArray.map((m) => m.id);
  const availableContacts = contacts.filter((c) => !existingMemberIds.includes(c.id));

  const filteredMembers = membersArray.filter((m) => {
    if (!memberSearchTerm.trim()) return true;
    const term = memberSearchTerm.toLowerCase();
    return (
      m.full_name?.toLowerCase().includes(term) ||
      m.username?.toLowerCase().includes(term) ||
      m.role_type?.toLowerCase().includes(term)
    );
  });

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (avatarPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
      setSelectedAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;

    const formData = new FormData();
    formData.append("name", groupName.trim());
    if (selectedAvatarFile) {
      formData.append("avatar", selectedAvatarFile);
    }

    await updateGroupMutation.mutateAsync(formData);
  };

  const handleAddMembers = async () => {
    if (selectedMemberIds.length === 0) return;
    await addMembersMutation.mutateAsync(selectedMemberIds);
  };

  const handleToggleMemberSelection = (userId: number) => {
    setSelectedMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const permissions = roomDetail?.permissions || {
    can_add_members: false,
    can_kick_members: false,
    can_edit_group: false,
    can_disband: false,
    can_transfer_ownership: false,
    can_leave: true,
    can_change_roles: false,
  };

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="Informasi & Kelola Grup" size="lg">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500 gap-2">
            <RefreshCw size={24} className="animate-spin text-teal-internity" />
            <span className="text-xs font-medium">Memuat detail grup...</span>
          </div>
        ) : !roomDetail ? (
          <div className="text-center py-12 text-xs text-slate-500">
            Grup tidak ditemukan atau Anda tidak memiliki akses.
          </div>
        ) : (
          <div className="space-y-5">
            {/* Header blue-700 card */}
            <div className="flex items-center gap-4 p-4 rounded-lg bg-slate-50/50 border border-slate-200">
              <div className="w-14 h-14 rounded-full shrink-0 bg-amber-500/15 text-amber-500 flex items-center justify-center font-bold text-lg overflow-hidden relative">
                {avatarPreview ? (
                  <Image
                    src={avatarPreview}
                    alt={roomDetail.name || "Grup"}
                    width={56}
                    height={56}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                ) : (
                  <Users size={26} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-navy-internity truncate leading-tight">
                  {roomDetail.name || "Grup Percakapan"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {roomDetail.members_count || membersArray.length || 0} Anggota Dibuat oleh{" "}
                  <span className="font-semibold text-navy-internity">{roomDetail.creator_name || "Admin"}</span>
                </p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab("members")}
                className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === "members"
                    ? "border-teal-internity text-teal-internity"
                    : "border-transparent text-slate-500 hover:text-navy-internity"
                }`}
              >
                <Users size={14} />
                <span>Anggota ({membersArray.length})</span>
              </button>

              {permissions.can_add_members && (
                <button
                  type="button"
                  onClick={() => setActiveTab("add")}
                  className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                    activeTab === "add"
                      ? "border-teal-internity text-teal-internity"
                      : "border-transparent text-slate-500 hover:text-navy-internity"
                  }`}
                >
                  <UserPlus size={14} />
                  <span>Tambah Anggota</span>
                </button>
              )}

              {permissions.can_edit_group && (
                <button
                  type="button"
                  onClick={() => setActiveTab("settings")}
                  className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                    activeTab === "settings"
                      ? "border-teal-internity text-teal-internity"
                      : "border-transparent text-slate-500 hover:text-navy-internity"
                  }`}
                >
                  <Edit2 size={14} />
                  <span>Ubah Info Grup</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab("media")}
                className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === "media"
                    ? "border-teal-internity text-teal-internity"
                    : "border-transparent text-slate-500 hover:text-navy-internity"
                }`}
              >
                <ImageIcon size={14} />
                <span>Media</span>
              </button>
            </div>

            {/* TAB 4: MEDIA */}
            {activeTab === "media" && (
              <div className="space-y-3">
                {isLoadingMedia ? (
                  <div className="flex justify-center p-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-teal-internity border-t-transparent"></div>
                  </div>
                ) : mediaMessages.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2 max-h-[40vh] overflow-y-auto pr-1 custom-scrollbar">
                    {mediaMessages.map((msg) => (
                      <div key={msg.id} className="relative aspect-square rounded-md overflow-hidden bg-slate-100 border border-slate-200">
                        {msg.attachment?.file_name.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                          <Image src={msg.attachment.file_path} alt={msg.attachment.file_name} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover cursor-pointer hover:opacity-90" onClick={() => window.open(msg.attachment!.file_path, '_blank')} unoptimized />
                        ) : (
                          <div className="flex flex-col items-center justify-center h-full p-2 text-center cursor-pointer hover:bg-slate-200" onClick={() => window.open(msg.attachment!.file_path, '_blank')}>
                            <ImageIcon className="text-slate-400 mb-1" size={24} />
                            <span className="text-xs text-slate-500 truncate w-full">{msg.attachment?.file_name}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-sm text-slate-500">
                    <ImageIcon size={32} className="mx-auto text-slate-300 mb-2" />
                    Belum ada media yang dikirim
                  </div>
                )}
              </div>
            )}


            {/* TAB 1: DAFTAR ANGGOTA */}
            {activeTab === "members" && (
              <div className="space-y-3">
                {/* Search members */}
                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={memberSearchTerm}
                    onChange={(e) => setMemberSearchTerm(e.target.value)}
                    placeholder="Cari anggota grup..."
                    className="w-full bg-white rounded pl-8 pr-3 py-1.5 text-xs text-navy-internity placeholder:text-slate-500 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-internity/30 focus:border-teal-internity"
                  />
                </div>

                {/* Member list */}
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-200/60 scrollbar-thin border border-slate-200 rounded-lg bg-white">
                  {filteredMembers.map((member) => {
                    const isSelf = member.id === currentUser?.id;
                    const isCreator = member.id === roomDetail.created_by;

                    return (
                      <div
                        key={member.id}
                        className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50/40 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-teal-internity/10 text-teal-internity font-semibold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                            {member.avatar ? (
                              <Image
                                src={member.avatar}
                                alt={member.full_name}
                                width={36}
                                height={36}
                                className="w-full h-full object-cover"
                                unoptimized
                              />
                            ) : (
                              member.full_name?.charAt(0).toUpperCase() || "U"
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-navy-internity truncate">
                                {member.full_name}
                              </span>
                              {isSelf && (
                                <span className="text-xs text-slate-500 font-normal">(Anda)</span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 mt-0.5">
                              {renderRoleBadge(member.role_type)}
                              {isCreator && (
                                <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-amber-500/15 text-amber-500">
                                  Pembuat Grup
                                </span>
                              )}
                              {!isCreator && member.is_admin && (
                                <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-blue-700/15 text-blue-700 flex items-center gap-0.5">
                                  <Shield size={10} />
                                  Admin
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Actions per member */}
                        {!isSelf && (
                          <div className="flex items-center gap-1 shrink-0">
                            {permissions.can_transfer_ownership && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setAlertConfig({
                                    isOpen: true,
                                    title: "Transfer Kepemilikan Grup",
                                    message: `Apakah Anda yakin ingin memindahkan kepemilikan grup ini kepada ${member.full_name}? Anda akan kehilangan hak sebagai Pembuat Grup.`,
                                    type: "warning",
                                    confirmText: "Ya, Jadikan Pemilik",
                                    onConfirm: () =>
                                      transferOwnershipMutation.mutate({
                                        new_owner_id: member.id,
                                      }),
                                  });
                                }}
                                className="text-amber-500 hover:text-amber-600 hover:bg-amber-500/10 text-xs px-2 h-7"
                              >
                                Jadikan Pemilik
                              </Button>
                            )}

                            {permissions.can_change_roles && !isCreator && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => {
                                  setAlertConfig({
                                    isOpen: true,
                                    title: member.is_admin ? "Cabut Hak Admin" : "Jadikan Admin Grup",
                                    message: `Apakah Anda yakin ingin ${
                                      member.is_admin ? "mencabut peran admin dari" : "menjadikan"
                                    } ${member.full_name} sebagai admin grup ini?`,
                                    type: "warning",
                                    confirmText: "Ya, Ubah Peran",
                                    onConfirm: () =>
                                      setRoleMutation.mutate({
                                        memberId: member.id,
                                        isAdmin: !member.is_admin,
                                      }),
                                  });
                                }}
                                className="text-slate-500 hover:text-teal-internity hover:bg-teal-internity/10"
                                title={member.is_admin ? "Cabut Hak Admin" : "Jadikan Admin"}
                                disabled={setRoleMutation.isPending}
                              >
                                <ShieldAlert size={14} />
                              </Button>
                            )}

                            {permissions.can_kick_members && !isCreator && (
                              <Button
                                type="button"
                                variant="danger"
                                size="icon-sm"
                                onClick={() => {
                                  setAlertConfig({
                                    isOpen: true,
                                    title: "Keluarkan Anggota",
                                    message: `Apakah Anda yakin ingin mengeluarkan ${member.full_name} dari grup ini?`,
                                    type: "error",
                                    confirmText: "Keluarkan",
                                    onConfirm: () => kickMemberMutation.mutate(member.id),
                                  });
                                }}
                                title="Keluarkan dari Grup"
                                disabled={kickMemberMutation.isPending}
                              >
                                <UserMinus size={14} />
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: TAMBAH ANGGOTA */}
            {activeTab === "add" && permissions.can_add_members && (
              <div className="space-y-3">
                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={contactSearchTerm}
                    maxLength={100}
                    onChange={(e) => setContactSearchTerm(e.target.value)}
                    placeholder="Cari kontak untuk ditambahkan..."
                    className="w-full bg-white rounded pl-8 pr-3 py-1.5 text-xs text-navy-internity placeholder:text-slate-500 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-internity/30 focus:border-teal-internity"
                  />
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-200/60 scrollbar-thin border border-slate-200 rounded-lg bg-white">
                  {isLoadingContacts ? (
                    <div className="p-4 text-center text-xs text-slate-500">Memuat kontak...</div>
                  ) : availableContacts.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      Tidak ada kontak baru yang dapat ditambahkan.
                    </div>
                  ) : (
                    availableContacts.map((contact) => {
                      const isSelected = selectedMemberIds.includes(contact.id);
                      return (
                        <button
                          key={contact.id}
                          type="button"
                          onClick={() => handleToggleMemberSelection(contact.id)}
                          className={`w-full p-2.5 flex items-center justify-between text-left transition-colors ${
                            isSelected ? "bg-teal-internity/10" : "hover:bg-slate-50/40"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-teal-internity/10 text-teal-internity font-semibold text-xs flex items-center justify-center shrink-0">
                              {contact.full_name?.charAt(0).toUpperCase() || "U"}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-navy-internity truncate">
                                {contact.full_name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {contact.role_name ||
                                  (typeof contact.roles?.[0] === "object" && contact.roles[0] !== null
                                    ? contact.roles[0].name
                                    : typeof contact.roles?.[0] === "string"
                                    ? contact.roles[0]
                                    : contact.email)}
                              </p>
                            </div>
                          </div>

                          <div
                            className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? "bg-teal-internity border-teal-internity text-white"
                                : "border-slate-200 bg-white"
                            }`}
                          >
                            {isSelected && <Check size={12} />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-slate-500">
                    {selectedMemberIds.length} kontak dipilih
                  </span>
                  <Button
                    type="button"
                    variant="teal-internity"
                    
                    onClick={handleAddMembers}
                    disabled={selectedMemberIds.length === 0 || addMembersMutation.isPending}
                    isLoading={addMembersMutation.isPending}
                  >
                  <Save size={14} /> Tambahkan ke Grup
                </Button>
                </div>
              </div>
            )}

            {/* TAB 3: UBAH INFO GRUP */}
            {activeTab === "settings" && permissions.can_edit_group && (
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="relative w-16 h-16 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center font-bold text-lg overflow-hidden border border-slate-200 shrink-0">
                    {avatarPreview ? (
                      <Image
                        src={avatarPreview}
                        alt="Preview Avatar"
                        width={64}
                        height={64}
                        className="w-full h-full object-cover"
                        unoptimized
                      />
                    ) : (
                      <Users size={28} />
                    )}
                    <label
                      htmlFor="group-avatar-file"
                      className="absolute inset-0 bg-navy-internity/40 text-white opacity-0 hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity"
                      title="Ganti Foto Avatar"
                    >
                      <Camera size={18} />
                    </label>
                    <input
                      id="group-avatar-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </div>

                  <div className="flex-1">
                    <Input
                      label="Nama Grup *"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder="Masukkan nama grup..."
                      maxLength={100}
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    variant="teal-internity"
                    
                    disabled={!groupName.trim() || updateGroupMutation.isPending}
                    isLoading={updateGroupMutation.isPending}
                  >
                  <Save size={14} /> Simpan Perubahan
                </Button>
                </div>
              </form>
            )}

            {/* Bottom red-600 actions: Keluar & Bubarkan */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
              {permissions.can_leave && (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    if (roomDetail?.is_creator && membersArray.length > 1) {
                      setIsLeaveModalOpen(true);
                      setSelectedNewCreatorId("");
                    } else {
                      setAlertConfig({
                        isOpen: true,
                        title: "Keluar dari Grup",
                        message: "Apakah Anda yakin ingin keluar dari obrolan grup ini?",
                        type: "error",
                        confirmText: "Keluar",
                        onConfirm: () => leaveGroupMutation.mutate(undefined),
                      });
                    }
                  }}
                  className="text-xs flex items-center gap-1.5"
                  disabled={leaveGroupMutation.isPending}
                >
                  <LogOut size={13} />
                  <span>Keluar dari Grup</span>
                </Button>
              )}

              {permissions.can_disband && (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setAlertConfig({
                      isOpen: true,
                      title: "Bubarkan Grup",
                      message:
                        "Apakah Anda yakin ingin membubarkan grup ini secara permanen? Semua riwayat dan anggota akan dihapus.",
                      type: "error",
                      confirmText: "Bubarkan Grup",
                      onConfirm: () => disbandGroupMutation.mutate(),
                    });
                  }}
                  className="text-xs flex items-center gap-1.5 ml-auto"
                  disabled={disbandGroupMutation.isPending}
                >
                  <Trash2 size={13} />
                  <span>Bubarkan Grup</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Confirmation Alert */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={() => setAlertConfig((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={() => {
          setAlertConfig((prev) => ({ ...prev, isOpen: false }));
          alertConfig.onConfirm();
        }}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        showCancel={true}
        confirmText={alertConfig.confirmText}
        cancelText="Batal"
      />

      {/* Leave Group (Creator) Modal */}
      <Modal
        isOpen={isLeaveModalOpen}
        onClose={() => setIsLeaveModalOpen(false)}
        title="Tunjuk Pemilik Baru & Keluar"
        size="sm"
      >
        <div className="space-y-4 pt-2">
          <p className="text-xs text-slate-600">
            Sebagai pembuat grup, Anda harus menunjuk pembuat baru sebelum meninggalkan grup.
          </p>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-navy-internity">
              Pilih Pembuat Baru
            </label>
            <select
              value={selectedNewCreatorId}
              onChange={(e) => setSelectedNewCreatorId(Number(e.target.value))}
              className="w-full text-xs p-2 border border-slate-300 rounded focus:outline-none focus:border-teal-internity"
            >
              <option value="" disabled>-- Pilih Anggota --</option>
              {membersArray
                .filter((m) => m.id !== currentUser?.id)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name}
                  </option>
                ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              
              onClick={() => setIsLeaveModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={!selectedNewCreatorId || leaveGroupMutation.isPending}
              isLoading={leaveGroupMutation.isPending}
              onClick={() => {
                leaveGroupMutation.mutate(
                  { new_creator_id: Number(selectedNewCreatorId) },
                  {
                    onSuccess: () => {
                      setIsLeaveModalOpen(false);
                    }
                  }
                );
              }}
            >
              Tunjuk & Keluar
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
