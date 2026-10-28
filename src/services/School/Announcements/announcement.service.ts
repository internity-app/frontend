import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { SchoolAnnouncement, AnnouncementPayload } from '@/types/School/Announcements/announcement';

export const SchoolAnnouncementService = {
  async getAnnouncements(params?: Record<string, string | number | boolean | unknown>) {
    const response = await api.get<ApiResponse<ApiPaginationResponse<SchoolAnnouncement>>>('v1/school/announcements', { params });
    return response.data;
  },
  
  async getAnnouncementDetail(id: number | string) {
    const response = await api.get<ApiResponse<SchoolAnnouncement>>(`v1/school/announcements/${id}`);
    return response.data;
  },

  async createAnnouncement(payload: AnnouncementPayload) {
    const formData = new FormData();
    formData.append('title', payload.title);
    formData.append('content', payload.content);
    formData.append('type', payload.type);
    formData.append('target_type', payload.target_type);
    
    if (payload.published_at) {
      formData.append('published_at', payload.published_at);
    }
    if (payload.expires_at) {
      formData.append('expires_at', payload.expires_at);
    }
    if (payload.major_ids && payload.major_ids.length > 0) {
      payload.major_ids.forEach((id) => {
        formData.append('major_ids[]', String(id));
      });
    }
    if (payload.attachments) {
      payload.attachments.forEach((file) => {
        formData.append('attachments[]', file);
      });
    }

    const response = await api.post<ApiResponse<SchoolAnnouncement>>('v1/school/announcements', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  async updateAnnouncement(id: number | string, payload: AnnouncementPayload) {
    const formData = new FormData();
    formData.append('_method', 'PUT');
    formData.append('title', payload.title);
    formData.append('content', payload.content);
    formData.append('type', payload.type);
    formData.append('target_type', payload.target_type);
    
    /**
     * published_at kosong tidak dikirim: backend activeOnly() menyembunyikan pengumuman ber-published_at null.
     */
    if (payload.published_at) {
      formData.append('published_at', payload.published_at);
    }
    /**
     * Selalu kirim expires_at; '' diubah menjadi null oleh ConvertEmptyStringsToNull sehingga bisa dikosongkan.
     */
    formData.append('expires_at', payload.expires_at ?? '');
    if (payload.major_ids && payload.major_ids.length > 0) {
      payload.major_ids.forEach((majorId) => {
        formData.append('major_ids[]', String(majorId));
      });
    }
    if (payload.attachments) {
      payload.attachments.forEach((file) => {
        formData.append('attachments[]', file);
      });
    }

    const response = await api.post<ApiResponse<SchoolAnnouncement>>(`v1/school/announcements/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  async deleteAnnouncement(id: number | string) {
    const response = await api.delete<ApiResponse<void>>(`v1/school/announcements/${id}`);
    return response.data;
  }
};
