import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useMajorsQuery = (page: number, search: string, enabled = true) => {
  return useQuery({
    queryKey: ["majors", search, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page };
      if (search.trim()) {
        params.search = search.trim();
      }
      const res = await api.get("/v1/school/majors", { params });
      return {
        data: res.data?.data?.data || res.data?.data || [],
        pagination: res.data?.data?.meta || res.data?.meta || { current_page: 1, last_page: 1, total: 0, per_page: 10 }
      };
    },
    enabled
  });
};

export const useAllMajorsQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allMajorsGlobal"],
    queryFn: async () => {
      const res = await api.get("/v1/school/majors", {
        params: { per_page: 100 }
      });
      return res.data?.data?.data || res.data?.data || [];
    },
    enabled
  });
};

export const useClassesQuery = (majorId: number | null, page: number, search: string, enabled = true) => {
  return useQuery({
    queryKey: ["classes", majorId, search, page],
    queryFn: async () => {
      if (majorId === null) return { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } };
      const params: Record<string, unknown> = { page, major_id: majorId };
      if (search.trim()) {
        params.search = search.trim();
      }
      const res = await api.get("/v1/school/classes", { params });
      return {
        data: res.data?.data?.data || res.data?.data || [],
        pagination: res.data?.data?.meta || res.data?.meta || { current_page: 1, last_page: 1, total: 0, per_page: 10 }
      };
    },
    enabled: enabled && majorId !== null
  });
};

export const useAllClassesQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allClassesGlobal"],
    queryFn: async () => {
      const res = await api.get("/v1/school/classes", {
        params: { per_page: 1000 }
      });
      return res.data?.data?.data || res.data?.data || [];
    },
    enabled
  });
};

export const useSupervisorsQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allSupervisors"],
    queryFn: async () => {
      const res = await api.get("/v1/school/supervisors", {
        params: { per_page: 200 }
      });
      return res.data?.data?.data || res.data?.data || [];
    },
    enabled
  });
};

export const useClassStudentsQuery = (classId: string, page: number, search: string, enabled = true) => {
  return useQuery({
    queryKey: ["classStudents", classId, search, page],
    queryFn: async () => {
      if (!classId) return { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } };
      const params: Record<string, unknown> = { page, class_id: classId };
      if (search.trim()) {
        params.search = search.trim();
      }
      const res = await api.get("/v1/school/students", { params });
      return {
        data: res.data?.data?.data || res.data?.data || [],
        pagination: res.data?.data?.meta || res.data?.meta || { current_page: 1, last_page: 1, total: 0, per_page: 10 }
      };
    },
    enabled: enabled && !!classId
  });
};

export const useClassDetailQuery = (classId: string, enabled = true) => {
  return useQuery({
    queryKey: ["classDetail", classId],
    queryFn: async () => {
      if (!classId) return null;
      const res = await api.get("/v1/school/classes", {
        params: { per_page: 1000 }
      });
      const classes = res.data?.data?.data || res.data?.data || [];
      const found = classes.find((c: { id: number | string }) => String(c.id) === String(classId));
      if (found) return found;
      
      const fallbackRes = await api.get(`/v1/school/classes/${classId}`);
      return fallbackRes.data?.data || fallbackRes.data || null;
    },
    enabled: enabled && !!classId
  });
};

export const useAllCompaniesQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allCompaniesGlobal"],
    queryFn: async () => {
      const res = await api.get("/v1/school/companies", {
        params: { per_page: 1000 }
      });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};

export const useStudentProfileSearchQuery = (username: string, enabled = true) => {
  return useQuery({
    queryKey: ["studentProfileSearch", username],
    queryFn: async () => {
      if (!username) return null;
      const res = await api.get("/v1/school/students", {
        params: { search: username, per_page: 10 }
      });
      return res.data?.data || res.data || [];
    },
    enabled: enabled && !!username
  });
};

export const useCompaniesQuery = (page: number, perPage: number, search: string, status: string, enabled = true) => {
  return useQuery({
    queryKey: ["companies", search, status, perPage, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (status) {
        params.partnership_status = status;
      }
      const res = await api.get("/v1/school/companies", { params });
      return {
        data: res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
        }
      };
    },
    enabled
  });
};

export const useCompanyDetailQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: ["companyDetail", id],
    queryFn: async () => {
      const res = await api.get(`/v1/school/companies/${id}`);
      return res.data?.data || res.data || null;
    },
    enabled: enabled && !!id
  });
};

export const useStudentDetailQuery = (id: string, enabled = true) => {
  return useQuery({
    queryKey: ["studentDetail", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/v1/school/students/${id}`);
      return res.data?.data || res.data || null;
    },
    enabled: enabled && !!id
  });
};
