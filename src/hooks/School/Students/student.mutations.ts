import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentService } from '@/services/School/Students/student.service';
import { saveDownloadedFile } from '@/lib/file';
import type { StudentPayload } from '@/types/School/Students/student';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse, ImportFileFormat } from '@/types/api';
import { toast } from '@/lib/toast';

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
    mutationFn: ({ id, payload }: { id: number; payload: Partial<StudentPayload> }) => 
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
