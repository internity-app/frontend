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
      <div className={`flex h-full w-full flex-col rounded-2xl border border-zinc-200 bg-white shadow-sm transition-all duration-300 md:w-87.5 lg:w-100 ${
        activeRoomId !== null ? "hidden md:flex" : "flex"
      }`}>
        {/* Panel Header */}
        <div className="p-4 border-b border-zinc-100">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h1 className="text-xl font-bold text-zinc-950 flex items-center gap-2">
              <MessageSquare className="text-zinc-900" size={22} />
              Konsultasi Chat
            </h1>
            {!isSuperAdmin && (
              <button
                onClick={() => setIsNewChatModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-2 text-sm font-semibold transition shadow-sm cursor-pointer"
              >
                <Plus size={16} />
                Chat Baru
              </button>
            )}
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Cari percakapan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-4 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
            />
          </div>
        </div>

        {/* Room List Feed */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isLoadingRooms ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-zinc-500">
              <Loader2 className="animate-spin text-zinc-400" size={24} />
              <span className="text-sm">Memuat daftar percakapan...</span>
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-zinc-500">
              <MessageSquare className="text-zinc-300 mb-2" size={40} />
              <span className="text-base font-medium text-zinc-800">Belum ada percakapan</span>
              <p className="text-sm text-zinc-500 mt-1 max-w-70">
                Mulai percakapan baru dengan menekan tombol &quot;Chat Baru&quot; di atas.
              </p>
            </div>
          ) : (
            filteredRooms.map((room: ChatRoom) => {
              const recipient = getRecipientInfo(room);
              const isSelected = room.id === activeRoomId;
              const hasLastMsg = !!room.last_message;
              
              return (
                <button
                  key={room.id}
                  onClick={() => setActiveRoomId(room.id)}
                  className={`w-full flex items-start gap-3 rounded-xl p-3.5 text-left transition cursor-pointer border ${
                    isSelected
                      ? "bg-zinc-50 border-zinc-300 shadow-sm"
                      : "bg-white border-transparent hover:bg-zinc-50/70 hover:border-zinc-100"
                  }`}
                >
                  {/* Avatar Placeholder */}
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 font-bold border border-zinc-200">
                    {recipient.full_name ? recipient.full_name.charAt(0).toUpperCase() : <UserIcon size={18} />}
                  </div>

                  {/* Room Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-base font-bold text-zinc-950 truncate">
                        {recipient.full_name}
                      </span>
                      {hasLastMsg && (
                        <span className="text-sm text-zinc-400 shrink-0">
                          {formatMessageTime(room.last_message!.created_at)}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm text-zinc-500 truncate flex-1">
                        {hasLastMsg ? room.last_message!.message || "Mengirim lampiran berkas..." : "Belum ada pesan."}
                      </p>
                      <div className="shrink-0">
                        {renderRoleBadge(recipient.role_type)}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT SPLIT PANEL: Message Feed */}
      <div className={`flex h-full flex-1 flex-col rounded-2xl border border-zinc-200 bg-white shadow-sm transition-all duration-300 ${
        activeRoomId === null ? "hidden md:flex" : "flex"
      }`}>
        {activeRoomId === null ? (
          /* Placeholder screen when no chat is open */
          <div className="flex flex-col items-center justify-center flex-1 p-6 text-center bg-zinc-50/30">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-50 text-zinc-400 border border-zinc-100 shadow-sm mb-4">
              <MessageSquare size={32} />
            </div>
            <h3 className="text-lg font-bold text-zinc-950">Konsultasi Chat</h3>
            <p className="text-base text-zinc-500 mt-1 max-w-90">
              Pilih percakapan dari daftar di sebelah kiri atau buat percakapan baru untuk memulai konsultasi dengan Siswa, Guru, maupun Pembimbing Industri.
            </p>
          </div>
        ) : (
          /* Active Chat Room View */
          <>
            {/* Chat Room Header */}
            <div className="flex items-center justify-between gap-4 px-4 py-3.5 border-b border-zinc-100 bg-white z-10">
              <div className="flex items-center gap-3 min-w-0">
                {/* Back Button on Mobile */}
                <button
                  onClick={() => setActiveRoomId(null)}
                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 md:hidden cursor-pointer shrink-0"
                >
                  <ArrowLeft size={20} />
                </button>

                {/* Avatar */}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 font-bold border border-zinc-200">
                  {activeRoomRecipient?.full_name ? activeRoomRecipient.full_name.charAt(0).toUpperCase() : <UserIcon size={16} />}
                </div>

                <div className="min-w-0">
                  <h3 className="text-base font-bold text-zinc-950 truncate">
                    {activeRoomRecipient?.full_name}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    {renderRoleBadge(activeRoomRecipient?.role_type || null)}
                    {/* Status Badge */}
                    <span className="inline-flex items-center gap-1">
                      <span className={`h-2 w-2 rounded-full ${isWsActive ? "bg-emerald-500" : "bg-amber-500 animate-pulse"}`}></span>
                      <span className="text-sm text-zinc-500 font-medium">
                        {isWsActive ? "Real-time" : "Auto-syncing"}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Chat Messages Feed List */}
            <div className="flex-1 overflow-y-auto p-4 bg-zinc-50/20 space-y-4">
              {isLoadingMessages ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-zinc-500">
                  <Loader2 className="animate-spin text-zinc-400" size={24} />
                  <span className="text-sm">Memuat pesan...</span>
                </div>
              ) : chronologicalMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-zinc-400 py-12">
                  <MessageSquare size={36} className="text-zinc-300 mb-2" />
                  <span className="text-base font-medium">Belum ada pesan di percakapan ini</span>
                  <p className="text-sm mt-1">Ketikkan sesuatu di bawah untuk memulai obrolan.</p>
                </div>
              ) : (
                <>
                  {chronologicalMessages.map((msg: ChatMessage, index) => {
                    const isOwnMessage = msg.sender?.id === currentUser?.id;
                    
                    // Group messages by date helper
                    const prevMsg = index > 0 ? chronologicalMessages[index - 1] : null;
                    const showDateHeader = !prevMsg || 
                      new Date(prevMsg.created_at).toDateString() !== new Date(msg.created_at).toDateString();

                    return (
                      <div key={msg.id} className="space-y-3">
                        {showDateHeader && (
                          <div className="flex justify-center my-4">
                            <span className="bg-zinc-100 text-zinc-600 px-3 py-1 rounded-lg text-sm font-semibold border border-zinc-200/40">
                              {formatMessageDate(msg.created_at)}
                            </span>
                          </div>
                        )}

                        <div className={`flex w-full ${isOwnMessage ? "justify-end" : "justify-start"}`}>
                          <div className="max-w-[75%] md:max-w-[60%] flex flex-col gap-1">
                            {/* Sender Info for group context */}
                            {!isOwnMessage && activeRoom?.type === "group" && (
                              <span className="text-sm font-bold text-zinc-600 pl-1">
                                {msg.sender?.full_name}
                              </span>
                            )}

                            {/* Message Bubble */}
                            <div className={`rounded-2xl px-4 py-3 text-base shadow-sm border ${
                              isOwnMessage
                                ? "bg-zinc-900 text-white border-zinc-900"
                                : "bg-white text-zinc-900 border-zinc-200/65"
                            }`}>
                              {/* Message text */}
                              {msg.message && (
                                <p className="leading-relaxed whitespace-pre-wrap wrap-break-words">{msg.message}</p>
                              )}

                              {/* Attachment file */}
                              {msg.attachment && (
                                <div className={`mt-2.5 rounded-xl border p-3 flex items-center justify-between gap-3 ${
                                  isOwnMessage
                                    ? "bg-zinc-800 border-zinc-700/50 text-white"
                                    : "bg-zinc-50 border-zinc-200 text-zinc-900"
                                }`}>
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <FileText size={20} className="shrink-0 text-zinc-400" />
                                    <span className="text-sm font-medium truncate">
                                      {msg.attachment.file_name}
                                    </span>
                                  </div>
                                  <a
                                    href={getFileUrl(msg.attachment.file_path)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download
                                    className="p-1.5 rounded-lg hover:bg-zinc-700/40 transition shrink-0 cursor-pointer"
                                    title="Unduh lampiran"
                                  >
                                    <Download size={18} className="text-zinc-400 hover:text-zinc-200" />
                                  </a>
                                </div>
                              )}

                              {/* Timestamp */}
                              <div className={`text-right text-sm mt-1.5 font-medium ${
                                isOwnMessage ? "text-zinc-400" : "text-zinc-500"
                              }`}>
                                {formatMessageTime(msg.created_at)}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {/* Anchor for auto scroll */}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Selected File Preview Banner */}
            {selectedFile && (
              <div className="px-4 py-2 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 min-w-0 text-zinc-700">
                  <FileText size={18} className="shrink-0 text-zinc-500" />
                  <span className="text-sm font-semibold truncate">{selectedFile.name}</span>
                  <span className="text-sm text-zinc-400 shrink-0">
                    ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="p-1 rounded-full text-zinc-400 hover:bg-zinc-200 hover:text-zinc-800 transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Chat Input Box Form or Read-Only Banner */}
            {isSuperAdmin ? (
              <div className="bg-zinc-100 p-4 text-center text-sm font-semibold text-zinc-500 border-t border-zinc-200">
                Mode Baca Saja (Super Admin) - Anda tidak dapat mengirim pesan.
              </div>
            ) : (
              <form onSubmit={handleSendMessage} className="p-4 border-t border-zinc-100 bg-white">
                <div className="flex items-center gap-2 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-1.5 focus-within:border-zinc-400 focus-within:bg-white transition">
                  {/* File Attachment Input (hidden) */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 rounded-lg transition shrink-0 cursor-pointer"
                    title="Lampirkan berkas (jpg, png, pdf, doc, max 10MB)"
                  >
                    <Paperclip size={20} />
                  </button>

                  {/* Text Message Field */}
                  <input
                    type="text"
                    placeholder="Ketik pesan konsultasi Anda di sini..."
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    className="flex-1 bg-transparent border-0 py-2 text-base text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-0"
                  />

                  {/* Submit button */}
                  <button
                    type="submit"
                    disabled={sendMessageMutation.isPending || (!messageText.trim() && !selectedFile)}
                    className="p-2 text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:hover:bg-zinc-900 rounded-lg transition shrink-0 cursor-pointer"
                  >
                    {sendMessageMutation.isPending ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Send size={18} />
                    )}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>

      {/* NEW CHAT / CONTACT SELECTOR MODAL (Backdrop Click Auto-Closes) */}
      {isNewChatModalOpen && (
        <div 
          onClick={(e) => { if (e.target === e.currentTarget) setIsNewChatModalOpen(false); }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm"
        >
          <div className="w-full max-w-md flex flex-col rounded-2xl border border-zinc-200 bg-white shadow-xl max-h-[80vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 shrink-0">
              <h3 className="text-lg font-bold text-zinc-950">Mulai Chat Baru</h3>
              <button
                onClick={() => setIsNewChatModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Search contacts bar */}
            <div className="p-4 border-b border-zinc-100 shrink-0">
              <div className="relative">
                <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Cari nama kontak..."
                  value={contactSearchQuery}
                  onChange={(e) => setContactSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-4 py-2.5 text-sm text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
                />
              </div>
            </div>

            {/* Contacts list */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1 min-h-50">
              {isLoadingUsers ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3 text-zinc-500">
                  <Loader2 className="animate-spin text-zinc-400" size={24} />
                  <span className="text-sm">Memuat kontak...</span>
                </div>
              ) : filteredContacts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-zinc-500">
                  <UserIcon className="text-zinc-300 mb-2" size={32} />
                  <span className="text-base font-semibold">Kontak tidak ditemukan</span>
                  <p className="text-sm text-zinc-400 mt-0.5">
                    Tidak ada pengguna aktif lain dengan nama tersebut.
                  </p>
                </div>
              ) : (
                filteredContacts.map((contact: User) => (
                  <button
                    key={contact.id}
                    disabled={createPrivateRoomMutation.isPending}
                    onClick={() => handleStartChat(contact.id)}
                    className="w-full flex items-center gap-3 rounded-xl p-3 text-left hover:bg-zinc-50 border border-transparent hover:border-zinc-100/50 transition cursor-pointer disabled:opacity-50"
                  >
                    {/* Avatar */}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 font-bold border border-zinc-200">
                      {contact.full_name ? contact.full_name.charAt(0).toUpperCase() : <UserIcon size={16} />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="text-base font-bold text-zinc-950 block truncate">
                        {contact.full_name}
                      </span>
                      <span className="text-sm text-zinc-500 truncate block">
                        {contact.email}
                      </span>
                    </div>

                    <div className="shrink-0">
                      {contact.roles && contact.roles.length > 0 && renderRoleBadge(contact.roles[0].name || null)}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
