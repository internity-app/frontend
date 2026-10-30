import { Extension } from '@tiptap/core';
import { isInTable, selectedRect } from '@tiptap/pm/tables';

export type BorderTarget = 'all' | 'outside' | 'inside' | 'top' | 'right' | 'bottom' | 'left';
type BorderSide = 'top' | 'right' | 'bottom' | 'left';
export type TableAlign = 'left' | 'center' | 'right';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    tableStyle: {
      /** Menulis garis `value` ke sisi sel terpilih, dan ke sel tetangga di seberang garis yang sama supaya tidak bertabrakan di `border-collapse`. */
      setTableBorders: (target: BorderTarget, value: string) => ReturnType;
      setColumnWidth: (width: number | null) => ReturnType;
    };
  }
}

const SIDE_ATTRIBUTE: Record<BorderSide, string> = {
  top: 'borderTop',
  right: 'borderRight',
  bottom: 'borderBottom',
  left: 'borderLeft',
};

const cellAttribute = (name: string, property: string) => ({
  default: null,
  parseHTML: (element: HTMLElement) => (element.style.getPropertyValue(property) || null),
  renderHTML: (attributes: Record<string, unknown>) => (attributes[name] ? { style: `${property}: ${attributes[name]}` } : {}),
});

/** Warna latar, garis sel, tinggi baris, serta lebar dan posisi tabel, semuanya sebagai gaya inline supaya menang atas CSS blade. */
export const TableStyle = Extension.create({
  name: 'tableStyle',

  addGlobalAttributes() {
    return [
      {
        types: ['tableCell', 'tableHeader'],
        attributes: {
          backgroundColor: cellAttribute('backgroundColor', 'background-color'),
          borderTop: cellAttribute('borderTop', 'border-top'),
          borderRight: cellAttribute('borderRight', 'border-right'),
          borderBottom: cellAttribute('borderBottom', 'border-bottom'),
          borderLeft: cellAttribute('borderLeft', 'border-left'),
        },
      },
      {
        types: ['tableRow'],
        attributes: { height: cellAttribute('height', 'height') },
      },
      {
        types: ['table'],
        attributes: {
          /** Hanya lebar berbentuk persen yang dianggap pilihan user; lebar piksel dihitung Tiptap dari lebar kolom. */
          width: {
            ...cellAttribute('width', 'width'),
            parseHTML: (element: HTMLElement) => (element.style.width.endsWith('%') ? element.style.width : null),
          },
          align: {
            default: null,
            parseHTML: (element: HTMLElement) => {
              const { marginLeft, marginRight } = element.style;
              if (marginLeft === 'auto' && marginRight === 'auto') return 'center';
              return marginLeft === 'auto' ? 'right' : null;
            },
            renderHTML: (attributes: Record<string, unknown>) => {
              if (attributes.align === 'center') return { style: 'margin-left: auto; margin-right: auto' };
              return attributes.align === 'right' ? { style: 'margin-left: auto' } : {};
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setTableBorders: (target, value) => ({ state, tr }) => {
        if (!isInTable(state)) return false;
        const rect = selectedRect(state);
        const { map, tableStart } = rect;

        const setSide = (row: number, col: number, side: BorderSide) => {
          if (row < 0 || col < 0 || row >= map.height || col >= map.width) return;
          const pos = tableStart + map.map[row * map.width + col];
          const node = tr.doc.nodeAt(pos);
          if (node) tr.setNodeMarkup(pos, undefined, { ...node.attrs, [SIDE_ATTRIBUTE[side]]: value });
        };
        const horizontal = (row: number) => {
          for (let col = rect.left; col < rect.right; col += 1) {
            setSide(row, col, 'top');
            setSide(row - 1, col, 'bottom');
          }
        };
        const vertical = (col: number) => {
          for (let row = rect.top; row < rect.bottom; row += 1) {
            setSide(row, col, 'left');
            setSide(row, col - 1, 'right');
          }
        };
        const outside = () => {
          horizontal(rect.top);
          horizontal(rect.bottom);
          vertical(rect.left);
          vertical(rect.right);
        };
        const inside = () => {
          for (let row = rect.top + 1; row < rect.bottom; row += 1) horizontal(row);
          for (let col = rect.left + 1; col < rect.right; col += 1) vertical(col);
        };

        const actions: Record<BorderTarget, () => void> = {
          all: () => {
            outside();
            inside();
          },
          outside,
          inside,
          top: () => horizontal(rect.top),
          bottom: () => horizontal(rect.bottom),
          left: () => vertical(rect.left),
          right: () => vertical(rect.right),
        };
        actions[target]();
        return true;
      },

      setColumnWidth: (width) => ({ state, tr }) => {
        if (!isInTable(state)) return false;
        const { map, tableStart, left, right } = selectedRect(state);
        for (let col = left; col < right; col += 1) {
          for (let row = 0; row < map.height; row += 1) {
            const pos = tableStart + map.map[row * map.width + col];
            const node = tr.doc.nodeAt(pos);
            if (node && node.attrs.colspan === 1) tr.setNodeMarkup(pos, undefined, { ...node.attrs, colwidth: width === null ? null : [width] });
          }
        }
        return true;
      },
    };
  },
});
