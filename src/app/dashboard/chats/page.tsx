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
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";
import Toast from "@/components/ui/Toast";
import { getEcho } from "@/lib/echo";
import PermissionGate from "@/components/auth/PermissionGate";
import { getAccessToken } from "@/lib/authToken";
import { getStorageUrl } from "@/lib/utils";
import { ChatRoom, ChatMessage, ChatMember, User } from "@/types";
import NewChatModal from "./_components/NewChatModal";
import ChatSidebar from "./_components/ChatSidebar";
import ChatWindow from "./_components/ChatWindow";

export default function ChatsPage() {
  const router = useRouter();
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Konsultasi Chat");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const isAllowed = useMemo(() => {
    if (!currentUser) return false;
    return hasRole("Super Admin") || hasPermission("chat-messenger:read") || hasPermission("chats:read");
  }, [currentUser, hasRole, hasPermission]);

  const isReadOnly = useMemo(() => {
    // Super Admin is strictly for monitoring existing chats (Read-Only mode)
    if (hasRole("Super Admin")) return true;

    const canCreateOrUpdate =
      hasPermission("chat-messenger:create") ||
      hasPermission("chat-messenger:update") ||
      hasPermission("chats:create") ||
      hasPermission("chats:update");
    return !canCreateOrUpdate;
  }, [hasRole, hasPermission]);

  const [toast, setToast] = useState({ isOpen: false, title: "", message: "", type: "error" as "success" | "info" | "error" });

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
        params: { page: 1, per_page: 100 },
      });
      const raw = res.data;
      let data: ChatRoom[] = [];
      let meta = { current_page: 1, last_page: 1, total: 0, per_page: 100 };

      if (Array.isArray(raw)) {
        data = raw;
      } else if (raw && Array.isArray(raw.data)) {
        data = raw.data;
        meta = {
          current_page: raw.current_page || 1,
          last_page: raw.last_page || 1,
          total: raw.total || data.length,
          per_page: raw.per_page || 100,
        };
      }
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
        params: { page: 1, per_page: 100 },
      });
      const raw = res.data;
      let data: ChatMessage[] = [];
      let meta = { current_page: 1, last_page: 1, total: 0, per_page: 100 };

      if (Array.isArray(raw)) {
        data = raw;
      } else if (raw && Array.isArray(raw.data)) {
        data = raw.data;
        meta = {
          current_page: raw.current_page || 1,
          last_page: raw.last_page || 1,
          total: raw.total || data.length,
          per_page: raw.per_page || 100,
        };
      }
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

  // Fetch contacts from backend when new chat modal opens or search query changes
  // BE requires `search` param (min:2 chars), so only call when query meets that requirement
  useEffect(() => {
    if (!isNewChatModalOpen) {
      setAllUsers([]);
      setIsLoadingUsers(false);
      return;
    }
    
    if (contactSearchQuery.trim().length < 2) {
      setAllUsers([]);
      setIsLoadingUsers(false);
      return;
    }

    let isMounted = true;

    const fetchContacts = async () => {
      try {
        setIsLoadingUsers(true);
        const res = await api.get("/v1/chats/contacts", { params: { search: contactSearchQuery.trim() } });
        if (!isMounted) return;
        setAllUsers(res.data?.data || res.data || []);
      } catch (err: any) {
        console.error(err);
        if (err?.response?.status === 422) {
          setToast({ isOpen: true, title: "Pencarian Kontak", message: "Ketik minimal 3 karakter untuk mencari kontak.", type: "info" });
        }
      } finally {
        if (isMounted) setIsLoadingUsers(false);
      }
    };

    const debounceTimer = setTimeout(fetchContacts, 300);
    return () => { isMounted = false; clearTimeout(debounceTimer); };
  }, [isNewChatModalOpen, contactSearchQuery]);

  // Initialize Laravel Echo WebSocket listener
  useEffect(() => {
    const token = getAccessToken();
    const echo = getEcho(token);
    if (echo) {
      setIsWsActive(true);
    } else {
      setIsWsActive(false);
    }
  }, []);

  // Listen to active room events
  useEffect(() => {
    const token = getAccessToken();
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

  // Filtered contacts list (scoped by placement relationship & 3 allowed role types)
  const filteredContacts = useMemo(() => {
    if (!allUsers) return [];
    const allowedRoleKeywords = ["siswa", "pembimbing", "guru", "sekolah", "perusahaan", "dudi", "wali", "admin", "super admin"];

    return allUsers.filter((u: User) => {
      if (u.id === currentUser?.id) return false;
      if (contactSearchQuery && !u.full_name.toLowerCase().includes(contactSearchQuery.toLowerCase())) {
        return false;
      }

      // Check if contact user belongs to one of the 3 placement-bound role types
      const userRoles = u.roles ? u.roles.map((r: any) => (typeof r === "string" ? r.toLowerCase() : r.name?.toLowerCase() || "")) : [];
      const hasAllowedRole = userRoles.some((roleName) =>
        allowedRoleKeywords.some((kw) => roleName.includes(kw))
      );

      return hasAllowedRole;
    });
  }, [allUsers, contactSearchQuery, currentUser]);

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
      if (room && room.id) {
        setRoomsData((prev) => {
          const existingIdx = prev.data.findIndex((r) => r.id === room.id);
          if (existingIdx >= 0) {
            const updated = [...prev.data];
            updated[existingIdx] = room;
            return { ...prev, data: updated };
          }
          return { ...prev, data: [room, ...prev.data] };
        });
        setActiveRoomId(room.id);
      }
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
      formData.append("attachment_file", selectedFile);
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
    <PermissionGate canAccess={isAllowed}>
    <div className="flex h-[calc(100vh-140px)] w-full gap-4 overflow-hidden p-1">
      {/* LEFT SPLIT PANEL: Chat Rooms List */}
      <ChatSidebar
        activeRoomId={activeRoomId}
        setActiveRoomId={setActiveRoomId}
        isReadOnly={isReadOnly}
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
        isReadOnly={isReadOnly}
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
    </PermissionGate>
  );
}
