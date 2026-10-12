<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { confirmDialog } from '@/lib/confirm';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { useStudentDetailQuery } from '@/hooks/School/Students/student.queries';
import { useStudentGuardiansQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useRevokeStudentGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { Users, Edit, Unlink, Loader2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Guardian } from '@/types/School/Guardians/guardian';
import { STUDENT_STATUS_LABELS, type StudentStatus } from '@/types/School/Students/student';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const studentId = computed(() => Number(route.params.id));
const canUpdate = computed(() => authStore.hasPermission('students:update'));
const canReadGuardians = computed(() => authStore.hasPermission('guardians:read'));
// BE revokeStudentGuardian: guardians:delete ATAU guardians:update
const canRevoke = computed(() => authStore.hasPermission('guardians:delete') || authStore.hasPermission('guardians:update'));

const activeTab = ref<'profile' | 'guardians'>('profile');

const { data: studentData, isLoading: isLoadingStudent } = useStudentDetailQuery(studentId);
const guardianStudentId = computed(() => (canReadGuardians.value ? studentId.value : null));
const { data: guardiansData, isLoading: isLoadingGuardians } = useStudentGuardiansQuery(guardianStudentId);
const { mutate: revokeGuardian, isPending: isRevoking } = useRevokeStudentGuardianMutation();

const student = computed(() => studentData.value?.data);
const guardians = computed(() => guardiansData.value?.data ?? []);

const STATUS_BADGE_VARIANTS: Record<StudentStatus, BadgeVariants['variant']> = {
  Active: 'success',
  Alumni: 'secondary',
  Inactive: 'destructive'
};

const handleRevoke = async (guardian: Guardian) => {
  const confirmed = await confirmDialog({
    title: 'Cabut Wali',
    message: `Cabut ${guardian.full_name ?? 'wali ini'} dari siswa ini?`,
    confirmText: 'Cabut',
    variant: 'destructive'
  });
  if (confirmed) revokeGuardian({ studentId: studentId.value, guardianId: guardian.id });
};

const columns: ColumnDef<Guardian>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'guardian',
    header: 'Wali',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.email || '-')
    ])
  },
  {
    id: 'relationship',
    header: 'Hubungan',
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.relationship || '-')
  },
  {
    id: 'phone',
    header: 'Telepon',
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.phone_number || '-')
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canRevoke.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: 'Cabut Wali',
        disabled: isRevoking.value,
        onClick: () => handleRevoke(row.original)
      }, () => h(Unlink, { class: 'w-4 h-4' }))
    ])
  }
];
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Detail Siswa"
      subtitle="Informasi siswa dan wali yang terhubung."
      backUrl="/dashboard/school/students"
      :icon="Users"
    >
      <template #action>
        <Button v-if="canUpdate" variant="outline" @click="router.push({ name: 'school.students.edit', params: { id: studentId } })">
          <Edit class="w-4 h-4" />
          Edit
        </Button>
      </template>
    </SubpageHeader>

    <div class="flex border-b border-slate-200">
      <button
        @click="activeTab = 'profile'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'profile' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        Profil
      </button>
      <button
        v-if="canReadGuardians"
        @click="activeTab = 'guardians'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'guardians' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        Wali ({{ guardians.length }})
      </button>
    </div>

    <template v-if="activeTab === 'profile'">
      <div v-if="isLoadingStudent" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
      </div>

      <div v-else-if="student" class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-bold text-navy-internity">{{ student.full_name || '-' }}</h3>
          <Badge v-if="student.status" :variant="STATUS_BADGE_VARIANTS[student.status]">{{ STUDENT_STATUS_LABELS[student.status] }}</Badge>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">NIS</p>
            <p class="text-sm">{{ student.student_number || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Username</p>
            <p class="text-sm">{{ student.username || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Email</p>
            <p class="text-sm">{{ student.email || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Telepon</p>
            <p class="text-sm">{{ student.phone_number || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Kelas</p>
            <p class="text-sm">{{ student.class?.name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Jurusan</p>
            <p class="text-sm">{{ student.class?.major?.name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Status Akun</p>
            <p class="text-sm">{{ student.is_active ? 'Aktif' : 'Nonaktif' }}</p>
          </div>
        </div>
      </div>
    </template>

    <BaseTable
      v-else
      :columns="columns"
      :data="guardians"
      :is-loading="isLoadingGuardians"
    />
  </div>
</template>
