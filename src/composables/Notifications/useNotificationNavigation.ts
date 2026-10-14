import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useMarkAsReadMutation } from '@/hooks/Notifications/notification.mutations';
import type { AppNotification } from '@/types/Notifications/notification';

export const useNotificationNavigation = () => {
  const router = useRouter();
  const authStore = useAuthStore();
  const { mutate: markAsRead } = useMarkAsReadMutation();

  const handleNotificationClick = (notif: AppNotification) => {
    if (!notif.is_read) {
      markAsRead(Number(notif.id));
    }

    const type = String(notif.type ?? '').toLowerCase();
    const data = (notif.data ?? {}) as Record<string, unknown>;

    // 1. Pengumuman / Lowongan
    if (type === 'announcement' || data.announcement_id) {
      router.push({ name: 'announcements.public' });
      return;
    }

    // 2. Chat
    if (type === 'chat') {
      if (data.room_id) {
        router.push({ name: 'general.chats', params: { roomId: String(data.room_id) } });
      } else {
        router.push({ name: 'general.chats' });
      }
      return;
    }

    // 3. Weekly Approval
    const approvalId = data.approval_id ?? data.weekly_approval_id;
    if (type === 'weeklyapproval' || approvalId) {
      if (approvalId) {
        router.push({ name: 'student.weekly-approvals.detail', params: { id: String(approvalId) } });
      } else {
        router.push({ name: 'student.weekly-approvals' });
      }
      return;
    }

    // 4. Daily Report
    const reportId = data.report_id ?? data.daily_report_id;
    if (type === 'dailyreport' || type === 'dailyreportreminder' || reportId) {
      if (authStore.hasRoleType('School') && authStore.hasPermission('rekap-daily-reports:read')) {
        router.push({ name: 'school.reports.daily-reports' });
      } else if (authStore.hasRoleType('Company') && authStore.hasPermission('rekap-daily-reports:read')) {
        router.push({ name: 'company.reports.daily-reports' });
      } else if (reportId) {
        router.push({ name: 'student.daily-reports.detail', params: { id: String(reportId) } });
      } else {
        router.push({ name: 'student.daily-reports' });
      }
      return;
    }

    // 5. Leave / Izin
    if (type === 'leave' || data.leave_id) {
      if (data.leave_id) {
        router.push({ name: 'student.leaves.detail', params: { id: String(data.leave_id) } });
      } else {
        router.push({ name: 'student.leaves' });
      }
      return;
    }

    // 6. Attendance / Presensi
    if (type === 'attendance' || type === 'attendancereminder' || data.attendance_id) {
      if (authStore.hasRoleType('School') && authStore.hasPermission('rekap-attendances:read')) {
        router.push({ name: 'school.reports.attendances' });
      } else if (authStore.hasRoleType('Company') && authStore.hasPermission('rekap-attendances:read')) {
        router.push({ name: 'company.reports.attendances' });
      } else {
        router.push({ name: 'student.attendances' });
      }
      return;
    }
  };

  return {
    handleNotificationClick,
  };
};
