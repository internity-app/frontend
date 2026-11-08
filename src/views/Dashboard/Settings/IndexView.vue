<script setup lang="ts">
import { confirmDialog, confirmThen } from '@/lib/confirm';
import { getRoleTypeVariant } from '@/lib/display';
import { resolveStorageUrl } from '@/lib/file';
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import { useUploadSignatureMutation, useDeleteSignatureMutation, useLinkGoogleMutation, useUnlinkGoogleMutation } from '@/hooks/Authentication/settings.mutations';
import { useMasterSignatureQuery } from '@/hooks/Authentication/settings.queries';
import { useProfileQuery } from '@/hooks/Authentication/auth.queries';
import { Settings, Lock, Shield, Save, Phone, Mail, UserCheck, Trash2, PenTool, RefreshCw, Link2, Ban, Loader2, Upload } from '@lucide/vue';
import type { CallbackTypes } from 'vue3-google-login';
import ProfileForm from './_components/ProfileForm.vue';
import PasswordForm from './_components/PasswordForm.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
import SignaturePad from '@/components/ui/SignaturePad.vue';
import ImageAttachmentPicker from '@/components/ui/ImageAttachmentPicker.vue';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';

const { t } = useI18n();
const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();
const authStore = useAuthStore();
const avatarUrl = computed(() => resolveStorageUrl(authStore.user?.avatar));
const mustChangePassword = computed(() => !!authStore.user?.must_change_password);
const canUpdate = computed(() => authStore.hasPermission('auth:update'));
const canChangePassword = computed(() => canUpdate.value || mustChangePassword.value);
const activeTab = useTabQuery<'profile' | 'password' | 'signature' | 'google'>(
  () => (canChangePassword.value ? ['profile', 'password', 'signature', 'google'] : ['profile', 'signature', 'google']),
  () => (mustChangePassword.value ? 'password' : 'profile')
);
const tabs = computed(() => [
  { key: 'profile' as const, label: t('settings.tabs.profile'), icon: Settings },
  ...(canChangePassword.value ? [{ key: 'password' as const, label: t('settings.tabs.password'), icon: Lock }] : []),
  { key: 'signature' as const, label: t('settings.tabs.signature'), icon: PenTool },
  { key: 'google' as const, label: t('settings.tabs.google'), icon: Link2 },
]);
const { isLoading: isLoadingProfile } = useProfileQuery();

const { mutateAsync: uploadSignature, isPending: isUploadingSignature } = useUploadSignatureMutation();
const { mutateAsync: deleteSignature, isPending: isDeletingSignature } = useDeleteSignatureMutation();
const { data: signatureUrl, isLoading: isFetchingSignature } = useMasterSignatureQuery();

const { mutate: linkGoogle, isPending: isLinkingGoogle } = useLinkGoogleMutation();
const { mutate: unlinkGoogle, isPending: isUnlinkingGoogle } = useUnlinkGoogleMutation();
const googleIdentity = computed(() => authStore.user?.social_identities?.find(identity => identity.provider === 'google') ?? null);

const handleGoogleCallback = (response: CallbackTypes.CredentialPopupResponse) => {
  if (response.credential) linkGoogle({ id_token: response.credential });
};

const handleUnlinkGoogle = () => {
  confirmThen({ title: t('settings.google.confirmTitle'), message: t('settings.google.confirmUnlink') }, () => unlinkGoogle());
};

const SIGNATURE_MAX_BYTES = 5 * 1024 * 1024;
const SIGNATURE_TYPES = ['image/jpeg', 'image/png'];

const signatureMode = ref<'draw' | 'upload'>('draw');
const signatureBlob = ref<Blob | null>(null);
const signatureFiles = ref<File[]>([]);
const signatureError = ref('');

const setSignatureMode = (mode: 'draw' | 'upload') => {
  signatureMode.value = mode;
  signatureBlob.value = null;
  signatureFiles.value = [];
  signatureError.value = '';
};

/** Hanya satu berkas yang dipakai; pilihan terbaru menggantikan yang lama. */
const handlePickSignatureFile = (picked: File[]) => {
  const file = picked[picked.length - 1];
  signatureFiles.value = [];
  signatureError.value = '';
  if (!file) return;
  if (!SIGNATURE_TYPES.includes(file.type)) {
    signatureError.value = t('settings.signature.invalidType');
    return;
  }
  if (file.size > SIGNATURE_MAX_BYTES) {
    signatureError.value = t('settings.signature.tooLarge');
    return;
  }
  signatureFiles.value = [file];
};

const pendingSignature = computed<{ file: Blob; name: string } | null>(() => {
  if (signatureMode.value === 'draw') return signatureBlob.value ? { file: signatureBlob.value, name: 'signature.png' } : null;
  const file = signatureFiles.value[0];
  return file ? { file, name: file.name } : null;
});

const handleUploadSignatureFile = async () => {
  if (!pendingSignature.value) return;
  try {
    const formData = new FormData();
    formData.append('signature_file', pendingSignature.value.file, pendingSignature.value.name);
    await uploadSignature(formData);
    signatureBlob.value = null;
    signatureFiles.value = [];
  } catch (e) {
  }
};

const handleDeleteSignature = async () => {
  if (await confirmDialog({ title: t('settings.signature.confirmTitle'), message: t('settings.signature.confirmDelete') })) {
    try {
      await deleteSignature();
    } catch (e) {
    }
  }
};

const getStorageUrl = (path?: string | null) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  const apiOrigin = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/api\/?$/, '');
  return `${apiOrigin}/storage/${path}`;
};

const roleName = computed(() => {
  const roles = authStore.user?.roles || [];
  if (roles.length > 0) {
    const r = roles[0];
    return typeof r === 'string' ? r : r.name;
  }
  return t('settings.defaultRole');
});
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-200">
    <PageHeader
      :title="t('settings.title')"
      :subtitle="t('settings.subtitle')"
      :icon="Settings"
    />

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div class="lg:col-span-4 space-y-6">
        <div class="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col items-center">
          <div class="w-full h-24 bg-navy-internity relative"></div>
          
          <div class="relative -mt-12 mb-4">
            <div class="h-24 w-24 rounded-full border-4 border-white bg-slate-50 flex items-center justify-center overflow-hidden shadow-md">
              <img v-if="avatarUrl" :src="avatarUrl" :alt="t('settings.profilePhotoAlt')" class="h-full w-full object-cover" />
              <span v-else class="text-3xl font-bold text-slate-400">
                {{ authStore.user?.full_name?.charAt(0)?.toUpperCase() || 'U' }}
              </span>
            </div>
          </div>

          <div class="space-y-1.5 text-center px-6 pb-5 w-full">
            <h2 class="text-lg font-bold text-navy-internity tracking-tight line-clamp-1">
              {{ authStore.user?.full_name || t('settings.defaultName') }}
            </h2>
            <div class="flex items-center justify-center gap-1.5" v-if="authStore.user?.username">
              <Badge variant="secondary">@{{ authStore.user?.username }}</Badge>
            </div>
          </div>

          <div class="w-full px-6 py-4 border-t border-slate-200 bg-slate-50/50 space-y-3 text-sm">
            <div class="flex justify-between items-center">
              <span class="text-slate-500 font-semibold flex items-center gap-1.5">
                <UserCheck :size="14" class="text-slate-500" />
                {{ t('settings.summary.role') }}
              </span>
              <Badge :variant="getRoleTypeVariant(authStore.user?.role_type)" class="px-2.5 py-1 uppercase tracking-wide">
                {{ roleName }}
              </Badge>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-slate-500 font-semibold flex items-center gap-1.5">
                <Mail :size="14" class="text-slate-500" />
                {{ t('settings.summary.email') }}
              </span>
              <span class="font-mono text-navy-internity truncate max-w-40" :title="authStore.user?.email">
                {{ authStore.user?.email }}
              </span>
            </div>
            <div class="flex justify-between items-center" v-if="authStore.user?.phone_number">
              <span class="text-slate-500 font-semibold flex items-center gap-1.5">
                <Phone :size="14" class="text-slate-500" />
                {{ t('settings.summary.phone') }}
              </span>
              <span class="font-mono text-navy-internity">{{ authStore.user?.phone_number }}</span>
            </div>
          </div>

          <div class="p-4 bg-slate-50 border-t border-slate-200 w-full text-xs text-slate-500 flex items-start gap-2">
            <Shield :size="16" class="text-slate-500 shrink-0 mt-0.5" />
            <p class="leading-relaxed">
              {{ t('settings.summary.securityNote') }}
            </p>
          </div>
        </div>
      </div>

      <div class="lg:col-span-8 space-y-6">
        <div class="rounded-2xl bg-white p-5 shadow-card">
          <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />
        </div>

        <div class="rounded-2xl bg-white p-6 shadow-card">
          <div v-if="activeTab === 'profile'" class="space-y-6 animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
            <div class="border-b border-slate-200 pb-3 flex items-center gap-2">
              <Settings :size="18" class="text-navy-internity" />
              <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider">
                {{ t('settings.profile.sectionTitle') }}
              </h3>
            </div>
            
            <ProfileForm v-if="!isLoadingProfile" />
          </div>

          <div v-if="activeTab === 'password'" class="space-y-6 animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
            <div class="border-b border-slate-200 pb-3 flex items-center gap-2">
              <Lock :size="18" class="text-navy-internity" />
              <div>
                <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider">
                  {{ t('settings.password.sectionTitle') }}
                </h3>
                <p class="text-xs text-slate-500 mt-0.5">
                  {{ t('settings.password.sectionDescription') }}
                </p>
              </div>
            </div>

            <div v-if="mustChangePassword" class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {{ t('settings.password.mustChange') }}
            </div>

            <PasswordForm />
          </div>

          <div v-if="activeTab === 'signature'" data-tour="settings-signature" class="space-y-6 animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
            <div class="border-b border-slate-200 pb-3 flex items-center gap-2">
              <PenTool :size="18" class="text-navy-internity" />
              <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider">
                {{ t('settings.signature.sectionTitle') }}
              </h3>
            </div>

            <div v-if="isFetchingSignature" class="flex justify-center py-6">
              <RefreshCw :size="24" class="text-slate-500 animate-spin" />
            </div>
            
            <div v-else-if="signatureUrl" class="space-y-4">
              <p class="text-sm text-slate-500">
                {{ t('settings.signature.registered') }}
              </p>
              <div class="flex flex-col items-center justify-center p-6 border border-slate-200 rounded-lg bg-slate-50 space-y-3">
                <button
                  type="button"
                  class="cursor-pointer"
                  :aria-label="t('settings.signature.alt')"
                  @click="showPreview([{ url: getStorageUrl(signatureUrl), title: t('settings.signature.alt') }])"
                >
                  <img :src="getStorageUrl(signatureUrl)" :alt="t('settings.signature.alt')" class="max-w-75 h-auto border border-slate-200 rounded-lg bg-white p-2" />
                </button>
              </div>
              <div v-if="canUpdate" class="flex justify-end pt-3 border-t border-slate-200">
                <Button type="button" variant="destructive" @click="handleDeleteSignature" :disabled="isDeletingSignature" class="flex items-center gap-1.5 cursor-pointer">
                  <Trash2 :size="14" />
                  {{ t('settings.signature.delete') }}
                </Button>
              </div>
            </div>

            <div v-else-if="!canUpdate" class="text-sm text-slate-500">
              {{ t('settings.signature.notRegistered') }}
            </div>

            <div v-else class="space-y-4">
              <div class="flex gap-2">
                <Button type="button" :variant="signatureMode === 'draw' ? 'navy' : 'navyOutline'" @click="setSignatureMode('draw')">
                  <PenTool class="size-4" />
                  {{ t('settings.signature.modeDraw') }}
                </Button>
                <Button type="button" :variant="signatureMode === 'upload' ? 'navy' : 'navyOutline'" @click="setSignatureMode('upload')">
                  <Upload class="size-4" />
                  {{ t('settings.signature.modeUpload') }}
                </Button>
              </div>
              <p class="text-sm text-slate-500">
                {{ signatureMode === 'draw' ? t('settings.signature.drawHint') : t('settings.signature.uploadHint') }}
              </p>
              <div v-if="signatureMode === 'draw'" class="flex justify-center">
                <SignaturePad @save="blob => signatureBlob = blob" />
              </div>
              <div v-else class="space-y-2">
                <ImageAttachmentPicker :model-value="signatureFiles" :hint="t('settings.signature.uploadFileHint')" @update:model-value="handlePickSignatureFile" />
                <p v-if="signatureError" class="text-xs text-red-600">{{ signatureError }}</p>
              </div>
              <div v-if="pendingSignature" class="mt-4 flex flex-col items-center gap-3">
                <Button variant="teal" @click="handleUploadSignatureFile" :disabled="isUploadingSignature" class="cursor-pointer shadow-sm">
                  <Save :size="14" />
                  {{ t('settings.signature.save') }}
                </Button>
              </div>
            </div>
          </div>

          <div v-if="activeTab === 'google'" class="space-y-6 animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
            <div class="border-b border-slate-200 pb-3 flex items-center gap-2">
              <Link2 :size="18" class="text-navy-internity" />
              <div>
                <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider">
                  {{ t('settings.google.sectionTitle') }}
                </h3>
                <p class="text-xs text-slate-500 mt-0.5">
                  {{ t('settings.google.sectionDescription') }}
                </p>
              </div>
            </div>

            <div v-if="googleIdentity" class="space-y-4">
              <p class="text-sm text-slate-600">
                {{ t('settings.google.linkedAs', { email: googleIdentity.email }) }}
              </p>
              <div class="flex justify-end pt-3 border-t border-slate-200">
                <Button type="button" variant="destructive" @click="handleUnlinkGoogle" :disabled="isUnlinkingGoogle">
                  <Loader2 v-if="isUnlinkingGoogle" class="w-4 h-4 animate-spin" />
                  <Ban v-else class="w-4 h-4" />
                  {{ t('settings.google.unlink') }}
                </Button>
              </div>
            </div>

            <div v-else class="space-y-4">
              <p class="text-sm text-slate-500">{{ t('settings.google.notLinked') }}</p>
              <p class="text-sm text-slate-500">{{ t('settings.google.linkHint') }}</p>
              <div class="flex items-center gap-3" :class="{ 'opacity-50 pointer-events-none': isLinkingGoogle }">
                <GoogleLogin :callback="handleGoogleCallback" />
                <Loader2 v-if="isLinkingGoogle" class="w-4 h-4 animate-spin text-slate-500" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>