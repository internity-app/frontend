import { mergeAttributes } from '@tiptap/core';
import Image from '@tiptap/extension-image';

export type ImageWrap = 'inline' | 'behind' | 'front' | 'left' | 'right';

export interface FloatingImageAttributes {
  wrap: ImageWrap;
  offsetX: number;
  offsetY: number;
  /** Negatif berarti di belakang teks, positif di depan teks. */
  layer: number;
  rotation: number;
  originalSrc: string | null;
}

const ANCHOR_STYLE = 'position: relative; display: inline-block; width: 0; height: 0; vertical-align: top';

const numberAttribute = (name: string) => ({
  default: 0,
  parseHTML: (element: HTMLElement) => Number(element.getAttribute(name)) || 0,
  renderHTML: () => ({}),
});

export const isFloating = (wrap: ImageWrap) => wrap === 'behind' || wrap === 'front';

/**
 * Gambar yang bisa sebaris, mengapit teks, atau melayang di depan atau belakang teks.
 * Gambar melayang ditambatkan pada titik penyisipannya lewat pembungkus `span` relatif, sehingga posisinya
 * ikut bergeser bersama teks dan tetap sama di PDF. Semua gaya inline supaya menang atas CSS di PDF.
 */
export const FloatingImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      wrap: {
        default: 'inline',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-wrap') || 'inline',
        renderHTML: () => ({}),
      },
      offsetX: numberAttribute('data-x'),
      offsetY: numberAttribute('data-y'),
      layer: numberAttribute('data-layer'),
      rotation: numberAttribute('data-rotation'),
      originalSrc: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-original-src'),
        renderHTML: () => ({}),
      },
    };
  },

  renderHTML({ node, HTMLAttributes }) {
    const { wrap, offsetX, offsetY, layer, rotation, originalSrc } = node.attrs as FloatingImageAttributes;
    const styles: string[] = [];
    if (isFloating(wrap)) styles.push('position: absolute', `left: ${offsetX}px`, `top: ${offsetY}px`, `z-index: ${layer}`, 'max-width: none');
    if (wrap === 'left') styles.push('float: left', 'margin: 0 12pt 6pt 0');
    if (wrap === 'right') styles.push('float: right', 'margin: 0 0 6pt 12pt');
    if (rotation) styles.push(`transform: rotate(${rotation}deg)`);

    const image = ['img', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
      'data-wrap': wrap,
      'data-x': offsetX,
      'data-y': offsetY,
      'data-layer': layer,
      'data-rotation': rotation,
      ...(originalSrc ? { 'data-original-src': originalSrc } : {}),
      ...(styles.length > 0 ? { style: styles.join('; ') } : {}),
    })] as const;

    return isFloating(wrap) ? ['span', { 'data-floating-anchor': 'true', style: ANCHOR_STYLE }, image] : image;
  },
});
