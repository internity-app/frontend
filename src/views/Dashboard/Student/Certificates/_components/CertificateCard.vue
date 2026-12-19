<script setup lang="ts">
import { formatDateLong as formatDate } from '@/lib/date';
import { resolveStorageUrl } from '@/lib/file';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award, CalendarDays, Download, Eye, MapPin, PenLine, QrCode } from '@lucide/vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Certificate } from '@/types/Student/Certificates/certificate';

const props = defineProps<{
  certificate: Certificate;
  showStudent?: boolean;
}>();

const { t, te } = useI18n();

const STATUS_VARIANTS = { Active: 'success', Draft: 'warning', Revoked: 'destructive' } as const;

const typeLabel = computed(() => {
  const key = `studentServices.certificates.type.${props.certificate.type}`;
  return te(key) ? t(key) : props.certificate.type;
});
const statusLabel = computed(() => {
  const key = `studentServices.certificates.card.status.${props.certificate.status}`;
  return te(key) ? t(key) : props.certificate.status;
});
const statusVariant = computed(() => STATUS_VARIANTS[props.certificate.status as keyof typeof STATUS_VARIANTS] ?? 'secondary');

const isSchool = computed(() => props.certificate.type === 'School');
const placement = computed(() => props.certificate.internship_placement);
const companyName = computed(() => placement.value?.company?.name || '-');
const branchName = computed(() => placement.value?.company_branch?.name ?? null);
const signer = computed(() => props.certificate.digital_signatures?.find((s) => s.signer_name)?.signer_name ?? null);
const fileUrl = computed(() => resolveStorageUrl(props.certificate.file?.file_path));
const hasScore = computed(() => isSchool.value && props.certificate.final_score !== null);
</script>

<template>
  <article class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
    <div :class="['space-y-4 p-5 text-white', isSchool ? 'bg-navy-internity' : 'bg-teal-internity']">
      <div class="flex items-center justify-between gap-2">
        <Badge variant="secondary" class="bg-white/15 text-white">{{ typeLabel }}</Badge>
        <Badge :variant="statusVariant">{{ statusLabel }}</Badge>
      </div>

      <div class="flex items-center gap-3">
        <div class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
          <Award class="size-6" />
        </div>
        <div class="min-w-0">
          <p class="text-xs font-medium text-white/75">
            {{ showStudent ? t('studentServices.certificates.card.awardedTo') : t('ui.certificate.placement') }}
          </p>
          <h3 class="truncate text-base font-bold leading-tight" :title="showStudent ? (certificate.student_name ?? '') : companyName">
            {{ showStudent ? (certificate.student_name || '-') : companyName }}
          </h3>
          <p v-if="showStudent" class="truncate text-xs text-white/80">{{ companyName }}</p>
        </div>
      </div>
    </div>

    <div class="flex flex-1 flex-col gap-4 p-5">
      <div v-if="hasScore" class="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3">
        <div>
          <p class="text-xs text-slate-500">{{ t('ui.certificate.finalScore') }}</p>
          <p class="text-2xl font-bold leading-none text-navy-internity">{{ certificate.final_score?.toFixed(1) }}</p>
        </div>
        <Badge v-if="certificate.predicate" variant="teal">{{ t('ui.certificate.predicate', { value: certificate.predicate }) }}</Badge>
      </div>

      <dl class="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div class="col-span-2 min-w-0">
          <dt class="text-xs text-slate-500">{{ t('ui.certificate.number') }}</dt>
          <dd class="truncate font-mono font-semibold text-navy-internity" :title="certificate.certificate_number ?? ''">
            {{ certificate.certificate_number || t('ui.certificate.numberUnavailable') }}
          </dd>
        </div>

        <div class="min-w-0">
          <dt class="flex items-center gap-1 text-xs text-slate-500"><CalendarDays class="size-3.5" /> {{ t('ui.certificate.issueDate') }}</dt>
          <dd class="font-medium text-slate-700">{{ formatDate(certificate.issue_date) }}</dd>
        </div>

        <div v-if="branchName" class="min-w-0">
          <dt class="flex items-center gap-1 text-xs text-slate-500"><MapPin class="size-3.5" /> {{ t('studentServices.certificates.card.location') }}</dt>
          <dd class="truncate font-medium text-slate-700" :title="branchName">{{ branchName }}</dd>
        </div>

        <div v-if="signer" class="col-span-2 min-w-0">
          <dt class="flex items-center gap-1 text-xs text-slate-500"><PenLine class="size-3.5" /> {{ t('studentServices.certificates.card.signer') }}</dt>
          <dd class="truncate font-medium text-slate-700" :title="signer">{{ signer }}</dd>
        </div>

        <div v-if="certificate.verification_code" class="col-span-2 min-w-0">
          <dt class="flex items-center gap-1 text-xs text-slate-500"><QrCode class="size-3.5" /> {{ t('ui.certificate.verificationCode') }}</dt>
          <dd class="truncate font-mono font-medium text-slate-700" :title="certificate.verification_code">{{ certificate.verification_code }}</dd>
        </div>
      </dl>
    </div>

    <div class="grid grid-cols-2 gap-2 border-t border-slate-100 p-4">
      <Button as-child variant="outline" :class="certificate.file?.file_path ? '' : 'col-span-2'">
        <RouterLink :to="{ name: 'student.certificates.detail', params: { id: certificate.id } }">
          <Eye /> {{ t('common.actions.detail') }}
        </RouterLink>
      </Button>
      <Button v-if="certificate.file?.file_path" as-child variant="gradientTeal">
        <a :href="fileUrl" target="_blank" rel="noopener noreferrer">
          <Download /> {{ t('studentServices.certificates.card.download') }}
        </a>
      </Button>
    </div>
  </article>
</template>
