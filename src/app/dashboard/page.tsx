"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";

export default function DashboardPage() {
  const { user } = useAuth();

  const primaryRole = user?.roles && user.roles.length > 0
    ? (typeof user.roles[0] === "string" ? user.roles[0] : (user.roles[0] as any).name)
    : "Peran Pengguna";

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-base md:text-2xl font-bold text-zinc-950 tracking-tight">
          Selamat datang kembali, {user?.full_name || "Pengguna"}
        </h1>
        <p className="text-sm md:text-base text-zinc-500">
          Anda masuk sebagai <span className="font-semibold text-zinc-800">{primaryRole}</span>.
        </p>
      </div>
    </div>
  );
}

