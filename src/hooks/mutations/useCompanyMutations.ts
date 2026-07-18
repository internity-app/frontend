import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

// ==========================================
// 1. MASTER PERUSAHAAN (SMK104)
// ==========================================

export const useCreateCompanyMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { company: any; contact?: any; newContactUser?: any }) => {
      // 1. Create company first
      const res = await api.post("/v1/school/companies", payload.company);
      const newCompany = res.data?.data || res.data;
      if (!newCompany || !newCompany.id) {
        throw new Error("Gagal membuat data instansi perusahaan.");
      }

      let userId = payload.contact?.user_id;

      // 2. If new user needs to be created inline
      if (payload.newContactUser) {
        // Fetch roles to get Admin Perusahaan ID
        const rolesRes = await api.get("/v1/system/roles");
        const roles = rolesRes.data?.data || rolesRes.data || [];
        const targetRole = roles.find((r: any) => r.name === "Admin Perusahaan") || 
                           roles.find((r: any) => r.role_type === "company");
        
        if (!targetRole) {
          throw new Error("Role 'Admin Perusahaan' tidak ditemukan di database.");
        }

        const userPayload = {
          ...payload.newContactUser,
          role_ids: [targetRole.id],
          company_id: newCompany.id
        };

        const userRes = await api.post("/v1/system/users", userPayload);
        const newUser = userRes.data?.data || userRes.data;
        if (newUser && newUser.id) {
          userId = newUser.id;
        } else {
          throw new Error("Gagal mendaftarkan akun narahubung baru.");
        }
      }

      // 3. Create company supervisor contact mapping
      if (userId) {
        await api.post("/v1/company/supervisors", {
          user_id: Number(userId),
          company_id: newCompany.id,
          position: payload.contact?.position || "Supervisor Pusat"
        });
      }

      return newCompany;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    }
  });
};

export const useUpdateCompanyMutation = (id: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { company: any; contact?: { selectedUserId?: string; supervisorRecordId?: number; contactPosition: string } }) => {
      const res = await api.put(`/v1/school/companies/${id}`, payload.company);
      const updatedCompany = res.data;

      if (payload.contact) {
        const { selectedUserId, supervisorRecordId, contactPosition } = payload.contact;
        if (selectedUserId) {
          const supervisorPayload = {
            user_id: Number(selectedUserId),
            company_id: id,
            position: contactPosition.trim() || "Supervisor Pusat"
          };

          if (supervisorRecordId) {
            await api.put(`/v1/company/supervisors/${supervisorRecordId}`, supervisorPayload);
          } else {
            await api.post("/v1/company/supervisors", supervisorPayload);
          }
        } else {
          if (supervisorRecordId) {
            await api.delete(`/v1/company/supervisors/${supervisorRecordId}`);
          }
        }
      }
      return updatedCompany;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: ["companyDetail", id] });
    }
  });
};

export const useDeleteCompanyMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.delete(`/v1/school/companies/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    }
  });
};

export const useUpdateCompanyQuotaMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, quota }: { id: number; quota: number }) => {
      const res = await api.put(`/v1/school/companies/${id}`, {
        student_quota: quota
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    }
  });
};

// ==========================================
// 2. PROFIL PERUSAHAAN (COM101)
// ==========================================

export const useUpdateCompanyProfileMutation = (companyId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.put(`/v1/school/companies/${companyId}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companyDetail", companyId] });
    }
  });
};

// ==========================================
// 3. CABANG & GEOFENCE (COM102)
// ==========================================

export const useCreateBranchMutation = (companyId?: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post("/v1/company/branches", payload);
      const newBranch = res.data;
      if (newBranch && newBranch.id && newBranch.latitude && newBranch.longitude && newBranch.geofence_radius) {
        await api.post("/v1/company/geofences", {
          company_branch_id: newBranch.id,
          name: `${newBranch.name} Geofence`,
          latitude: newBranch.latitude,
          longitude: newBranch.longitude,
          radius_meter: newBranch.geofence_radius,
          is_active: true
        });
      }
      return newBranch;
    },
    onSuccess: () => {
      if (companyId) {
        queryClient.invalidateQueries({ queryKey: ["companyBranches", "", 1, companyId] });
        queryClient.invalidateQueries({ queryKey: ["allCompanyBranches", companyId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["companyBranches"] });
        queryClient.invalidateQueries({ queryKey: ["allCompanyBranches"] });
      }
    }
  });
};

export const useUpdateBranchMutation = (companyId?: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: any }) => {
      const res = await api.put(`/v1/company/branches/${id}`, payload);
      const updatedBranch = res.data;

      // Check and update/create geofence record for attendance verification
      const gfRes = await api.get("/v1/company/geofences", {
        params: { company_branch_id: id }
      });
      const geofencesList = gfRes.data || [];

      if (payload.latitude && payload.longitude && payload.geofence_radius) {
        if (geofencesList.length > 0) {
          // Update existing geofence
          const primaryGeofence = geofencesList[0];
          await api.put(`/v1/company/geofences/${primaryGeofence.id}`, {
            company_branch_id: id,
            name: `${payload.name} Geofence`,
            latitude: Number(payload.latitude),
            longitude: Number(payload.longitude),
            radius_meter: Number(payload.geofence_radius),
            is_active: true
          });
        } else {
          // Create new geofence if not existing
          await api.post("/v1/company/geofences", {
            company_branch_id: id,
            name: `${payload.name} Geofence`,
            latitude: Number(payload.latitude),
            longitude: Number(payload.longitude),
            radius_meter: Number(payload.geofence_radius),
            is_active: true
          });
        }
      }
      return updatedBranch;
    },
    onSuccess: () => {
      if (companyId) {
        queryClient.invalidateQueries({ queryKey: ["companyBranches", "", 1, companyId] });
        queryClient.invalidateQueries({ queryKey: ["allCompanyBranches", companyId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["companyBranches"] });
        queryClient.invalidateQueries({ queryKey: ["allCompanyBranches"] });
      }
    }
  });
};

export const useDeleteBranchMutation = (companyId?: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      // First fetch associated geofences and delete them
      const gfRes = await api.get("/v1/company/geofences", {
        params: { company_branch_id: id }
      });
      const geofences = gfRes.data || [];
      
      for (const gf of geofences) {
        await api.delete(`/v1/company/geofences/${gf.id}`);
      }

      // Then delete the branch itself
      const res = await api.delete(`/v1/company/branches/${id}`);
      return res.data;
    },
    onSuccess: () => {
      if (companyId) {
        queryClient.invalidateQueries({ queryKey: ["companyBranches", "", 1, companyId] });
        queryClient.invalidateQueries({ queryKey: ["allCompanyBranches", companyId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["companyBranches"] });
        queryClient.invalidateQueries({ queryKey: ["allCompanyBranches"] });
      }
    }
  });
};

// ==========================================
// 4. SHIFT KERJA (COM103)
// ==========================================

export const useCreateShiftMutation = (companyId?: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post("/v1/company/work-schedules", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companyWorkSchedules"] });
      if (companyId) {
        queryClient.invalidateQueries({ queryKey: ["allCompanyWorkSchedules", companyId] });
      }
    }
  });
};

export const useUpdateShiftMutation = (companyId?: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: any }) => {
      const res = await api.put(`/v1/company/work-schedules/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companyWorkSchedules"] });
      if (companyId) {
        queryClient.invalidateQueries({ queryKey: ["allCompanyWorkSchedules", companyId] });
      }
    }
  });
};

export const useDeleteShiftMutation = (companyId?: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.delete(`/v1/company/work-schedules/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companyWorkSchedules"] });
      if (companyId) {
        queryClient.invalidateQueries({ queryKey: ["allCompanyWorkSchedules", companyId] });
      }
    }
  });
};

// ==========================================
// 5. STAF PEMBIMBING (COM104)
// ==========================================

export const useCreateSupervisorMutation = (companyId?: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      // 1. Fetch roles to find the selected role ID
      const rolesRes = await api.get("/v1/system/roles");
      const roles = rolesRes.data?.data || rolesRes.data || [];
      const targetRole = roles.find((r: any) => r.name === payload.role_name) || 
                         roles.find((r: any) => r.name === "Pembimbing Perusahaan") || 
                         roles.find((r: any) => r.role_type === "company");
      
      if (!targetRole) {
        throw new Error(`Role '${payload.role_name || "Pembimbing Perusahaan"}' tidak ditemukan.`);
      }

      // 2. Submit to user registration endpoint
      const userPayload = {
        username: payload.username,
        full_name: payload.full_name,
        email: payload.email,
        phone_number: payload.phone_number || null,
        password: payload.password,
        role_ids: [targetRole.id],
        company_id: companyId,
        position: payload.position,
        company_branch_ids: payload.company_branch_ids
      };

      const res = await api.post("/v1/system/users", userPayload);
      return res.data;
    },
    onSuccess: () => {
      if (companyId) {
        queryClient.invalidateQueries({ queryKey: ["companySupervisors", "", 1, companyId] });
        queryClient.invalidateQueries({ queryKey: ["allCompanySupervisors", companyId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["companySupervisors"] });
        queryClient.invalidateQueries({ queryKey: ["allCompanySupervisors"] });
      }
    }
  });
};

export const useUpdateSupervisorMutation = (companyId?: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, userId, payload }: { id: number; userId: number; payload: any }) => {
      // 1. Fetch roles to find the selected role ID
      const rolesRes = await api.get("/v1/system/roles");
      const roles = rolesRes.data?.data || rolesRes.data || [];
      const targetRole = roles.find((r: any) => r.name === payload.role_name) || 
                         roles.find((r: any) => r.name === "Pembimbing Perusahaan") || 
                         roles.find((r: any) => r.role_type === "company");
      
      if (!targetRole) {
        throw new Error(`Role '${payload.role_name || "Pembimbing Perusahaan"}' tidak ditemukan.`);
      }

      // 2. Submit to user update endpoint
      const userPayload: any = {
        username: payload.username,
        full_name: payload.full_name,
        email: payload.email,
        phone_number: payload.phone_number || null,
        role_ids: [targetRole.id],
        company_id: companyId,
        position: payload.position,
        company_branch_ids: payload.company_branch_ids
      };

      if (payload.password) {
        userPayload.password = payload.password;
      }

      const res = await api.put(`/v1/system/users/${userId}`, userPayload);
      return res.data;
    },
    onSuccess: () => {
      if (companyId) {
        queryClient.invalidateQueries({ queryKey: ["companySupervisors", "", 1, companyId] });
        queryClient.invalidateQueries({ queryKey: ["allCompanySupervisors", companyId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["companySupervisors"] });
        queryClient.invalidateQueries({ queryKey: ["allCompanySupervisors"] });
      }
    }
  });
};

export const useDeleteSupervisorMutation = (companyId?: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.delete(`/v1/company/supervisors/${id}`);
      return res.data;
    },
    onSuccess: () => {
      if (companyId) {
        queryClient.invalidateQueries({ queryKey: ["companySupervisors", "", 1, companyId] });
        queryClient.invalidateQueries({ queryKey: ["allCompanySupervisors", companyId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["companySupervisors"] });
        queryClient.invalidateQueries({ queryKey: ["allCompanySupervisors"] });
      }
    }
  });
};

// ==========================================
// 6. ALOKASI SISWA (COM105)
// ==========================================

export const useUpdateAllocationMutation = (companyId?: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: any }) => {
      const res = await api.put(`/v1/company/allocations/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      if (companyId) {
        queryClient.invalidateQueries({ queryKey: ["companyAllocations", companyId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["companyAllocations"] });
      }
    }
  });
};

// ==========================================
// 7. SCHEDULE OVERRIDES (COM201)
// ==========================================

export const useOverrideScheduleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { internship_placement_id: number; schedule_date: string; work_schedule_id: number; notes?: string }) => {
      const res = await api.post("/v1/student/schedules/override", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendanceReport"] });
      queryClient.invalidateQueries({ queryKey: ["dailyReportReport"] });
    }
  });
};
