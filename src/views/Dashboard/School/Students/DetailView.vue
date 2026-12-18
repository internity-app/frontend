<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import { confirmThen } from '@/lib/confirm';
import { formatDateLong } from '@/lib/date';
import { getGuardianRelationshipLabel, getInitials } from '@/lib/display';
import PageTabs from '@/components/shared/PageTabs.vue';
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
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStudentDetailQuery } from '@/hooks/School/Students/student.queries';
import { useStudentGuardiansQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useRevokeStudentGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { Users, UserRound, Edit, Ban, GraduationCap, IdCard, Phone, BookOpen, ShieldCheck } from '@lucide/vue';
import type { Guardian } from '@/types/School/Guardians/guardian';
import { STUDENT_STATUS_VARIANTS } from '@/types/School/Students/student';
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
const guardianStudentId = computed(() => (canReadGuardians.value && activeTab.value === 'guardians' ? studentId.value : null));
const { data: guardiansData, isLoading: isLoadingGuardians } = useStudentGuardiansQuery(guardianStudentId);
const { mutate: revokeGuardian, isPending: isRevoking } = useRevokeStudentGuardianMutation();

const student = computed(() => studentData.value?.data);
const guardians = computed(() => guardiansData.value?.data ?? []);

const guardiansTabLabel = computed(() => (guardiansData.value !== undefined
  ? t('schoolPeople.students.detail.tabGuardians', { count: guardians.value.length })
  : t('schoolPeople.students.detail.tabGuardiansLabel')));

const tabs = computed(() => [
  { key: 'profile' as const, label: t('schoolPeople.students.detail.tabProfile'), icon: UserRound },
  ...(canReadGuardians.value
    ? [{ key: 'guardians' as const, label: guardiansTabLabel.value, icon: Users }]
    : []),
]);

const statusLabel = (status: StudentStatus) => t(`schoolPeople.students.status.${status}`);

const accountStatusText = computed(() => (student.value?.is_active ? t('schoolPeople.shared.active') : t('schoolPeople.shared.inactive')));

const birthPlaceDateText = computed(() => {
  const place = student.value?.birth_place?.trim() || '';
  const date = student.value?.birth_date ? formatDateLong(student.value.birth_date) : '';
  if (place && date) return `${place}, ${date}`;
  return place || date || '-';
});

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
        <Button variant="navy" @click="router.push({ name: 'school.students.edit', params: { id: studentId } })">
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
          <Badge v-if="student.status" :variant="STUDENT_STATUS_VARIANTS[student.status]">{{ statusLabel(student.status) }}</Badge>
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
            <DetailField :label="t('schoolPeople.students.detail.birthPlaceDate')" :value="birthPlaceDateText" />
            <DetailField :label="t('schoolPeople.students.detail.accountStatus')">
              <Badge :variant="student.is_active ? 'success' : 'destructive'">{{ accountStatusText }}</Badge>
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
                <Badge v-if="student.status" :variant="STUDENT_STATUS_VARIANTS[student.status]">{{ statusLabel(student.status) }}</Badge>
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
        <div class="relative overflow-hidden bg-white">
          <Table :loading="isLoadingGuardians">
            <TableHeader>
              <TableRow>
                <TableHead class="text-center">{{ t('schoolPeople.shared.no') }}</TableHead>
                <TableHead>{{ t('schoolPeople.students.detail.columns.guardian') }}</TableHead>
                <TableHead>{{ t('schoolPeople.shared.relationship') }}</TableHead>
                <TableHead>{{ t('schoolPeople.shared.phone') }}</TableHead>
                <TableHead>{{ t('schoolPeople.shared.actions') }}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="guardians.length">
                <TableRow v-for="(row, idx) in guardians" :key="row.id">
                  <TableCell class="text-center">{{ idx + 1 }}</TableCell>
                  <TableCell>
                    <div class="flex flex-col">
                      <span class="font-bold text-navy-internity">{{ row.full_name || '-' }}</span>
                      <span class="text-xs text-slate-500">{{ row.email || '-' }}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span class="text-sm">{{ getGuardianRelationshipLabel(row.relationship) }}</span>
                  </TableCell>
                  <TableCell>
                    <span class="text-sm">{{ row.phone_number || '-' }}</span>
                  </TableCell>
                  <TableCell>
                    <div class="flex gap-2">
                      <Button
                        v-if="canRevoke"
                        variant="destructive"
                        size="icon"
                        :title="t('schoolPeople.students.detail.revokeConfirm.title')"
                        :disabled="isRevoking"
                        @click="handleRevoke(row)"
                      >
                        <Ban class="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              </template>
              <TableEmpty v-else-if="!isLoadingGuardians" />
            </TableBody>
          </Table>
        </div>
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
