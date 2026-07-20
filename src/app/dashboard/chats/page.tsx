"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { 
  MessageSquare, 
  Plus, 
  Search, 
  Send, 
  Paperclip, 
  FileText, 
  Image as ImageIcon, 
  ArrowLeft, 
  Download, 
  User as UserIcon, 
  X, 
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { 
  useChatRoomsQuery, 
  useChatMessagesQuery 
} from "@/hooks/queries/useChatQueries";
import { 
  useCreatePrivateRoomMutation, 
  useSendMessageMutation 
} from "@/hooks/mutations/useChatMutations";
import { useAllUsersQuery } from "@/hooks/queries/useUserQueries";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";
import { getEcho } from "@/lib/echo";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { ChatRoom, ChatMessage, ChatMember, User } from "@/types";
import NewChatModal from "./_components/NewChatModal";
import ChatSidebar from "./_components/ChatSidebar";
import ChatWindow from "./_components/ChatWindow";

export default function ChatsPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { user: currentUser, hasRole, isLoading: authLoading } = useAuth();

  const isAllowed = useMemo(() => {
    if (!currentUser) return false;
    return (
      hasRole("Super Admin") ||
      hasRole("Siswa") ||
      hasRole("Pembimbing Sekolah") ||
      hasRole("Guru") ||
      hasRole("Pembimbing Perusahaan") ||
      hasRole("Mitra Perusahaan") ||
      hasRole("Admin Pembimbing Perusahaan") ||
      hasRole("Admin Perusahaan")
    );
  }, [currentUser, hasRole]);

  const isSuperAdmin = useMemo(() => {
    return hasRole("Super Admin");
  }, [hasRole]);

  useEffect(() => {
    if (!authLoading && currentUser && !isAllowed) {
      router.push("/dashboard");
    }
  }, [authLoading, currentUser, isAllowed, router]);

  // State variables
  const [activeRoomId, setActiveRoomId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [messageText, setMessageText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [contactSearchQuery, setContactSearchQuery] = useState("");
  const [isWsActive, setIsWsActive] = useState(false);
  
  // Scroll reference for chat feed
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Queries
  const { 
    data: roomsData, 
    isLoading: isLoadingRooms 
  } = useChatRoomsQuery(1, 100, {
    refetchInterval: isWsActive ? 30000 : 5000 // slower fallback if WS is active
  });

  const { 
    data: messagesData, 
    isLoading: isLoadingMessages 
  } = useChatMessagesQuery(activeRoomId, 1, 50, {
    refetchInterval: isWsActive ? false : 5000,
    enabled: activeRoomId !== null
  });

  const { 
    data: allUsers, 
    isLoading: isLoadingUsers 
  } = useAllUsersQuery(isNewChatModalOpen);

  const {
    data: placementsData
  } = usePlacementsQuery(1, 1000, "", "", "", "", "", isNewChatModalOpen);

  // Mutations
  const createPrivateRoomMutation = useCreatePrivateRoomMutation();
  const sendMessageMutation = useSendMessageMutation();

  // Initialize Laravel Echo WebSocket listener
  useEffect(() => {
    const token = localStorage.getItem("access_token") || sessionStorage.getItem("access_token");
    const echo = getEcho(token);
    if (echo) {
      setIsWsActive(true);
    } else {
      setIsWsActive(false);
    }
  }, []);

  // Listen to active room events
  useEffect(() => {
    const token = localStorage.getItem("access_token") || sessionStorage.getItem("access_token");
    const echo = getEcho(token);
    if (!echo || !activeRoomId) return;

    // Subscribing to the private channel defined in Laravel
    const channel = echo.private(`chat.room.${activeRoomId}`)
      .listen(".App.Events.MessageSent", (e: any) => {
        // Optimistically update / invalidate cache on message arrival
        queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CHAT_MESSAGES, activeRoomId] });
        queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CHAT_ROOMS] });
      })
      .listen("MessageSent", (e: any) => {
        queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CHAT_MESSAGES, activeRoomId] });
        queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CHAT_ROOMS] });
      });

    return () => {
      echo.leave(`chat.room.${activeRoomId}`);
    };
  }, [activeRoomId, queryClient]);

  // Auto scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messagesData?.data, activeRoomId]);

  // Recipient helper
  const getRecipientInfo = (room: ChatRoom) => {
    if (room.type === "private") {
      const recipient = room.members.find((m) => m.id !== currentUser?.id);
      return recipient || { id: 0, full_name: room.creator_name || "User", role_type: "User" };
    }
    return { id: 0, full_name: "Grup Chat", role_type: "Group" };
  };

  // Filtered rooms list
  const filteredRooms = useMemo(() => {
    if (!roomsData?.data) return [];
    return roomsData.data.filter((room: ChatRoom) => {
      const recipient = getRecipientInfo(room);
      return recipient.full_name.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [roomsData?.data, searchQuery, currentUser]);

  // Filtered contacts list
  const filteredContacts = useMemo(() => {
    if (!allUsers) return [];
    const placements = placementsData?.data || [];

    const hasRole = (roleName: string) => {
      return currentUser?.roles?.some((r: any) => {
        const name = typeof r === "string" ? r : r.name;
        return name?.toLowerCase() === roleName.toLowerCase();
      });
    };

    const isStudent = hasRole("Siswa");
    const isSchoolSupervisor = hasRole("Pembimbing Sekolah");
    const isCompanySupervisor = hasRole("Pembimbing Perusahaan") || hasRole("Mitra Perusahaan") || hasRole("Admin Perusahaan");

    return allUsers.filter((u: User) => {
      // Exclude self
      if (u.id === currentUser?.id) return false;

      // Filter by search query
      if (contactSearchQuery && !u.full_name.toLowerCase().includes(contactSearchQuery.toLowerCase())) {
        return false;
      }

      // Check if target user is Admin/Super Admin/Hubin/Kepala Sekolah/Kaprog/Wali Kelas (always allow chatting with them)
      const targetRoles = u.roles?.map((r: any) => typeof r === "string" ? r : r.name) || [];
      const targetIsAdminOrCoordinator = targetRoles.some((name: string) => {
        const lower = name.toLowerCase();
        return (
          lower === "super admin" ||
          lower === "hubin" ||
          lower === "kepala sekolah" ||
          lower === "kaprog/kaprodi" ||
          lower === "wali kelas"
        );
      });
      if (targetIsAdminOrCoordinator) return true;

      // 1. SISWA (Student) -> Can only chat with their assigned School Supervisor and Company Supervisor
      if (isStudent) {
        const studentPlacement = placements.find((p: any) => p.student?.user_id === currentUser?.id);
        if (!studentPlacement) return false;

        const schoolSupervisorUserId = studentPlacement.school_supervisor?.user_id;
        const companySupervisorUserId = studentPlacement.company_supervisor?.user_id;

        return u.id === schoolSupervisorUserId || u.id === companySupervisorUserId;
      }

      // 2. PEMBIMBING SEKOLAH (Guru) -> Can only chat with their guided students
      if (isSchoolSupervisor) {
        const supervisorPlacements = placements.filter((p: any) => p.school_supervisor?.user_id === currentUser?.id);
        const guidedStudentUserIds = supervisorPlacements.map((p: any) => p.student?.user_id).filter(Boolean);

        return guidedStudentUserIds.includes(u.id);
      }

      // 3. PEMBIMBING PERUSAHAAN -> Can only chat with their guided students
      if (isCompanySupervisor) {
        const companySupervisorPlacements = placements.filter((p: any) => p.company_supervisor?.user_id === currentUser?.id);
        const guidedStudentUserIds = companySupervisorPlacements.map((p: any) => p.student?.user_id).filter(Boolean);

        return guidedStudentUserIds.includes(u.id);
      }

      // Default: Allow for Super Admins / Hubin etc.
      return true;
    });
  }, [allUsers, contactSearchQuery, currentUser, placementsData]);

  // Active room object
  const activeRoom = useMemo(() => {
    if (!roomsData?.data || !activeRoomId) return null;
    return roomsData.data.find((r) => r.id === activeRoomId) || null;
  }, [roomsData?.data, activeRoomId]);

  const activeRoomRecipient = useMemo(() => {
    if (!activeRoom) return null;
    return getRecipientInfo(activeRoom);
  }, [activeRoom]);

  // Sort messages chronologically (oldest first for display feed)
  const chronologicalMessages = useMemo(() => {
    if (!messagesData?.data) return [];
    // Laravel usually returns latest first, so reverse it
    return [...messagesData.data].reverse();
  }, [messagesData?.data]);

  // Format date helper
  const formatMessageTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  const formatMessageDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
    } catch {
      return "";
    }
  };

  // Start new private room chat
  const handleStartChat = (recipientId: number) => {
    createPrivateRoomMutation.mutate(recipientId, {
      onSuccess: (room: ChatRoom) => {
        setActiveRoomId(room.id);
        setIsNewChatModalOpen(false);
        setContactSearchQuery("");
      }
    });
  };

  // File URL parser helper
  const getFileUrl = (filePath: string) => {
    if (filePath.startsWith("http")) return filePath;
    const baseUrl = "http://140.245.108.151";
    return `${baseUrl}/storage/${filePath}`;
  };

  // File attachment selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        alert("Ukuran berkas maksimum adalah 10 MB.");
        return;
      }
      setSelectedFile(file);
    }
  };

  // Send message submit
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoomId) return;
    if (!messageText.trim() && !selectedFile) return;

    const formData = new FormData();
    if (messageText.trim()) {
      formData.append("message", messageText.trim());
    }
    if (selectedFile) {
      formData.append("attachment_file", selectedFile);
    }

    // Clear inputs locally first for speed
    const prevText = messageText;
    const prevFile = selectedFile;
    setMessageText("");
    setSelectedFile(null);

    sendMessageMutation.mutate(
      { roomId: activeRoomId, payload: formData },
      {
        onError: () => {
          // Restore inputs if sending failed
          setMessageText(prevText);
          setSelectedFile(prevFile);
          alert("Gagal mengirim pesan. Silakan coba lagi.");
        }
      }
    );
  };

  // Render role type badge
  const renderRoleBadge = (roleType: string | null) => {
    if (!roleType) return null;
    
    let colorClass = "bg-zinc-100 text-zinc-800 border-zinc-200";
    let displayName = roleType;

    switch (roleType.toLowerCase()) {
      case "siswa":
        colorClass = "bg-blue-50 text-blue-800 border-blue-200";
        displayName = "Siswa";
        break;
      case "pembimbing perusahaan":
      case "mentor":
      case "admin perusahaan":
        colorClass = "bg-emerald-50 text-emerald-800 border-emerald-200";
        displayName = "Industri";
        break;
      case "pembimbing sekolah":
      case "guru pembimbing":
        colorClass = "bg-indigo-50 text-indigo-800 border-indigo-200";
        displayName = "Guru";
        break;
      case "wali kelas":
        colorClass = "bg-purple-50 text-purple-800 border-purple-200";
        displayName = "Wali Kelas";
        break;
      case "super admin":
        colorClass = "bg-rose-50 text-rose-800 border-rose-200";
        displayName = "Admin";
        break;
    }

    return (
      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-sm font-semibold ${colorClass}`}>
        {displayName}
      </span>
    );
  };

  return (
    <div className="flex h-[calc(100vh-140px)] w-full gap-4 overflow-hidden p-1">
      {/* LEFT SPLIT PANEL: Chat Rooms List */}
      <ChatSidebar
        activeRoomId={activeRoomId}
        setActiveRoomId={setActiveRoomId}
        isSuperAdmin={isSuperAdmin}
        setIsNewChatModalOpen={setIsNewChatModalOpen}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        isLoadingRooms={isLoadingRooms}
        filteredRooms={filteredRooms}
        getRecipientInfo={getRecipientInfo}
        formatMessageTime={formatMessageTime}
        renderRoleBadge={renderRoleBadge}
      />

      {/* RIGHT SPLIT PANEL: Message Feed */}
      <ChatWindow
        activeRoomId={activeRoomId}
        setActiveRoomId={setActiveRoomId}
        activeRoom={activeRoom}
        activeRoomRecipient={activeRoomRecipient}
        isWsActive={isWsActive}
        isLoadingMessages={isLoadingMessages}
        chronologicalMessages={chronologicalMessages}
        currentUser={currentUser}
        formatMessageTime={formatMessageTime}
        formatMessageDate={formatMessageDate}
        getFileUrl={getFileUrl}
        messagesEndRef={messagesEndRef}
        selectedFile={selectedFile}
        setSelectedFile={setSelectedFile}
        isSuperAdmin={isSuperAdmin}
        handleSendMessage={handleSendMessage}
        fileInputRef={fileInputRef}
        handleFileChange={handleFileChange}
        messageText={messageText}
        setMessageText={setMessageText}
        isSendingMessage={sendMessageMutation.isPending}
        renderRoleBadge={renderRoleBadge}
      />

      {/* NEW CHAT / CONTACT SELECTOR MODAL (Backdrop Click Auto-Closes) */}
      <NewChatModal
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        contactSearchQuery={contactSearchQuery}
        setContactSearchQuery={setContactSearchQuery}
        isLoadingUsers={isLoadingUsers}
        filteredContacts={filteredContacts}
        onStartChat={handleStartChat}
        isCreating={createPrivateRoomMutation.isPending}
        renderRoleBadge={renderRoleBadge}
      />
    </div>
  );
}
