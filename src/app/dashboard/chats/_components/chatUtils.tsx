import React from "react";
import { ChatRoom, User } from "@/types";

export const getRecipientInfo = (room: ChatRoom, currentUser: User | null) => {
  if (room.type === "private") {
    const recipient = room.members.find((m) => m.id !== currentUser?.id);
    return recipient || { id: 0, full_name: room.creator_name || "User", role_type: "User" };
  }
  return { id: 0, full_name: room.name || "Grup Chat", role_type: "Group" };
};

export const formatMessageTime = (dateStr: string) => {
  try {
    const date = new Date(dateStr);
    return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
};

export const formatMessageDate = (dateStr: string) => {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
  } catch {
    return "";
  }
};

export const renderRoleBadge = (roleType: string | null) => {
  if (!roleType) return null;

  let colorClass = "bg-bg text-navy border-border";
  let displayName = roleType;

  switch (roleType.toLowerCase()) {
    case "siswa":
    case "student":
      colorClass = "bg-blue-50 text-blue-800 border-blue-200";
      displayName = "Siswa";
      break;
    case "pembimbing perusahaan":
    case "mentor":
    case "admin perusahaan":
    case "company":
      colorClass = "bg-emerald-50 text-emerald-800 border-emerald-200";
      displayName = "Industri";
      break;
    case "pembimbing sekolah":
    case "guru pembimbing":
    case "school":
      colorClass = "bg-indigo-50 text-indigo-800 border-indigo-200";
      displayName = "Guru";
      break;
    case "wali kelas":
    case "guardian":
      colorClass = "bg-purple-50 text-purple-800 border-purple-200";
      displayName = "Wali Kelas";
      break;
    case "super admin":
    case "admin":
      colorClass = "bg-rose-50 text-rose-800 border-rose-200";
      displayName = "Admin";
      break;
    case "group":
      colorClass = "bg-amber-50 text-amber-800 border-amber-200";
      displayName = "Grup";
      break;
  }

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider ${colorClass}`}>
      {displayName}
    </span>
  );
};
