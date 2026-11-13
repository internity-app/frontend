<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { getInitials } from '@/lib/display';
import BaseTable from '@/components/ui/BaseTable.vue';
import {
  DetailEmptyState,
  DetailField,
  DetailFieldGrid,
  DetailHero,
  DetailLayout,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailTopBar,
} from '@/components/ui/detail';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import AttachStudentsDialog from './_components/AttachStudentsDialog.vue';
import { useGuardianDetailQuery, useGuardianStudentsQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useDetachGuardianStudentMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { UserCheck, Edit, Link2, Ban, Heart, MapPin, Phone, ShieldCheck, Users } from '@lucide/vue';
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
const accountStatusText = computed(() => (guardian.value?.is_active ? t('schoolPeople.shared.active') : t('schoolPeople.shared.inactive')));

const handleDetach = (student: GuardianStudent) => {
  confirmThen({
    title: t('schoolPeople.guardians.detail.detachConfirm.title'),
    message: t('schoolPeople.guardians.detail.detachConfirm.message', {
      name: student.full_name ?? t('schoolPeople.guardians.detail.detachConfirm.fallbackName')
    })
  }, () => detachStudent({ id: guardianId.value, studentId: student.id }));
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
      }, () => h(Ban, { class: 'w-4 h-4' }))
    ])
  }
]);
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('schoolPeople.guardians.detail.title')"
      :subtitle="t('schoolPeople.guardians.detail.subtitle')"
      back-url="/dashboard/school/guardians"
      :icon="UserCheck"
    >
      <template v-if="canUpdate" #actions>
        <Button v-if="authStore.hasPermission('students:read')" variant="navy" @click="isAttachOpen = true">
          <Link2 class="w-4 h-4" />
          {{ t('schoolPeople.guardians.detail.attach') }}
        </Button>
        <Button variant="outline" @click="router.push({ name: 'school.guardians.edit', params: { id: guardianId } })">
          <Edit class="w-4 h-4" />
          {{ t('schoolPeople.shared.edit') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoadingGuardian" />

    <template v-else-if="guardian">
      <DetailHero
        :title="guardian.full_name || '-'"
        :subtitle="guardian.email"
        :initials="getInitials(guardian.full_name)"
      >
        <template #badges>
          <Badge :variant="guardian.is_active ? 'success' : 'destructive'">{{ accountStatusText }}</Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('schoolPeople.shared.relationship')" :value="guardian.relationship" :icon="Heart" />
          <DetailMetaItem :label="t('schoolPeople.shared.phone')" :value="guardian.phone_number" :icon="Phone" />
          <DetailMetaItem :label="t('schoolPeople.guardians.detail.linkedStudents')" :value="students.length" :icon="Users" />
          <DetailMetaItem :label="t('schoolPeople.guardians.detail.accountStatus')" :value="accountStatusText" :icon="ShieldCheck" />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailSection
          :title="t('schoolPeople.guardians.detail.sections.contact')"
          :description="t('schoolPeople.guardians.detail.sections.contactDescription')"
          :icon="Phone"
        >
          <DetailFieldGrid>
            <DetailField :label="t('schoolPeople.shared.form.username')" :value="guardian.username" />
            <DetailField :label="t('schoolPeople.shared.form.email')" :value="guardian.email" />
            <DetailField :label="t('schoolPeople.shared.phone')" :value="guardian.phone_number" />
            <DetailField :label="t('schoolPeople.shared.relationship')" :value="guardian.relationship" />
            <DetailField :label="t('schoolPeople.guardians.detail.address')" :value="guardian.address" :icon="MapPin" full />
          </DetailFieldGrid>
        </DetailSection>

        <DetailSection
          :title="t('schoolPeople.guardians.detail.linkedStudents')"
          :description="t('schoolPeople.guardians.detail.linkedStudentsDescription')"
          :icon="Users"
          :padded="false"
        >
          <BaseTable
            :columns="columns"
            :data="students"
            :is-loading="isLoadingStudents"
            flush
          />
        </DetailSection>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="UserCheck"
      :title="t('schoolPeople.guardians.detail.notFoundTitle')"
      :description="t('schoolPeople.guardians.detail.notFoundDescription')"
    />

    <AttachStudentsDialog
      v-model:open="isAttachOpen"
      :guardian-id="guardianId"
      :linked-student-ids="linkedStudentIds"
    />
  </DetailPage>
</template>
