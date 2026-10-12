<script setup lang="ts">
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

export interface ScoreFieldMeta {
  key: string | number;
  name: string;
  weight: number | null;
}

defineProps<{
  items: ScoreFieldMeta[];
  total: number;
  scoresError?: string;
}>();
</script>

<template>
  <div class="space-y-6">
    <div class="space-y-4">
      <div
        v-for="(item, index) in items"
        :key="item.key"
        class="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50"
      >
        <div class="md:col-span-4 flex flex-col justify-center">
          <span class="font-bold text-navy-internity">{{ item.name }}</span>
          <span class="text-xs text-slate-500">Bobot: {{ item.weight ?? '-' }}% | Rentang: 0-100</span>
        </div>

        <div class="md:col-span-3">
          <FormField :name="`scores[${index}].score`" v-slot="{ componentField }">
            <FormItem>
              <FormLabel>Skor (0-100)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  v-bind="componentField"
                  @update:model-value="(v) => componentField.onInput(v === '' ? undefined : Number(v))"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <!-- Catatan per komponen tidak ditampilkan: backend tidak menyimpannya (hanya score per komponen) -->
      </div>

      <p v-if="scoresError" class="text-sm font-medium text-red-500">{{ scoresError }}</p>
    </div>

    <div class="flex items-center justify-between p-4 rounded-lg border border-slate-200">
      <span class="font-bold text-navy-internity">Pratinjau Nilai Akhir (terbobot)</span>
      <Badge variant="navy">{{ total.toFixed(2) }}</Badge>
    </div>

    <FormField v-slot="{ componentField }" name="notes">
      <FormItem>
        <FormLabel>Catatan Keseluruhan (Opsional)</FormLabel>
        <FormControl>
          <Textarea
            v-bind="componentField"
            rows="3"
            placeholder="Berikan kesimpulan atau catatan akhir penilaian..."
          />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>
  </div>
</template>
