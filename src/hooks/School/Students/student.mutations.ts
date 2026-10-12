import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentService } from '@/services/School/Students/student.service';
import { saveDownloadedFile } from '@/lib/download';
import type { StudentPayload } from '@/types/School/Students/student';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';
import { useJobTrackerStore } from '@/stores/jobTracker';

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
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: ({ file, schoolId }: { file: File; schoolId: number }) =>
      StudentService.importStudents(file, schoolId),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'import', 'Impor Data Siswa');
      }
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

// Respons berupa file, tidak ada `message` sukses; unduhan browser menjadi umpan baliknya.
export const useDownloadStudentImportTemplateMutation = () => {
  return useMutation({
    mutationFn: () => StudentService.downloadImportTemplate(),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
