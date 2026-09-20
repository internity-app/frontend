import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { assessmentTemplatesService } from "@/services/company/assessmentTemplatesService";
import { queryKeys } from "@/constants/queryKeys";
import {
  Company,
  Student,
  InternshipPlacement,
  ClassModel,
  CompanyAssessmentTemplate,
  CompanyBranch,
  WorkSchedule,
  QueryParams,
} from "@/types";
import { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import { allocationsService, branchesService, classesService, companiesService, studentsService, workSchedulesService } from "@/services";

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
        queryFn: () => companiesService.getSchoolCompanies(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((c) => ({
        value: String(c.id),
        label: c.name,
        sublabel: c.email || undefined,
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
        queryFn: () => studentsService.getStudents(params),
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
        queryFn: () => classesService.getClasses(params),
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
        queryFn: () => assessmentTemplatesService.getCompanyTemplates(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((t: CompanyAssessmentTemplate) => ({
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
        queryFn: () => branchesService.getBranches(params),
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
        queryFn: () => workSchedulesService.getShifts(params),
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
        queryFn: () => allocationsService.getAllocations(params),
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

