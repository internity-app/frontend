type SnapAxis = 'x' | 'y';

/** Kotak elemen dalam satuan kanvas desain. */
export interface SnapBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SnapGuide {
  axis: SnapAxis;
  position: number;
}

/** Jarak antara dua elemen yang sama panjang, digambar sebagai garis dari `from` ke `to` pada koordinat `cross`. */
export interface SnapGap {
  axis: SnapAxis;
  from: number;
  to: number;
  cross: number;
}

interface SnapResult {
  dx: number;
  dy: number;
  guides: SnapGuide[];
  gaps: SnapGap[];
}

const EPSILON = 0.5;

const startOf = (box: SnapBox, axis: SnapAxis) => (axis === 'x' ? box.left : box.top);
const sizeOf = (box: SnapBox, axis: SnapAxis) => (axis === 'x' ? box.width : box.height);
const endOf = (box: SnapBox, axis: SnapAxis) => startOf(box, axis) + sizeOf(box, axis);
const crossOf = (axis: SnapAxis): SnapAxis => (axis === 'x' ? 'y' : 'x');

/** Garis sisi awal, tengah, dan sisi akhir sebuah kotak pada satu sumbu. */
const linesOf = (box: SnapBox, axis: SnapAxis) => [startOf(box, axis), startOf(box, axis) + sizeOf(box, axis) / 2, endOf(box, axis)];

const overlaps = (a: SnapBox, b: SnapBox, axis: SnapAxis) => startOf(a, axis) < endOf(b, axis) && startOf(b, axis) < endOf(a, axis);

/** Tetangga terdekat di sebelum dan sesudah kotak yang bergerak, hanya yang sebaris (atau sekolom) dengannya. */
const neighbours = (moving: SnapBox, others: SnapBox[], axis: SnapAxis) => {
  const line = others.filter((box) => overlaps(moving, box, crossOf(axis)));
  const before = line.filter((box) => endOf(box, axis) <= startOf(moving, axis));
  const after = line.filter((box) => startOf(box, axis) >= endOf(moving, axis));
  return {
    prev: before.length > 0 ? before.reduce((a, b) => (endOf(b, axis) > endOf(a, axis) ? b : a)) : null,
    next: after.length > 0 ? after.reduce((a, b) => (startOf(b, axis) < startOf(a, axis) ? b : a)) : null,
  };
};

const targetsOf = (others: SnapBox[], canvasSize: number, axis: SnapAxis) => [0, canvasSize / 2, canvasSize, ...others.flatMap((box) => linesOf(box, axis))];

/** Selisih terkecil yang membuat sisi atau titik tengah elemen sejajar, atau jaraknya ke tetangga kiri dan kanan sama besar. */
const snapAxis = (moving: SnapBox, others: SnapBox[], canvasSize: number, axis: SnapAxis, threshold: number) => {
  const best = { delta: null as number | null };
  const consider = (delta: number) => {
    if (Math.abs(delta) <= threshold && (best.delta === null || Math.abs(delta) < Math.abs(best.delta))) best.delta = delta;
  };

  const targets = targetsOf(others, canvasSize, axis);
  linesOf(moving, axis).forEach((line) => targets.forEach((target) => consider(target - line)));

  const { prev, next } = neighbours(moving, others, axis);
  if (prev && next) consider(((startOf(next, axis) - endOf(moving, axis)) - (startOf(moving, axis) - endOf(prev, axis))) / 2);

  return best.delta ?? 0;
};

/**
 * Menghitung geseran agar elemen yang sedang dipindah menempel ke titik tengah kanvas, sisi kanvas,
 * sisi atau titik tengah elemen lain, dan jarak yang sama ke tetangganya. Hasilnya juga memuat garis bantu yang cocok.
 */
export const computeSnap = (moving: SnapBox, others: SnapBox[], canvas: { width: number; height: number }, threshold: number): SnapResult => {
  const dx = snapAxis(moving, others, canvas.width, 'x', threshold);
  const dy = snapAxis(moving, others, canvas.height, 'y', threshold);
  const snapped: SnapBox = { ...moving, left: moving.left + dx, top: moving.top + dy };

  const guides: SnapGuide[] = [];
  const gaps: SnapGap[] = [];

  (['x', 'y'] as const).forEach((axis) => {
    const targets = targetsOf(others, axis === 'x' ? canvas.width : canvas.height, axis);
    linesOf(snapped, axis).forEach((line) => {
      if (targets.some((target) => Math.abs(target - line) < EPSILON) && !guides.some((guide) => guide.axis === axis && Math.abs(guide.position - line) < EPSILON)) {
        guides.push({ axis, position: line });
      }
    });

    const { prev, next } = neighbours(snapped, others, axis);
    if (!prev || !next) return;
    const gapBefore = startOf(snapped, axis) - endOf(prev, axis);
    const gapAfter = startOf(next, axis) - endOf(snapped, axis);
    if (Math.abs(gapBefore - gapAfter) >= EPSILON) return;
    const cross = startOf(snapped, crossOf(axis)) + sizeOf(snapped, crossOf(axis)) / 2;
    gaps.push({ axis, from: endOf(prev, axis), to: startOf(snapped, axis), cross }, { axis, from: endOf(snapped, axis), to: startOf(next, axis), cross });
  });

  return { dx, dy, guides, gaps };
};
