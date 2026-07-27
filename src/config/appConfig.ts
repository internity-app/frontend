export const APP_CONFIG = {
  appName: "Internity - Portal Jurnal PKL",
  appVersion: "1.0.0",
  defaultPageSize: 10,
  pageSizeOptions: [5, 10, 20, 50, 100],
  maxFileUploadSize: 10 * 1024 * 1024, // 10 MB in bytes
  allowedImageTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
  allowedDocumentTypes: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
} as const;

export const DEFAULT_PAGE_SIZE: number = APP_CONFIG.defaultPageSize;
export const PAGE_SIZE_OPTIONS: readonly number[] = APP_CONFIG.pageSizeOptions;
