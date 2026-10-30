import { mergeAttributes, Node } from '@tiptap/core';
import { PAGE_BREAK_STYLE } from '@/lib/documentStyles';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    pageBreak: {
      setPageBreak: () => ReturnType;
    };
  }
}

/** Pemisah halaman: WeasyPrint memahami `break-after: page` inline, jadi PDF tidak butuh CSS tambahan. */
export const PageBreak = Node.create({
  name: 'pageBreak',
  /** Lebih tinggi dari HardBreak, yang juga memakai Ctrl+Enter. */
  priority: 1000,
  group: 'block',
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-page-break]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-page-break': 'true', style: PAGE_BREAK_STYLE })];
  },

  addCommands() {
    return {
      setPageBreak: () => ({ commands }) => commands.insertContent({ type: this.name }),
    };
  },

  addKeyboardShortcuts() {
    return { 'Mod-Enter': () => this.editor.commands.setPageBreak() };
  },
});
