<script setup lang="ts">
import { h, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import { confirmThen } from '@/lib/confirm';
import { getInitials } from '@/lib/display';
import BaseTable from '@/components/ui/BaseTable.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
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
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { useStudentDetailQuery } from '@/hooks/School/Students/student.queries';
import { useStudentGuardiansQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useRevokeStudentGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { Users, UserRound, Edit, Ban, GraduationCap, IdCard, Phone, BookOpen, ShieldCheck } from '@lucide/vue';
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

const activeTab = useTabQuery<'profile' | 'guardians'>(() => (canReadGuardians.value ? ['profile', 'guardians'] : ['profile']));

const { data: studentData, isLoading: isLoadingStudent } = useStudentDetailQuery(studentId);
const guardianStudentId = computed(() => (canReadGuardians.value ? studentId.value : null));
const { data: guardiansData, isLoading: isLoadingGuardians } = useStudentGuardiansQuery(guardianStudentId);
const { mutate: revokeGuardian, isPending: isRevoking } = useRevokeStudentGuardianMutation();

const student = computed(() => studentData.value?.data);
const guardians = computed(() => guardiansData.value?.data ?? []);

const tabs = computed(() => [
  { key: 'profile' as const, label: t('schoolPeople.students.detail.tabProfile'), icon: UserRound },
  ...(canReadGuardians.value
    ? [{ key: 'guardians' as const, label: t('schoolPeople.students.detail.tabGuardians', { count: guardians.value.length }), icon: Users }]
    : []),
]);

const statusLabel = (status: StudentStatus) => t(`schoolPeople.students.status.${status}`);

const STATUS_BADGE_VARIANTS: Record<StudentStatus, BadgeVariants['variant']> = {
  Active: 'success',
  Alumni: 'secondary',
  Inactive: 'destructive'
};

const accountStatusText = computed(() => (student.value?.is_active ? t('schoolPeople.shared.active') : t('schoolPeople.shared.inactive')));

const handleRevoke = (guardian: Guardian) => {
  confirmThen({
    title: t('schoolPeople.students.detail.revokeConfirm.title'),
    message: t('schoolPeople.students.detail.revokeConfirm.message', {
      name: guardian.full_name ?? t('schoolPeople.students.detail.revokeConfirm.fallbackName')
    }),
    confirmText: t('schoolPeople.students.detail.revokeConfirm.confirm'),
    variant: 'destructive'
  }, () => revokeGuardian({ studentId: studentId.value, guardianId: guardian.id }));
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
      }, () => h(Ban, { class: 'w-4 h-4' }))
    ])
  }
]);
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('schoolPeople.students.detail.title')"
      :subtitle="t('schoolPeople.students.detail.subtitle')"
      back-url="/dashboard/school/students"
      :icon="Users"
    >
      <template v-if="canUpdate" #actions>
        <Button variant="outline" @click="router.push({ name: 'school.students.edit', params: { id: studentId } })">
          <Edit class="w-4 h-4" />
          {{ t('schoolPeople.shared.edit') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoadingStudent" />

    <template v-else-if="student">
      <DetailHero
        :title="student.full_name || '-'"
        :subtitle="student.email"
        :initials="getInitials(student.full_name)"
      >
        <template #badges>
          <Badge v-if="student.status" :variant="STATUS_BADGE_VARIANTS[student.status]">{{ statusLabel(student.status) }}</Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('schoolPeople.shared.nis')" :value="student.student_number" :icon="IdCard" />
          <DetailMetaItem :label="t('schoolPeople.shared.class')" :value="student.class?.name" :icon="GraduationCap" />
          <DetailMetaItem :label="t('schoolPeople.shared.major')" :value="student.class?.major?.name" :icon="BookOpen" />
          <DetailMetaItem :label="t('schoolPeople.students.detail.accountStatus')" :value="accountStatusText" :icon="ShieldCheck" />
        </template>
      </DetailHero>

      <div v-if="tabs.length > 1" class="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
        <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />
      </div>

      <DetailLayout v-if="activeTab === 'profile'">
        <DetailSection
          :title="t('schoolPeople.students.detail.sections.contact')"
          :description="t('schoolPeople.students.detail.sections.contactDescription')"
          :icon="Phone"
        >
          <DetailFieldGrid>
            <DetailField :label="t('schoolPeople.shared.form.username')" :value="student.username" />
            <DetailField :label="t('schoolPeople.shared.form.email')" :value="student.email" />
            <DetailField :label="t('schoolPeople.shared.phone')" :value="student.phone_number" />
            <DetailField :label="t('schoolPeople.students.detail.accountStatus')">
              <Badge :variant="student.is_active ? 'success' : 'secondary'">{{ accountStatusText }}</Badge>
            </DetailField>
          </DetailFieldGrid>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('schoolPeople.students.detail.sections.academic')"
            :description="t('schoolPeople.students.detail.sections.academicDescription')"
            :icon="GraduationCap"
          >
            <DetailFieldGrid :columns="1">
              <DetailField :label="t('schoolPeople.shared.nis')" :value="student.student_number" />
              <DetailField :label="t('schoolPeople.shared.class')" :value="student.class?.name" />
              <DetailField :label="t('schoolPeople.shared.major')" :value="student.class?.major?.name" />
              <DetailField :label="t('schoolPeople.students.detail.studentStatus')">
                <Badge v-if="student.status" :variant="STATUS_BADGE_VARIANTS[student.status]">{{ statusLabel(student.status) }}</Badge>
                <span v-else class="font-normal text-slate-400">-</span>
              </DetailField>
            </DetailFieldGrid>
          </DetailSection>
        </template>
      </DetailLayout>

      <DetailSection
        v-else
        :title="t('schoolPeople.students.detail.sections.guardians')"
        :description="t('schoolPeople.students.detail.sections.guardiansDescription')"
        :icon="Users"
        :padded="false"
      >
        <BaseTable
          :columns="columns"
          :data="guardians"
          :is-loading="isLoadingGuardians"
          flush
        />
      </DetailSection>
    </template>

    <DetailEmptyState
      v-else
      :icon="Users"
      :title="t('schoolPeople.students.detail.notFoundTitle')"
      :description="t('schoolPeople.students.detail.notFoundDescription')"
    />
  </DetailPage>
</template>
