<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { 
  FormControl, FormField, FormItem, FormLabel, FormMessage 
} from '@/components/ui/form';
import ImageAttachmentPicker from '@/components/ui/ImageAttachmentPicker.vue';
import { useCreateAppFeedbackMutation } from '@/hooks/AppFeedbacks/appFeedback.mutations';
import { MessageSquare, Loader2, Send, X } from 'lucide-vue-next';
import {
  APP_FEEDBACK_SCREENSHOT_MAX_SIZE,
  APP_FEEDBACK_SCREENSHOT_TYPES,
  type StoreAppFeedbackPayload,
  type AppFeedbackCategory,
} from '@/types/AppFeedbacks/appFeedback';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();

const formSchema = toTypedSchema(z.object({
  title: z.string().min(1, 'Judul wajib diisi').max(255, 'Judul maksimal 255 karakter'),
  category: z.enum(['bug', 'suggestion', 'other']),
  description: z.string().min(10, 'Deskripsi minimal 10 karakter').max(5000, 'Deskripsi maksimal 5000 karakter'),
  // Backend menerima satu gambar (screenshot): jpeg/png/jpg/webp, maksimal 5 MB
  screenshot: z.array(z.instanceof(File))
    .max(1, 'Hanya satu gambar yang dapat dilampirkan')
    .refine((files) => files.every((file) => APP_FEEDBACK_SCREENSHOT_TYPES.includes(file.type)), 'Format gambar harus JPG, PNG, atau WEBP')
    .refine((files) => files.every((file) => file.size <= APP_FEEDBACK_SCREENSHOT_MAX_SIZE), 'Ukuran gambar maksimal 5 MB'),
}));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    title: '',
    category: 'suggestion',
    description: '',
    screenshot: [] as File[],
  },
});

const { mutate: createFeedback, isPending } = useCreateAppFeedbackMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: StoreAppFeedbackPayload = {
    title: values.title,
    category: values.category,
    description: values.description,
    screenshot: values.screenshot[0] ?? null,
  };
  createFeedback(payload, {
    onSuccess: () => {
      router.push({ name: 'app-feedbacks.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Buat Umpan Balik"
      subtitle="Kirimkan saran atau laporkan masalah yang Anda temui."
      backUrl="/dashboard/app-feedbacks"
      :icon="MessageSquare"
    />

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <form @submit="onSubmit" class="space-y-6">
        <FormField v-slot="{ field }" name="title">
          <FormItem class="space-y-2">
            <FormLabel>Judul Laporan / Saran</FormLabel>
            <FormControl>
              <Input v-bind="field" placeholder="Masukkan judul yang singkat dan jelas..." />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="category">
          <FormItem class="space-y-2">
            <FormLabel>Kategori</FormLabel>
            <Select :model-value="form.values.category" @update:model-value="form.setFieldValue('category', $event as AppFeedbackCategory)">
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Kategori" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="bug">Bug / Masalah</SelectItem>
                <SelectItem value="suggestion">Saran / Ide</SelectItem>
                <SelectItem value="other">Lainnya</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ field }" name="description">
          <FormItem class="space-y-2">
            <FormLabel>Deskripsi Lengkap</FormLabel>
            <FormControl>
              <Textarea 
                v-bind="field"
                rows="6"
                placeholder="Ceritakan secara detail umpan balik atau kendala yang Anda alami..."
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="screenshot">
          <FormItem class="space-y-2">
            <FormLabel>Lampiran Gambar (Opsional)</FormLabel>
            <ImageAttachmentPicker
              :model-value="form.values.screenshot"
              accept="image/jpeg,image/png,image/webp"
              hint="Satu gambar, format JPG, PNG, atau WEBP, maksimal 5 MB. Contoh: tangkapan layar masalah."
              @update:model-value="(files) => form.setFieldValue('screenshot', files.slice(-1))"
            />
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="pt-4 flex justify-end gap-3">
          <Button type="button" variant="outline" @click="router.push('/dashboard/app-feedbacks')">
            <X class="w-4 h-4" />
            Batal
          </Button>
          <Button variant="navy" type="submit" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Send v-else class="w-4 h-4" />
            Kirim Umpan Balik
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
