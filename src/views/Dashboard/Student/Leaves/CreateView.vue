<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import LeaveForm from './_components/LeaveForm.vue';
import { useCreateStudentLeaveMutation } from '@/hooks/Student/Leaves/leave.mutations';
import { FilePlus2 } from 'lucide-vue-next';
import type { LeavePayload } from '@/types/Student/Leaves/leave';

const router = useRouter();
const { mutate: createLeave, isPending } = useCreateStudentLeaveMutation();

const handleCreate = (payload: LeavePayload) => {
  createLeave(payload, {
    onSuccess: () => {
      router.push({ name: 'student.leaves' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Ajukan Izin / Cuti"
      subtitle="Pengajuan akan diteruskan ke guru pembimbing dan pembimbing perusahaan untuk disetujui."
      backUrl="/dashboard/student/leaves"
      :icon="FilePlus2"
    />

    <LeaveForm :is-pending="isPending" @create="handleCreate" />
  </div>
</template>
