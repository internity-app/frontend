<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import Matter from 'matter-js';

export interface TestimonialPillItem {
  id: string;
  name: string;
  roleKey: string;
  quoteKey: string;
  pillClass: string;
}

const props = defineProps<{
  items: readonly TestimonialPillItem[];
}>();

const emit = defineEmits<{
  (e: 'select', item: TestimonialPillItem): void;
}>();

const arenaRef = ref<HTMLElement | null>(null);
const pillEls = new Map<string, HTMLElement>();

const setPillRef = (id: string, el: unknown) => {
  if (el instanceof HTMLElement) {
    pillEls.set(id, el);
  } else {
    pillEls.delete(id);
  }
};

const positions = reactive<Record<string, { x: number; y: number; angle: number; visible: boolean }>>({});
for (const item of props.items) {
  positions[item.id] = { x: 0, y: -200, angle: 0, visible: false };
}

let engine: Matter.Engine | null = null;
let floorWall: Matter.Body | null = null;
let rightWall: Matter.Body | null = null;
let ceilingWall: Matter.Body | null = null;
let rafId = 0;
let lastTime = 0;
let observer: IntersectionObserver | null = null;
let started = false;

const bodyMap = new Map<string, Matter.Body>();
const sizeMap = new Map<string, { w: number; h: number }>();

let grabbedId: string | null = null;
let grabbedBody: Matter.Body | null = null;
let grabStartX = 0;
let grabStartY = 0;
let prevPointerX = 0;
let prevPointerY = 0;
let throwVx = 0;
let throwVy = 0;
let hasDragged = false;

const clamp = (val: number, min: number, max: number) => Math.min(Math.max(val, min), max);

const getArenaPoint = (event: PointerEvent) => {
  const rect = arenaRef.value?.getBoundingClientRect();
  if (!rect) return { x: 0, y: 0 };
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
};

const startPhysics = () => {
  if (started || !arenaRef.value) return;
  started = true;

  const arenaWidth = arenaRef.value.clientWidth;
  const arenaHeight = arenaRef.value.clientHeight;
  const wallThickness = 120;

  engine = Matter.Engine.create({
    gravity: { x: 0, y: 1.15, scale: 0.001 },
  });

  floorWall = Matter.Bodies.rectangle(
    arenaWidth / 2,
    arenaHeight + wallThickness / 2,
    arenaWidth + wallThickness * 2,
    wallThickness,
    { isStatic: true, restitution: 0.4, friction: 0.6 },
  );

  const leftWall = Matter.Bodies.rectangle(
    -wallThickness / 2,
    arenaHeight / 2,
    wallThickness,
    arenaHeight * 4,
    { isStatic: true, restitution: 0.5 },
  );

  rightWall = Matter.Bodies.rectangle(
    arenaWidth + wallThickness / 2,
    arenaHeight / 2,
    wallThickness,
    arenaHeight * 4,
    { isStatic: true, restitution: 0.5 },
  );

  Matter.Composite.add(engine.world, [floorWall, leftWall, rightWall]);

  const cols = arenaWidth >= 768 ? 4 : 2;
  props.items.forEach((item, index) => {
    const el = pillEls.get(item.id);
    const w = el?.offsetWidth || 180;
    const h = el?.offsetHeight || 48;
    sizeMap.set(item.id, { w, h });

    const col = index % cols;
    const row = Math.floor(index / cols);
    const slotWidth = (arenaWidth - 40) / cols;
    const jitterX = (Math.random() - 0.5) * 40;
    const x = clamp(20 + slotWidth * (col + 0.5) + jitterX, w / 2 + 8, arenaWidth - w / 2 - 8);
    const y = -60 - row * 95 - Math.random() * 40;
    const angle = (Math.random() - 0.5) * 0.35;

    const body = Matter.Bodies.rectangle(x, y, w, h, {
      chamfer: { radius: h / 2 },
      restitution: 0.45,
      friction: 0.35,
      frictionAir: 0.014,
      density: 0.002,
      angle,
    });

    bodyMap.set(item.id, body);
    Matter.Composite.add(engine!.world, body);
    positions[item.id] = { x: x - w / 2, y: y - h / 2, angle, visible: true };
  });

  setTimeout(() => {
    if (!engine || !arenaRef.value) return;
    const w = arenaRef.value.clientWidth;
    ceilingWall = Matter.Bodies.rectangle(w / 2, -wallThickness / 2, w + wallThickness * 2, wallThickness, {
      isStatic: true,
      restitution: 0.4,
    });
    Matter.Composite.add(engine.world, ceilingWall);
  }, 1600);

  lastTime = performance.now();

  const tick = (now: number) => {
    if (!engine) return;
    const delta = Math.min(now - lastTime, 16.667);
    lastTime = now;

    if (grabbedBody && grabbedId) {
      Matter.Body.setAngularVelocity(grabbedBody, 0);
    }

    Matter.Engine.update(engine, delta);

    for (const item of props.items) {
      const body = bodyMap.get(item.id);
      const size = sizeMap.get(item.id);
      if (!body || !size) continue;

      positions[item.id].x = body.position.x - size.w / 2;
      positions[item.id].y = body.position.y - size.h / 2;
      positions[item.id].angle = body.angle;
    }

    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);
};

const onPillPointerDown = (item: TestimonialPillItem, event: PointerEvent) => {
  const body = bodyMap.get(item.id);
  if (!body) return;

  const pt = getArenaPoint(event);
  grabbedId = item.id;
  grabbedBody = body;
  grabStartX = pt.x;
  grabStartY = pt.y;
  prevPointerX = pt.x;
  prevPointerY = pt.y;
  throwVx = 0;
  throwVy = 0;
  hasDragged = false;

  Matter.Body.setVelocity(body, { x: 0, y: 0 });
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
};

const onPillPointerMove = (event: PointerEvent) => {
  if (!grabbedBody || !grabbedId || !arenaRef.value) return;

  const pt = getArenaPoint(event);
  if (Math.hypot(pt.x - grabStartX, pt.y - grabStartY) > 6) {
    hasDragged = true;
  }

  const size = sizeMap.get(grabbedId) ?? { w: 160, h: 48 };
  const arenaW = arenaRef.value.clientWidth;
  const arenaH = arenaRef.value.clientHeight;

  const targetX = clamp(pt.x, size.w / 2 + 4, arenaW - size.w / 2 - 4);
  const targetY = clamp(pt.y, size.h / 2 + 4, arenaH - size.h / 2 - 4);

  throwVx = (pt.x - prevPointerX) * 0.75;
  throwVy = (pt.y - prevPointerY) * 0.75;
  prevPointerX = pt.x;
  prevPointerY = pt.y;

  Matter.Body.setPosition(grabbedBody, { x: targetX, y: targetY });
  Matter.Body.setVelocity(grabbedBody, { x: 0, y: 0 });
};

const onPillPointerUp = (item: TestimonialPillItem) => {
  if (!grabbedBody || grabbedId !== item.id) return;

  if (hasDragged) {
    Matter.Body.setVelocity(grabbedBody, {
      x: clamp(throwVx, -24, 24),
      y: clamp(throwVy, -24, 24),
    });
  } else {
    emit('select', item);
  }

  grabbedId = null;
  grabbedBody = null;
  hasDragged = false;
};

const handleResize = () => {
  if (!arenaRef.value || !floorWall || !rightWall) return;
  const w = arenaRef.value.clientWidth;
  const h = arenaRef.value.clientHeight;
  const wallThickness = 120;
  Matter.Body.setPosition(floorWall, { x: w / 2, y: h + wallThickness / 2 });
  Matter.Body.setPosition(rightWall, { x: w + wallThickness / 2, y: h / 2 });
  if (ceilingWall) {
    Matter.Body.setPosition(ceilingWall, { x: w / 2, y: -wallThickness / 2 });
  }
};

onMounted(() => {
  if (arenaRef.value) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startPhysics();
          observer?.disconnect();
          observer = null;
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(arenaRef.value);
  }
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId);
  observer?.disconnect();
  window.removeEventListener('resize', handleResize);
  if (engine) {
    Matter.Engine.clear(engine);
    engine = null;
  }
});
</script>

<template>
  <div
    ref="arenaRef"
    class="relative mx-auto mt-10 h-96 w-full max-w-6xl overflow-hidden touch-pan-y select-none sm:h-112"
  >
    <button
      v-for="item in items"
      :key="item.id"
      :ref="(el) => setPillRef(item.id, el)"
      type="button"
      :style="{
        transform: `translate3d(${positions[item.id]?.x ?? 0}px, ${positions[item.id]?.y ?? -200}px, 0) rotate(${positions[item.id]?.angle ?? 0}rad)`,
      }"
      :class="[
        'absolute top-0 left-0 cursor-grab touch-none rounded-full border border-navy-internity px-5 py-2.5 text-sm font-bold whitespace-nowrap shadow-brutal-navy-sm transition-opacity duration-300 active:cursor-grabbing sm:px-6 sm:py-3 sm:text-lg',
        item.pillClass,
        positions[item.id]?.visible ? 'opacity-100' : 'opacity-0',
      ]"
      @pointerdown="onPillPointerDown(item, $event)"
      @pointermove="onPillPointerMove"
      @pointerup="onPillPointerUp(item)"
      @pointercancel="onPillPointerUp(item)"
    >
      {{ item.name }}
    </button>
  </div>
</template>
