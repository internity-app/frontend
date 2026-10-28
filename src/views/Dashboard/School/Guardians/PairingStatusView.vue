<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { confirmThen } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import ShareLinkDialog from './_components/ShareLinkDialog.vue';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useClassPairingStatusesQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useRevokeStudentGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { Link2, ArrowLeft, Send, Ban } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { ClassPairingStatus, PairingGuardian } from '@/types/School/Guardians/guardian';

type LinkFilter = 'all' | 'linked' | 'unlinked';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canRevoke = computed(() => authStore.hasPermission('guardians:update') || authStore.hasPermission('guardians:delete'));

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
const { data: classesData, isFetching: isFetchingClasses } = authStore.hasPermission('classes:read')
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

const columns = computed<ColumnDef<ClassPairingStatus>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPeople.shared.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'student',
    header: t('schoolPeople.guardians.pairing.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.nisn)
    ])
  },
  {
    id: 'status',
    header: t('schoolPeople.shared.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_linked ? 'success' : 'warning' },
      () => row.original.is_linked ? t('schoolPeople.guardians.pairing.linked') : t('schoolPeople.guardians.pairing.unlinked'))
  },
  {
    id: 'guardians',
    header: t('schoolPeople.guardians.pairing.columns.guardians'),
    cell: ({ row }) => {
      if (row.original.guardians.length === 0) return h('span', { class: 'text-sm text-slate-400' }, '-');
      return h('div', { class: 'flex flex-col gap-1' }, row.original.guardians.map(guardian =>
        h('div', { class: 'flex items-center gap-2' }, [
          h('div', { class: 'flex flex-col' }, [
            h('span', { class: 'text-sm font-semibold' }, guardian.full_name || '-'),
            h('span', { class: 'text-xs text-slate-500' }, `${guardian.phone_number || guardian.email || '-'} · ${t('schoolPeople.guardians.pairing.verifiedAt', { date: formatDate(guardian.verified_at) })}`)
          ]),
          canRevoke.value && h(Button, {
            variant: 'destructive',
            size: 'icon',
            title: t('schoolPeople.guardians.pairing.revokeTitle'),
            disabled: isRevoking.value,
            onClick: () => handleRevoke(row.original, guardian)
          }, () => h(Ban, { class: 'w-4 h-4' }))
        ])
      ));
    }
  },
  {
    id: 'actions',
    header: t('schoolPeople.shared.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolPeople.guardians.pairing.shareTitle'),
        onClick: () => openShare(row.original)
      }, () => h(Send, { class: 'w-4 h-4 text-blue-600' }))
    ])
  }
]);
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
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        <AsyncSelect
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
      </div>

      <Input v-model="search" :placeholder="t('schoolPeople.guardians.pairing.searchPlaceholder')" class="w-full" />
    </FilterContainer>

    <div v-if="!classId" class="bg-white rounded-md border shadow-sm p-8 text-center text-sm text-slate-500">
      {{ t('schoolPeople.guardians.pairing.selectClassFirst') }}
    </div>

    <BaseTable
      v-else
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
    />

    <ShareLinkDialog
      v-model:open="shareOpen"
      :student-id="shareStudent?.id ?? null"
      :student-name="shareStudent?.name ?? ''"
    />
  </div>
</template>
