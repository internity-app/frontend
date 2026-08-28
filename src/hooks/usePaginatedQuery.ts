import { useQuery, UseQueryOptions, QueryKey } from "@tanstack/react-query";
import { AxiosResponse } from "axios";
import { PaginatedMeta, PaginatedResponse, ApiEnvelope } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

const extractNumber = (
  obj: unknown,
  key: keyof PaginatedMeta
): number | undefined => {
  if (obj && typeof obj === "object" && key in obj) {
    const val = (obj as Record<string, unknown>)[key];
    if (typeof val === "number") return val;
    if (typeof val === "string") {
      const num = parseInt(val, 10);
      if (!isNaN(num)) return num;
    }
  }
  return undefined;
};

export function usePaginatedQuery<T>(
  queryKey: QueryKey,
  fetchFn: () => Promise<AxiosResponse<PaginatedResponse<T> | ApiEnvelope<T[]> | T[] | { data: T[]; meta?: PaginatedMeta | undefined }>>|Promise<AxiosResponse<PaginatedResponse<T> | ApiEnvelope<T[]> | T[] | { data: T[]; meta?: PaginatedMeta | undefined }>>|Promise<AxiosResponse<PaginatedResponse<T> | ApiEnvelope<T[]> | T[] | { data: T[]; meta?: PaginatedMeta | undefined }>>,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<T>, Error, PaginatedResponse<T>, QueryKey>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<PaginatedResponse<T>, Error, PaginatedResponse<T>, QueryKey>({
    queryKey,
    queryFn: async () => {
      const res = await fetchFn();
      const rawData = res.data;

      let data: T[] = [];
      if (Array.isArray(rawData)) {
        data = rawData;
      } else if (
        rawData &&
        typeof rawData === "object" &&
        "data" in rawData &&
        Array.isArray(rawData.data)
      ) {
        data = rawData.data;
      }

      const metaObject =
        rawData &&
        typeof rawData === "object" &&
        "meta" in rawData &&
        typeof rawData.meta === "object"
          ? rawData.meta
          : rawData;

      const current_page =
        extractNumber(metaObject, "current_page") ??
        extractNumber(rawData, "current_page") ??
        1;
      const last_page =
        extractNumber(metaObject, "last_page") ??
        extractNumber(rawData, "last_page") ??
        1;
      const per_page =
        extractNumber(metaObject, "per_page") ??
        extractNumber(rawData, "per_page") ??
        (data.length > 0 ? data.length : DEFAULT_PAGE_SIZE);
      const total =
        extractNumber(metaObject, "total") ??
        extractNumber(rawData, "total") ??
        data.length;
      const from =
        extractNumber(metaObject, "from") ??
        extractNumber(rawData, "from") ??
        (data.length > 0 ? 1 : null);
      const to =
        extractNumber(metaObject, "to") ??
        extractNumber(rawData, "to") ??
        (data.length > 0 ? data.length : null);

      const meta: PaginatedMeta = {
        current_page,
        last_page,
        per_page,
        total,
        from,
        to,
      };

      return {
        data,
        meta,
      };
    },
    ...options,
  });
}
