import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { EditorView } from '@tiptap/pm/view';

interface PlaceholderSpec {
  id: object;
}

interface PlaceholderAction {
  add?: { id: object; pos: number };
  remove?: { id: object };
}

const key = new PluginKey<DecorationSet>('imageUploadPlaceholder');

const SKELETON_CLASS = 'inline-block h-24 w-40 animate-pulse rounded bg-slate-200 align-middle';

const findById = (set: DecorationSet | undefined, id: object) => set?.find(undefined, undefined, (spec: PlaceholderSpec) => spec.id === id) ?? [];

/** Kotak skeleton di posisi sisip selama gambar diunggah. Posisinya ikut bergeser bila dokumen diedit saat unggah berjalan. */
export const ImageUploadPlaceholder = Extension.create({
  name: 'imageUploadPlaceholder',

  addProseMirrorPlugins() {
    return [new Plugin<DecorationSet>({
      key,
      state: {
        init: () => DecorationSet.empty,
        apply(tr, set) {
          const mapped = set.map(tr.mapping, tr.doc);
          const action = tr.getMeta(key) as PlaceholderAction | undefined;
          if (action?.add) {
            const widget = document.createElement('span');
            widget.className = SKELETON_CLASS;
            return mapped.add(tr.doc, [Decoration.widget(action.add.pos, widget, { id: action.add.id })]);
          }
          if (action?.remove) return mapped.remove(findById(mapped, action.remove.id));
          return mapped;
        },
      },
      props: { decorations: (state) => key.getState(state) },
    })];
  },
});

export const addUploadPlaceholder = (view: EditorView, id: object, pos: number) => {
  view.dispatch(view.state.tr.setMeta(key, { add: { id, pos } }));
};

/** Menghapus skeleton dan mengembalikan posisinya, atau `null` bila bagian dokumen itu sudah dihapus user. */
export const takeUploadPlaceholder = (view: EditorView, id: object): number | null => {
  const [found] = findById(key.getState(view.state), id);
  view.dispatch(view.state.tr.setMeta(key, { remove: { id } }));
  return found?.from ?? null;
};
