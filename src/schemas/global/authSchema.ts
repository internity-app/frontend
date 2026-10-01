import { z } from "zod";

export const loginSchema = z.object({
  login: z.string().min(1, "Email, username, atau NIP/NIS wajib diisi"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
  remember_me: z.boolean(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().min(1, "Alamat email wajib diisi").email("Format email tidak valid"),
});

export const resetPasswordSchema = z
  .object({
    email: z.string().min(1, "Alamat email wajib diisi").email("Format email tidak valid"),
    token: z.string().trim().min(1, "Kode OTP verifikasi wajib diisi").length(6, "Kode OTP harus tepat 6 karakter"),
    password: z.string().min(8, "Kata sandi baru minimal 8 karakter"),
    password_confirmation: z.string().min(1, "Konfirmasi kata sandi wajib diisi"),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Konfirmasi kata sandi tidak cocok dengan kata sandi baru",
    path: ["password_confirmation"],
  });

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Kata sandi saat ini wajib diisi"),
    password: z.string().min(8, "Kata sandi baru minimal 8 karakter"),
    password_confirmation: z.string().min(1, "Konfirmasi kata sandi wajib diisi"),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Konfirmasi kata sandi tidak cocok dengan kata sandi baru",
    path: ["password_confirmation"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export interface VerifyOtpInput {
  email: string;
  token: string;
}

export interface ResetPasswordPayload {
  email: string;
  reset_token: string;
  password: string;
  password_confirmation: string;
}
export const activateCompanySchema = z.object({
  password: z.string().min(8, "Sandi minimal 8 karakter"),
  password_confirmation: z.string(),
  pic_name: z.string().min(3, "Nama PIC wajib diisi"),
  position: z.string().min(2, "Jabatan wajib diisi"),
  phone: z.string().min(10, "Nomor telepon tidak valid"),
}).refine((data) => data.password === data.password_confirmation, {
  message: "Konfirmasi sandi tidak cocok",
  path: ["password_confirmation"],
});

export type ActivateCompanyPayload = z.infer<typeof activateCompanySchema>;
