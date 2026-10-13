<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { Building2, UserX } from 'lucide-vue-next';

import { useAuthStore } from '@/stores/auth';
import { confirmDialog } from '@/lib/confirm';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { useCompanyDetailQuery } from '@/hooks/School/Companies/company.queries';
import { useSeverCompanyAdminMutation } from '@/hooks/School/Companies/company.mutations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PARTNERSHIP_STATUS_BADGE } from '@/types/School/Companies/company';

const route = useRoute();
const authStore = useAuthStore();
const companyId = computed(() => Number(route.params.id));

const { data, isLoading } = useCompanyDetailQuery(companyId);
const { mutate: severAdmin, isPending: isSeveringAdmin } = useSeverCompanyAdminMutation();

const company = computed(() => data.value?.data);

const canSeverAdmin = computed(() => authStore.hasPermission('companies:update') && !!company.value?.admin_supervisor_id);

const handleSeverAdmin = async () => {
  if (!company.value) return;
  const confirmed = await confirmDialog({
    title: 'Putuskan Admin Perusahaan',
    message: `Putuskan admin ${company.value.name}? Admin dilepas dari perusahaan dan kemitraan dengan sekolah ini otomatis ditangguhkan.`
  });
  if (confirmed) severAdmin(company.value.id);
};

const partnershipBadge = computed(() => {
  const status = company.value?.partnership_status;
  return status ? PARTNERSHIP_STATUS_BADGE[status] : null;
});
</script>

<template>
  <div class="space-y-6 w-full animate-in fade-in duration-200">
    <SubpageHeader
      title="Detail Perusahaan"
      subtitle="Informasi lengkap mengenai mitra perusahaan."
      back-url="/dashboard/school/companies"
      :icon="Building2"
    />

    <div v-if="isLoading" class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6 flex items-center justify-center min-h-72">
      <div class="text-slate-500 font-medium">Memuat detail perusahaan...</div>
    </div>
    
    <div v-else-if="company" class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6">
      <div class="flex flex-col gap-1">
        <h3 class="text-xl font-bold text-slate-800">{{ company.name }}</h3>
        <p class="text-sm text-slate-500">Bergabung sejak: {{ new Date(company.created_at).toLocaleDateString('id-ID') }}</p>
      </div>
      
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t">
        <div class="space-y-4">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Status Kemitraan</p>
            <Badge class="mt-1" :variant="partnershipBadge?.variant ?? 'outline'">
              {{ partnershipBadge?.label ?? 'Tidak Diketahui' }}
            </Badge>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Website</p>
            <p class="text-sm text-slate-800 mt-1">{{ company.website || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Email</p>
            <p class="text-sm text-slate-800 mt-1">{{ company.email || '-' }}</p>
          </div>
        </div>
        
        <div class="space-y-4">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Nomor MoU</p>
            <p class="text-sm text-slate-800 mt-1">{{ company.mou_number || '-' }}</p>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <p class="text-xs font-semibold text-slate-500 uppercase">Mulai MoU</p>
              <p class="text-sm text-slate-800 mt-1">{{ company.mou_starts_at || '-' }}</p>
            </div>
            <div>
              <p class="text-xs font-semibold text-slate-500 uppercase">Selesai MoU</p>
              <p class="text-sm text-slate-800 mt-1">{{ company.mou_ends_at || '-' }}</p>
            </div>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Kuota Siswa PKL</p>
            <p class="text-sm text-slate-800 mt-1">
              {{ !company.student_quota ? 'Kuota belum diatur' : `${company.available_quota ?? company.student_quota} tersedia dari total ${company.student_quota}` }}
            </p>
          </div>
        </div>
      </div>
      
      <div class="pt-4 border-t flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">Admin Perusahaan</p>
          <p class="text-sm text-slate-800 mt-1">{{ company.admin_supervisor?.full_name || 'Belum ada admin' }}</p>
        </div>
        <Button v-if="canSeverAdmin" variant="destructive" :disabled="isSeveringAdmin" @click="handleSeverAdmin">
          <UserX class="w-4 h-4" />
          Putuskan Admin
        </Button>
      </div>

      <div v-if="company.partnership_notes" class="pt-4 border-t">
        <p class="text-xs font-semibold text-slate-500 uppercase mb-2">Catatan</p>
        <p class="text-sm text-slate-800 bg-slate-50 p-3 rounded border border-slate-100">
          {{ company.partnership_notes }}
        </p>
      </div>
    </div>

    <div v-else class="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
      <Building2 class="w-10 h-10 text-slate-300" />
      <p class="text-sm font-semibold text-slate-700">Data perusahaan tidak ditemukan</p>
      <p class="text-xs text-slate-500">Perusahaan mungkin sudah dihapus atau Anda tidak memiliki akses.</p>
    </div>
  </div>
</template>
