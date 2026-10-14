<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { confirmDialog } from '@/lib/confirm';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import AttachStudentsDialog from './_components/AttachStudentsDialog.vue';
import { useGuardianDetailQuery, useGuardianStudentsQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useDetachGuardianStudentMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { UserCheck, Edit, Link2, Unlink, Loader2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { GuardianStudent } from '@/types/School/Guardians/guardian';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const guardianId = computed(() => Number(route.params.id));
const canUpdate = computed(() => authStore.hasPermission('guardians:update'));

const isAttachOpen = ref(false);

const { data: guardianData, isLoading: isLoadingGuardian } = useGuardianDetailQuery(guardianId);
const { data: studentsData, isLoading: isLoadingStudents } = useGuardianStudentsQuery(guardianId);
const { mutate: detachStudent, isPending: isDetaching } = useDetachGuardianStudentMutation();

const guardian = computed(() => guardianData.value?.data);
const students = computed(() => studentsData.value?.data ?? []);
const linkedStudentIds = computed(() => students.value.map(s => s.id));

const handleDetach = async (student: GuardianStudent) => {
  const confirmed = await confirmDialog({
    title: t('schoolPeople.guardians.detail.detachConfirm.title'),
    message: t('schoolPeople.guardians.detail.detachConfirm.message', {
      name: student.full_name ?? t('schoolPeople.guardians.detail.detachConfirm.fallbackName')
    })
  });
  if (confirmed) detachStudent({ id: guardianId.value, studentId: student.id });
};

const columns = computed<ColumnDef<GuardianStudent>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPeople.shared.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'student',
    header: t('schoolPeople.guardians.detail.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student_number)
    ])
  },
  {
    id: 'class',
    header: t('schoolPeople.shared.class'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm' }, row.original.class?.name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.class?.major?.name || '')
    ])
  },
  {
    id: 'actions',
    header: t('schoolPeople.shared.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('schoolPeople.guardians.detail.detachTitle'),
        disabled: isDetaching.value,
        onClick: () => handleDetach(row.original)
      }, () => h(Unlink, { class: 'w-4 h-4' }))
    ])
  }
]);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPeople.guardians.detail.title')"
      :subtitle="t('schoolPeople.guardians.detail.subtitle')"
      backUrl="/dashboard/school/guardians"
      :icon="UserCheck"
    >
      <template #action>
        <div class="flex gap-2">
          <Button v-if="canUpdate" variant="outline" @click="router.push({ name: 'school.guardians.edit', params: { id: guardianId } })">
            <Edit class="w-4 h-4" />
            {{ t('schoolPeople.shared.edit') }}
          </Button>
          <Button v-if="canUpdate" variant="navy" @click="isAttachOpen = true">
            <Link2 class="w-4 h-4" />
            {{ t('schoolPeople.guardians.detail.attach') }}
          </Button>
        </div>
      </template>
    </SubpageHeader>

    <div v-if="isLoadingGuardian" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="guardian" class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="text-lg font-bold text-navy-internity">{{ guardian.full_name || '-' }}</h3>
        <Badge :variant="guardian.is_active ? 'success' : 'secondary'">{{ guardian.is_active ? t('schoolPeople.shared.active') : t('schoolPeople.shared.inactive') }}</Badge>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.shared.form.username') }}</p>
          <p class="text-sm">{{ guardian.username || '-' }}</p>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.shared.form.email') }}</p>
          <p class="text-sm">{{ guardian.email || '-' }}</p>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.shared.phone') }}</p>
          <p class="text-sm">{{ guardian.phone_number || '-' }}</p>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.shared.relationship') }}</p>
          <p class="text-sm">{{ guardian.relationship || '-' }}</p>
        </div>
        <div class="md:col-span-2">
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPeople.guardians.detail.address') }}</p>
          <p class="text-sm">{{ guardian.address || '-' }}</p>
        </div>
      </div>
    </div>

    <div class="space-y-3">
      <h3 class="text-lg font-bold text-slate-800">{{ t('schoolPeople.guardians.detail.linkedStudents') }}</h3>
      <BaseTable
        :columns="columns"
        :data="students"
        :is-loading="isLoadingStudents"
      />
    </div>

    <AttachStudentsDialog
      v-model:open="isAttachOpen"
      :guardian-id="guardianId"
      :linked-student-ids="linkedStudentIds"
    />
  </div>
</template>
