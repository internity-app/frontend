<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { useMyStudentsQuery } from '@/hooks/Guardian/myStudent.queries';
import { GraduationCap, Loader2, Mail, Phone, School, Users } from '@lucide/vue';
import type { StudentStatus } from '@/types/School/Students/student';

const { t } = useI18n();
const { data, isLoading } = useMyStudentsQuery();
const students = computed(() => data.value?.data ?? []);

const STATUS_BADGE_VARIANTS: Record<StudentStatus, BadgeVariants['variant']> = {
  Active: 'success',
  Alumni: 'secondary',
  Inactive: 'destructive'
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('guardian.title')"
      :subtitle="t('guardian.subtitle')"
      :icon="Users"
    />

    <div v-if="isLoading" class="flex justify-center rounded-md border bg-white p-12 shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="students.length === 0" class="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-white p-10 text-center">
      <Users class="w-10 h-10 text-slate-300" />
      <p class="text-sm text-slate-500">{{ t('guardian.empty') }}</p>
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div
        v-for="student in students"
        :key="student.id"
        class="space-y-4 rounded-md border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 flex-col gap-0.5">
            <h3 class="font-bold text-navy-internity">{{ student.full_name || '-' }}</h3>
            <p class="flex gap-1.5 text-xs">
              <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
              <span class="text-slate-600">{{ student.student_number || '-' }}</span>
            </p>
          </div>
          <Badge v-if="student.status" :variant="STATUS_BADGE_VARIANTS[student.status]" class="shrink-0">
            {{ t(`guardian.status.${student.status}`) }}
          </Badge>
        </div>

        <div class="space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-600">
          <p class="flex items-center gap-2">
            <School class="w-4 h-4 shrink-0 text-slate-400" />
            <span class="shrink-0 text-slate-400">{{ t('ui.studentIdentity.class') }}</span>
            <span class="min-w-0 truncate">{{ student.class?.name || '-' }}</span>
          </p>
          <p class="flex items-center gap-2">
            <GraduationCap class="w-4 h-4 shrink-0 text-slate-400" />
            <span class="shrink-0 text-slate-400">{{ t('ui.studentIdentity.major') }}</span>
            <span class="min-w-0 truncate">{{ student.class?.major?.name || '-' }}</span>
          </p>
          <p class="flex items-center gap-2">
            <Mail class="w-4 h-4 shrink-0 text-slate-400" />
            <span class="min-w-0 truncate">{{ student.email || '-' }}</span>
          </p>
          <p class="flex items-center gap-2">
            <Phone class="w-4 h-4 shrink-0 text-slate-400" />
            <span class="min-w-0 truncate">{{ student.phone_number || '-' }}</span>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
