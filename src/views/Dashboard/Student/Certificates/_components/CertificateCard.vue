<script setup lang="ts">
import { formatDateLong as formatDate } from '@/lib/date';
import { resolveStorageUrl } from '@/lib/file';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award, Building2, CalendarDays, Download, Eye, ShieldCheck } from '@lucide/vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Certificate } from '@/types/Student/Certificates/certificate';

const props = defineProps<{
  certificate: Certificate;
  showStudent?: boolean;
}>();

const { t, te } = useI18n();

const typeLabel = computed(() => {
  const key = `studentServices.certificates.type.${props.certificate.type}`;
  return te(key) ? t(key) : props.certificate.type;
});
const statusLabel = computed(() => {
  const key = `studentServices.certificates.status.${props.certificate.status}`;
  return te(key) ? t(key) : props.certificate.status;
});

const isSchool = computed(() => props.certificate.type === 'School');
const placement = computed(() => props.certificate.internship_placement);
const signer = computed(() => props.certificate.digital_signatures?.find((s) => s.signer_name)?.signer_name ?? null);
const fileUrl = computed(() => resolveStorageUrl(props.certificate.file?.file_path));
</script>

<template>
  <article class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div class="flex items-start gap-3 p-5" :class="isSchool ? 'bg-navy-internity text-white' : 'bg-teal-internity text-white'">
      <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
        <Award class="w-6 h-6" />
      </div>
      <div class="min-w-0">
        <p class="text-xs font-semibold uppercase tracking-wider text-white/80">
          {{ typeLabel }}
        </p>
        <p class="truncate font-mono text-sm font-bold" :title="certificate.certificate_number ?? ''">
          {{ certificate.certificate_number || t('ui.certificate.numberUnavailable') }}
        </p>
        <p v-if="certificate.verification_code" class="truncate font-mono text-xs text-white/80" :title="t('ui.certificate.verificationCode')">
          {{ certificate.verification_code }}
        </p>
      </div>
    </div>

    <div class="flex flex-1 flex-col gap-3 p-5 text-sm">
      <div v-if="showStudent" class="font-bold text-navy-internity">{{ certificate.student_name || '-' }}</div>

      <div class="flex items-center gap-2 text-slate-600">
        <Building2 class="w-4 h-4 shrink-0 text-slate-400" />
        <span class="truncate">{{ placement?.company?.name || '-' }}{{ placement?.company_branch?.name ? ` · ${placement.company_branch.name}` : '' }}</span>
      </div>

      <div class="flex items-center gap-2 text-slate-600">
        <CalendarDays class="w-4 h-4 shrink-0 text-slate-400" />
        <span>{{ t('studentServices.certificates.card.issued', { date: formatDate(certificate.issue_date) }) }}</span>
      </div>

      <div v-if="isSchool && certificate.final_score !== null" class="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2">
        <div>
          <p class="text-xs text-slate-500">{{ t('ui.certificate.finalScore') }}</p>
          <p class="text-lg font-bold text-navy-internity">{{ certificate.final_score.toFixed(1) }}</p>
        </div>
        <Badge v-if="certificate.predicate" variant="navy" class="ml-auto">{{ t('ui.certificate.predicate', { value: certificate.predicate }) }}</Badge>
      </div>

      <div v-if="signer" class="flex items-center gap-2 text-xs text-slate-500">
        <ShieldCheck class="w-4 h-4 text-teal-internity" />
        {{ t('studentServices.certificates.card.signedBy', { name: signer }) }}
      </div>

      <div class="mt-auto flex items-center justify-between gap-2 pt-2">
        <Badge v-if="certificate.status !== 'Active'" variant="warning">{{ statusLabel }}</Badge>
        <span v-else />
        <div class="flex items-center gap-2">
          <Button as-child variant="navy" size="sm">
            <RouterLink :to="{ name: 'student.certificates.detail', params: { id: certificate.id } }">
              <Eye class="w-4 h-4" /> {{ t('common.actions.detail') }}
            </RouterLink>
          </Button>
          <Button v-if="certificate.file?.file_path" as-child variant="gradientTeal" size="sm">
            <a :href="fileUrl" target="_blank" rel="noopener noreferrer">
              <Download class="w-4 h-4" /> {{ t('studentServices.certificates.card.download') }}
            </a>
          </Button>
        </div>
      </div>
    </div>
  </article>
</template>
