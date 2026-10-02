"use client";

import React, { useState, useMemo } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import Link from "next/link";
import { ArrowLeft, Send } from "lucide-react";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import { TablePagination } from "@/components/ui/Table";
import { CompanyInvitationsTableComponent } from "../_components/CompanyInvitationsTableComponent";
import { DispatchInvitationModal } from "../_components/DispatchInvitationModal";

import { useSchoolCompanyInvitationsQuery } from "@/hooks/queries/company/companyInvitationsQueries";
import { useResendSchoolCompanyInvitationMutation } from "@/hooks/mutations/company/companyInvitationsMutations";
import { CompanyInvitation } from "@/services/company/companyInvitationsService";
import { useSchoolProfileQuery } from "@/hooks/queries/school/profileQueries";
import { useAuthStore } from "@/stores/useAuthStore";
import { ROLE_IDS } from "@/constants/roles";
import { QueryParams } from "@/types";

export default function CompanyInvitationsPage() {
  const { hasRole } = useAuthStore();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [prevSearch, setPrevSearch] = useState(debouncedSearch);

  if (debouncedSearch !== prevSearch) {
    setPrevSearch(debouncedSearch);
    setCurrentPage(1);
  }

  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [isResendingId, setIsResendingId] = useState<number | null>(null);

  const { data: schoolProfile } = useSchoolProfileQuery({
    enabled: hasRole(ROLE_IDS.SUPER_ADMIN),
  });

  const queryParams = useMemo(() => {
    const p: QueryParams & { school_id?: number } = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (filterStatus) p.status = filterStatus;
    if (hasRole(ROLE_IDS.SUPER_ADMIN) && schoolProfile?.id) {
      p.school_id = schoolProfile.id;
    }
    return p;
  }, [currentPage, perPage, debouncedSearch, filterStatus, hasRole, schoolProfile]);

  const { data: queryResult, isLoading, error } = useSchoolCompanyInvitationsQuery(queryParams, { 
    enabled: !hasRole(ROLE_IDS.SUPER_ADMIN) || Boolean(schoolProfile?.id) 
  });
  const invitationsList = queryResult?.data || [];

  const resendInvitationMutation = useResendSchoolCompanyInvitationMutation();

  const handleResendInvitation = async (invitation: CompanyInvitation) => {
    setIsResendingId(invitation.id);
    try {
      await resendInvitationMutation.mutateAsync({ 
        id: invitation.id,
        schoolId: hasRole(ROLE_IDS.SUPER_ADMIN) ? schoolProfile?.id : undefined
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsResendingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/school/companies">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-navy-internity">
              <ArrowLeft size={18} />
            </Button>
          </Link>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-navy-internity">Kelola Undangan Perusahaan</h1>
            <p className="text-sm text-slate-500">
              Pantau dan kelola undangan bergabung yang telah dikirim ke perusahaan mitra.
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <Button 
            variant="teal-internity" 
            className="flex-1 sm:flex-none gap-2"
            onClick={() => setIsDispatchModalOpen(true)}
          >
            <Send size={16} />
            Kirim Undangan (Pending)
          </Button>
        </div>
      </div>

            <FilterContainer
        hasActiveFilters={search.length > 0 || filterStatus !== ""}
        onReset={() => {
          setSearch("");
          setFilterStatus("");
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
          <div>
            <SearchInput
              placeholder="Cari email perusahaan..."
              value={search}
              onChange={setSearch}
            />
          </div>
          <div>
            <select
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-internity/20 h-[38px]"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">Semua Status</option>
              <option value="pending">Menunggu</option>
              <option value="accepted">Diterima</option>
              <option value="expired">Kedaluwarsa</option>
            </select>
          </div>
        </div>
      </FilterContainer>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">

        {/* Table Content */}
        <CompanyInvitationsTableComponent
          isLoading={isLoading}
          error={error}
          invitations={invitationsList}
          currentPage={currentPage}
          perPage={perPage}
          onResend={handleResendInvitation}
          isResendingId={isResendingId}
        />
        
        <TablePagination
          current_page={currentPage}
          last_page={queryResult?.meta?.last_page || 1}
          total={queryResult?.meta?.total || 0}
          per_page={perPage}
          dataCount={invitationsList.length}
          onPageChange={setCurrentPage}
          onPerPageChange={setPerPage}
          isLoading={isLoading}
        />
      </div>

      <DispatchInvitationModal
        isOpen={isDispatchModalOpen}
        onClose={() => setIsDispatchModalOpen(false)}
      />
    </div>
  );
}
