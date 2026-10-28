<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDocumentTemplatesQuery } from '@/hooks/School/DocumentTemplates/documentTemplate.queries';
import { useAuthStore } from '@/stores/auth';
import { useGenerateProposalLetterMutation } from '@/hooks/School/PlacementProposals/placementProposal.mutations';
import { FileText, Loader2, X } from 'lucide-vue-next';
import type { DocumentTemplateFilters } from '@/types/School/DocumentTemplates/documentTemplate';

/** Dipasang dengan `v-if` oleh induk, jadi daftar template hanya dimuat saat dialog dibuka. */
const props = defineProps<{
  proposalId: number;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const { t } = useI18n();

const templateId = ref('');
const filters = computed<DocumentTemplateFilters>(() => ({ type: 'proposal', is_active: true, per_page: 100 }));
const { data: templatesData, isFetching } = useAuthStore().hasPermission('document-templates:read')
  ? useDocumentTemplatesQuery(filters)
  : { data: ref(undefined), isFetching: ref(false) };
const templates = computed(() => templatesData.value?.data?.data ?? []);

const { mutate: generateLetter, isPending } = useGenerateProposalLetterMutation();

const onSubmit = () => {
  if (!templateId.value) return;
  generateLetter({ id: props.proposalId, templateId: Number(templateId.value) }, {
    onSuccess: () => emit('close')
  });
};
</script>

<template>
  <Dialog :open="true" @update:open="(value) => { if (!value) emit('close'); }">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{{ t('schoolPlacement.proposals.detail.generateTitle') }}</DialogTitle>
        <DialogDescription>{{ t('schoolPlacement.proposals.detail.generateDescription') }}</DialogDescription>
      </DialogHeader>

      <div class="space-y-2">
        <Label>{{ t('schoolPlacement.proposals.detail.templateLabel') }}</Label>
        <Select v-model="templateId">
          <SelectTrigger class="w-full">
            <SelectValue :placeholder="t('schoolPlacement.proposals.detail.templatePlaceholder')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="tpl in templates" :key="tpl.id" :value="String(tpl.id)">{{ tpl.title }}</SelectItem>
          </SelectContent>
        </Select>
        <p v-if="!isFetching && templates.length === 0" class="text-sm text-slate-500">{{ t('schoolPlacement.proposals.detail.noTemplates') }}</p>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('close')">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="button" variant="navy" :disabled="isPending || !templateId" @click="onSubmit">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <FileText v-else class="w-4 h-4" />
          {{ t('schoolPlacement.proposals.detail.generateSubmit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
