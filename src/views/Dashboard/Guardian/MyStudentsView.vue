<script setup lang="ts">
import { h, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { useMyStudentsQuery } from '@/hooks/Guardian/myStudent.queries';
import { Users } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { MyStudent } from '@/types/Guardian/myStudent';
import type { StudentStatus } from '@/types/School/Students/student';

const { t } = useI18n();
const { data, isLoading } = useMyStudentsQuery();
const students = computed(() => data.value?.data ?? []);

const STATUS_BADGE_VARIANTS: Record<StudentStatus, BadgeVariants['variant']> = {
  Active: 'success',
  Alumni: 'secondary',
  Inactive: 'destructive'
};

const columns = computed<ColumnDef<MyStudent>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('guardian.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'student',
    header: t('guardian.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student_number)
    ])
  },
  {
    id: 'class',
    header: t('guardian.columns.class'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm' }, row.original.class?.name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.class?.major?.name || '')
    ])
  },
  {
    id: 'contact',
    header: t('guardian.columns.contact'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm' }, row.original.email || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.phone_number || '')
    ])
  },
  {
    accessorKey: 'status',
    header: t('guardian.columns.status'),
    cell: ({ row }) => {
      const status = row.original.status;
      if (!status) return h('span', { class: 'text-sm' }, '-');
      return h(Badge, { variant: STATUS_BADGE_VARIANTS[status] }, () => t(`guardian.status.${status}`));
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('guardian.title')"
      :subtitle="t('guardian.subtitle')"
      :icon="Users"
    />

    <BaseTable
      :columns="columns"
      :data="students"
      :is-loading="isLoading"
    />
  </div>
</template>
