"use client";

import React, { useState, useMemo, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import { Bell, CheckCheck, Trash2, Check, Loader2, Inbox } from "lucide-react";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import {
  useNotificationsQuery,
  useNotificationUnreadCountQuery,
} from "@/hooks/queries/global/notificationQueries";
import {
  useMarkNotificationReadMutation,
  useBatchReadNotificationsMutation,
  useBatchDeleteNotificationsMutation,
  useDeleteNotificationMutation,
} from "@/hooks/mutations/global/notificationMutations";
import { AppNotification, QueryParams } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

type FilterTab = "all" | "unread" | "read";

export default function NotificationsPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  const { currentPage, perPage, total, setPaginationMeta, goToPage, setPerPage } = usePagination({
    initialPerPage: DEFAULT_PAGE_SIZE,
  });

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch) {
      p.search = debouncedSearch;
    }
    if (activeTab === "unread") {
      p.is_read = "false";
    } else if (activeTab === "read") {
      p.is_read = "true";
    }
    return p;
  }, [currentPage, perPage, debouncedSearch, activeTab]);

  const { data: notificationsResult, isLoading } = useNotificationsQuery(queryParams);
  const { data: unreadCount = 0 } = useNotificationUnreadCountQuery();

  const notifications = notificationsResult?.data || [];

  useEffect(() => {
    if (notificationsResult?.meta) {
      setPaginationMeta(notificationsResult.meta);
    }
  }, [notificationsResult, setPaginationMeta]);

  useEffect(() => {
    goToPage(1);
  }, [activeTab, debouncedSearch, goToPage]);

  const markReadMutation = useMarkNotificationReadMutation();
  const batchReadMutation = useBatchReadNotificationsMutation();
  const batchDeleteMutation = useBatchDeleteNotificationsMutation();
  const deleteMutation = useDeleteNotificationMutation();

  const handleMarkAllRead = () => {
    batchReadMutation.mutate({ all: true });
  };

  const handleClearRead = () => {
    showAlert({
      title: "Bersihkan Notifikasi Terbaca",
      message: "Anda yakin ingin menghapus semua notifikasi yang sudah dibaca? Tindakan ini tidak dapat dibatalkan.",
      variant: "danger",
      confirmText: "Bersihkan",
      showCancel: true,
      onConfirm: async () => {
        try {
          await batchDeleteMutation.mutateAsync({ clear_read: true });
        } finally {
          closeAlert();
        }
      },
    });
  };

  const handleDeleteItem = (item: AppNotification) => {
    showAlert({
      title: "Hapus Notifikasi",
      message: `Hapus notifikasi "${item.title}"?`,
      variant: "danger",
      confirmText: "Hapus",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(item.id);
        } finally {
          closeAlert();
        }
      },
    });
  };

  const formatNotificationDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isAnyActionPending =
    batchReadMutation.isPending ||
    batchDeleteMutation.isPending ||
    markReadMutation.isPending ||
    deleteMutation.isPending;

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type="error"
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
        isLoading={batchDeleteMutation.isPending || deleteMutation.isPending}
      />

      <PageHeader
        title="Notifikasi Saya"
        subtitle="Kelola seluruh pesan dan pemberitahuan aktivitas akun Anda."
        icon={Bell}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleMarkAllRead}
                disabled={isAnyActionPending}
                className="flex items-center gap-1.5"
              >
                <CheckCheck size={14} className="text-teal-internity" />
                Tandai Semua Dibaca
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearRead}
              disabled={isAnyActionPending}
              className="flex items-center gap-1.5"
            >
              <Trash2 size={14} />
              Bersihkan Terbaca
            </Button>
          </div>
        }
      />

      <FilterContainer
        hasActiveFilters={!!search || activeTab !== "all"}
        onReset={() => {
          setSearch("");
          setActiveTab("all");
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
          <div>
            <div className="bg-slate-50 p-1 rounded-lg border border-slate-200 flex items-center gap-1 w-fit">
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`px-4 py-1.5 text-xs font-bold rounded-md transition cursor-pointer ${
                  activeTab === "all"
                    ? "bg-white text-navy-internity shadow-xs border border-slate-200"
                    : "text-slate-500 hover:text-navy-internity"
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("unread")}
                className={`px-4 py-1.5 text-xs font-bold rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "unread"
                    ? "bg-white text-navy-internity shadow-xs border border-slate-200"
                    : "text-slate-500 hover:text-navy-internity"
                }`}
              >
                Belum Dibaca
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-red-600 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("read")}
                className={`px-4 py-1.5 text-xs font-bold rounded-md transition cursor-pointer ${
                  activeTab === "read"
                    ? "bg-white text-navy-internity shadow-xs border border-slate-200"
                    : "text-slate-500 hover:text-navy-internity"
                }`}
              >
                Sudah Dibaca
              </button>
            </div>
          </div>
          <div>
            <SearchInput
              placeholder="Cari notifikasi..."
              value={search}
              onChange={(val) => setSearch(val)}
            />
          </div>
        </div>
      </FilterContainer>

      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs space-y-4">

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 size={28} className="animate-spin text-teal-internity mb-2" />
            <span className="text-xs">Memuat daftar notifikasi...</span>
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-slate-50/40 border border-slate-200 rounded-lg p-12 flex flex-col items-center justify-center text-center">
            <div className="p-3.5 rounded-full bg-slate-50 text-slate-500 mb-3 border border-slate-200">
              <Inbox size={28} />
            </div>
            <p className="font-bold text-navy-internity text-sm mb-1">Tidak ada notifikasi</p>
            <p className="text-xs text-slate-500 max-w-sm">
              {activeTab === "unread"
                ? "Hebat! Semua notifikasi telah Anda baca."
                : debouncedSearch
                ? "Tidak ditemukan notifikasi yang cocok dengan kata kunci pencarian Anda."
                : "Belum ada notifikasi baru yang masuk ke akun Anda."}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((item: AppNotification) => (
              <div
                key={item.id}
                className={`p-4 rounded-lg border transition-all duration-150 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                  item.is_read
                    ? "bg-white border-slate-200 hover:border-slate-200 hover:bg-slate-50/40"
                    : "bg-teal-internity/5 border-teal-internity/30 hover:bg-teal-internity/10"
                }`}
              >
                <div className="space-y-1.5 flex-1 min-w-0 pr-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {!item.is_read && (
                      <span className="h-2 w-2 rounded-full bg-teal-internity shrink-0" title="Belum dibaca" />
                    )}
                    <h4 className="font-bold text-navy-internity text-sm tracking-tight">{item.title}</h4>
                    {item.type && (
                      <Badge variant="neutral" className="uppercase font-mono">
                        {item.type}
                      </Badge>
                    )}
                    <span className="text-xs font-mono text-slate-500 ml-auto sm:ml-0">
                      {formatNotificationDate(item.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed wrap-break-words">
                    {item.content || item.body}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60 w-full sm:w-auto justify-end">
                  {!item.is_read && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => markReadMutation.mutate(item.id)}
                      disabled={markReadMutation.isPending}
                      title="Tandai dibaca"
                    >
                      <Check size={14} className="text-teal-internity" />
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    size="icon-sm"
                    onClick={() => handleDeleteItem(item)}
                    disabled={deleteMutation.isPending}
                    title="Hapus notifikasi"
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {notifications.length > 0 && (
          <TablePagination
            current_page={currentPage}
            last_page={notificationsResult?.meta?.last_page || 1}
            per_page={perPage}
            total={total}
            dataCount={notifications.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
          />
        )}
      </div>
    </div>
  );
}
