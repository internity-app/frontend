/** Nilai bawaan dan pilihan editor dokumen. Bawaan meniru CSS PDF di backend supaya template lama tidak bergeser. */

export const FONT_SIZES_PT = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72];
export const FONT_SIZE_MIN_PT = 1;
export const FONT_SIZE_MAX_PT = 400;
export const FONT_SIZE_DEFAULT_PT = 12;

export const LINE_HEIGHTS = [1, 1.15, 1.5, 2];
export const LINE_HEIGHT_DEFAULT = 1.6;
export const PARAGRAPH_SPACING_PT = 6;

export const INDENT_STEP_PT = 36;
export const INDENT_MAX_PT = INDENT_STEP_PT * 8;

export type FontFamilyGroup = 'default' | 'recommended' | 'dejavu';

export interface FontFamilyOption {
  key: string;
  /** Tanpa tanda kutip, karena Tiptap membuangnya saat membaca HTML. Daftar berurutan agar PDF jatuh ke Liberation bila font pertama tidak ada. */
  value: string | null;
  group: FontFamilyGroup;
}

/** Hanya font yang terpasang di mesin PDF (Liberation dan DejaVu) yang ditawarkan. */
export const FONT_FAMILIES: FontFamilyOption[] = [
  { key: 'default', value: null, group: 'default' },
  { key: 'sans', value: 'Arimo, Liberation Sans, Arial, sans-serif', group: 'recommended' },
  { key: 'serif', value: 'Tinos, Liberation Serif, Times New Roman, serif', group: 'recommended' },
  { key: 'mono', value: 'Cousine, Liberation Mono, Courier New, monospace', group: 'recommended' },
  { key: 'dejavuSans', value: 'DejaVu Sans, Verdana, sans-serif', group: 'dejavu' },
  { key: 'dejavuSerif', value: 'DejaVu Serif, Georgia, serif', group: 'dejavu' },
  { key: 'dejavuMono', value: 'DejaVu Sans Mono, Consolas, monospace', group: 'dejavu' },
];

export const FONT_FAMILY_GROUPS: FontFamilyGroup[] = ['default', 'recommended', 'dejavu'];

export const ORDERED_LIST_STYLES = ['decimal', 'lower-alpha', 'upper-alpha', 'lower-roman', 'upper-roman'] as const;
export const BULLET_LIST_STYLES = ['disc', 'circle', 'square'] as const;

export const TABLE_BORDER_WIDTHS_PT = [0.5, 1, 1.5, 2, 3];
export const TABLE_BORDER_STYLES = ['solid', 'dashed', 'dotted'] as const;
export const TABLE_BORDER_DEFAULT = { width: 1, style: 'solid', color: '#333333' } as const;
export const TABLE_ROW_HEIGHT_DEFAULT_PT = 24;
export const TABLE_COLUMN_WIDTH_DEFAULT_PX = 120;
export const TABLE_WIDTH_DEFAULT_PERCENT = 100;
export const TABLE_FILL_COLORS = ['#ffffff', '#f2f2f2', '#d9d9d9', '#fef08a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#fed7aa'];
export const TABLE_LINE_COLORS = ['#000000', '#333333', '#6b7280', '#dc2626', '#2563eb', '#16a34a'];
export const TRANSPARENT = 'transparent';

export const PAGE_BREAK_STYLE = 'break-after: page; page-break-after: always;';

export const IMAGE_ROTATION_STEP = 15;
