<script setup lang="ts">
import { watch, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { useEditor, EditorContent } from '@tiptap/vue-3';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { sanitizeHtml } from '@/lib/sanitize';
import { Button } from '@/components/ui/button';
import {
  AlignCenter, AlignLeft, AlignRight, BetweenHorizontalEnd, BetweenHorizontalStart,
  BetweenVerticalEnd, BetweenVerticalStart, Bold, Heading1, Heading2, Heading3, Italic,
  List, ListOrdered, Minus, Pilcrow, Redo2, Table, Trash2, Underline, Undo2
} from 'lucide-vue-next';

const props = defineProps<{
  modelValue?: string;
  variables?: string[];
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const { t } = useI18n();

const editor = useEditor({
  content: sanitizeHtml(props.modelValue),
  extensions: [
    StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
    TableKit,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
  ],
  onUpdate: ({ editor: current }) => {
    emit('update:modelValue', current.isEmpty ? '' : current.getHTML());
  },
});

watch(() => props.modelValue, (value) => {
  const current = editor.value;
  if (!current) return;
  const incoming = value ?? '';
  const existing = current.isEmpty ? '' : current.getHTML();
  if (incoming !== existing) current.commands.setContent(sanitizeHtml(incoming), { emitUpdate: false });
});

const insertVariable = (token: string) => {
  editor.value?.chain().focus().insertContent(`{{ ${token} }}`).run();
};

onBeforeUnmount(() => editor.value?.destroy());
</script>

<template>
  <div v-if="editor" class="rounded-md border bg-white">
    <div class="flex flex-wrap gap-1 border-b p-2">
      <Button type="button" size="icon" :variant="editor.isActive('paragraph') ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.paragraph')" @click="editor.chain().focus().setParagraph().run()"><Pilcrow class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive('heading', { level: 1 }) ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.heading1')" @click="editor.chain().focus().toggleHeading({ level: 1 }).run()"><Heading1 class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive('heading', { level: 2 }) ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.heading2')" @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"><Heading2 class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive('heading', { level: 3 }) ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.heading3')" @click="editor.chain().focus().toggleHeading({ level: 3 }).run()"><Heading3 class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive('bold') ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.bold')" @click="editor.chain().focus().toggleBold().run()"><Bold class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive('italic') ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.italic')" @click="editor.chain().focus().toggleItalic().run()"><Italic class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive('underline') ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.underline')" @click="editor.chain().focus().toggleUnderline().run()"><Underline class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive('bulletList') ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.bulletList')" @click="editor.chain().focus().toggleBulletList().run()"><List class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive('orderedList') ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.orderedList')" @click="editor.chain().focus().toggleOrderedList().run()"><ListOrdered class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive({ textAlign: 'left' }) ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.alignLeft')" @click="editor.chain().focus().setTextAlign('left').run()"><AlignLeft class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive({ textAlign: 'center' }) ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.alignCenter')" @click="editor.chain().focus().setTextAlign('center').run()"><AlignCenter class="w-4 h-4" /></Button>
      <Button type="button" size="icon" :variant="editor.isActive({ textAlign: 'right' }) ? 'navy' : 'outline'" :title="t('schoolDocuments.templates.editor.alignRight')" @click="editor.chain().focus().setTextAlign('right').run()"><AlignRight class="w-4 h-4" /></Button>
      <Button type="button" size="icon" variant="outline" :title="t('schoolDocuments.templates.editor.table')" @click="editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()"><Table class="w-4 h-4" /></Button>
      <Button type="button" size="icon" variant="outline" :title="t('schoolDocuments.templates.editor.horizontalRule')" @click="editor.chain().focus().setHorizontalRule().run()"><Minus class="w-4 h-4" /></Button>
      <Button type="button" size="icon" variant="outline" :disabled="!editor.can().undo()" :title="t('schoolDocuments.templates.editor.undo')" @click="editor.chain().focus().undo().run()"><Undo2 class="w-4 h-4" /></Button>
      <Button type="button" size="icon" variant="outline" :disabled="!editor.can().redo()" :title="t('schoolDocuments.templates.editor.redo')" @click="editor.chain().focus().redo().run()"><Redo2 class="w-4 h-4" /></Button>
    </div>

    <div v-if="editor.isActive('table')" class="flex flex-wrap gap-1 border-b bg-slate-50 p-2">
      <Button type="button" size="icon" variant="outline" :title="t('schoolDocuments.templates.editor.addRowBefore')" @click="editor.chain().focus().addRowBefore().run()"><BetweenHorizontalStart class="w-4 h-4" /></Button>
      <Button type="button" size="icon" variant="outline" :title="t('schoolDocuments.templates.editor.addRowAfter')" @click="editor.chain().focus().addRowAfter().run()"><BetweenHorizontalEnd class="w-4 h-4" /></Button>
      <Button type="button" size="icon" variant="outline" :title="t('schoolDocuments.templates.editor.deleteRow')" @click="editor.chain().focus().deleteRow().run()"><Trash2 class="w-4 h-4" /></Button>
      <Button type="button" size="icon" variant="outline" :title="t('schoolDocuments.templates.editor.addColumnBefore')" @click="editor.chain().focus().addColumnBefore().run()"><BetweenVerticalStart class="w-4 h-4" /></Button>
      <Button type="button" size="icon" variant="outline" :title="t('schoolDocuments.templates.editor.addColumnAfter')" @click="editor.chain().focus().addColumnAfter().run()"><BetweenVerticalEnd class="w-4 h-4" /></Button>
      <Button type="button" size="icon" variant="outline" :title="t('schoolDocuments.templates.editor.deleteColumn')" @click="editor.chain().focus().deleteColumn().run()"><Trash2 class="w-4 h-4" /></Button>
      <Button type="button" size="sm" variant="destructive" @click="editor.chain().focus().deleteTable().run()">{{ t('schoolDocuments.templates.editor.deleteTable') }}</Button>
    </div>

    <div class="flex flex-wrap items-center gap-2 border-b p-2">
      <span class="text-xs text-muted-foreground">{{ t('schoolDocuments.templates.editor.insertVariable') }}</span>
      <Button
        v-for="token in (variables ?? []).filter((v) => v.trim() !== '')"
        :key="token"
        type="button"
        size="sm"
        variant="outline"
        @click="insertVariable(token.trim())"
      >{{ token }}</Button>
      <span v-if="!(variables ?? []).some((v) => v.trim() !== '')" class="text-xs text-muted-foreground">{{ t('schoolDocuments.templates.editor.noVariables') }}</span>
    </div>

    <EditorContent :editor="editor" class="rich-text-editor" />
  </div>
</template>

<style scoped>
.rich-text-editor :deep(.ProseMirror) {
  min-height: 16rem;
  padding: 1rem;
  outline: none;
}
.rich-text-editor :deep(h1) { font-size: 1.5rem; font-weight: 700; margin: 0.5rem 0; }
.rich-text-editor :deep(h2) { font-size: 1.25rem; font-weight: 700; margin: 0.5rem 0; }
.rich-text-editor :deep(h3) { font-size: 1.125rem; font-weight: 600; margin: 0.5rem 0; }
.rich-text-editor :deep(ul) { list-style: disc; padding-left: 1.5rem; }
.rich-text-editor :deep(ol) { list-style: decimal; padding-left: 1.5rem; }
.rich-text-editor :deep(hr) { margin: 1rem 0; }
.rich-text-editor :deep(table) { border-collapse: collapse; width: 100%; }
.rich-text-editor :deep(th),
.rich-text-editor :deep(td) { border: 1px solid currentColor; padding: 0.25rem 0.5rem; min-width: 3rem; }
.rich-text-editor :deep(th) { font-weight: 600; }
</style>
