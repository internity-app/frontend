<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useBranchesQuery, useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X, Check } from 'lucide-vue-next';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import type { Supervisor, UpdateSupervisorPayload } from '@/types/Company/Supervisors/supervisor';

export type SupervisorFormPayload = UpdateSupervisorPayload;

const props = defineProps<{
  supervisor?: Supervisor | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: SupervisorFormPayload): void;
}>();

const router = useRouter();
const authStore = useAuthStore();

const isEdit = computed(() => !!props.supervisor);
// Akun perusahaan: company_id diisi backend dari akun. Akun lain wajib memilih perusahaan saat membuat staf.
const needsCompanyField = computed(() => !isEdit.value && !authStore.isCompanyUser);
const canListCompanies = computed(() => needsCompanyField.value && authStore.hasPermission('companies:read'));
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

// Mengikuti StoreCompanySupervisorRequest (password wajib) dan UpdateCompanySupervisorRequest (password opsional)
const schema = toTypedSchema(z.object({
  company_id: z.number().nullable().optional(),
  full_name: z.string({ required_error: 'Nama lengkap wajib diisi' }).trim().min(1, 'Nama lengkap wajib diisi').max(100, 'Nama lengkap maksimal 100 karakter'),
  username: z.string({ required_error: 'Username wajib diisi' }).trim().min(1, 'Username wajib diisi').max(50, 'Username maksimal 50 karakter'),
  email: z.string({ required_error: 'Email wajib diisi' }).trim().min(1, 'Email wajib diisi').email('Format email tidak valid').max(100, 'Email maksimal 100 karakter'),
  password: z.string().max(255, 'Password terlalu panjang').optional(),
  position: z.string().max(100, 'Jabatan maksimal 100 karakter').nullable().optional(),
  phone: z.string().max(30, 'Nomor telepon maksimal 30 karakter').nullable().optional(),
  company_branch_ids: z.array(z.number()).min(1, 'Pilih minimal 1 cabang'),
}).superRefine((data, ctx) => {
  if (needsCompanyField.value && !data.company_id) {
    ctx.addIssue({ code: 'custom', path: ['company_id'], message: 'Perusahaan wajib dipilih' });
  }
  const password = data.password ?? '';
  if (!isEdit.value && password === '') {
    ctx.addIssue({ code: 'custom', path: ['password'], message: 'Password wajib diisi' });
  } else if (password !== '' && password.length < 8) {
    ctx.addIssue({ code: 'custom', path: ['password'], message: 'Password minimal 8 karakter' });
  }
}));

interface SupervisorFormValues {
  company_id: number | null;
  full_name: string;
  username: string;
  email: string;
  password: string;
  position: string | null;
  phone: string | null;
  company_branch_ids: number[];
}

const s = props.supervisor;

const { handleSubmit, setFieldValue, values } = useForm<SupervisorFormValues>({
  validationSchema: schema,
  initialValues: {
    company_id: s?.company_id ?? null,
    full_name: s?.full_name ?? '',
    username: s?.username ?? '',
    email: s?.email ?? '',
    password: '',
    position: s?.position ?? null,
    phone: s?.phone_number ?? null,
    company_branch_ids: s?.company_branches.map((b) => b.id) ?? [],
  },
});

// Cabang diambil dari perusahaan terkait; akun perusahaan otomatis dibatasi oleh backend
const branchCompanyId = computed(() => (authStore.isCompanyUser ? authStore.companyId : (s?.company_id ?? values.company_id)) ?? undefined);
const branchFilters = computed<BranchFilters>(() => {
  const f: BranchFilters = { per_page: 100 };
  if (!authStore.isCompanyUser && branchCompanyId.value) f.company_id = branchCompanyId.value;
  return f;
});
// Backend: GET company/branches butuh company-branches:read; tanpa izin itu pilihan cabang tidak dapat dimuat
const canReadBranches = computed(() => authStore.hasPermission('company-branches:read'));
const canLoadBranches = computed(() => canReadBranches.value && (authStore.isCompanyUser || !!branchCompanyId.value));
const { data: branchesData, isLoading: isLoadingBranches } = useBranchesQuery(branchFilters, canLoadBranches);
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

const toggleBranch = (id: number) => {
  const current = values.company_branch_ids ?? [];
  setFieldValue('company_branch_ids', current.includes(id) ? current.filter((b) => b !== id) : [...current, id]);
};

const onSubmit = handleSubmit((formValues) => {
  const payload: SupervisorFormPayload = {
    full_name: formValues.full_name.trim(),
    username: formValues.username.trim(),
    email: formValues.email.trim(),
    position: formValues.position?.trim() || null,
    company_branch_ids: formValues.company_branch_ids,
  };

  if (formValues.password) payload.password = formValues.password;
  if (needsCompanyField.value && formValues.company_id) payload.company_id = formValues.company_id;

  emit('submit', payload);
});

const toStr = (value: number | null | undefined) => (value ? String(value) : undefined);
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Informasi Akun</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-if="needsCompanyField" name="company_id">
          <FormItem class="md:col-span-2">
            <FormLabel>Perusahaan</FormLabel>
            <Select
              v-if="companyOptions.length > 0"
              :model-value="toStr(values.company_id)"
              @update:model-value="(val) => { setFieldValue('company_id', Number(val)); setFieldValue('company_branch_ids', []); }"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Perusahaan" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="company in companyOptions" :key="company.id" :value="String(company.id)">
                  {{ company.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormControl v-else>
              <Input
                type="number"
                min="1"
                placeholder="ID perusahaan"
                class="w-full"
                :model-value="values.company_id ?? ''"
                @update:model-value="(val) => setFieldValue('company_id', val === '' ? null : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="full_name">
          <FormItem>
            <FormLabel>Nama Lengkap</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" placeholder="Nama lengkap pembimbing" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="username">
          <FormItem>
            <FormLabel>Username</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" autocomplete="off" placeholder="Username untuk login" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>Email</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="email" class="w-full" autocomplete="off" placeholder="nama@perusahaan.com" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="password">
          <FormItem>
            <FormLabel>Password</FormLabel>
            <FormControl>
              <PasswordInput v-bind="componentField" class="w-full" autocomplete="new-password" placeholder="Minimal 8 karakter" />
            </FormControl>
            <FormDescription v-if="isEdit">Kosongkan jika tidak ingin mengubah password.</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="position">
          <FormItem>
            <FormLabel>Jabatan (Opsional)</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" placeholder="Contoh: Supervisor Produksi" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <!-- Nomor telepon tidak ditampilkan: backend memvalidasi tetapi tidak menyimpan phone staf perusahaan -->
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Cabang yang Dibimbing</h3>
      <FormField name="company_branch_ids">
        <FormItem>
          <p v-if="!canReadBranches" class="text-sm text-amber-600">Anda tidak memiliki akses melihat cabang, sehingga pilihan cabang tidak dapat dimuat.</p>
          <p v-else-if="!canLoadBranches" class="text-sm text-slate-500">Pilih perusahaan terlebih dahulu untuk menampilkan cabang.</p>
          <p v-else-if="isLoadingBranches" class="text-sm text-slate-500">Memuat cabang...</p>
          <p v-else-if="branchOptions.length === 0" class="text-sm text-slate-500">Belum ada cabang pada perusahaan ini.</p>
          <div v-else class="flex flex-wrap gap-2">
            <Button
              v-for="branch in branchOptions"
              :key="branch.id"
              type="button"
              size="sm"
              :variant="values.company_branch_ids?.includes(branch.id) ? 'navy' : 'outline'"
              @click="toggleBranch(branch.id)"
            >
              <Check v-if="values.company_branch_ids?.includes(branch.id)" class="w-4 h-4" />
              {{ branch.name }}
            </Button>
          </div>
          <FormDescription>Pilih minimal satu cabang tempat staf ini bertugas.</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.supervisors' })">
        <X class="w-4 h-4" />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? 'Simpan Perubahan' : 'Simpan Staf' }}
      </Button>
    </div>
  </form>
</template>
