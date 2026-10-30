import { Extension } from '@tiptap/core';
import { INDENT_MAX_PT, INDENT_STEP_PT } from '@/lib/documentStyles';

export interface BlockStyleAttributes {
  lineHeight: string | null;
  spaceBefore: string | null;
  spaceAfter: string | null;
  indent: number;
  firstLineIndent: number;
}

const BLOCK_TYPES = ['paragraph', 'heading'];

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    blockStyle: {
      setBlockStyle: (attributes: Partial<BlockStyleAttributes>) => ReturnType;
      changeIndent: (delta: number) => ReturnType;
    };
  }
}

const parsePt = (value: string): number => (value.endsWith('pt') ? Math.max(0, Math.round(parseFloat(value))) : 0);

/** Spasi baris, jarak paragraf, dan indentasi ditulis inline pada paragraf dan judul agar menang atas CSS di PDF. */
export const BlockStyle = Extension.create({
  name: 'blockStyle',

  addGlobalAttributes() {
    return [{
      types: BLOCK_TYPES,
      attributes: {
        lineHeight: {
          default: null,
          parseHTML: (element: HTMLElement) => element.style.lineHeight || null,
          renderHTML: (attributes: Record<string, unknown>) => (attributes.lineHeight ? { style: `line-height: ${attributes.lineHeight}` } : {}),
        },
        spaceBefore: {
          default: null,
          parseHTML: (element: HTMLElement) => element.style.marginTop || null,
          renderHTML: (attributes: Record<string, unknown>) => (attributes.spaceBefore ? { style: `margin-top: ${attributes.spaceBefore}` } : {}),
        },
        spaceAfter: {
          default: null,
          parseHTML: (element: HTMLElement) => element.style.marginBottom || null,
          renderHTML: (attributes: Record<string, unknown>) => (attributes.spaceAfter ? { style: `margin-bottom: ${attributes.spaceAfter}` } : {}),
        },
        indent: {
          default: 0,
          parseHTML: (element: HTMLElement) => parsePt(element.style.marginLeft),
          renderHTML: (attributes: Record<string, unknown>) => (attributes.indent ? { style: `margin-left: ${attributes.indent}pt` } : {}),
        },
        firstLineIndent: {
          default: 0,
          parseHTML: (element: HTMLElement) => parsePt(element.style.textIndent),
          renderHTML: (attributes: Record<string, unknown>) => (attributes.firstLineIndent ? { style: `text-indent: ${attributes.firstLineIndent}pt` } : {}),
        },
      },
    }];
  },

  addCommands() {
    return {
      setBlockStyle: (attributes) => ({ state, tr }) => {
        state.selection.ranges.forEach(({ $from, $to }) => {
          state.doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
            if (BLOCK_TYPES.includes(node.type.name)) tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...attributes });
          });
        });
        return true;
      },
      changeIndent: (delta) => ({ state, tr }) => {
        state.selection.ranges.forEach(({ $from, $to }) => {
          state.doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
            if (!BLOCK_TYPES.includes(node.type.name)) return;
            const indent = Math.min(INDENT_MAX_PT, Math.max(0, (node.attrs.indent ?? 0) + delta));
            tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent });
          });
        });
        return true;
      },
    };
  },

  /** Tab di awal paragraf menambah indentasi dan Shift+Tab menguranginya. Di daftar dan tabel, Tab dibiarkan untuk perilaku bawaannya. */
  addKeyboardShortcuts() {
    return {
      Tab: ({ editor }) => {
        const { $from } = editor.state.selection;
        if (editor.isActive('listItem') || editor.isActive('table') || $from.parentOffset !== 0 || !BLOCK_TYPES.includes($from.parent.type.name)) return false;
        return editor.commands.changeIndent(INDENT_STEP_PT);
      },
      'Shift-Tab': ({ editor }) => {
        const { $from } = editor.state.selection;
        if (editor.isActive('listItem') || editor.isActive('table') || !($from.parent.attrs.indent > 0)) return false;
        return editor.commands.changeIndent(-INDENT_STEP_PT);
      },
    };
  },
});
