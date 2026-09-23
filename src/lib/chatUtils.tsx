import React from "react";
import { ChatRoom, ChatMember, User } from "@/types";
import Badge from "@/components/ui/Badge";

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

  let variant: "neutral" | "success" | "danger" | "warning" | "info" = "neutral";
  let displayName = roleStr;

  switch (roleStr.toLowerCase()) {
    case "siswa":
    case "student":
      variant = "info";
      displayName = "Siswa";
      break;
    case "pembimbing perusahaan":
    case "mentor":
    case "admin perusahaan":
    case "company":
      variant = "success";
      displayName = "Industri";
      break;
    case "pembimbing sekolah":
    case "guru pembimbing":
    case "school":
      variant = "neutral";
      displayName = "Guru";
      break;
    case "wali kelas":
    case "guardian":
      variant = "warning";
      displayName = "Wali Kelas";
      break;
    case "super admin":
    case "admin":
      variant = "danger";
      displayName = "Admin";
      break;
    case "group":
      variant = "warning";
      displayName = "Grup";
      break;
  }

  return (
    <Badge variant={variant} className="uppercase font-bold tracking-wider rounded-full text-[9px] px-1.5 py-0.5">
      {displayName}
    </Badge>
  );
}
