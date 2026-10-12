<script setup lang="ts">
import { computed } from 'vue';
import { useAssessmentReportDetailQuery } from '@/hooks/School/Reports/Assessments/assessmentReport.queries';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ClipboardList } from 'lucide-vue-next';
import type { AssessmentReportItem, AssessmentDetail } from '@/types/School/Reports/Assessments/assessmentReport';

const props = defineProps<{
  open: boolean;
  // Baris dari tabel; rincian skor per komponen diambil terpisah lewat internship_placement_id
  row: AssessmentReportItem | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const placementId = computed(() => (props.open ? props.row?.id ?? null : null));
const { data: detail, isLoading } = useAssessmentReportDetailQuery(placementId);
// Gunakan data rincian bila sudah tersedia, selain itu ringkasan dari baris tabel
const item = computed<AssessmentReportItem | null>(() => detail.value?.data ?? props.row);

const formatScore = (value: number | null | undefined) =>
  value === null || value === undefined ? '-' : value.toLocaleString('id-ID', { maximumFractionDigits: 2 });

const templateName = (detail: AssessmentDetail) =>
  detail.school_assessment_template?.name ?? detail.company_assessment_template?.name ?? null;
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-3xl max-h-screen overflow-y-auto">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <ClipboardList class="w-5 h-5 text-teal-600" />
          Detail Penilaian
        </DialogTitle>
        <DialogDescription v-if="item?.student">
          {{ item.student.name || '-' }} ({{ item.student.nis || '-' }}) - {{ item.student.class || '-' }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="item" class="space-y-6 py-2">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="flex flex-col">
            <span class="text-xs text-slate-500">Nilai Sekolah</span>
            <span class="text-lg font-bold text-navy-internity">{{ formatScore(item.school_score) }}</span>
          </div>
          <div class="flex flex-col">
            <span class="text-xs text-slate-500">Nilai Perusahaan</span>
            <span class="text-lg font-bold text-navy-internity">{{ formatScore(item.company_score) }}</span>
          </div>
          <div class="flex flex-col">
            <span class="text-xs text-slate-500">Nilai Akhir</span>
            <div class="flex items-center gap-2">
              <span class="text-lg font-bold text-navy-internity">{{ formatScore(item.final_score) }}</span>
              <Badge v-if="item.predicate" variant="teal">{{ item.predicate }}</Badge>
            </div>
          </div>
        </div>

        <section
          v-for="section in [
            { key: 'school', title: 'Penilaian Sekolah', detail: item.school_assessment },
            { key: 'company', title: 'Penilaian Perusahaan', detail: item.company_assessment },
          ]"
          :key="section.key"
          class="space-y-2"
        >
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-navy-internity">{{ section.title }}</h3>
            <span v-if="section.detail && templateName(section.detail)" class="text-xs text-slate-500">
              {{ templateName(section.detail) }}
            </span>
          </div>

          <p v-if="!section.detail" class="text-sm text-slate-500">Belum ada penilaian.</p>

          <template v-else>
            <Table v-if="section.detail.scores && section.detail.scores.length">
              <TableHeader>
                <TableRow>
                  <TableHead>Komponen</TableHead>
                  <TableHead class="text-right">Bobot</TableHead>
                  <TableHead class="text-right">Nilai</TableHead>
                  <TableHead>Catatan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="score in section.detail.scores" :key="score.id">
                  <TableCell class="font-medium">{{ score.component_name || '-' }}</TableCell>
                  <TableCell class="text-right">{{ formatScore(score.weight) }}</TableCell>
                  <TableCell class="text-right">{{ formatScore(score.score) }}</TableCell>
                  <TableCell class="text-slate-600">{{ score.notes || '-' }}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <p v-else class="text-sm text-slate-500">
              {{ isLoading ? 'Memuat rincian komponen...' : 'Rincian komponen tidak tersedia.' }}
            </p>

            <p class="text-sm text-slate-700">
              Total: <span class="font-bold">{{ formatScore(section.detail.total_score) }}</span>
            </p>
            <p v-if="section.detail.notes" class="text-sm text-slate-600">Catatan: {{ section.detail.notes }}</p>
          </template>
        </section>
      </div>
    </DialogContent>
  </Dialog>
</template>
