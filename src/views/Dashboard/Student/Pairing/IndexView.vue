<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useIntervalFn, useTimeoutFn } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { formatDateTime } from '@/lib/date';
import { confirmDialog } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import QrCode from '@/components/ui/QrCode.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useActivePairingTokenQuery, useConnectedGuardiansQuery } from '@/hooks/Student/Pairing/pairing.queries';
import { useGeneratePairingTokenMutation } from '@/hooks/Student/Pairing/pairing.mutations';
import { Check, Copy, KeyRound, Link2, Loader2, Mail, Phone, RefreshCw, Share2, UserRound, Users } from '@lucide/vue';

const { t } = useI18n();

const pairingSteps = computed(() => [
  t('studentAttendance.pairing.steps.share'),
  t('studentAttendance.pairing.steps.enter'),
  t('studentAttendance.pairing.steps.done'),
]);

const router = useRouter();

const authStore = useAuthStore();
const isStudent = computed(() => authStore.hasRoleType('Student'));

const { data: tokenData, isLoading: isLoadingToken } = useActivePairingTokenQuery(isStudent);
const { data: guardiansData, isLoading: isLoadingGuardians } = useConnectedGuardiansQuery(isStudent);

const now = ref(Date.now());
useIntervalFn(() => { now.value = Date.now(); }, 60_000);
const { mutate: generateToken, isPending: isGenerating } = useGeneratePairingTokenMutation();

const token = computed(() => tokenData.value?.data ?? null);
const guardians = computed(() => guardiansData.value?.data ?? []);

const pairingLink = computed(() => {
  if (!token.value) return '';
  const href = router.resolve({ name: 'pairing.claim', params: { code: token.value.short_code } }).href;
  return `${window.location.origin}${href}`;
});

const expiresText = computed(() => {
  if (!token.value) return '';
  const expires = new Date(token.value.expires_at);
  const diffMs = expires.getTime() - now.value;
  if (diffMs <= 0) return t('studentAttendance.pairing.expired');
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const remaining = days > 0
    ? t('studentAttendance.pairing.remainingDaysHours', { days, hours })
    : t('studentAttendance.pairing.remainingHours', { hours: Math.max(hours, 0) });
  const date = formatDateTime(token.value.expires_at);
  return t('studentAttendance.pairing.validUntil', { date, remaining });
});

const copied = ref<'code' | 'link' | null>(null);
const { start: resetCopied } = useTimeoutFn(() => { copied.value = null; }, 2000, { immediate: false });

const copyText = async (value: string, kind: 'code' | 'link') => {
  try {
    await navigator.clipboard.writeText(value);
    copied.value = kind;
    resetCopied();
  } catch {
    copied.value = null;
  }
};

const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

const shareLink = async () => {
  if (!token.value) return;
  try {
    await navigator.share({
      title: t('studentAttendance.pairing.shareTitle'),
      text: t('studentAttendance.pairing.shareText', { code: token.value.short_code }),
      url: pairingLink.value,
    });
  } catch {
    /** Pengguna membatalkan dialog berbagi, bukan kesalahan. */
  }
};

const handleGenerate = async () => {
  if (token.value) {
    const confirmed = await confirmDialog({
      title: t('studentAttendance.pairing.generateNew'),
      message: t('studentAttendance.pairing.generateNewMessage'),
      confirmText: t('studentAttendance.pairing.generateNew'),
      variant: 'navy',
    });
    if (!confirmed) return;
  }
  generateToken();
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentAttendance.pairing.title')"
      :subtitle="t('studentAttendance.pairing.subtitle')"
      :icon="Users"
    />

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-5">
      <section class="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-internity">
            <KeyRound class="w-5 h-5" />
          </div>
          <div>
            <h2 class="text-lg font-bold text-navy-internity">{{ t('studentAttendance.pairing.codeTitle') }}</h2>
            <p class="text-xs text-slate-500">{{ t('studentAttendance.pairing.codeHint') }}</p>
          </div>
        </div>

        <div v-if="isLoadingToken" class="flex justify-center py-10">
          <Loader2 class="w-7 h-7 animate-spin text-teal-600" />
        </div>

        <template v-else-if="token">
          <div class="flex flex-col items-center gap-6 rounded-2xl border-2 border-dashed border-teal-internity bg-teal-50 px-4 py-6 text-center sm:flex-row sm:text-left">
            <div class="w-40 shrink-0">
              <QrCode :value="pairingLink" :alt="t('studentAttendance.pairing.qrAlt')" />
            </div>
            <div class="min-w-0 space-y-2">
              <p class="font-mono text-4xl font-black tracking-widest text-navy-internity">{{ token.short_code }}</p>
              <p class="text-xs text-slate-600">{{ expiresText }}</p>
              <p class="text-xs text-slate-600">{{ t('studentAttendance.pairing.qrHint') }}</p>
            </div>
          </div>

          <div class="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
            <Link2 class="w-4 h-4 shrink-0 text-slate-400" />
            <span class="truncate text-slate-600" :title="pairingLink">{{ pairingLink }}</span>
          </div>

          <div class="flex flex-wrap gap-2">
            <Button variant="outline" @click="copyText(token.short_code, 'code')">
              <Check v-if="copied === 'code'" class="w-4 h-4 text-teal-internity" />
              <Copy v-else class="w-4 h-4" />
              {{ copied === 'code' ? t('studentAttendance.pairing.codeCopied') : t('studentAttendance.pairing.copyCode') }}
            </Button>
            <Button variant="outline" @click="copyText(pairingLink, 'link')">
              <Check v-if="copied === 'link'" class="w-4 h-4 text-teal-internity" />
              <Link2 v-else class="w-4 h-4" />
              {{ copied === 'link' ? t('studentAttendance.pairing.linkCopied') : t('studentAttendance.pairing.copyLink') }}
            </Button>
            <Button v-if="canShare" variant="teal" @click="shareLink">
              <Share2 class="w-4 h-4" /> {{ t('studentAttendance.pairing.share') }}
            </Button>
            <Button variant="ghost" :disabled="isGenerating" @click="handleGenerate">
              <Loader2 v-if="isGenerating" class="w-4 h-4 animate-spin" />
              <RefreshCw v-else class="w-4 h-4" />
              {{ t('studentAttendance.pairing.generateNew') }}
            </Button>
          </div>
        </template>

        <div v-else class="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-10 text-center">
          <p class="font-bold text-navy-internity">{{ t('studentAttendance.pairing.noActiveCode') }}</p>
          <p class="max-w-sm text-sm text-slate-500">{{ t('studentAttendance.pairing.noActiveCodeHint') }}</p>
          <Button variant="teal" :disabled="isGenerating" @click="handleGenerate">
            <Loader2 v-if="isGenerating" class="w-4 h-4 animate-spin" />
            <KeyRound v-else class="w-4 h-4" />
            {{ t('studentAttendance.pairing.generate') }}
          </Button>
        </div>

        <ol class="space-y-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
          <li v-for="(step, index) in pairingSteps" :key="step" class="flex items-start gap-3">
            <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-internity text-xs font-bold text-white">{{ index + 1 }}</span>
            <span class="pt-0.5">{{ step }}</span>
          </li>
        </ol>
      </section>

      <section class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <h2 class="text-lg font-bold text-navy-internity">{{ t('studentAttendance.pairing.connectedGuardians') }}</h2>

        <div v-if="isLoadingGuardians" class="flex justify-center py-10">
          <Loader2 class="w-7 h-7 animate-spin text-teal-600" />
        </div>

        <p v-else-if="guardians.length === 0" class="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          {{ t('studentAttendance.pairing.noGuardians') }}
        </p>

        <ul v-else class="space-y-3">
          <li v-for="guardian in guardians" :key="guardian.id" class="space-y-1 rounded-xl border border-slate-200 p-4">
            <div class="flex items-center gap-2">
              <UserRound class="w-4 h-4 text-teal-internity" />
              <span class="font-bold text-navy-internity">{{ guardian.full_name || '-' }}</span>
              <Badge v-if="guardian.relationship" variant="secondary" class="ml-auto">{{ guardian.relationship }}</Badge>
            </div>
            <p v-if="guardian.email" class="flex items-center gap-2 text-xs text-slate-500"><Mail class="w-3.5 h-3.5" /> {{ guardian.email }}</p>
            <p v-if="guardian.phone_number" class="flex items-center gap-2 text-xs text-slate-500"><Phone class="w-3.5 h-3.5" /> {{ guardian.phone_number }}</p>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
