import { useQuery } from '@tanstack/vue-query';
import { CategoryService } from '@/services/School/Categories/category.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { computed, type Ref } from 'vue';

export const useCategoryDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-categories', 'detail', id],
    queryFn: () => CategoryService.getCategoryById(id.value as number),
    enabled: () => id.value !== null,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useSchoolCategoriesQuery = (filters: Ref<Record<string, string | number>>) => {
  return useQuery({
    queryKey: ['school-categories', filters],
    queryFn: () => CategoryService.getCategories(filters.value),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useSchoolCategoriesListQuery = () => {
  return useQuery({
    queryKey: ['school-categories-list'],
    queryFn: () => CategoryService.getCategories({ per_page: 100 }),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCategoriesByMajorQuery = (majorId: Ref<number | string | null>) => {
  return useQuery({
    queryKey: ['school-categories', 'by-major', majorId],
    queryFn: () => CategoryService.getCategories({ major_id: majorId.value, per_page: 100 }),
    enabled: computed(() => !!majorId.value),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCategoriesByCompanyQuery = (companyId: Ref<number | string | null>) => {
  return useQuery({
    queryKey: ['school-categories', 'by-company', companyId],
    queryFn: () => CategoryService.getCategories({ company_id: companyId.value, per_page: 100 }),
    enabled: computed(() => !!companyId.value),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
