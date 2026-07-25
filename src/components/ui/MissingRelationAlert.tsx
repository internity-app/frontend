"use client";

import React from "react";
import { ShieldAlert } from "lucide-react";

export interface MissingRelationAlertProps {
  type?: "company" | "supervisor" | "class" | "major" | "guardian";
  title?: string;
  message?: string;
}

export default function MissingRelationAlert({
  type = "company",
  title,
  message
}: MissingRelationAlertProps) {
  const defaults = {
    company: {
      title: "Akun Belum Tertaut Perusahaan",
      message: "Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi pihak Hubin Sekolah untuk mendaftarkan instansi Anda dan menautkan akun Anda ke mitra industri terkait."
    },
    supervisor: {
      title: "Akun Belum Tertaut Data Pembimbing Sekolah",
      message: "Akun Anda belum ditautkan ke data profil Pembimbing Sekolah. Silakan hubungi Tim Admin Hubin/Sekolah untuk mengaitkan akun Anda."
    },
    class: {
      title: "Akun Belum Tertaut Data Kelas Wajib",
      message: "Akun Anda belum ditautkan ke data Kelas Binaan. Silakan hubungi Tim Kurikulum/Sekolah untuk mengaitkan akun Anda ke kelas binaan."
    },
    major: {
      title: "Akun Belum Tertaut Data Jurusan Wajib",
      message: "Akun Anda belum ditautkan ke data Program Keahlian / Jurusan Binaan. Silakan hubungi Tim Admin Sekolah untuk mengaitkan akun Anda."
    },
    guardian: {
      title: "Akun Belum Tertaut Data Orang Tua / Wali",
      message: "Akun Anda belum ditautkan ke data Wali Siswa. Silakan hubungi Tim Admin Sekolah untuk mengaitkan akun Anda."
    }
  };

  const activeConfig = defaults[type] || defaults.company;
  const finalTitle = title || activeConfig.title;
  const finalMessage = message || activeConfig.message;

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 shadow-xs animate-in fade-in duration-200">
      <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
      <div className="space-y-1">
        <h3 className="text-base font-bold text-amber-800">{finalTitle}</h3>
        <p className="text-sm text-amber-700 leading-relaxed">
          {finalMessage}
        </p>
      </div>
    </div>
  );
}
