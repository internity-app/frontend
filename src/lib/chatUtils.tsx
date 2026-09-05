import React from "react";
import { ChatRoom, ChatMember, User } from "@/types";

export function getRecipientInfo(
  room: ChatRoom,
  currentUser: { id: number; full_name?: string } | User | null
): ChatMember {
  if (room.type === "private") {
    const recipient = room.members?.find((m) => m.id !== currentUser?.id);
    return (
      recipient || {
        id: 0,
        full_name: room.creator_name || "User",
        role_type: "User",
      }
    );
  }
  return {
    id: 0,
    full_name: room.name || "Grup Chat",
    role_type: "Group",
  };
}

export function formatMessageTime(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function formatMessageDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Hari Ini";
    }
    if (date.toDateString() === yesterday.toDateString()) {
      return "Kemarin";
    }

    return date.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
    });
  } catch {
    return "";
  }
}

export function renderRoleBadge(
  roleType: string | { name: string; id?: number } | null | undefined
): React.ReactNode {
  if (!roleType) return null;

  const roleStr = typeof roleType === "string" ? roleType : roleType.name;
  if (!roleStr) return null;

  let colorClass = "bg-bg text-navy border-border";
  let displayName = roleStr;

  switch (roleStr.toLowerCase()) {
    case "siswa":
    case "student":
      colorClass = "bg-info/10 text-info border-info/20";
      displayName = "Siswa";
      break;
    case "pembimbing perusahaan":
    case "mentor":
    case "admin perusahaan":
    case "company":
      colorClass = "bg-success/10 text-success border-success/20";
      displayName = "Industri";
      break;
    case "pembimbing sekolah":
    case "guru pembimbing":
    case "school":
      colorClass = "bg-primary/10 text-primary border-primary/20";
      displayName = "Guru";
      break;
    case "wali kelas":
    case "guardian":
      colorClass = "bg-purple-500/10 text-purple-600 border-purple-500/20";
      displayName = "Wali Kelas";
      break;
    case "super admin":
    case "admin":
      colorClass = "bg-danger/10 text-danger border-danger/20";
      displayName = "Admin";
      break;
    case "group":
      colorClass = "bg-warning/10 text-warning border-warning/20";
      displayName = "Grup";
      break;
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs uppercase font-bold tracking-wider ${colorClass}`}
    >
      {displayName}
    </span>
  );
}
