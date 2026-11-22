<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import LeaveForm from './_components/LeaveForm.vue';
import { useCreateStudentLeaveMutation } from '@/hooks/Student/Leaves/leave.mutations';
import { FilePlus2 } from '@lucide/vue';
import type { LeavePayload } from '@/types/Student/Leaves/leave';

const { t } = useI18n();
const router = useRouter();
const { mutate: createLeave, isPending } = useCreateStudentLeaveMutation();

const handleCreate = (payload: LeavePayload) => {
  createLeave(payload, {
    onSuccess: () => {
      router.push({ name: 'student.leaves' });
    },
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('studentServices.leaves.create.title')"
      :subtitle="t('studentServices.leaves.create.subtitle')"
      backUrl="/dashboard/student/leaves"
      :icon="FilePlus2"
    />

    <LeaveForm :is-pending="isPending" @create="handleCreate" />
  </div>
</template>
