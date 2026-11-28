<script setup lang="ts">
import { computed, ref, toRef, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { usePagination } from '@/composables/Common/usePagination';
import { useStudentsQuery } from '@/hooks/School/Students/student.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { useAttachGuardianStudentsMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { Loader2, Link2, X } from '@lucide/vue';
import { MAX_GUARDIANS_PER_STUDENT } from '@/types/School/Guardians/guardian';
import type { StudentFilters } from '@/types/School/Students/student';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  guardianId: number;
  linkedStudentIds: number[];
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { pageIndex: page, perPage, resetPage, handlePageChange, reset: resetPagination } = usePagination();
const filters = ref<StudentFilters>({ search: '' });
const selectedIds = ref<number[]>([]);

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);

const queryFilters = computed<StudentFilters>(() => {
  const f: StudentFilters = { page: page.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const { data, isLoading } = useAuthStore().hasPermission('students:read')
  ? useStudentsQuery(queryFilters)
  : { data: ref(undefined), isLoading: ref(false) };
const { mutate: attachStudents, isPending } = useAttachGuardianStudentsMutation();

const students = computed(() => data.value?.data?.data ?? []);
const lastPage = computed(() => data.value?.data?.meta?.last_page ?? 1);

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    selectedIds.value = [];
    filters.value = { search: '' };
    resetPagination();
  }
});

watch(debouncedSearch, resetPage);

const isLinked = (id: number) => props.linkedStudentIds.includes(id);

const toggle = (id: number) => {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter(s => s !== id)
    : [...selectedIds.value, id];
};

const handleSubmit = () => {
  if (selectedIds.value.length === 0) return;
  attachStudents({ id: props.guardianId, payload: { student_ids: selectedIds.value } }, {
    onSuccess: () => emit('update:open', false)
  });
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{{ t('schoolPeople.guardians.attach.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('schoolPeople.guardians.attach.description', { max: MAX_GUARDIANS_PER_STUDENT }) }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-3">
        <Input v-model="filters.search" :placeholder="t('schoolPeople.guardians.attach.searchPlaceholder')" class="w-full" />

        <div class="border rounded-md divide-y max-h-80 overflow-y-auto">
          <div v-if="isLoading" class="flex justify-center p-6">
            <Loader2 class="w-5 h-5 animate-spin text-teal-internity" />
          </div>
          <p v-else-if="students.length === 0" class="p-6 text-center text-sm text-slate-500">{{ t('schoolPeople.guardians.attach.notFound') }}</p>

          <label
            v-for="student in students"
            :key="student.id"
            :class="['flex items-center gap-3 px-3 py-2 text-sm', isLinked(student.id) ? 'bg-slate-50 opacity-70' : 'cursor-pointer hover:bg-slate-50']"
          >
            <input
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
              :checked="isLinked(student.id) || selectedIds.includes(student.id)"
              :disabled="isLinked(student.id)"
              @change="toggle(student.id)"
            />
            <div class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="font-bold text-navy-internity">{{ student.full_name || '-' }}</span>
              <span v-if="student.student_number" class="flex gap-1.5 text-xs">
                <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
                <span class="text-slate-600">{{ student.student_number }}</span>
              </span>
              <span v-if="student.class?.name" class="flex gap-1.5 text-xs">
                <span class="text-slate-400">{{ t('ui.studentIdentity.class') }}</span>
                <span class="text-slate-600">{{ student.class.name }}</span>
              </span>
              <span v-if="student.class?.major?.name" class="flex gap-1.5 text-xs">
                <span class="text-slate-400">{{ t('ui.studentIdentity.major') }}</span>
                <span class="text-slate-600">{{ student.class.major.name }}</span>
              </span>
            </div>
            <Badge v-if="isLinked(student.id)" variant="successSoft">{{ t('schoolPeople.guardians.attach.alreadyLinked') }}</Badge>
          </label>
        </div>

        <div v-if="lastPage > 1" class="flex items-center justify-between text-sm text-slate-500">
          <Button type="button" variant="outline" size="sm" :disabled="page <= 1" @click="handlePageChange(page - 1)">
            {{ t('schoolPeople.guardians.attach.previous') }}
          </Button>
          <span>{{ t('schoolPeople.guardians.attach.page', { page, total: lastPage }) }}</span>
          <Button type="button" variant="outline" size="sm" :disabled="page >= lastPage" @click="handlePageChange(page + 1)">
            {{ t('schoolPeople.guardians.attach.next') }}
          </Button>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('schoolPeople.shared.cancel') }}
        </Button>
        <Button type="button" variant="navy" :disabled="selectedIds.length === 0 || isPending" @click="handleSubmit">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Link2 v-else class="w-4 h-4" />
          {{ selectedIds.length > 0 ? t('schoolPeople.guardians.attach.submitCount', { count: selectedIds.length }) : t('schoolPeople.guardians.attach.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
