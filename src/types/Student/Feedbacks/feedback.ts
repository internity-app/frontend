export type {
  Feedback,
  FeedbackQuestion,
  FeedbackResponse,
  SubmitFeedbackResponsePayload,
} from '@/types/School/Feedbacks/feedback';

// Survei aktif untuk Student (atau Parent bila akun wali) dikembalikan tanpa paginasi.
// `internship_placement_id` hanya dipakai backend untuk menandai survei yang sudah diisi pada penempatan itu.
export interface StudentFeedbackParams {
  internship_placement_id?: number;
}
