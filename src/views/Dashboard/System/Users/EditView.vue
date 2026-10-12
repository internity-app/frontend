<script setup lang="ts">
import { computed, watch, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  FormControl, FormField, FormItem, FormLabel, FormMessage
} from '@/components/ui/form';
import { useUserFormOptionsQuery, useUserDetailQuery } from '@/hooks/System/Users/user.queries';
import { useUpdateUserMutation } from '@/hooks/System/Users/user.mutations';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { Users, Loader2, Save, X, AlertTriangle, Check } from 'lucide-vue-next';
import type { UpdateUserPayload } from '@/types/System/Users/user';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();
const route = useRoute();
const userId = route.params.id as string;

const { data: userDetail, isLoading: isDetailLoading } = useUserDetailQuery(userId);
const { data: formOptions, isLoading: isOptionsLoading } = useUserFormOptionsQuery();
const { mutate: updateUser, isPending } = useUpdateUserMutation();

const roleTypeOf = (roleId: number | undefined | null) =>
  formOptions.value?.data?.roles?.find(r => r.id === roleId)?.role_type ?? null;

const roleNameOf = (roleId: number | undefined | null) =>
  formOptions.value?.data?.roles?.find(r => r.id === roleId)?.name.toLowerCase() ?? '';

// Backend hanya mengenal role_type; pembedaan wali kelas/kaprog/admin perusahaan mengikuti nama peran bawaan
const isHomeroomRole = (roleId: number | undefined | null) =>
  roleTypeOf(roleId) === 'school' && roleNameOf(roleId).includes('wali kelas');
const isHeadOfMajorRole = (roleId: number | undefined | null) => {
  const name = roleNameOf(roleId);
  return roleTypeOf(roleId) === 'school' && (name.includes('kaprog') || name.includes('kaprodi') || name.includes('ketua jurusan'));
};
const isCompanyAdminRole = (roleId: number | undefined | null) =>
  roleTypeOf(roleId) === 'company' && roleNameOf(roleId).includes('admin');

// Aturan wajib mengikuti UpdateUserRequest di backend (berdasarkan role_type):
// student -> nis & kelas, school -> nip, company -> perusahaan.
// Tambahan UI: wali kelas -> kelas, kaprog -> jurusan
const formSchema = toTypedSchema(z.object({
  username: z.string().trim().min(1, 'Username wajib diisi').max(50, 'Username maksimal 50 karakter'),
  full_name: z.string().trim().min(1, 'Nama lengkap wajib diisi').max(100, 'Nama maksimal 100 karakter'),
  email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid').max(100, 'Email maksimal 100 karakter'),
  phone_number: z.string().max(20, 'Nomor HP maksimal 20 karakter').optional().nullable(),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter').optional().or(z.literal('')),
  role_id: z.number({ required_error: 'Peran wajib dipilih', invalid_type_error: 'Peran wajib dipilih' }),

  nis: z.string().max(50, 'NIS maksimal 50 karakter').optional().nullable(),
  nip: z.string().max(50, 'NIP maksimal 50 karakter').optional().nullable(),
  class_id: z.number().optional().nullable(),
  major_id: z.number().optional().nullable(),
  company_id: z.number().optional().nullable(),
  company_branch_ids: z.array(z.number()).optional(),
  position: z.string().max(100, 'Jabatan maksimal 100 karakter').optional().nullable(),
}).superRefine((data, ctx) => {
  const type = roleTypeOf(data.role_id);
  if (type === 'student') {
    if (!data.nis?.trim()) ctx.addIssue({ code: 'custom', path: ['nis'], message: 'NIS wajib diisi untuk siswa' });
    if (!data.class_id) ctx.addIssue({ code: 'custom', path: ['class_id'], message: 'Kelas wajib dipilih untuk siswa' });
  } else if (type === 'school') {
    if (!data.nip?.trim()) ctx.addIssue({ code: 'custom', path: ['nip'], message: 'NIP wajib diisi untuk peran sekolah' });
    if (isHomeroomRole(data.role_id) && !data.class_id) ctx.addIssue({ code: 'custom', path: ['class_id'], message: 'Kelas wajib dipilih untuk wali kelas' });
    if (isHeadOfMajorRole(data.role_id) && !data.major_id) ctx.addIssue({ code: 'custom', path: ['major_id'], message: 'Jurusan wajib dipilih untuk kepala program' });
  } else if (type === 'company') {
    if (!data.company_id) ctx.addIssue({ code: 'custom', path: ['company_id'], message: 'Perusahaan wajib dipilih untuk peran perusahaan' });
  }
}));

const form = useForm({
  validationSchema: formSchema,
});

const selectedRoleType = computed(() => roleTypeOf(form.values.role_id));
const isStudent = computed(() => selectedRoleType.value === 'student');
const isSchool = computed(() => selectedRoleType.value === 'school');
const isCompany = computed(() => selectedRoleType.value === 'company');
const isHomeroom = computed(() => isHomeroomRole(form.values.role_id));
const isHeadOfMajor = computed(() => isHeadOfMajorRole(form.values.role_id));
const isCompanyAdmin = computed(() => isCompanyAdminRole(form.values.role_id));

// Nilai awal dari GET detail, dipakai untuk mendeteksi perubahan
const initial = computed(() => {
  const user = userDetail.value?.data;
  const roleId = user?.role_ids?.[0] ?? null;
  return {
    roleId,
    roleType: roleTypeOf(roleId),
    class_id: user?.profile?.class_id ?? null,
    // Jurusan yang benar-benar dikepalai (bukan jurusan turunan dari kelas yang diwalikan)
    major_id: user?.profile?.head_of_major_id ?? null,
    company_id: user?.profile?.company_id ?? null,
    position: user?.profile?.position ?? null,
    company_branch_ids: user?.profile?.company_branch_ids ?? [],
  };
});

// Cabang perusahaan untuk pembimbing perusahaan (GET /company/branches?company_id=)
const branchFilters = computed<BranchFilters>(() => ({ per_page: 100, company_id: form.values.company_id ?? undefined }));
const canLoadBranches = computed(() => isCompany.value && !isCompanyAdmin.value && !!form.values.company_id);
const { data: branchesData, isLoading: isLoadingBranches } = useBranchesQuery(branchFilters, canLoadBranches);
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

const toggleBranch = (id: number) => {
  const current = form.values.company_branch_ids ?? [];
  form.setFieldValue('company_branch_ids', current.includes(id) ? current.filter((b) => b !== id) : [...current, id]);
};

// Peran admin tidak ada di daftar peran yang bisa ditetapkan (backend: admin_dynamic_forbidden)
const isRoleEditable = computed(() => {
  const roleId = initial.value.roleId;
  return roleId === null || roleTypeOf(roleId) !== null;
});

const isRoleTypeChanged = computed(() =>
  initial.value.roleType !== null && selectedRoleType.value !== null && initial.value.roleType !== selectedRoleType.value
);

// Jurusan siswa dan wali kelas ditentukan dari kelasnya, jadi hanya ditampilkan sebagai keterangan
const studentMajorName = computed(() => {
  const cls = formOptions.value?.data?.classes?.find(c => c.id === form.values.class_id);
  return formOptions.value?.data?.majors?.find(m => m.id === cls?.major_id)?.name ?? '-';
});

let isInitializing = true;
let ignoreNextRoleChange = false;

watch([userDetail, formOptions], ([newDetail, newOptions]) => {
  if (newDetail?.data && newOptions?.data && isInitializing) {
    const user = newDetail.data;
    const rolesData = newOptions.data.roles;
    
    // Prioritaskan role_ids dari backend; cocokkan nama hanya sebagai cadangan
    let roleId: number | undefined = user.role_ids?.[0];
    if (roleId === undefined && user.roles && user.roles.length > 0) {
      const roleName = user.roles[0];
      const matchedRole = rolesData.find(r => r.name === roleName);
      if (matchedRole) {
        roleId = matchedRole.id;
      }
    }

    ignoreNextRoleChange = true;
    form.setValues({
      username: user.username,
      full_name: user.full_name,
      email: user.email,
      phone_number: user.phone_number || '',
      password: '',
      role_id: roleId,
      nis: user.profile?.nis || null,
      class_id: user.profile?.class_id || null,
      nip: user.profile?.nip || null,
      major_id: user.profile?.head_of_major_id || null,
      company_id: user.profile?.company_id || null,
      company_branch_ids: user.profile?.company_branch_ids ?? [],
      position: user.profile?.position || null,
    });
    
    nextTick(() => {
      isInitializing = false;
    });
  }
}, { immediate: true });

watch(() => form.values.role_id, (newVal, oldVal) => {
  if (ignoreNextRoleChange) {
    ignoreNextRoleChange = false;
    return;
  }
  if (!isInitializing && oldVal !== undefined && newVal !== oldVal) {
    form.setFieldValue('nis', null);
    form.setFieldValue('nip', null);
    form.setFieldValue('class_id', null);
    form.setFieldValue('major_id', null);
    form.setFieldValue('company_id', null);
    form.setFieldValue('company_branch_ids', []);
    form.setFieldValue('position', null);
  }
});

const onSubmit = form.handleSubmit((values) => {
  const roleChanged = values.role_id !== initial.value.roleId;
  const currentRoleIds = userDetail.value?.data?.role_ids;

  const payload: UpdateUserPayload = {
    username: values.username,
    full_name: values.full_name,
    email: values.email,
    phone_number: values.phone_number || null,
    // Peran tidak diubah -> kirim apa adanya agar peran lain milik pengguna tidak ikut terhapus (backend melakukan sync)
    role_ids: roleChanged || !currentRoleIds?.length ? [values.role_id] : currentRoleIds,
  };

  if (values.password) {
    payload.password = values.password;
  }

  if (isStudent.value) {
    // Jurusan tidak dikirim: backend menentukannya dari kelas
    payload.nis = values.nis?.trim() || null;
    payload.class_id = values.class_id || null;
  } else if (isSchool.value) {
    payload.nip = values.nip?.trim() || null;
    // Di backend class_id = menjadi wali kelas dan major_id = menjadi kepala program (bukan jurusan wali kelas),
    // jadi masing-masing hanya dikirim untuk perannya dan hanya jika berubah
    if (isHomeroom.value && (roleChanged || (values.class_id ?? null) !== initial.value.class_id)) {
      payload.class_id = values.class_id || null;
    }
    if (isHeadOfMajor.value && (roleChanged || (values.major_id ?? null) !== initial.value.major_id)) {
      payload.major_id = values.major_id || null;
    }
  } else if (isCompany.value) {
    const companyId = values.company_id ?? null;
    const position = values.position?.trim() || null;
    const branchIds = [...(values.company_branch_ids ?? [])].sort((a, b) => a - b);
    const initialBranchIds = [...initial.value.company_branch_ids].sort((a, b) => a - b);
    const companyChanged = roleChanged || companyId !== initial.value.company_id;
    const branchesChanged = branchIds.join(',') !== initialBranchIds.join(',');

    if (companyChanged || position !== initial.value.position || (!isCompanyAdmin.value && branchesChanged)) {
      payload.company_id = companyId;
      payload.position = position;
      if (isCompanyAdmin.value) {
        // Admin perusahaan tidak punya cabang; ganti perusahaan mengosongkan cabang lama
        if (companyChanged) payload.company_branch_ids = [];
      } else {
        payload.company_branch_ids = branchIds;
      }
    }
  }

  updateUser({ id: userId, payload }, {
    onSuccess: () => {
      router.push({ name: 'system.users.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full pb-10">
    <SubpageHeader
      title="Edit Pengguna"
      subtitle="Perbarui data dan spesifikasi peran pengguna."
      backUrl="/dashboard/system/users"
      :icon="Users"
    />

    <div v-if="isOptionsLoading || isDetailLoading" class="flex justify-center p-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
    </div>

    <div v-else class="w-full">
      <div class="bg-white rounded-md border shadow-sm p-6 w-full">
        <form @submit="onSubmit" class="space-y-6">
          <div class="space-y-4">
            <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider border-b pb-2">Informasi Akun Dasar</h3>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField v-slot="{ componentField }" name="username">
                <FormItem class="space-y-2">
                  <FormLabel>Username <span class="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input v-bind="componentField" placeholder="Masukkan username unik" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ componentField }" name="full_name">
                <FormItem class="space-y-2">
                  <FormLabel>Nama Lengkap <span class="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input v-bind="componentField" placeholder="Nama Lengkap" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ componentField }" name="email">
                <FormItem class="space-y-2">
                  <FormLabel>Email <span class="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input v-bind="componentField" type="email" placeholder="contoh@email.com" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ componentField }" name="phone_number">
                <FormItem class="space-y-2">
                  <FormLabel>Nomor HP (Opsional)</FormLabel>
                  <FormControl>
                    <Input v-bind="componentField" placeholder="08..." />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ componentField }" name="password">
                <FormItem class="space-y-2 md:col-span-2">
                  <FormLabel>Kata Sandi (Opsional)</FormLabel>
                  <FormControl>
                    <PasswordInput v-bind="componentField" placeholder="Kosongkan jika tidak ingin mengubah sandi" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>
          </div>

          <div class="space-y-4 pt-4">
            <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider border-b pb-2">Penugasan Peran</h3>

            <div v-if="!isRoleEditable" class="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <AlertTriangle class="w-5 h-5 shrink-0 text-amber-500" />
              <p>Pengguna ini memiliki peran bertipe admin yang tidak dapat diubah melalui formulir ini, sehingga data peran tidak dapat disimpan.</p>
            </div>

            <FormField name="role_id">
              <FormItem class="space-y-2">
                <FormLabel>Peran Utama <span class="text-red-500">*</span></FormLabel>
                <Select :model-value="form.values.role_id?.toString()" @update:model-value="form.setFieldValue('role_id', parseInt($event as string))">
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Peran Pengguna" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem 
                      v-for="role in formOptions?.data?.roles || []" 
                      :key="role.id" 
                      :value="role.id.toString()"
                    >
                      {{ role.name }} ({{ role.role_type }})
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            </FormField>

            <div v-if="isRoleTypeChanged" class="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <AlertTriangle class="w-5 h-5 shrink-0 text-amber-500" />
              <p>Mengubah tipe peran akan menghapus profil lama pengguna dan membuat profil baru sesuai tipe peran yang dipilih.</p>
            </div>

            <!-- Siswa: NIS dan kelas wajib; jurusan mengikuti kelas -->
            <div v-if="isStudent" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
              <FormField v-slot="{ componentField }" name="nis">
                <FormItem class="space-y-2">
                  <FormLabel>NIS <span class="text-red-500">*</span></FormLabel>
                  <FormControl><Input v-bind="componentField" /></FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField name="class_id">
                <FormItem class="space-y-2">
                  <FormLabel>Kelas <span class="text-red-500">*</span></FormLabel>
                  <Select :model-value="form.values.class_id?.toString()" @update:model-value="form.setFieldValue('class_id', parseInt($event as string))">
                    <FormControl><SelectTrigger><SelectValue placeholder="Pilih Kelas" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem v-for="c in formOptions?.data?.classes || []" :key="c.id" :value="c.id.toString()">
                        {{ c.level }} - {{ c.name }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p class="text-xs text-slate-500">Jurusan: {{ studentMajorName }} (mengikuti kelas)</p>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>

            <!-- Peran sekolah: NIP wajib; kelas hanya untuk wali kelas, jurusan hanya untuk kaprog -->
            <div v-if="isSchool" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
              <FormField v-slot="{ componentField }" name="nip">
                <FormItem class="space-y-2 md:col-span-2">
                  <FormLabel>NIP <span class="text-red-500">*</span></FormLabel>
                  <FormControl><Input v-bind="componentField" /></FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <!-- Wali kelas: kelas wajib; jurusan hanya keterangan karena mengikuti kelas -->
              <FormField v-if="isHomeroom" name="class_id">
                <FormItem class="space-y-2">
                  <FormLabel>Kelas yang Diwalikan <span class="text-red-500">*</span></FormLabel>
                  <Select :model-value="form.values.class_id?.toString()" @update:model-value="form.setFieldValue('class_id', parseInt($event as string))">
                    <FormControl><SelectTrigger><SelectValue placeholder="Pilih Kelas" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem v-for="c in formOptions?.data?.classes || []" :key="c.id" :value="c.id.toString()">
                        {{ c.level }} - {{ c.name }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p class="text-xs text-slate-500">Jurusan: {{ studentMajorName }} (mengikuti kelas)</p>
                  <FormMessage />
                </FormItem>
              </FormField>

              <!-- Kaprog: jurusan yang dikepalai wajib -->
              <FormField v-if="isHeadOfMajor" name="major_id">
                <FormItem class="space-y-2">
                  <FormLabel>Jurusan yang Dikepalai <span class="text-red-500">*</span></FormLabel>
                  <Select :model-value="form.values.major_id?.toString()" @update:model-value="form.setFieldValue('major_id', parseInt($event as string))">
                    <FormControl><SelectTrigger><SelectValue placeholder="Pilih Jurusan" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem v-for="m in formOptions?.data?.majors || []" :key="m.id" :value="m.id.toString()">
                        {{ m.name }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>

            <!-- Peran perusahaan: perusahaan wajib -->
            <div v-if="isCompany" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
              <FormField name="company_id">
                <FormItem class="space-y-2">
                  <FormLabel>Perusahaan (DUDI) <span class="text-red-500">*</span></FormLabel>
                  <Select :model-value="form.values.company_id?.toString()" @update:model-value="(val) => { form.setFieldValue('company_id', parseInt(val as string)); form.setFieldValue('company_branch_ids', []); }">
                    <FormControl><SelectTrigger><SelectValue placeholder="Pilih Perusahaan" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem v-for="c in formOptions?.data?.companies || []" :key="c.id" :value="c.id.toString()">
                        {{ c.name }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ componentField }" name="position">
                <FormItem class="space-y-2">
                  <FormLabel>Jabatan (Opsional)</FormLabel>
                  <FormControl><Input v-bind="componentField" /></FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <!-- Cabang penempatan hanya untuk pembimbing perusahaan; admin perusahaan cukup perusahaan -->
              <FormField v-if="!isCompanyAdmin" name="company_branch_ids">
                <FormItem class="space-y-2 md:col-span-2">
                  <FormLabel>Cabang Penempatan</FormLabel>
                  <p v-if="!canLoadBranches" class="text-sm text-slate-500">Pilih perusahaan terlebih dahulu untuk menampilkan cabang.</p>
                  <p v-else-if="isLoadingBranches" class="text-sm text-slate-500">Memuat cabang...</p>
                  <p v-else-if="branchOptions.length === 0" class="text-sm text-slate-500">Belum ada cabang pada perusahaan ini.</p>
                  <div v-else class="flex flex-wrap gap-2">
                    <Button
                      v-for="branch in branchOptions"
                      :key="branch.id"
                      type="button"
                      size="sm"
                      :variant="form.values.company_branch_ids?.includes(branch.id) ? 'navy' : 'outline'"
                      @click="toggleBranch(branch.id)"
                    >
                      <Check v-if="form.values.company_branch_ids?.includes(branch.id)" class="w-4 h-4" />
                      {{ branch.name }}
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>
          </div>

          <div class="pt-6 flex justify-end gap-3 border-t">
            <Button type="button" variant="outline" @click="router.push('/dashboard/system/users')">
              <X class="w-4 h-4" /> Batal
            </Button>
            <Button variant="navy" type="submit" :disabled="isPending || !isRoleEditable">
              <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" /> Simpan Perubahan
            </Button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
