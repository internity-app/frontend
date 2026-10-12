<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { 
  FormControl, FormField, FormItem, FormLabel, FormMessage 
} from '@/components/ui/form';
import { useCreateLegalDocumentMutation } from '@/hooks/Platform/LegalDocuments/legalDocument.mutations';
import { FileText, Loader2, Save, X } from 'lucide-vue-next';
import type { StoreLegalDocumentPayload, LegalDocumentType } from '@/types/Platform/LegalDocuments/legalDocument';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();

// Backend StoreLegalDocumentRequest
const formSchema = toTypedSchema(z.object({
  title: z.string({ required_error: 'Judul wajib diisi' }).trim().min(1, 'Judul wajib diisi').max(255, 'Judul maksimal 255 karakter'),
  version: z.string({ required_error: 'Versi wajib diisi' }).trim().min(1, 'Versi wajib diisi').max(32, 'Versi maksimal 32 karakter'),
  type: z.enum(['terms_and_conditions', 'privacy_policy'], { required_error: 'Tipe dokumen wajib dipilih', invalid_type_error: 'Tipe dokumen tidak valid' }),
  content: z.string({ required_error: 'Konten wajib diisi' }).trim().min(1, 'Konten wajib diisi'),
}));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    title: '',
    version: '',
    type: 'terms_and_conditions' as LegalDocumentType,
    content: ''
  },
});

const { mutate: createDocument, isPending } = useCreateLegalDocumentMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: StoreLegalDocumentPayload = values;
  createDocument(payload, {
    onSuccess: () => {
      router.push({ name: 'platform.legal-documents.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Buat Draft Dokumen Legal"
      subtitle="Buat versi baru untuk Syarat & Ketentuan atau Kebijakan Privasi."
      backUrl="/dashboard/platform/legal-documents"
      :icon="FileText"
    />

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <form @submit="onSubmit" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField v-slot="{ field }" name="title">
            <FormItem class="space-y-2">
              <FormLabel>Judul Dokumen</FormLabel>
              <FormControl>
                <Input v-bind="field" placeholder="Contoh: Syarat dan Ketentuan V2" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ field }" name="version">
            <FormItem class="space-y-2">
              <FormLabel>Versi</FormLabel>
              <FormControl>
                <Input v-bind="field" placeholder="Contoh: v2.0.0" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="space-y-2 md:w-1/2">
          <FormField v-slot="{ field }" name="type">
            <FormItem class="space-y-2">
              <FormLabel>Tipe Dokumen</FormLabel>
              <Select v-bind="field">
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Tipe" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="terms_and_conditions">Syarat & Ketentuan</SelectItem>
                  <SelectItem value="privacy_policy">Kebijakan Privasi</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <FormField v-slot="{ componentField }" name="content">
          <FormItem class="space-y-2">
            <FormLabel>Isi Dokumen</FormLabel>
            <FormControl>
              <textarea
                v-bind="componentField"
                rows="15"
                class="flex w-full rounded-md border border-slate-200 bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Ketikkan isi dokumen lengkap di sini (Markdown didukung jika diimplementasikan)..."
              ></textarea>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="pt-4 flex justify-end gap-3">
          <Button type="button" variant="outline" @click="router.push('/dashboard/platform/legal-documents')">
            <X class="w-4 h-4" />
            Batal
          </Button>
          <Button variant="navy" type="submit" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            Simpan Draft
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
