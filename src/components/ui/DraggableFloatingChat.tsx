"use client";

import React, { useState, useRef } from "react";
import { MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";

export default function DraggableFloatingChat() {
  const router = useRouter();
  const [position, setPosition] = useState<{ x: number; y: number } | null>(() => {
    if (typeof window === "undefined") return null;
    const defaultX = window.innerWidth - 80;
    const defaultY = window.innerHeight - 80;

    const saved = localStorage.getItem("chat_widget_pos");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const clampedX = Math.min(Math.max(20, parsed.x), window.innerWidth - 70);
        const clampedY = Math.min(Math.max(20, parsed.y), window.innerHeight - 70);
        return { x: clampedX, y: clampedY };
      } catch {
      }
    }
    return { x: defaultX, y: defaultY };
  });

  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const initialPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hasMovedRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!position) return;
    isDraggingRef.current = true;
    hasMovedRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    initialPosRef.current = { ...position };

    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;

    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      hasMovedRef.current = true;
    }

    const newX = Math.min(Math.max(20, initialPosRef.current.x + dx), window.innerWidth - 70);
    const newY = Math.min(Math.max(20, initialPosRef.current.y + dy), window.innerHeight - 70);

    setPosition({ x: newX, y: newY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);

    if (position) {
      localStorage.setItem("chat_widget_pos", JSON.stringify(position));
    }

    if (!hasMovedRef.current) {
      router.push("/dashboard/general/chats");
    }
  };

  if (!position) return null;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        position: "fixed",
        left: `${position.x}px`,
        top: `${position.y}px`,
        touchAction: "none",
      }}
      className="z-50 flex items-center justify-center w-14 h-14 rounded-full border-2 border-primary/20 bg-white text-navy shadow-2xl hover:bg-navy hover:text-white hover:border-navy active:scale-95 transition-colors cursor-grab active:cursor-grabbing group select-none"
      title="Tahan untuk memindahkan, klik untuk buka chat"
    >
      <MessageSquare size={22} className="text-primary group-hover:text-white transition-colors duration-200" />
      <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal opacity-75"></span>
        <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-teal border-2 border-white"></span>
      </span>
    </div>
  );
}
