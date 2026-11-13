/** Backend menulis tautan di isi notifikasi dengan format markdown `[label](https://...)`; di lokal berupa `http://` (MinIO). */
const MARKDOWN_LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g

export interface NotificationLink {
  label: string
  href: string
}

export const stripNotificationLinks = (text: string | null | undefined): string =>
  (text ?? '').replace(MARKDOWN_LINK, '$1').replace(/\s+/g, ' ').trim()

export const extractNotificationLinks = (text: string | null | undefined): NotificationLink[] =>
  Array.from((text ?? '').matchAll(MARKDOWN_LINK), (match) => ({ label: match[1] ?? '', href: match[2] ?? '' }))
