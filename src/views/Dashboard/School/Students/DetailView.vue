<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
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
import type { StudentStatus } from '@/types/School/Students/student';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const studentId = computed(() => Number(route.params.id));
const canUpdate = computed(() => authStore.hasPermission('students:update'));
const canReadGuardians = computed(() => authStore.hasPermission('guardians:read'));
const canRevoke = computed(() => authStore.hasPermission('guardians:delete') || authStore.hasPermission('guardians:update'));

const activeTab = ref<'profile' | 'guardians'>('profile');

const { data: studentData, isLoading: isLoadingStudent } = useStudentDetailQuery(studentId);
const guardianStudentId = computed(() => (canReadGuardians.value ? studentId.value : null));
const { data: guardiansData, isLoading: isLoadingGuardians } = useStudentGuardiansQuery(guardianStudentId);
const { mutate: revokeGuardian, isPending: isRevoking } = useRevokeStudentGuardianMutation();

const student = computed(() => studentData.value?.data);
const guardians = computed(() => guardiansData.value?.data ?? []);

const statusLabel = (status: StudentStatus) => t(`schoolPeople.students.status.${status}`);

const STATUS_BADGE_VARIANTS: Record<StudentStatus, BadgeVariants['variant']> = {
  Active: 'success',
  Alumni: 'secondary',
  Inactive: 'destructive'
};

const handleRevoke = async (guardian: Guardian) => {
  const confirmed = await confirmDialog({
    title: t('schoolPeople.students.detail.revokeConfirm.title'),
    message: t('schoolPeople.students.detail.revokeConfirm.message', {
      name: guardian.full_name ?? t('schoolPeople.students.detail.revokeConfirm.fallbackName')
    }),
    confirmText: t('schoolPeople.students.detail.revokeConfirm.confirm'),
    variant: 'destructive'
  });
  if (confirmed) revokeGuardian({ studentId: studentId.value, guardianId: guardian.id });
};

const columns = computed<ColumnDef<Guardian>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPeople.shared.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'guardian',
    header: t('schoolPeople.students.detail.columns.guardian'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.email || '-')
    ])
  },
  {
    id: 'relationship',
    header: t('schoolPeople.shared.relationship'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.relationship || '-')
  },
  {
    id: 'phone',
    header: t('schoolPeople.shared.phone'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.phone_number || '-')
  },
  {
    id: 'actions',
    header: t('schoolPeople.shared.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canRevoke.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('schoolPeople.students.detail.revokeConfirm.title'),
        disabled: isRevoking.value,
        onClick: () => handleRevoke(row.original)
      }, () => h(Unlink, { class: 'w-4 h-4' }))
    ])
  }
]);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPeople.students.detail.title')"
      :subtitle="t('schoolPeople.students.detail.subtitle')"
      backUrl="/dashboard/school/students"
      :icon="Users"
    >
      <template #action>
        <Button v-if="canUpdate" variant="outline" @click="router.push({ name: 'school.students.edit', params: { id: studentId } })">
          <Edit class="w-4 h-4" />
          {{ t('schoolPeople.shared.edit') }}
        </Button>
      </template>
    </SubpageHeader>

    <div class="flex border-b border-slate-200">
      <button
        @click="activeTab = 'profile'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'profile' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        {{ t('schoolPeople.students.detail.tabProfile') }}
      </button>
      <button
        v-if="canReadGuardians"
        @click="activeTab = 'guardians'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'guardians' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        {{ t('schoolPeople.students.detail.tabGuardians', { count: guardians.length }) }}
      </button>
    </div>

    <template v-if="activeTab === 'profile'">
      <div v-if="isLoadingStudent" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
      </div>

      <div v-else-if="student" class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-bold text-navy-internity">{{ student.full_name || '-' }}</h3>
          <Badge v-if="student.status" :variant="STATUS_BADGE_VARIANTS[student.status]">{{ statusLabel(student.status) }}</Badge>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.shared.nis') }}</p>
            <p class="text-sm">{{ student.student_number || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.shared.form.username') }}</p>
            <p class="text-sm">{{ student.username || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.shared.form.email') }}</p>
            <p class="text-sm">{{ student.email || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.shared.phone') }}</p>
            <p class="text-sm">{{ student.phone_number || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.shared.class') }}</p>
            <p class="text-sm">{{ student.class?.name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.shared.major') }}</p>
            <p class="text-sm">{{ student.class?.major?.name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.students.detail.accountStatus') }}</p>
            <p class="text-sm">{{ student.is_active ? t('schoolPeople.shared.active') : t('schoolPeople.shared.inactive') }}</p>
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
