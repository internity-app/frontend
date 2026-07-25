"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import SchoolDashboardView from "./_components/SchoolDashboardView";

export default function DashboardPage() {
  const { user, hasRole, hasPermission, isLoading: authLoading } = useAuth();

  return (
    <SchoolDashboardView 
      user={user} 
      hasRole={hasRole} 
      hasPermission={hasPermission} 
      authLoading={authLoading} 
    />
  );
}
