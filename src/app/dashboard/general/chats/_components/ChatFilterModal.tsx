"use client";

import React, { useState } from "react";
import {
  FolderPlus,
  Folder,
  Edit2,
  Trash2,
  Check,
  Plus,
  RefreshCw,
  MessageSquare,
  Users,
} from "lucide-react";
import { ChatRoom, ChatFilter } from "@/types";
import { useChatFiltersQuery } from "@/hooks/queries/global/chatQueries";
import {
  useCreateChatFilterMutation,
  useUpdateChatFilterMutation,
  useDeleteChatFilterMutation,
} from "@/hooks/mutations/global/chatMutations";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";

interface ChatFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  rooms: ChatRoom[];
}

export default function ChatFilterModal({
  isOpen,
  onClose,
  rooms,
}: ChatFilterModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editingFilterId, setEditingFilterId] = useState<number | null>(null);
  const [filterName, setFilterName] = useState("");
  const [selectedRoomIds, setSelectedRoomIds] = useState<number[]>([]);

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    filterId: number | null;
    filterName: string;
  }>({
    isOpen: false,
    filterId: null,
    filterName: "",
  });

  const resetForm = React.useCallback(() => {
    setIsEditing(false);
    setEditingFilterId(null);
    setFilterName("");
    setSelectedRoomIds([]);
  }, []);

  // Queries
  const { data: filters = [], isLoading } = useChatFiltersQuery(isOpen);

  // Mutations
  const createFilterMutation = useCreateChatFilterMutation(() => {
    resetForm();
  });
  const updateFilterMutation = useUpdateChatFilterMutation(() => {
    resetForm();
  });
  const deleteFilterMutation = useDeleteChatFilterMutation();

  const handleStartEdit = (filter: ChatFilter) => {
    setIsEditing(true);
    setEditingFilterId(filter.id);
    setFilterName(filter.name);
    setSelectedRoomIds(filter.room_ids || []);
  };

  const handleToggleRoom = (roomId: number) => {
    setSelectedRoomIds((prev) =>
      prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!filterName.trim()) return;

    if (editingFilterId) {
      await updateFilterMutation.mutateAsync({
        id: editingFilterId,
        data: {
          name: filterName.trim(),
          room_ids: selectedRoomIds,
        },
      });
    } else {
      await createFilterMutation.mutateAsync({
        name: filterName.trim(),
        room_ids: selectedRoomIds,
      });
    }
  };

  const isSubmitting =
    createFilterMutation.isPending || updateFilterMutation.isPending || deleteFilterMutation.isPending;

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="Kelola Folder Obrolan" size="lg">
        <div className="space-y-6">
          {/* Top: Existing Folders List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-navy-internity uppercase tracking-wider flex items-center justify-between">
              <span>Daftar Folder Kustom</span>
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setIsEditing(true);
                  }}
                  className="text-xs text-teal-internity hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Tambah Folder Baru</span>
                </button>
              )}
            </h4>

            {isLoading ? (
              <div className="flex items-center justify-center py-6 text-slate-500 gap-2">
                <RefreshCw size={18} className="animate-spin text-teal-internity" />
                <span className="text-xs">Memuat folder...</span>
              </div>
            ) : filters.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-50/50 border border-slate-200 text-center text-xs text-slate-500">
                Belum ada folder kustom. Buat folder untuk mengelompokkan obrolan penting Anda.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filters.map((filter) => (
                  <div
                    key={filter.id}
                    className={`p-3 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
                      editingFilterId === filter.id
                        ? "border-teal-internity bg-teal-internity/5"
                        : "border-slate-200 bg-white hover:bg-slate-50/40"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded bg-teal-internity/10 text-teal-internity flex items-center justify-center shrink-0">
                        <Folder size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-navy-internity truncate">{filter.name}</p>
                        <p className="text-[10px] text-slate-500">
                          {filter.rooms_count || filter.room_ids?.length || 0} Obrolan
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleStartEdit(filter)}
                        className="text-slate-500 hover:text-amber-500"
                        title="Sunting Folder"
                      >
                        <Edit2 size={13} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() =>
                          setAlertConfig({
                            isOpen: true,
                            filterId: filter.id,
                            filterName: filter.name,
                          })
                        }
                        className="text-slate-500 hover:text-red-600 hover:bg-red-600/10"
                        title="Hapus Folder"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom: Form Create / Edit */}
          {isEditing && (
            <form onSubmit={handleSubmit} className="p-4 rounded-lg border border-teal-internity/30 bg-teal-internity/5 space-y-4">
              <div className="flex items-center justify-between border-b border-teal-internity/20 pb-2">
                <h4 className="text-xs font-bold text-navy-internity flex items-center gap-1.5">
                  <FolderPlus size={15} className="text-teal-internity" />
                  <span>{editingFilterId ? "Sunting Folder" : "Buat Folder Baru"}</span>
                </h4>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-500 hover:text-navy-internity cursor-pointer"
                >
                  Batal
                </button>
              </div>

              <div>
                <Input
                  label="Nama Folder / Kategori *"
                  value={filterName}
                  onChange={(e) => setFilterName(e.target.value)}
                  placeholder="cth. Tim PKL, Pembimbing, Prioritas"
                  maxLength={50}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-navy-internity">
                  Pilih Obrolan untuk Dimasukkan:
                </label>

                <div className="max-h-48 overflow-y-auto divide-y divide-border/60 scrollbar-thin border border-slate-200 rounded bg-white">
                  {rooms.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">Tidak ada obrolan aktif.</div>
                  ) : (
                    rooms.map((room) => {
                      const isSelected = selectedRoomIds.includes(room.id);
                      const isGroup = room.type === "group";
                      const displayName = isGroup
                        ? room.name || "Grup Chat"
                        : room.counterpart?.full_name || room.members?.[0]?.full_name || "Obrolan";

                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => handleToggleRoom(room.id)}
                          className={`w-full p-2 flex items-center justify-between text-left transition-colors ${
                            isSelected ? "bg-teal-internity/10" : "hover:bg-slate-50/40"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-6 h-6 rounded-full bg-teal-internity/10 text-teal-internity flex items-center justify-center text-[10px] font-bold shrink-0">
                              {isGroup ? <Users size={12} /> : <MessageSquare size={12} />}
                            </div>
                            <span className="text-xs text-navy-internity font-medium truncate">{displayName}</span>
                          </div>

                          <div
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              isSelected ? "bg-teal-internity border-teal-internity text-white" : "border-slate-200 bg-white"
                            }`}
                          >
                            {isSelected && <Check size={10} />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={resetForm} disabled={isSubmitting}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="teal-internity"
                  size="sm"
                  disabled={!filterName.trim() || isSubmitting}
                  isLoading={isSubmitting}
                >
                  {editingFilterId ? "Simpan Perubahan" : "Buat Folder"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </Modal>

      {/* Delete Confirmation Alert */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={() => setAlertConfig((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={() => {
          if (alertConfig.filterId) {
            deleteFilterMutation.mutate(alertConfig.filterId);
          }
          setAlertConfig((prev) => ({ ...prev, isOpen: false }));
        }}
        title="Hapus Folder"
        message={`Apakah Anda yakin ingin menghapus folder "${alertConfig.filterName}"? Obrolan di dalamnya tidak akan terhapus.`}
        type="error"
        showCancel={true}
        confirmText="Hapus Folder"
        cancelText="Batal"
      />
    </>
  );
}
