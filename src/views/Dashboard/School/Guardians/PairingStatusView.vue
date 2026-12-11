<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import ShareLinkDialog from './_components/ShareLinkDialog.vue';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useClassPairingStatusesQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useRevokeStudentGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { Link2, ArrowLeft, Send, Ban } from '@lucide/vue';
import type { ClassPairingStatus, PairingGuardian } from '@/types/School/Guardians/guardian';

type LinkFilter = 'all' | 'linked' | 'unlinked';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canRevoke = computed(() => authStore.hasPermission('guardians:update') || authStore.hasPermission('guardians:delete'));
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));

const classId = ref<number | null>(null);
const search = ref('');
const linkFilter = ref<LinkFilter>('all');

const shareOpen = ref(false);
const shareStudent = ref<{ id: number; name: string } | null>(null);

const classSearch = ref('');
const classFilters = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 20 };
  if (classSearch.value) f.search = classSearch.value;
  return f;
});
const { data: classesData, isFetching: isFetchingClasses } = canReadClasses.value
  ? useSchoolClassesQuery(classFilters)
  : { data: ref(undefined), isFetching: ref(false) };
const { data: statusesData, isLoading } = useClassPairingStatusesQuery(classId);
const { mutate: revokeGuardian, isPending: isRevoking } = useRevokeStudentGuardianMutation();

const classOptions = computed(() => (classesData.value?.data?.data ?? []).map((c) => ({
  value: c.id,
  label: `${c.name}${c.major ? ` - ${c.major.name}` : ''}`
})));

const rows = computed<ClassPairingStatus[]>(() => {
  const keyword = search.value.trim().toLowerCase();
  return (statusesData.value?.data ?? []).filter(item => {
    if (linkFilter.value === 'linked' && !item.is_linked) return false;
    if (linkFilter.value === 'unlinked' && item.is_linked) return false;
    if (!keyword) return true;
    return (item.student_name ?? '').toLowerCase().includes(keyword) || item.nisn.toLowerCase().includes(keyword);
  });
});

const hasActiveFilters = computed(() => search.value.trim() !== '' || linkFilter.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  linkFilter.value = 'all';
};

const openShare = (item: ClassPairingStatus) => {
  shareStudent.value = { id: item.student_id, name: item.student_name ?? item.nisn };
  shareOpen.value = true;
};

const handleRevoke = (item: ClassPairingStatus, guardian: PairingGuardian) => {
  confirmThen({
    title: t('schoolPeople.guardians.pairing.revokeConfirm.title'),
    message: t('schoolPeople.guardians.pairing.revokeConfirm.message', {
      guardian: guardian.full_name ?? t('schoolPeople.guardians.pairing.revokeConfirm.fallbackGuardian'),
      student: item.student_name ?? item.nisn
    })
  }, () => revokeGuardian({ studentId: item.student_id, guardianId: guardian.guardian_id }));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPeople.guardians.pairing.title')"
      :subtitle="t('schoolPeople.guardians.pairing.subtitle')"
      :icon="Link2"
    >
      <template #action>
        <Button variant="outline" @click="router.push({ name: 'school.guardians' })">
          <ArrowLeft class="w-4 h-4" />
          {{ t('schoolPeople.guardians.pairing.backToList') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AsyncSelect
        v-if="canReadClasses"
        v-model:search="classSearch"
        :model-value="classId"
        :options="classOptions"
        :loading="isFetchingClasses"
        :placeholder="t('schoolPeople.guardians.pairing.classPlaceholder')"
        clearable
        @update:model-value="(v) => { classId = v === null ? null : Number(v); handleResetFilters(); }"
      />

      <Select v-model="linkFilter">
        <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPeople.guardians.pairing.statusPlaceholder')" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{{ t('schoolPeople.guardians.pairing.allStatuses') }}</SelectItem>
          <SelectItem value="linked">{{ t('schoolPeople.guardians.pairing.linked') }}</SelectItem>
          <SelectItem value="unlinked">{{ t('schoolPeople.guardians.pairing.unlinked') }}</SelectItem>
        </SelectContent>
      </Select>

      <Input v-model="search" :placeholder="t('schoolPeople.guardians.pairing.searchPlaceholder')" />
    </FilterContainer>

    <div v-if="!classId" class="bg-white rounded-md border shadow-sm p-8 text-center text-sm text-slate-500">
      {{ t('schoolPeople.guardians.pairing.selectClassFirst') }}
    </div>

    <div v-else class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolPeople.shared.no') }}</TableHead>
              <TableHead>{{ t('schoolPeople.guardians.pairing.columns.student') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.status') }}</TableHead>
              <TableHead>{{ t('schoolPeople.guardians.pairing.columns.guardians') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="rows.length">
              <TableRow v-for="(row, idx) in rows" :key="row.student_id">
                <TableCell class="text-center">{{ idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.student_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.nisn }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_linked ? 'success' : 'warning'">
                    {{ row.is_linked ? t('schoolPeople.guardians.pairing.linked') : t('schoolPeople.guardians.pairing.unlinked') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span v-if="row.guardians.length === 0" class="text-sm text-slate-400">-</span>
                  <div v-else class="flex flex-col gap-1">
                    <div v-for="guardian in row.guardians" :key="guardian.guardian_id" class="flex items-center gap-2">
                      <div class="flex flex-col">
                        <span class="text-sm font-semibold">{{ guardian.full_name || '-' }}</span>
                        <span class="text-xs text-slate-500">
                          {{ guardian.phone_number || guardian.email || '-' }} · {{ t('schoolPeople.guardians.pairing.verifiedAt', { date: formatDate(guardian.verified_at) }) }}
                        </span>
                      </div>
                      <Button
                        v-if="canRevoke"
                        variant="destructive"
                        size="icon"
                        :title="t('schoolPeople.guardians.pairing.revokeTitle')"
                        :disabled="isRevoking"
                        @click="handleRevoke(row, guardian)"
                      >
                        <Ban class="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('schoolPeople.guardians.pairing.shareTitle')"
                      @click="openShare(row)"
                    >
                      <Send class="w-4 h-4 text-blue-600" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            </template>
            <TableEmpty v-else-if="!isLoading" />
          </TableBody>
        </Table>
      </div>
    </div>

    <ShareLinkDialog
      v-model:open="shareOpen"
      :student-id="shareStudent?.id ?? null"
      :student-name="shareStudent?.name ?? ''"
    />
  </div>
</template>
