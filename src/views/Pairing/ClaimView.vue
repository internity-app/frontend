<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { usePairingPreviewQuery } from '@/hooks/Pairing/pairing.queries';
import { useClaimPairingMutation } from '@/hooks/Pairing/pairing.mutations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Link2, CheckCircle2, AlertCircle, GraduationCap, School, LogIn } from 'lucide-vue-next';
import type { ClaimPairingResult } from '@/types/Pairing/pairing';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

// Kode pendek (6 karakter) atau token panjang; backend yang menormalisasi huruf besar/kecil
const code = computed(() => String(route.params.code ?? '').trim());

const { data: previewData, isLoading, error: previewError } = usePairingPreviewQuery(code);
const { mutate: claimPairing, isPending: isClaiming } = useClaimPairingMutation();

const preview = computed(() => previewData.value?.data);
const previewErrorMessage = computed(() => previewError.value?.response?.data?.message ?? 'Tautan tidak valid atau sudah kedaluwarsa.');
const claimed = ref<ClaimPairingResult | null>(null);

// ClaimPairingRequest: code required, string, max 64
const codeSchema = toTypedSchema(z.object({
  code: z.string().trim().min(1, 'Kode pairing wajib diisi').max(64, 'Kode maksimal 64 karakter'),
}));
const { handleSubmit } = useForm<{ code: string }>({
  validationSchema: codeSchema,
  initialValues: { code: '' },
});

const onSubmitCode = handleSubmit((values) => {
  router.push({ name: 'pairing.claim', params: { code: values.code } });
});

const goToLogin = () => {
  router.push({ name: 'login', query: { redirect: route.fullPath } });
};

const handleClaim = () => {
  // Profil (role Guardian baru) dimuat ulang di dalam useClaimPairingMutation
  claimPairing({ code: code.value }, {
    onSuccess: (res) => {
      claimed.value = res.data;
    }
  });
};
</script>

<template>
  <div class="relative flex min-h-screen items-center justify-center bg-slate-100 font-sans p-4 sm:p-8">
    <div class="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl shadow-navy-internity/10 space-y-6">
      <div class="flex items-center gap-3">
        <img src="/InternityLogoTransparant.svg" alt="Internity Logo" class="w-9 h-9 object-contain" />
        <div>
          <h1 class="text-lg font-bold text-navy-internity leading-tight">Hubungkan Akun Wali</h1>
          <p class="text-sm text-slate-500">Tautkan akun Anda ke data siswa.</p>
        </div>
      </div>

      <!-- Tanpa kode: input kode manual -->
      <form v-if="!code" class="space-y-4" @submit.prevent="onSubmitCode">
        <FormField v-slot="{ componentField }" name="code">
          <FormItem>
            <FormLabel>Kode Pairing</FormLabel>
            <FormControl>
              <Input placeholder="Contoh: K7X9PQ" class="w-full font-mono tracking-widest" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        <Button type="submit" variant="navy" class="w-full">
          <Link2 class="w-4 h-4" />
          Lanjutkan
        </Button>
        <p class="text-xs text-slate-500">Kode pairing diberikan oleh sekolah dan berlaku 7 hari, hanya untuk satu kali pemakaian.</p>
      </form>

      <!-- Memuat pratinjau -->
      <div v-else-if="isLoading" class="flex justify-center py-10">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
      </div>

      <!-- Berhasil -->
      <div v-else-if="claimed" class="space-y-5 text-center">
        <CheckCircle2 class="w-14 h-14 mx-auto text-teal-internity" />
        <div class="space-y-1">
          <h2 class="text-lg font-bold text-navy-internity">Berhasil Terhubung</h2>
          <p class="text-sm text-slate-600">
            Akun Anda sekarang terhubung dengan <strong>{{ claimed.student_name }}</strong>
            <span v-if="claimed.class_name"> ({{ claimed.class_name }})</span>
            <span v-if="claimed.school_name">, {{ claimed.school_name }}</span>.
          </p>
        </div>
        <Button variant="navy" class="w-full" @click="router.push('/dashboard')">Buka Dashboard</Button>
      </div>

      <!-- Kode tidak valid -->
      <div v-else-if="previewError || !preview" class="space-y-5 text-center">
        <AlertCircle class="w-14 h-14 mx-auto text-red-500" />
        <div class="space-y-1">
          <h2 class="text-lg font-bold text-navy-internity">Tautan Tidak Dapat Dipakai</h2>
          <p class="text-sm text-slate-600">{{ previewErrorMessage }}</p>
          <p class="text-xs text-slate-500">Minta sekolah membuat tautan pairing yang baru.</p>
        </div>
        <Button variant="outline" class="w-full" @click="router.push({ name: 'pairing.claim' })">Masukkan Kode Lain</Button>
      </div>

      <!-- Pratinjau valid -->
      <div v-else class="space-y-5">
        <div class="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase text-slate-500">Siswa</span>
            <Badge variant="success">Tautan Valid</Badge>
          </div>
          <div class="flex items-center gap-3">
            <GraduationCap class="w-5 h-5 text-teal-internity shrink-0" />
            <div>
              <p class="font-bold text-navy-internity">{{ preview.student_name }}</p>
              <p v-if="preview.class_name" class="text-sm text-slate-500">Kelas {{ preview.class_name }}</p>
            </div>
          </div>
          <div v-if="preview.school_name" class="flex items-center gap-3">
            <School class="w-5 h-5 text-teal-internity shrink-0" />
            <p class="text-sm text-slate-600">{{ preview.school_name }}</p>
          </div>
        </div>

        <div v-if="authStore.isAuthenticated" class="space-y-3">
          <p class="text-sm text-slate-600">
            Anda masuk sebagai <strong>{{ authStore.user?.full_name ?? 'pengguna' }}</strong>.
            Hubungkan akun ini sebagai wali dari siswa di atas?
          </p>
          <Button variant="navy" class="w-full" :disabled="isClaiming" @click="handleClaim">
            <Loader2 v-if="isClaiming" class="w-4 h-4 animate-spin" />
            <Link2 v-else class="w-4 h-4" />
            Hubungkan Sebagai Wali
          </Button>
        </div>

        <div v-else class="space-y-3">
          <p class="text-sm text-slate-600">Masuk dengan akun Anda untuk menghubungkan ke siswa ini. Belum memiliki akun? Hubungi pihak sekolah.</p>
          <Button variant="navy" class="w-full" @click="goToLogin">
            <LogIn class="w-4 h-4" />
            Masuk untuk Melanjutkan
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>
