"use client";

import { academicService } from "@/services";
import { User, Role, SchoolSupervisor, Major } from "@/types";

export interface UserScope {
  companyId?: number;
  majorId?: number;
  classId?: number;
  schoolSupervisorId?: number;
  isSuperAdmin?: boolean;
}

let activeUserScope: UserScope | null = null;

export function setUserScope(scope: UserScope | null) {
  activeUserScope = scope;
  if (typeof window !== "undefined") {
    if (scope) {
      sessionStorage.setItem("user_scope", JSON.stringify(scope));
    } else {
      sessionStorage.removeItem("user_scope");
    }
  }
}

export function getUserScope(): UserScope | null {
  if (activeUserScope) return activeUserScope;
  if (typeof window !== "undefined") {
    const raw = sessionStorage.getItem("user_scope");
    if (raw) {
      try {
        activeUserScope = JSON.parse(raw);
        return activeUserScope;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function resolveScopeFromUser(user: User | null | undefined): Promise<UserScope> {
  const scope: UserScope = {};
  if (!user) return scope;

  // Check roles for Super Admin bypass
  const roles = (user.roles || []) as (Role | string)[];
  const isSuperAdmin = roles.some((r) => {
    const name = typeof r === "string" ? r : (r?.name || "");
    return name.toLowerCase() === "super admin";
  });

  const isKepalaSekolah = roles.some((r) => {
    const name = typeof r === "string" ? r : (r?.name || "");
    return name.toLowerCase() === "kepala sekolah";
  });

  if (isSuperAdmin || isKepalaSekolah) {
    scope.isSuperAdmin = true;
    return scope;
  }

  // 1. Company Supervisor Scope
  const compSup = user.company_supervisor;
  if (compSup?.company_id || user.profile?.company_id) {
    scope.companyId = Number(compSup?.company_id || user.profile?.company_id);
  }

  // 2. School Supervisor / Kaprog / Wali Kelas / Pembimbing Sekolah Scope
  const profileType = user.profile?.type as string | undefined;
  const isTeacher = profileType === "Guru" || roles.some((r) => {
    const name = (typeof r === "string" ? r : r?.name || "").toLowerCase();
    return name.includes("kaprog") || name.includes("wali") || name.includes("pembimbing") || name.includes("guru") || name.includes("sekolah");
  });

  if (isTeacher) {
    try {
      const [supervisorsRes, majorsRes] = await Promise.all([
        academicService.getSupervisors({ per_page: 100, _raw: true }),
        academicService.getMajors({ _raw: true })
      ]);

      const supervisorsData = supervisorsRes.data;
      const majorsData = majorsRes.data;
      
      const supervisors = (Array.isArray(supervisorsData) ? supervisorsData : (supervisorsData as { data?: unknown })?.data || []) as SchoolSupervisor[];
      const majorsList = (Array.isArray(majorsData) ? majorsData : (majorsData as { data?: unknown })?.data || []) as Major[];

      const mySup = supervisors.find(
        (s) => Number(s.user_id) === Number(user.id) || Number((s.user as User)?.id) === Number(user.id)
      );

      if (mySup) {
        scope.schoolSupervisorId = Number(mySup.id);

        const majors = (mySup.majors || []) as Major[];
        if (Array.isArray(majors) && majors.length > 0 && majors[0]?.id) {
          scope.majorId = Number(majors[0].id);
        } else if (mySup.homeroom_class?.major_id) {
          scope.majorId = Number(mySup.homeroom_class.major_id);
        } else if ((mySup as unknown as { homeroomClass?: { major_id?: number | string; id?: number | string } }).homeroomClass?.major_id) {
          scope.majorId = Number((mySup as unknown as { homeroomClass?: { major_id?: number | string; id?: number | string } }).homeroomClass!.major_id);
        }

        if (mySup.homeroom_class?.id) {
          scope.classId = Number(mySup.homeroom_class.id);
        } else if ((mySup as unknown as { homeroomClass?: { major_id?: number | string; id?: number | string } }).homeroomClass?.id) {
          scope.classId = Number((mySup as unknown as { homeroomClass?: { major_id?: number | string; id?: number | string } }).homeroomClass!.id);
        }
      }

      // Check head_of_major_id in majors list
      if (!scope.majorId && Array.isArray(majorsList)) {
        const matchedMajor = majorsList.find(
          (m) => (mySup && Number(m.head_of_major_id) === Number(mySup.id)) ||
                (user.profile?.major_name && m.name?.toLowerCase() === (user.profile.major_name as string).toLowerCase())
        );
        if (matchedMajor?.id) {
          scope.majorId = Number(matchedMajor.id);
        }
      }
    } catch (err) {
      console.error("Gagal resolve scope guru:", err);
    }
  }

  return scope;
}
