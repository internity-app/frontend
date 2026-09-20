import { z } from "zod";

export const batchReadNotificationSchema = z.object({
  notification_ids: z.array(z.number()).optional(),
  all: z.boolean().optional(),
});
export type BatchReadNotificationPayload = z.infer<typeof batchReadNotificationSchema>;

export const batchDeleteNotificationSchema = z.object({
  notification_ids: z.array(z.number()).optional(),
  clear_read: z.boolean().optional(),
});
export type BatchDeleteNotificationPayload = z.infer<typeof batchDeleteNotificationSchema>;

export const registerDeviceTokenSchema = z.object({
  fcm_token: z.string(),
  device_type: z.string(),
});
export type RegisterDeviceTokenPayload = z.infer<typeof registerDeviceTokenSchema>;
