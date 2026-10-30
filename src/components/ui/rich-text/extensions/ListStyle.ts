import { Extension } from '@tiptap/core';

const LIST_TYPES = ['bulletList', 'orderedList'];

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    listStyle: {
      setListStyle: (listStyleType: string | null) => ReturnType;
    };
  }
}

/** Gaya penanda daftar ditulis sebagai `list-style-type` inline pada daftar terdekat dari kursor. */
export const ListStyle = Extension.create({
  name: 'listStyle',

  addGlobalAttributes() {
    return [{
      types: LIST_TYPES,
      attributes: {
        listStyleType: {
          default: null,
          parseHTML: (element: HTMLElement) => element.style.listStyleType || null,
          renderHTML: (attributes: Record<string, unknown>) => (attributes.listStyleType ? { style: `list-style-type: ${attributes.listStyleType}` } : {}),
        },
      },
    }];
  },

  addCommands() {
    return {
      setListStyle: (listStyleType) => ({ state, tr }) => {
        const { $from } = state.selection;
        for (let depth = $from.depth; depth > 0; depth -= 1) {
          const node = $from.node(depth);
          if (LIST_TYPES.includes(node.type.name)) {
            tr.setNodeMarkup($from.before(depth), undefined, { ...node.attrs, listStyleType });
            return true;
          }
        }
        return false;
      },
    };
  },
});
