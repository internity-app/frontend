"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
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
import { api } from "@/lib/api";
import Toast from "@/components/ui/Toast";
import { getEcho } from "@/lib/echo";
import { getStorageUrl } from "@/lib/utils";
import { ChatRoom, ChatMessage, ChatMember, User } from "@/types";
import NewChatModal from "./_components/NewChatModal";
import ChatSidebar from "./_components/ChatSidebar";
import ChatWindow from "./_components/ChatWindow";

export default function ChatsPage() {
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

  const [toast, setToast] = useState({ isOpen: false, title: "", message: "", type: "error" as const });

  // State variables
  const [activeRoomId, setActiveRoomId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [messageText, setMessageText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [contactSearchQuery, setContactSearchQuery] = useState("");
  const [isWsActive, setIsWsActive] = useState(false);

  const [isCreating, setIsCreating] = useState(false);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const isCreatingRef = useRef(false);
  const isSendingMessageRef = useRef(false);
  
  // Scroll reference for chat feed
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [roomsData, setRoomsData] = useState<{ data: ChatRoom[]; meta: any }>({ data: [], meta: {} });
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);

  const [messagesData, setMessagesData] = useState<{ data: ChatMessage[]; meta: any }>({ data: [], meta: {} });
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  const [placementsData, setPlacementsData] = useState<any>({ data: [] });

  // 1. Fetch Chat Rooms
  const fetchRooms = async () => {
    if (authLoading || !currentUser) return;
    try {
      const res = await api.get("/v1/chats/rooms", {
        params: { page: 1, per_page: 10 },
      });
      const responseData = res.data?.data || res.data || {};
      const data: ChatRoom[] = responseData.data || [];
      const meta = {
        current_page: responseData.current_page || 1,
        last_page: responseData.last_page || 1,
        total: responseData.total || 0,
        per_page: responseData.per_page || 100,
      };
      setRoomsData({ data, meta });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingRooms(false);
    }
  };

  // 2. Fetch Messages for active room
  const fetchMessages = async (roomId: number) => {
    if (!roomId) return;
    try {
      const res = await api.get(`/v1/chats/rooms/${roomId}/messages`, {
        params: { page: 1, per_page: 10 },
      });
      const responseData = res.data?.data || res.data || {};
      const data: ChatMessage[] = responseData.data || [];
      const meta = {
        current_page: responseData.current_page || 1,
        last_page: responseData.last_page || 1,
        total: responseData.total || 0,
        per_page: responseData.per_page || 50,
      };
      setMessagesData({ data, meta });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // Initial fetch and polling for rooms
  useEffect(() => {
    fetchRooms();
    const interval = setInterval(() => {
      fetchRooms();
    }, isWsActive ? 30000 : 5000);
    return () => clearInterval(interval);
  }, [authLoading, currentUser, isWsActive]);

  // Initial fetch and polling for active room messages
  useEffect(() => {
    if (!activeRoomId) return;
    setIsLoadingMessages(true);
    fetchMessages(activeRoomId);

    if (!isWsActive) {
      const interval = setInterval(() => {
        fetchMessages(activeRoomId);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [activeRoomId, isWsActive]);

  // Fetch users & placements when new chat modal opens
  useEffect(() => {
    if (!isNewChatModalOpen) return;
    let isMounted = true;

    const fetchContacts = async () => {
      try {
        setIsLoadingUsers(true);
        const [usersRes, placementsRes] = await Promise.all([
          api.get("/v1/system/users", { params: { per_page: 10 } }),
          api.get("/v1/school/placements", { params: { page: 1, per_page: 10 } })
        ]);
        if (!isMounted) return;
        setAllUsers(usersRes.data?.data || usersRes.data || []);
        const pData = placementsRes.data?.data || placementsRes.data || [];
        setPlacementsData({ data: Array.isArray(pData) ? pData : pData.data || [] });
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setIsLoadingUsers(false);
      }
    };

    fetchContacts();
    return () => { isMounted = false; };
  }, [isNewChatModalOpen]);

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
        fetchMessages(activeRoomId);
        fetchRooms();
      })
      .listen("MessageSent", (e: any) => {
        fetchMessages(activeRoomId);
        fetchRooms();
      });

    return () => {
      echo.leave(`chat.room.${activeRoomId}`);
    };
  }, [activeRoomId]);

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

    const checkRole = (roleName: string) => {
      return currentUser?.roles?.some((r: any) => {
        const name = typeof r === "string" ? r : r.name;
        return name?.toLowerCase() === roleName.toLowerCase();
      });
    };

    const isStudent = checkRole("Siswa");
    const isSchoolSupervisor = checkRole("Pembimbing Sekolah");
    const isCompanySupervisor = checkRole("Pembimbing Perusahaan") || checkRole("Mitra Perusahaan") || checkRole("Admin Perusahaan");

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
  const handleStartChat = async (recipientId: number) => {
    if (isCreatingRef.current) return;
    isCreatingRef.current = true;
    setIsCreating(true);

    try {
      const res = await api.post("/v1/chats/rooms/private", {
        recipient_id: recipientId,
      });
      const room: ChatRoom = res.data?.data || res.data;
      setActiveRoomId(room.id);
      setIsNewChatModalOpen(false);
      setContactSearchQuery("");
      fetchRooms();
    } catch (err) {
      console.error(err);
      setToast({ isOpen: true, title: "Gagal", message: "Gagal membuat percakapan.", type: "error" });
    } finally {
      isCreatingRef.current = false;
      setIsCreating(false);
    }
  };

  // File URL parser helper
  const getFileUrl = (filePath: string) => {
    return getStorageUrl(filePath);
  };

  // File attachment selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        setToast({ isOpen: true, title: "Gagal", message: "Ukuran berkas maksimum adalah 10 MB.", type: "error" });
        return;
      }
      setSelectedFile(file);
    }
  };

  // Send message submit
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSendingMessageRef.current || !activeRoomId) return;
    if (!messageText.trim() && !selectedFile) return;

    isSendingMessageRef.current = true;
    setIsSendingMessage(true);

    const formData = new FormData();
    if (messageText.trim()) {
      formData.append("message", messageText.trim());
    }
    if (selectedFile) {
      formData.append("attachment", selectedFile);
    }

    try {
      await api.post(`/v1/chats/rooms/${activeRoomId}/messages`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setMessageText("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      fetchMessages(activeRoomId);
      fetchRooms();
    } catch (err) {
      console.error(err);
      setToast({ isOpen: true, title: "Gagal", message: "Gagal mengirim pesan.", type: "error" });
    } finally {
      isSendingMessageRef.current = false;
      setIsSendingMessage(false);
    }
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
        isSendingMessage={isSendingMessage}
        renderRoleBadge={renderRoleBadge}
      />

      <Toast
        isOpen={toast.isOpen}
        title={toast.title}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, isOpen: false }))}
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
        isCreating={isCreating}
        renderRoleBadge={renderRoleBadge}
      />
    </div>
  );
}
