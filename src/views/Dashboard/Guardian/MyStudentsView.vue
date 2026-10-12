<script setup lang="ts">
import { h, computed } from 'vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { useMyStudentsQuery } from '@/hooks/Guardian/myStudent.queries';
import { Users } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { MyStudent } from '@/types/Guardian/myStudent';
import { STUDENT_STATUS_LABELS, type StudentStatus } from '@/types/School/Students/student';

const { data, isLoading } = useMyStudentsQuery();
const students = computed(() => data.value?.data ?? []);

const STATUS_BADGE_VARIANTS: Record<StudentStatus, BadgeVariants['variant']> = {
  Active: 'success',
  Alumni: 'secondary',
  Inactive: 'destructive'
};

const columns: ColumnDef<MyStudent>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'student',
    header: 'Siswa',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student_number)
    ])
  },
  {
    id: 'class',
    header: 'Kelas',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm' }, row.original.class?.name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.class?.major?.name || '')
    ])
  },
  {
    id: 'contact',
    header: 'Kontak',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm' }, row.original.email || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.phone_number || '')
    ])
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.original.status;
      if (!status) return h('span', { class: 'text-sm' }, '-');
      return h(Badge, { variant: STATUS_BADGE_VARIANTS[status] }, () => STUDENT_STATUS_LABELS[status]);
    }
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Siswa Saya"
      subtitle="Daftar siswa yang terhubung dengan akun wali Anda."
      :icon="Users"
    />

    <BaseTable
      :columns="columns"
      :data="students"
      :is-loading="isLoading"
    />
  </div>
</template>
