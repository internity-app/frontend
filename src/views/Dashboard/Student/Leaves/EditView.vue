<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import LeaveForm from './_components/LeaveForm.vue';
import { useStudentLeaveDetailQuery } from '@/hooks/Student/Leaves/leave.queries';
import { useUpdateStudentLeaveMutation } from '@/hooks/Student/Leaves/leave.mutations';
import { FilePen, Loader2 } from '@lucide/vue';
import type { UpdateLeavePayload } from '@/types/Student/Leaves/leave';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const leaveId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useStudentLeaveDetailQuery(leaveId);
const { mutate: updateLeave, isPending } = useUpdateStudentLeaveMutation();

const isLocked = computed(() => {
  const leave = detailData.value?.data;
  return !!leave && (leave.school_approval_status !== 'Pending'
    || (leave.internship_placement?.placement_type === 'Industry' && leave.company_approval_status !== 'Pending'));
});

watch(isLocked, (locked) => {
  if (locked) router.replace({ name: 'student.leaves.detail', params: { id: leaveId.value } });
}, { immediate: true });

const handleUpdate = (payload: UpdateLeavePayload) => {
  updateLeave({ id: leaveId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'student.leaves' });
    },
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('studentServices.leaves.edit.title')"
      :subtitle="t('studentServices.leaves.edit.subtitle')"
      backUrl="/dashboard/student/leaves"
      :icon="FilePen"
    />

    <div v-if="isLoading || !detailData?.data || isLocked" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <LeaveForm
      v-else
      :key="detailData.data.id"
      :leave="detailData.data"
      :is-pending="isPending"
      @update="handleUpdate"
    />
  </div>
</template>
