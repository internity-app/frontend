import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentService } from '@/services/School/Students/student.service';
import { saveDownloadedFile } from '@/lib/file';
import type { StudentExportParams, StudentPayload, UpdateStudentPayload } from '@/types/School/Students/student';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse, ImportFileFormat } from '@/types/api';
import { toast } from '@/lib/toast';
import { i18n } from '@/lib/plugins/i18n';
import { useJobTrackerStore } from '@/lib/stores/jobTracker';

export const useExportStudentsMutation = () => {
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (params: StudentExportParams) => StudentService.exportStudents(params),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', i18n.global.t('layout.jobs.titles.studentListExport'));
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useCreateStudentMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payload: StudentPayload) => StudentService.createStudent(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-students'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateStudentMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateStudentPayload }) => 
      StudentService.updateStudent(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-students'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useImportStudentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ file, initial_password }: { file: File; initial_password: string }) =>
      StudentService.importStudents(file, initial_password),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['importBatches'] });
      queryClient.invalidateQueries({ queryKey: ['school-students'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteStudentMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => StudentService.deleteStudent(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-students'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDownloadStudentImportTemplateMutation = () => {
  return useMutation({
    mutationFn: (format: ImportFileFormat) => StudentService.downloadImportTemplate(format),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
