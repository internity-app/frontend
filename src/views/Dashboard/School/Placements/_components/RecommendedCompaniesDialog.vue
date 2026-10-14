<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRecommendedCompaniesQuery } from '@/hooks/School/Placements/placement.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { Loader2, Sparkles, Building2, X } from 'lucide-vue-next';
import { PARTNERSHIP_STATUS_BADGE } from '@/types/School/Companies/company';
import type { PartnershipStatus } from '@/types/School/Companies/company';
import type { RecommendedCompany } from '@/types/School/Placements/placement';

defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'select', company: RecommendedCompany): void;
}>();

const { t, te } = useI18n();

const getPartnershipLabel = (status: PartnershipStatus) => {
  const key = `schoolPlacement.companies.partnershipStatus.${status}`;
  return te(key) ? t(key) : status;
};

const majorId = ref<number | null>(null);

const { data: majorsData, isLoading: isLoadingMajors } = useSchoolMajorsListQuery();
const { data: recommendedData, isFetching } = useRecommendedCompaniesQuery(majorId);

const majors = computed(() => majorsData.value?.data?.data ?? []);
const companies = computed(() => (majorId.value ? recommendedData.value?.data ?? [] : []));
const showEmpty = computed(() => !!majorId.value && !isFetching.value && recommendedData.value !== undefined && companies.value.length === 0);

const handleSelect = (company: RecommendedCompany) => {
  emit('select', company);
  emit('update:open', false);
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <Sparkles class="w-5 h-5 text-teal-600" />
          {{ t('schoolPlacement.placements.recommended.title') }}
        </DialogTitle>
        <DialogDescription>
          {{ t('schoolPlacement.placements.recommended.description') }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4">
        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.placements.recommended.major') }}</Label>
          <Select
            :model-value="majorId ? String(majorId) : undefined"
            :disabled="isLoadingMajors"
            @update:model-value="(v) => { majorId = Number(v); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.placements.recommended.majorPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="m in majors" :key="m.id" :value="String(m.id)">{{ m.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div v-if="!majorId" class="text-sm text-slate-500 text-center py-6">
          {{ t('schoolPlacement.placements.recommended.pickMajor') }}
        </div>

        <div v-else-if="isFetching" class="flex justify-center py-8">
          <Loader2 class="w-6 h-6 animate-spin text-teal-600" />
        </div>

        <div v-else-if="showEmpty" class="text-sm text-slate-600 text-center py-6 space-y-2 border rounded-md bg-slate-50 px-4">
          <p class="font-semibold text-slate-800">{{ t('schoolPlacement.placements.recommended.emptyTitle') }}</p>
          <p>
            {{ t('schoolPlacement.placements.recommended.emptyDescription') }}
          </p>
          <RouterLink :to="{ name: 'school.categories.map-majors' }" class="text-teal-600 underline font-medium" @click="emit('update:open', false)">
            {{ t('schoolPlacement.placements.recommended.mapMajors') }}
          </RouterLink>
        </div>

        <ul v-else class="space-y-3 max-h-96 overflow-y-auto">
          <li v-for="c in companies" :key="c.id" class="flex items-center justify-between gap-4 border rounded-md p-3">
            <div class="flex items-start gap-3 min-w-0">
              <Building2 class="w-5 h-5 text-slate-400 mt-0.5" />
              <div class="flex flex-col gap-1 min-w-0">
                <span class="font-semibold text-navy-internity truncate">{{ c.name }}</span>
                <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <Badge v-if="c.partnership_status" :variant="PARTNERSHIP_STATUS_BADGE[c.partnership_status].variant">
                    {{ getPartnershipLabel(c.partnership_status) }}
                  </Badge>
                  <span v-if="c.student_quota !== null">
                    {{ t('schoolPlacement.placements.recommended.quota', { quota: c.student_quota, filled: c.active_placements_count, available: c.available_quota ?? 0 }) }}
                  </span>
                  <span v-else>{{ t('schoolPlacement.placements.recommended.quotaUnset', { filled: c.active_placements_count }) }}</span>
                </div>
              </div>
            </div>
            <Button type="button" variant="navy" size="sm" @click="handleSelect(c)">{{ t('schoolPlacement.placements.recommended.select') }}</Button>
          </li>
        </ul>
      </div>

      <div class="flex justify-end">
        <DialogClose as-child>
          <Button type="button" variant="outline">
            <X class="w-4 h-4" />
            {{ t('schoolPlacement.placements.recommended.close') }}
          </Button>
        </DialogClose>
      </div>
    </DialogContent>
  </Dialog>
</template>
