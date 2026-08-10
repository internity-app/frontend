export const APP_CONFIG = {
  appName: "Internity - Portal Jurnal PKL",
  appVersion: "1.0.0",
  defaultPageSize: 10,
  maxFileUploadSize: 10 * 1024 * 1024,
  allowedImageTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
} as const;

export const DEFAULT_PAGE_SIZE: number = APP_CONFIG.defaultPageSize;