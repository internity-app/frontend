"use client";

import React, { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import SchoolDashboardView from "./_components/SchoolDashboardView";

export default function DashboardPage() {
  const { user, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Dashboard Ringkasan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  return (
    <SchoolDashboardView 
      user={user} 
      hasRole={hasRole} 
      hasPermission={hasPermission} 
      authLoading={authLoading} 
    />
  );
}
