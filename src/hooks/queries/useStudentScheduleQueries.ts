import { useQuery } from "@tanstack/react-query";
import { AxiosResponse, AxiosError } from "axios";
import { studentScheduleService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { QueryParams, StudentScheduleResponse, ApiResponse, ApiErrorResponse } from "@/types";

export function useStudentScheduleQuery(params?: QueryParams) {
  return useQuery<AxiosResponse<ApiResponse<StudentScheduleResponse>>, AxiosError<ApiErrorResponse>, StudentScheduleResponse>({
    queryKey: queryKeys.studentSchedule(params),
    queryFn: () => studentScheduleService.getStudentSchedule(params),
    select: (response) => {
      const resData = response.data as (StudentScheduleResponse & ApiResponse<StudentScheduleResponse>);
      return resData?.days ? resData : resData?.data ?? resData;
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useGuardianChildScheduleQuery(studentId?: number | string, params?: QueryParams) {
  return useQuery<AxiosResponse<ApiResponse<StudentScheduleResponse>>, AxiosError<ApiErrorResponse>, StudentScheduleResponse>({
    queryKey: queryKeys.guardianSchedule(studentId, params),
    queryFn: () => studentScheduleService.getGuardianChildSchedule(studentId, params),
    select: (response) => {
      const resData = response.data as (StudentScheduleResponse & ApiResponse<StudentScheduleResponse>);
      return resData?.days ? resData : resData?.data ?? resData;
    },
    enabled: Boolean(studentId),
    placeholderData: (previousData) => previousData,
  });
}
