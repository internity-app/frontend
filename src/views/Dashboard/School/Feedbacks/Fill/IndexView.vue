<script setup lang="ts">
import { h, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFillableFeedbacksQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { PenLine } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import { FEEDBACK_TARGET_ROLE_LABELS } from '@/types/School/Feedbacks/feedback';
import type { Feedback } from '@/types/School/Feedbacks/feedback';

const router = useRouter();
const authStore = useAuthStore();

// School\FeedbackResponseController::index & ::store memakai `feedbacks:read`;
// submit hanya diterima dari Guru Pembimbing (FeedbackResponseService cek relasi schoolSupervisor)
const canFill = computed(() => authStore.hasPermission('feedbacks:read') && authStore.isSchoolSupervisor);

// Endpoint ini tidak mendukung filter/paginasi: mengembalikan seluruh survei aktif
// yang ditargetkan untuk Guru Pembimbing, sehingga tidak ada FilterContainer.
const { data, isLoading } = useFillableFeedbacksQuery();
const rows = computed(() => data.value?.data ?? []);

const columns: ColumnDef<Feedback>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    accessorKey: 'title',
    header: 'Judul Survei',
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.title),
  },
  {
    accessorKey: 'target_role',
    header: 'Target Responden',
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => FEEDBACK_TARGET_ROLE_LABELS[row.original.target_role] ?? row.original.target_role),
  },
  {
    id: 'questions',
    header: 'Pertanyaan',
    cell: ({ row }) => h('span', { class: 'text-sm' }, `${row.original.questions?.length ?? 0} pertanyaan`),
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canFill.value && h(Button, {
        variant: 'navy',
        size: 'sm',
        onClick: () => router.push({ name: 'school.feedbacks.fill.form', params: { id: row.original.id } }),
      }, () => [h(PenLine, { class: 'w-4 h-4 mr-2' }), 'Isi Survei']),
    ]),
  },
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Isi Survei"
      subtitle="Survei aktif yang perlu Anda isi sebagai Guru Pembimbing."
      :icon="PenLine"
    />

    <BaseTable
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
    />
  </div>
</template>
