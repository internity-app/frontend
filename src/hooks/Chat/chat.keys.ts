export const CHAT_QUERY_KEYS = {
  all: ['chat'] as const,
  rooms: ['chat', 'rooms'] as const,
  roomDetail: (roomId: number | null) => ['chat', 'room-detail', roomId] as const,
  messages: (roomId: number | null) => ['chat', 'messages', roomId] as const,
  messageSearch: (roomId: number | null, search: string) => ['chat', 'message-search', roomId, search] as const,
  contacts: (search: string) => ['chat', 'contacts', search] as const,
  media: (roomId: number | null, type: string) => ['chat', 'media', roomId, type] as const,
  filters: ['chat', 'filters'] as const,
};
