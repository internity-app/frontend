<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useStudentsQuery } from '@/hooks/School/Students/student.queries';
import { useAttachGuardianStudentsMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { Loader2, Link2, X } from 'lucide-vue-next';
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

const filters = ref<StudentFilters>({ page: 1, per_page: 10, search: '' });
const selectedIds = ref<number[]>([]);

const queryFilters = computed<StudentFilters>(() => {
  const f: StudentFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (filters.value.search) f.search = filters.value.search;
  return f;
});

const { data, isLoading } = useStudentsQuery(queryFilters);
const { mutate: attachStudents, isPending } = useAttachGuardianStudentsMutation();

const students = computed(() => data.value?.data?.data ?? []);
const lastPage = computed(() => data.value?.data?.meta?.last_page ?? 1);

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    selectedIds.value = [];
    filters.value = { page: 1, per_page: 10, search: '' };
  }
});

watch(() => filters.value.search, () => {
  filters.value.page = 1;
});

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
            <Loader2 class="w-5 h-5 animate-spin text-teal-600" />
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
            <div class="flex flex-col flex-1">
              <span class="font-semibold text-navy-internity">{{ student.full_name || '-' }}</span>
              <span class="text-xs text-slate-500">{{ student.student_number }}{{ student.class ? ` - ${student.class.name}` : '' }}</span>
            </div>
            <Badge v-if="isLinked(student.id)" variant="secondary">{{ t('schoolPeople.guardians.attach.alreadyLinked') }}</Badge>
          </label>
        </div>

        <div v-if="lastPage > 1" class="flex items-center justify-between text-sm text-slate-500">
          <Button type="button" variant="outline" size="sm" :disabled="(filters.page || 1) <= 1" @click="filters.page = (filters.page || 1) - 1">
            {{ t('schoolPeople.guardians.attach.previous') }}
          </Button>
          <span>{{ t('schoolPeople.guardians.attach.page', { page: filters.page, total: lastPage }) }}</span>
          <Button type="button" variant="outline" size="sm" :disabled="(filters.page || 1) >= lastPage" @click="filters.page = (filters.page || 1) + 1">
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
