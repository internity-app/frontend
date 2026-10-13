<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { Award, Building2, CalendarDays, Download, FileText, Loader2, ShieldCheck, UserRound } from 'lucide-vue-next';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useStudentCertificateDetailQuery } from '@/hooks/Student/Certificates/certificate.queries';
import { formatDateLong } from '@/lib/date';
import { formatFileSize, resolveStorageUrl } from '@/lib/chat';
import { CERTIFICATE_STATUS_LABELS } from '@/types/School/Certificates/certificate';
import { CERTIFICATE_TYPE_LABELS } from '@/types/Student/Certificates/certificate';

const route = useRoute();

const certificateId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useStudentCertificateDetailQuery(certificateId);
const certificate = computed(() => data.value?.data ?? null);

const isSchool = computed(() => certificate.value?.type === 'School');
const placement = computed(() => certificate.value?.internship_placement ?? null);
const student = computed(() => placement.value?.student ?? null);
const signatures = computed(() => certificate.value?.digital_signatures ?? []);
const fileUrl = computed(() => resolveStorageUrl(certificate.value?.file?.file_path));
const typeLabel = computed(() => (certificate.value ? CERTIFICATE_TYPE_LABELS[certificate.value.type] ?? certificate.value.type : ''));
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Detail Sertifikat"
      :subtitle="certificate ? typeLabel : 'Memuat data sertifikat...'"
      back-url="/dashboard/student/certificates"
      :icon="Award"
    >
      <template #action>
        <Button v-if="fileUrl" as-child variant="navy">
          <a :href="fileUrl" target="_blank" rel="noopener noreferrer">
            <Download class="w-4 h-4" /> Lihat / Unduh
          </a>
        </Button>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="certificate" class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div class="space-y-6 lg:col-span-2">
        <section class="space-y-5 rounded-md border bg-white p-6 text-sm shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs text-slate-500">Nomor Sertifikat</p>
              <p class="break-all font-mono text-base font-bold text-navy-internity">
                {{ certificate.certificate_number || 'Nomor belum tersedia' }}
              </p>
            </div>
            <Badge :variant="certificate.status === 'Active' ? 'success' : 'warning'">
              {{ CERTIFICATE_STATUS_LABELS[certificate.status] ?? certificate.status }}
            </Badge>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="flex items-start gap-2">
              <UserRound class="mt-0.5 w-4 h-4 shrink-0 text-slate-400" />
              <div>
                <p class="text-xs text-slate-500">Siswa</p>
                <p class="font-semibold text-navy-internity">{{ certificate.student_name || student?.user?.full_name || '-' }}</p>
                <p class="text-xs text-slate-500">
                  {{ student?.student_number || '-' }}
                  <template v-if="student?.class"> · {{ student.class.name }}<template v-if="student.class.major"> · {{ student.class.major.name }}</template></template>
                </p>
              </div>
            </div>

            <div class="flex items-start gap-2">
              <Building2 class="mt-0.5 w-4 h-4 shrink-0 text-slate-400" />
              <div>
                <p class="text-xs text-slate-500">Tempat PKL</p>
                <p class="font-semibold text-slate-700">{{ placement?.company?.name || '-' }}</p>
                <p v-if="placement?.company_branch" class="text-xs text-slate-500">{{ placement.company_branch.name }}</p>
              </div>
            </div>

            <div class="flex items-start gap-2">
              <CalendarDays class="mt-0.5 w-4 h-4 shrink-0 text-slate-400" />
              <div>
                <p class="text-xs text-slate-500">Tanggal Terbit</p>
                <p class="font-semibold text-slate-700">{{ formatDateLong(certificate.issue_date) }}</p>
              </div>
            </div>

            <div class="flex items-start gap-2">
              <Award class="mt-0.5 w-4 h-4 shrink-0 text-slate-400" />
              <div>
                <p class="text-xs text-slate-500">Jenis</p>
                <p class="font-semibold text-slate-700">{{ typeLabel }}</p>
              </div>
            </div>
          </div>

          <div v-if="isSchool && certificate.final_score !== null" class="flex items-center gap-4 rounded-lg bg-slate-50 px-4 py-3">
            <div>
              <p class="text-xs text-slate-500">Nilai Akhir</p>
              <p class="text-2xl font-bold text-navy-internity">{{ certificate.final_score.toFixed(1) }}</p>
            </div>
            <Badge v-if="certificate.predicate" variant="navy" class="ml-auto">Predikat {{ certificate.predicate }}</Badge>
          </div>
        </section>

        <section class="space-y-4 rounded-md border bg-white p-6 text-sm shadow-sm">
          <h3 class="flex items-center gap-2 text-base font-bold text-navy-internity">
            <ShieldCheck class="w-5 h-5 text-teal-internity" /> Tanda Tangan Digital
          </h3>

          <p v-if="signatures.length === 0" class="text-slate-500">Belum ada tanda tangan digital pada sertifikat ini.</p>

          <ul v-else class="divide-y divide-slate-100">
            <li v-for="signature in signatures" :key="signature.id" class="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div class="min-w-0">
                <p class="font-semibold text-slate-700">{{ signature.signer_name || '-' }}</p>
                <p v-if="signature.signer_nip" class="text-xs text-slate-500">NIP {{ signature.signer_nip }}</p>
                <p class="mt-1 break-all font-mono text-xs text-slate-400" :title="signature.signature_hash">{{ signature.signature_hash }}</p>
              </div>
              <div class="text-right text-xs text-slate-500">
                <p>{{ formatDateLong(signature.signed_at) }}</p>
                <p>{{ signature.provider }} · {{ signature.status }}</p>
              </div>
            </li>
          </ul>
        </section>
      </div>

      <aside class="h-fit space-y-4 rounded-md border bg-white p-6 text-sm shadow-sm">
        <h3 class="flex items-center gap-2 text-base font-bold text-navy-internity">
          <FileText class="w-5 h-5 text-teal-internity" /> Berkas
        </h3>

        <template v-if="certificate.file?.file_path">
          <div class="min-w-0">
            <p class="break-all font-medium text-slate-700">{{ certificate.file.file_name || 'Sertifikat' }}</p>
            <p v-if="certificate.file.file_size" class="text-xs text-slate-500">{{ formatFileSize(certificate.file.file_size) }}</p>
          </div>
          <Button as-child variant="outline" class="w-full">
            <a :href="fileUrl" target="_blank" rel="noopener noreferrer">
              <Download class="w-4 h-4" /> Lihat / Unduh
            </a>
          </Button>
        </template>
        <p v-else class="text-slate-500">Berkas belum tersedia.</p>
      </aside>
    </div>

    <div v-else class="rounded-md border bg-white p-12 text-center text-sm text-slate-500 shadow-sm">
      Sertifikat tidak ditemukan.
    </div>
  </div>
</template>
