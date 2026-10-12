<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { confirmDialog } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ShareLinkDialog from './_components/ShareLinkDialog.vue';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useClassPairingStatusesQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useRevokeStudentGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { Link2, ArrowLeft, Share2, X } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { ClassPairingStatus, PairingGuardian } from '@/types/School/Guardians/guardian';

type LinkFilter = 'all' | 'linked' | 'unlinked';

const router = useRouter();
const authStore = useAuthStore();

// Backend: share-url & statuses -> guardians:read, cabut wali -> guardians:update atau guardians:delete
const canRevoke = computed(() => authStore.hasPermission('guardians:update') || authStore.hasPermission('guardians:delete'));

const classId = ref<number | null>(null);
const search = ref('');
const linkFilter = ref<LinkFilter>('all');

const shareOpen = ref(false);
const shareStudent = ref<{ id: number; name: string } | null>(null);

const { data: classesData } = useSchoolClassesQuery(ref({ per_page: 100 }));
const { data: statusesData, isLoading } = useClassPairingStatusesQuery(classId);
const { mutate: revokeGuardian, isPending: isRevoking } = useRevokeStudentGuardianMutation();

const classOptions = computed(() => classesData.value?.data?.data ?? []);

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

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

const openShare = (item: ClassPairingStatus) => {
  shareStudent.value = { id: item.student_id, name: item.student_name ?? item.nisn };
  shareOpen.value = true;
};

const handleRevoke = async (item: ClassPairingStatus, guardian: PairingGuardian) => {
  const confirmed = await confirmDialog({
    title: 'Cabut Wali',
    message: `Cabut ${guardian.full_name ?? 'wali ini'} dari siswa ${item.student_name ?? item.nisn}?`
  });
  if (confirmed) revokeGuardian({ studentId: item.student_id, guardianId: guardian.guardian_id });
};

const columns: ColumnDef<ClassPairingStatus>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'student',
    header: 'Siswa',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.nisn)
    ])
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => h(Badge, { variant: row.original.is_linked ? 'success' : 'warning' },
      () => row.original.is_linked ? 'Terhubung' : 'Belum Terhubung')
  },
  {
    id: 'guardians',
    header: 'Wali Terhubung',
    cell: ({ row }) => {
      if (row.original.guardians.length === 0) return h('span', { class: 'text-sm text-slate-400' }, '-');
      return h('div', { class: 'flex flex-col gap-1' }, row.original.guardians.map(guardian =>
        h('div', { class: 'flex items-center gap-2' }, [
          h('div', { class: 'flex flex-col' }, [
            h('span', { class: 'text-sm font-semibold' }, guardian.full_name || '-'),
            h('span', { class: 'text-xs text-slate-500' }, `${guardian.phone_number || guardian.email || '-'} · Verifikasi ${formatDate(guardian.verified_at)}`)
          ]),
          canRevoke.value && h(Button, {
            variant: 'ghost',
            size: 'icon',
            title: 'Cabut Wali',
            disabled: isRevoking.value,
            onClick: () => handleRevoke(row.original, guardian)
          }, () => h(X, { class: 'w-4 h-4 text-red-500' }))
        ])
      ));
    }
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline',
        size: 'icon',
        title: 'Bagikan Tautan Pairing',
        onClick: () => openShare(row.original)
      }, () => h(Share2, { class: 'w-4 h-4 text-teal-600' }))
    ])
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Status Pairing Wali"
      subtitle="Pantau siswa per kelas yang sudah atau belum terhubung ke wali, dan bagikan tautan pairing."
      :icon="Link2"
    >
      <template #action>
        <Button variant="outline" @click="router.push({ name: 'school.guardians' })">
          <ArrowLeft class="w-4 h-4" />
          Daftar Wali Murid
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        <Select
          :model-value="classId ? String(classId) : undefined"
          @update:model-value="(v) => { classId = Number(v); handleResetFilters(); }"
        >
          <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Kelas" /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="cls in classOptions" :key="cls.id" :value="String(cls.id)">
              {{ cls.name }}{{ cls.major ? ` - ${cls.major.name}` : '' }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Select v-model="linkFilter">
          <SelectTrigger class="w-full"><SelectValue placeholder="Status Pairing" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="linked">Terhubung</SelectItem>
            <SelectItem value="unlinked">Belum Terhubung</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Input v-model="search" placeholder="Cari nama atau NIS siswa..." class="w-full" />
    </FilterContainer>

    <div v-if="!classId" class="bg-white rounded-md border shadow-sm p-8 text-center text-sm text-slate-500">
      Pilih kelas terlebih dahulu untuk melihat status pairing wali.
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
