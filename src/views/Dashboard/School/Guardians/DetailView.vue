<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { getGuardianRelationshipLabel, getInitials } from '@/lib/display';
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
import AttachStudentsDialog from './_components/AttachStudentsDialog.vue';
import { useGuardianDetailQuery, useGuardianStudentsQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useDetachGuardianStudentMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { UserCheck, Edit, Link2, Ban, Heart, MapPin, Phone, ShieldCheck, Users } from '@lucide/vue';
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
          <DetailMetaItem :label="t('schoolPeople.shared.relationship')" :value="guardian.relationship ? getGuardianRelationshipLabel(guardian.relationship) : null" :icon="Heart" />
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
            <DetailField :label="t('schoolPeople.shared.relationship')" :value="guardian.relationship ? getGuardianRelationshipLabel(guardian.relationship) : null" />
            <DetailField :label="t('schoolPeople.guardians.detail.address')" :value="guardian.address" :icon="MapPin" full />
          </DetailFieldGrid>
        </DetailSection>

        <DetailSection
          :title="t('schoolPeople.guardians.detail.linkedStudents')"
          :description="t('schoolPeople.guardians.detail.linkedStudentsDescription')"
          :icon="Users"
          :padded="false"
        >
          <div class="relative overflow-hidden bg-white">
            <Table :loading="isLoadingStudents">
              <TableHeader>
                <TableRow>
                  <TableHead class="text-center">{{ t('schoolPeople.shared.no') }}</TableHead>
                  <TableHead>{{ t('schoolPeople.guardians.detail.columns.student') }}</TableHead>
                  <TableHead>{{ t('schoolPeople.shared.class') }}</TableHead>
                  <TableHead>{{ t('schoolPeople.shared.actions') }}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <template v-if="students.length">
                  <TableRow v-for="(row, idx) in students" :key="row.id">
                    <TableCell class="text-center">{{ idx + 1 }}</TableCell>
                    <TableCell>
                      <div class="flex flex-col">
                        <span class="font-bold text-navy-internity">{{ row.full_name || '-' }}</span>
                        <span class="text-xs text-slate-500">{{ row.student_number }}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div class="flex flex-col">
                        <span class="text-sm">{{ row.class?.name || '-' }}</span>
                        <span class="text-xs text-slate-500">{{ row.class?.major?.name || '' }}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div class="flex gap-2">
                        <Button
                          v-if="canUpdate"
                          variant="destructive"
                          size="icon"
                          :title="t('schoolPeople.guardians.detail.detachTitle')"
                          :disabled="isDetaching"
                          @click="handleDetach(row)"
                        >
                          <Ban class="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                </template>
                <TableEmpty v-else-if="!isLoadingStudents" />
              </TableBody>
            </Table>
          </div>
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
