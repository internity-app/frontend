<script setup lang="ts">
import { ref, watch } from 'vue';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useVerifyStudentLeaveMutation } from '@/hooks/Student/Leaves/leave.mutations';
import { Loader2, CheckCheck } from 'lucide-vue-next';
import { LEAVE_TYPE_LABELS } from '@/types/Student/Leaves/leave';
import type { Leave, LeaveApprovalStatus } from '@/types/Student/Leaves/leave';
import { formatLeavePeriod } from './leaveHelpers';

const props = defineProps<{
  open: boolean;
  leave: Leave | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

// Pending bukan keputusan; backend menolak status yang sama dengan status saat ini
const DECISIONS: Array<{ value: LeaveApprovalStatus; label: string; description: string }> = [
  { value: 'Approved', label: 'Setujui', description: 'Izin disetujui. Jika kedua pembimbing sudah menyetujui, jadwal siswa diperbarui otomatis.' },
  { value: 'Rejected', label: 'Tolak', description: 'Pengajuan izin ditolak.' },
];

const decision = ref<LeaveApprovalStatus | undefined>(undefined);
const { mutate: verifyLeave, isPending } = useVerifyStudentLeaveMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) decision.value = undefined;
});

const handleSubmit = () => {
  if (!props.leave || !decision.value) return;
  verifyLeave(
    { id: props.leave.id, payload: { status: decision.value } },
    { onSuccess: () => emit('update:open', false) }
  );
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Verifikasi Pengajuan Izin</DialogTitle>
        <DialogDescription>
          {{ leave?.internship_placement?.student?.full_name || 'Siswa' }}
          <template v-if="leave"> &middot; {{ LEAVE_TYPE_LABELS[leave.leave_type] }} &middot; {{ formatLeavePeriod(leave) }}</template>
        </DialogDescription>
      </DialogHeader>

      <form id="verify-leave-form" class="space-y-3" @submit.prevent="handleSubmit">
        <RadioGroup
          :model-value="decision"
          class="grid grid-cols-1 gap-2"
          @update:model-value="(val) => { decision = String(val) as LeaveApprovalStatus; }"
        >
          <label
            v-for="option in DECISIONS"
            :key="option.value"
            class="flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors"
            :class="decision === option.value ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
          >
            <RadioGroupItem :value="option.value" class="mt-1" />
            <div>
              <p class="text-sm font-bold text-navy-internity">{{ option.label }}</p>
              <p class="text-xs text-slate-500">{{ option.description }}</p>
            </div>
          </label>
        </RadioGroup>
        <p class="text-xs text-slate-500">
          Keputusan Anda dicatat sebagai persetujuan guru pembimbing atau pembimbing perusahaan, sesuai peran akun Anda.
        </p>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">Batal</Button>
        <Button type="submit" form="verify-leave-form" variant="navy" :disabled="!decision || isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <CheckCheck v-else class="w-4 h-4" />
          Simpan Keputusan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
