<script setup lang="ts">
import { watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useGradeRuleDetailQuery } from '@/hooks/School/GradeRules/gradeRule.queries';
import { useUpdateGradeRuleMutation } from '@/hooks/School/GradeRules/gradeRule.mutations';
import { FileSignature, Loader2, Save, X } from 'lucide-vue-next';
import type { GradeRulePayload } from '@/types/School/GradeRules/gradeRule';

const router = useRouter();
const route = useRoute();
const ruleId = computed(() => Number(route.params.id));

const schema = toTypedSchema(z.object({
  predicate: z.string({ required_error: 'Predikat wajib diisi' }).trim().min(1, 'Predikat wajib diisi').max(50, 'Predikat maksimal 50 karakter'),
  min_score: z.number({ required_error: 'Skor minimal wajib diisi', invalid_type_error: 'Skor minimal harus berupa angka' }).min(0, 'Minimal 0').max(100, 'Maksimal 100'),
  max_score: z.number({ required_error: 'Skor maksimal wajib diisi', invalid_type_error: 'Skor maksimal harus berupa angka' }).min(0, 'Minimal 0').max(100, 'Maksimal 100'),
  description: z.string().max(255, 'Deskripsi maksimal 255 karakter').nullable().optional()
    .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
}).refine(data => data.max_score >= data.min_score, {
  message: 'Skor maksimal harus lebih besar atau sama dengan skor minimal',
  path: ['max_score']
}));

const { handleSubmit, resetForm } = useForm<GradeRulePayload>({
  validationSchema: schema,
});

const { data: detailData, isLoading } = useGradeRuleDetailQuery(ruleId);
const { mutate: updateGradeRule, isPending } = useUpdateGradeRuleMutation();

watch(detailData, (newVal) => {
  if (newVal?.data) {
    resetForm({
      values: {
        predicate: newVal.data.predicate,
        min_score: newVal.data.min_score,
        max_score: newVal.data.max_score,
        description: newVal.data.description || null,
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((formValues) => {
  updateGradeRule({ id: ruleId.value, payload: formValues }, {
    onSuccess: () => {
      router.push({ name: 'school.grade-rules' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Edit Aturan Nilai"
      subtitle="Perbarui konfigurasi rentang skor dan predikat."
      backUrl="/dashboard/school/grade-rules"
      :icon="FileSignature"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="predicate">
          <FormItem class="md:col-span-2">
            <FormLabel>Predikat Nilai</FormLabel>
            <FormControl>
              <Input placeholder="Contoh: A, B+, Sangat Kompeten..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="min_score">
          <FormItem>
            <FormLabel>Skor Minimal</FormLabel>
            <FormControl>
              <Input type="number" min="0" max="100" v-bind="componentField" @update:model-value="(v) => componentField.onInput(Number(v))" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="max_score">
          <FormItem>
            <FormLabel>Skor Maksimal</FormLabel>
            <FormControl>
              <Input type="number" min="0" max="100" v-bind="componentField" @update:model-value="(v) => componentField.onInput(Number(v))" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="description">
          <FormItem class="md:col-span-2">
            <FormLabel>Deskripsi (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="Penjelasan tambahan predikat..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/grade-rules')">
          <X class="w-4 h-4 " />
          Batal
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          Simpan Perubahan
        </Button>
      </div>
    </form>
  </div>
</template>
