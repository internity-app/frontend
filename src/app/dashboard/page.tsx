"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import SchoolDashboardView from "./_components/SchoolDashboardView";
import CompanyDashboardView from "./_components/CompanyDashboardView";

export default function DashboardPage() {
  const { user, hasRole, hasPermission, hasRoleType, isLoading: authLoading } = useAuth();

  const isCompanyUser = hasRoleType("company");

  if (isCompanyUser) {
    return <CompanyDashboardView user={user} hasRole={hasRole} authLoading={authLoading} />;
  }

  return (
    <SchoolDashboardView 
      user={user} 
      hasRole={hasRole} 
      hasPermission={hasPermission} 
      authLoading={authLoading} 
    />
  );
}
