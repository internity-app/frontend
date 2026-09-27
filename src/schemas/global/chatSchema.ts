import { z } from "zod";
import { APP_CONFIG } from "@/config/appConfig";

export const sendChatMessageSchema = z.object({
  message: z.string().max(5000, "Pesan maksimal 5000 karakter").optional(),
  attachments: z
    .array(z.instanceof(File))
    .max(5, "Maksimal 5 lampiran")
    .optional()
    .refine((files) => {
      if (!files || files.length === 0) return true;
      return files.every((file) => file.size <= APP_CONFIG.maxFileUploadSize);
    }, `Ukuran lampiran maksimal ${APP_CONFIG.maxFileUploadSize / 1024 / 1024}MB per file`)
    .refine((files) => {
      if (!files || files.length === 0) return true;
      const allowedTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "text/plain",
      ];
      return files.every((file) => allowedTypes.includes(file.type) || !!file.name.match(/\.(jpeg|jpg|png|webp|gif|pdf|doc|docx|xls|xlsx|txt)$/i));
    }, "Tipe file tidak didukung"),
}).refine((data) => {
  return (data.message && data.message.trim().length > 0) || (data.attachments && data.attachments.length > 0);
}, {
  message: "Pesan atau lampiran tidak boleh kosong",
  path: ["message"],
});

export type SendChatMessageFormValues = z.infer<typeof sendChatMessageSchema>;

export const createChatGroupSchema = z.object({
  name: z.string().trim().min(1, "Nama grup wajib diisi").max(100, "Nama grup maksimal 100 karakter"),
  member_ids: z.array(z.number()).min(1, "Pilih minimal 1 anggota untuk membuat grup"),
  avatar: z.custom<File | null | undefined>().optional().nullable(),
});

export type CreateChatGroupInput = z.infer<typeof createChatGroupSchema>;
export type CreateGroupRoomPayload = CreateChatGroupInput;

export const updateChatGroupSchema = z.object({
  name: z.string().trim().min(1, "Nama grup tidak boleh kosong").max(100, "Nama grup maksimal 100 karakter").optional(),
  avatar: z.custom<File | null | undefined>().optional().nullable(),
});

export type UpdateChatGroupInput = z.infer<typeof updateChatGroupSchema>;

export const addChatMembersSchema = z.object({
  member_ids: z.array(z.number()).min(1, "Pilih minimal 1 anggota untuk ditambahkan"),
});

export type AddChatMembersInput = z.infer<typeof addChatMembersSchema>;

export const chatFilterSchema = z.object({
  name: z.string().trim().min(1, "Nama filter / folder wajib diisi").max(50, "Nama filter maksimal 50 karakter"),
  room_ids: z.array(z.number()).optional(),
  sort_order: z.coerce.number().optional(),
});

export type ChatFilterInput = z.infer<typeof chatFilterSchema>;

export const createPrivateRoomSchema = z.object({
  recipient_id: z.number(),
});
export type CreatePrivateRoomPayload = z.infer<typeof createPrivateRoomSchema>;

export const batchDeleteMessagesSchema = z.object({
  message_ids: z.array(z.number()),
});
export type BatchDeleteMessagesPayload = z.infer<typeof batchDeleteMessagesSchema>;

export const sendMessageSchema = z.object({
  roomId: z.union([z.number(), z.string()]),
  message: z.string().optional(),
  attachment: z.instanceof(File).optional(),
});
export type SendMessagePayload = z.infer<typeof sendMessageSchema>;

export const transferGroupOwnershipSchema = z.object({
  new_owner_id: z.number().positive("Pilih anggota yang valid"),
});
export type TransferGroupOwnershipPayload = z.infer<typeof transferGroupOwnershipSchema>;

export const leaveGroupSchema = z.object({
  new_creator_id: z.number().positive().optional(),
});
export type LeaveGroupPayload = z.infer<typeof leaveGroupSchema>;
