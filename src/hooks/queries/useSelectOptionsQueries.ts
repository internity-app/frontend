import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  companyService,
  academicService,
  placementService,
  guardianService,
  assessmentService,
} from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import {
  Company,
  Student,
  InternshipPlacement,
  SchoolSupervisor,
  Guardian,
  Major,
  ClassModel,
  SchoolAssessmentTemplate,
  CompanyAssessmentTemplate,
  CompanyBranch,
  WorkSchedule,
  QueryParams,
} from "@/types";
import { AsyncSelectOption } from "@/components/ui/AsyncSelect";

/**
 * Standardized TanStack Query fetcher hook for Company dropdown options.
 * Automatically queries backend: /v1/school/companies?search=...&per_page=...
 */
export function useCompanyOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<Company>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.companies(params),
        queryFn: () => companyService.getCompanies(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((c) => ({
        value: String(c.id),
        label: c.name,
        sublabel: c.email || (c as unknown as { address?: string }).address || undefined,
        raw: c,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Student dropdown options.
 * Queries backend: /v1/school/students?search=...&per_page=...
 */
export function useStudentOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<Student>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.students(params),
        queryFn: () => academicService.getStudents(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((s) => ({
        value: String(s.id),
        label: s.full_name || "Siswa",
        sublabel: `NIS: ${s.nis || s.student_number || "-"} ${s.class?.name ? `• ${s.class.name}` : ""}`.trim(),
        raw: s,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Placement dropdown options.
 * Queries backend: /v1/school/placements?search=...&per_page=...
 */
export function usePlacementOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<InternshipPlacement>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.placements(params),
        queryFn: () => placementService.getPlacements(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((p) => {
        const studentName = p.student?.full_name || "Siswa";
        const nis = p.student?.student_number || p.student?.nis ? `NIS: ${p.student?.student_number || p.student?.nis}` : "";
        const companyName = p.company?.name ? `(${p.company.name})` : "";
        const sublabel = [nis, companyName].filter(Boolean).join(" ");

        return {
          value: String(p.id),
          label: studentName,
          sublabel: sublabel || undefined,
          raw: p,
        };
      });
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for School Supervisor dropdown options.
 * Queries backend: /v1/school/supervisors?search=...&per_page=...
 */
export function useSupervisorOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<SchoolSupervisor>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.supervisors(params),
        queryFn: () => academicService.getSupervisors(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((s) => ({
        value: String(s.id),
        label: s.full_name || s.user?.full_name || "Guru",
        sublabel: s.employee_number ? `NIP: ${s.employee_number}` : undefined,
        raw: s,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Guardian dropdown options.
 * Queries backend: /v1/school/guardians?search=...&per_page=...
 */
export function useGuardianOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<Guardian>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.guardians(params),
        queryFn: () => guardianService.getGuardians(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((g) => ({
        value: String(g.id),
        label: g.full_name ? `${g.full_name} (${g.relationship || "Wali"})` : `Wali #${g.id}`,
        sublabel: g.phone_number ? `Telp: ${g.phone_number}` : undefined,
        raw: g,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Major dropdown options.
 * Queries backend: /v1/school/majors?search=...&per_page=...
 */
export function useMajorOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<Major>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.majors(params),
        queryFn: () => academicService.getMajors(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((m) => ({
        value: String(m.id),
        label: m.code ? `${m.name} (${m.code})` : m.name,
        sublabel: m.description || undefined,
        raw: m,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Class dropdown options.
 * Queries backend: /v1/school/classes?search=...&per_page=...
 */
export function useClassOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<ClassModel>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.classes(params),
        queryFn: () => academicService.getClasses(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((c) => ({
        value: String(c.id),
        label: c.name,
        sublabel: c.major?.name ? `Jurusan: ${c.major.name}` : undefined,
        raw: c,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for School Assessment Template dropdown options.
 */
export function useSchoolTemplateOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<SchoolAssessmentTemplate>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.schoolTemplates(params),
        queryFn: () => assessmentService.getSchoolTemplates(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((t) => ({
        value: String(t.id),
        label: t.name || (t as unknown as { title?: string }).title || "Template",
        sublabel: t.major?.name ? `Jurusan: ${t.major.name}` : undefined,
        raw: t,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Company Assessment Template dropdown options.
 */
export function useCompanyTemplateOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<CompanyAssessmentTemplate>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.companyTemplates(params),
        queryFn: () => assessmentService.getCompanyTemplates(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((t) => ({
        value: String(t.id),
        label: t.name,
        sublabel: t.company?.name ? `Industri: ${t.company.name}` : undefined,
        raw: t,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Company Branch dropdown options.
 */
export function useCompanyBranchOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<CompanyBranch>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.branches(params),
        queryFn: () => companyService.getBranches(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((b) => ({
        value: String(b.id),
        label: b.name || (b as unknown as { branch_name?: string }).branch_name || "Cabang",
        sublabel: b.address || undefined,
        raw: b,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Company Shift dropdown options.
 */
export function useCompanyShiftOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<WorkSchedule>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.shifts(params),
        queryFn: () => companyService.getShifts(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((s) => ({
        value: String(s.id),
        label: s.name,
        sublabel: `${s.work_start_time || "-"} - ${s.work_end_time || "-"}`,
        raw: s,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Company Allocations (Internship Placements assigned to company).
 */
export function useCompanyAllocationOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<InternshipPlacement>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.allocations(params),
        queryFn: () => placementService.getAllocations(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((p) => ({
        value: String(p.id),
        label: p.student?.full_name || "Siswa",
        sublabel: p.student?.student_number ? `NIS: ${p.student.student_number}` : undefined,
        raw: p,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Recommended Companies by Major dropdown options.
 */
export function useRecommendedCompanyOptionsFetcher(majorId?: number) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<Company>[]> => {
      if (!majorId) return [];
      const params: QueryParams = {
        major_id: majorId,
        search: search.trim() || undefined,
        per_page,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.recommendedCompanies(params),
        queryFn: () => placementService.getRecommendedCompanies(params),
        staleTime: 30000,
      });

      const rawList = res.data?.data || res.data || [];
      const list: Company[] = Array.isArray(rawList) ? rawList : [];
      return list.map((c) => ({
        value: String(c.id),
        label: c.name,
        sublabel:
          c.available_quota !== undefined
            ? `Sisa Kuota: ${c.available_quota}`
            : `Kuota: ${c.student_quota || 0}`,
        raw: c,
      }));
    },
    [queryClient, majorId]
  );
}

