<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { ref, onMounted, computed } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useUpdateProfileMutation, useChangePasswordMutation, useUploadSignatureMutation, useDeleteSignatureMutation } from '@/hooks/Authentication/settings.mutations';
import { useMasterSignatureQuery } from '@/hooks/Authentication/settings.queries';
import { Settings, Lock, Shield, Save, Phone, Mail, UserCheck, Trash2, PenTool, RefreshCw } from 'lucide-vue-next';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/ui/PageHeader.vue';
import SignaturePad from '@/components/ui/SignaturePad.vue';

const authStore = useAuthStore();
const activeTab = ref<'profile' | 'password' | 'signature'>('profile');

const { mutateAsync: updateProfile, isPending: isUpdatingProfile } = useUpdateProfileMutation();
const { mutateAsync: changePassword, isPending: isChangingPassword } = useChangePasswordMutation();
const { mutateAsync: uploadSignature, isPending: isUploadingSignature } = useUploadSignatureMutation();
const { mutateAsync: deleteSignature, isPending: isDeletingSignature } = useDeleteSignatureMutation();
const { data: signatureUrl, isLoading: isFetchingSignature } = useMasterSignatureQuery();

const profileForm = ref({
  full_name: '',
  email: '',
  phone_number: '',
});

const passwordForm = ref({
  current_password: '',
  password: '',
  password_confirmation: '',
});

const signatureBlob = ref<Blob | null>(null);

onMounted(() => {
  if (authStore.user) {
    profileForm.value.full_name = authStore.user.full_name || '';
    profileForm.value.email = authStore.user.email || '';
    profileForm.value.phone_number = authStore.user.phone_number || '';
  }
});

const onProfileSubmit = async () => {
  try {
    await updateProfile({ phone_number: profileForm.value.phone_number });
    // update auth store if needed
  } catch (e) {
    // Error handled in mutation
  }
};

const onPasswordSubmit = async () => {
  try {
    await changePassword(passwordForm.value);
    passwordForm.value = {
      current_password: '',
      password: '',
      password_confirmation: '',
    };
    // Force logout or alert could be handled here or in mutation
  } catch (e) {
    // Error handled in mutation
  }
};

const handleUploadSignatureFile = async () => {
  if (!signatureBlob.value) return;
  try {
    const formData = new FormData();
    formData.append('signature_file', signatureBlob.value, 'signature.png');
    await uploadSignature(formData);
    signatureBlob.value = null;
  } catch (e) {
    // Error handled in mutation
  }
};

const handleDeleteSignature = async () => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Apakah Anda yakin ingin menghapus tanda tangan master Anda?' })) {
    try {
      await deleteSignature();
    } catch (e) {
      // Error handled in mutation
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
  return 'Peran Pengguna';
});
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-200">
    <PageHeader
      title="Pengaturan Profil"
      subtitle="Kelola data profil personal, kontak telepon, serta master tanda tangan digital Anda."
      :icon="Settings"
    />

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <!-- Sidebar Profile Info -->
      <div class="lg:col-span-4 space-y-6">
        <div class="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col items-center">
          <div class="w-full h-24 bg-navy-internity relative"></div>
          
          <div class="relative -mt-12 mb-4">
            <div class="h-24 w-24 rounded-full border-4 border-white bg-slate-50 flex items-center justify-center overflow-hidden shadow-md">
              <span class="text-3xl font-bold text-slate-400">
                {{ authStore.user?.full_name?.charAt(0)?.toUpperCase() || 'U' }}
              </span>
            </div>
          </div>

          <div class="space-y-1.5 text-center px-6 pb-5 w-full">
            <h2 class="text-lg font-bold text-navy-internity tracking-tight line-clamp-1">
              {{ authStore.user?.full_name || 'Nama Pengguna' }}
            </h2>
            <div class="flex items-center justify-center gap-1.5" v-if="authStore.user?.username">
              <Badge variant="secondary">@{{ authStore.user?.username }}</Badge>
            </div>
          </div>

          <div class="w-full px-6 py-4 border-t border-slate-200 bg-slate-50/50 space-y-3 text-sm">
            <div class="flex justify-between items-center">
              <span class="text-slate-500 font-semibold flex items-center gap-1.5">
                <UserCheck :size="14" class="text-slate-500" />
                Role:
              </span>
              <Badge variant="outline" class="uppercase tracking-wide text-navy-internity">
                {{ roleName }}
              </Badge>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-slate-500 font-semibold flex items-center gap-1.5">
                <Mail :size="14" class="text-slate-500" />
                Email:
              </span>
              <span class="font-mono text-navy-internity truncate max-w-40" :title="authStore.user?.email">
                {{ authStore.user?.email }}
              </span>
            </div>
            <div class="flex justify-between items-center" v-if="authStore.user?.phone_number">
              <span class="text-slate-500 font-semibold flex items-center gap-1.5">
                <Phone :size="14" class="text-slate-500" />
                No. Telepon:
              </span>
              <span class="font-mono text-navy-internity">{{ authStore.user?.phone_number }}</span>
            </div>
          </div>

          <div class="p-4 bg-slate-50 border-t border-slate-200 w-full text-xs text-slate-500 flex items-start gap-2">
            <Shield :size="16" class="text-slate-500 shrink-0 mt-0.5" />
            <p class="leading-relaxed">
              Keamanan akun diatur standar industri. Hubungi admin sekolah jika memerlukan penyesuaian email.
            </p>
          </div>
        </div>
      </div>

      <!-- Main Content Area -->
      <div class="lg:col-span-8 space-y-6">
        <!-- Custom Tabs Header -->
        <div class="flex items-center gap-2 border-b border-slate-200 bg-white px-4 pt-4 rounded-t-lg shadow-sm">
          <button 
            @click="activeTab = 'profile'"
            :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'profile' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
          >
            Profil
          </button>
          <button 
            @click="activeTab = 'password'"
            :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'password' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
          >
            Kata Sandi
          </button>
          <button 
            @click="activeTab = 'signature'"
            :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'signature' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
          >
            Tanda Tangan
          </button>
        </div>

        <div class="rounded-b-lg border border-slate-200 bg-white p-6 shadow-sm border-t-0">
          <!-- Profile Tab -->
          <div v-if="activeTab === 'profile'" class="space-y-6 animate-in fade-in zoom-in-95 duration-300">
            <div class="border-b border-slate-200 pb-3 flex items-center gap-2">
              <Settings :size="18" class="text-navy-internity" />
              <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider">
                Pengaturan Akun & Kontak
              </h3>
            </div>
            
            <form @submit.prevent="onProfileSubmit" class="space-y-6">
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div class="space-y-2">
                  <label class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Nama Lengkap</label>
                  <Input v-model="profileForm.full_name" disabled />
                </div>
                <div class="space-y-2">
                  <label class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Nomor Telepon</label>
                  <Input v-model="profileForm.phone_number" type="tel" placeholder="Contoh: 0812xxxxxxxx" />
                </div>
                <div class="space-y-2">
                  <label class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Email</label>
                  <Input v-model="profileForm.email" disabled class="font-mono" />
                </div>
              </div>

              <div class="flex justify-end pt-3 border-t border-slate-200">
                <Button type="submit" variant="default" :disabled="isUpdatingProfile" class="flex items-center gap-1.5 cursor-pointer bg-teal-600 hover:bg-teal-700">
                  <Save :size="14" />
                  Simpan Profil
                </Button>
              </div>
            </form>
          </div>

          <!-- Password Tab -->
          <div v-if="activeTab === 'password'" class="space-y-6 animate-in fade-in zoom-in-95 duration-300">
            <div class="border-b border-slate-200 pb-3 flex items-center gap-2">
              <Lock :size="18" class="text-navy-internity" />
              <div>
                <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider">
                  Ganti Kata Sandi
                </h3>
                <p class="text-xs text-slate-500 mt-0.5">
                  Perbarui kata sandi Anda secara berkala demi keamanan akun.
                </p>
              </div>
            </div>

            <form @submit.prevent="onPasswordSubmit" class="space-y-4">
              <div class="space-y-2">
                <label class="text-sm font-medium leading-none">Kata Sandi Saat Ini</label>
                <PasswordInput v-model="passwordForm.current_password" required placeholder="Masukkan kata sandi lama Anda" />
              </div>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div class="space-y-2">
                  <label class="text-sm font-medium leading-none">Kata Sandi Baru</label>
                  <PasswordInput v-model="passwordForm.password" required placeholder="Minimal 8 karakter" />
                </div>
                <div class="space-y-2">
                  <label class="text-sm font-medium leading-none">Konfirmasi Kata Sandi Baru</label>
                  <PasswordInput v-model="passwordForm.password_confirmation" required placeholder="Ulangi kata sandi baru" />
                </div>
              </div>

              <div class="flex justify-end pt-3 border-t border-slate-200">
                <Button type="submit" variant="default" :disabled="isChangingPassword" class="flex items-center gap-1.5 cursor-pointer bg-teal-600 hover:bg-teal-700">
                  <Save :size="14" />
                  Perbarui Kata Sandi
                </Button>
              </div>
            </form>
          </div>

          <!-- Signature Tab -->
          <div v-if="activeTab === 'signature'" class="space-y-6 animate-in fade-in zoom-in-95 duration-300">
            <div class="border-b border-slate-200 pb-3 flex items-center gap-2">
              <PenTool :size="18" class="text-navy-internity" />
              <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider">
                Tanda Tangan Digital
              </h3>
            </div>

            <div v-if="isFetchingSignature" class="flex justify-center py-6">
              <RefreshCw :size="24" class="text-slate-500 animate-spin" />
            </div>
            
            <div v-else-if="signatureUrl" class="space-y-4">
              <p class="text-sm text-slate-500">
                Tanda tangan Anda telah didaftarkan di sistem. Tanda tangan ini akan ditempelkan pada dokumen persetujuan secara otomatis.
              </p>
              <div class="flex flex-col items-center justify-center p-6 border border-slate-200 rounded-lg bg-slate-50 space-y-3">
                <img :src="getStorageUrl(signatureUrl)" alt="Signature" class="max-w-75 h-auto border border-slate-200 rounded-lg bg-white p-2" />
              </div>
              <div class="flex justify-end pt-3 border-t border-slate-200">
                <Button type="button" variant="destructive" @click="handleDeleteSignature" :disabled="isDeletingSignature" class="flex items-center gap-1.5 cursor-pointer">
                  <Trash2 :size="14" />
                  Hapus Tanda Tangan
                </Button>
              </div>
            </div>

            <div v-else class="space-y-4">
              <p class="text-sm text-slate-500">
                Gambarkan tanda tangan Anda di kotak berikut.
              </p>
              <div class="flex justify-center">
                <SignaturePad @save="blob => signatureBlob = blob" />
              </div>
              <div v-if="signatureBlob" class="mt-4 flex flex-col items-center gap-3">
                <Button variant="default" @click="handleUploadSignatureFile" :disabled="isUploadingSignature" class="cursor-pointer shadow-sm bg-teal-600 hover:bg-teal-700">
                  <Save :size="14" />
                  Simpan Tanda Tangan
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>