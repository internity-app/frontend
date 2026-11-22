import {
  computed,
  reactive,
  shallowRef,
  toRaw,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';
import type { ZodError } from 'zod';
import { toast } from '@/lib/toast';

type Primitive = string | number | boolean | bigint | symbol | null | undefined;

type FormDraft<T> = T extends Primitive | File | Blob | Date
  ? T | null | undefined
  : T extends Array<infer U>
    ? Array<FormDraft<U>>
    : T extends object
      ? { [K in keyof T]?: FormDraft<T[K]> }
      : T;

interface ZodSafeSchema<TValues> {
  safeParse: (data: unknown) => { success: true; data: TValues } | { success: false; error: ZodError };
}

interface UseZodFormOptions<TValues extends object> {
  schema: MaybeRefOrGetter<ZodSafeSchema<TValues>>;
  initialValues?: NoInfer<FormDraft<TValues>>;
}

interface ZodFormMeta {
  valid: boolean;
  dirty: boolean;
}

interface ZodFormContext<TValues extends object> {
  values: TValues;
  meta: ComputedRef<ZodFormMeta>;
  isSubmitting: ShallowRef<boolean>;
  handleSubmit: (onValid: (values: TValues) => void | Promise<void>) => (event?: Event) => Promise<void>;
  resetForm: (next?: { values?: NoInfer<FormDraft<TValues>> }) => void;
  setValues: (partial: NoInfer<FormDraft<TValues>>) => void;
}

const cloneValue = <V>(value: V): V => {
  const raw = toRaw(value);
  if (raw === null || typeof raw !== 'object') return raw;
  if (raw instanceof Date) return new Date(raw.getTime()) as V;
  if (raw instanceof File || raw instanceof Blob) return raw;
  if (Array.isArray(raw)) return raw.map(cloneValue) as V;
  const copy: Record<string, unknown> = {};
  for (const key of Object.keys(raw)) {
    copy[key] = cloneValue((raw as Record<string, unknown>)[key]);
  }
  return copy as V;
};

const isSameValue = (a: unknown, b: unknown): boolean => {
  const rawA = toRaw(a);
  const rawB = toRaw(b);
  if (Object.is(rawA, rawB)) return true;
  if (rawA === null || rawB === null || typeof rawA !== 'object' || typeof rawB !== 'object') return false;
  if (rawA instanceof Date && rawB instanceof Date) return rawA.getTime() === rawB.getTime();
  if (rawA instanceof File || rawB instanceof File || rawA instanceof Blob || rawB instanceof Blob) return rawA === rawB;
  if (Array.isArray(rawA) !== Array.isArray(rawB)) return false;
  if (Array.isArray(rawA) && Array.isArray(rawB)) {
    return rawA.length === rawB.length && rawA.every((item, idx) => isSameValue(item, rawB[idx]));
  }
  const objA = rawA as Record<string, unknown>;
  const objB = rawB as Record<string, unknown>;
  const keys = new Set([...Object.keys(objA), ...Object.keys(objB)]);
  for (const key of keys) {
    if (!isSameValue(objA[key], objB[key])) return false;
  }
  return true;
};

export function useZodForm<TValues extends object>(
  options: UseZodFormOptions<TValues>,
): ZodFormContext<TValues> {
  const baseline = shallowRef<Record<string, unknown>>(cloneValue((options.initialValues ?? {}) as Record<string, unknown>));
  const values = reactive(cloneValue(baseline.value)) as TValues;
  const isSubmitting = shallowRef(false);

  const meta = computed<ZodFormMeta>(() => ({
    valid: toValue(options.schema).safeParse(values).success,
    dirty: !isSameValue(values, baseline.value),
  }));

  const setValues = (partial: NoInfer<FormDraft<TValues>>) => {
    const raw = partial as Record<string, unknown>;
    const mutable = values as Record<string, unknown>;
    for (const key of Object.keys(raw)) {
      mutable[key] = cloneValue(raw[key]);
    }
  };

  const resetForm = (next?: { values?: NoInfer<FormDraft<TValues>> }) => {
    const source = next?.values
      ? cloneValue(next.values as Record<string, unknown>)
      : cloneValue(baseline.value);
    if (next?.values) baseline.value = cloneValue(source);
    const mutable = values as Record<string, unknown>;
    for (const key of Object.keys(mutable)) {
      if (!(key in source)) delete mutable[key];
    }
    for (const key of Object.keys(source)) {
      mutable[key] = source[key];
    }
  };

  const handleSubmit = (onValid: (submitted: TValues) => void | Promise<void>) => async (event?: Event) => {
    event?.preventDefault?.();
    const result = toValue(options.schema).safeParse(values);
    if (!result.success) {
      const message = result.error.issues[0]?.message;
      if (message) toast.error(message);
      return;
    }
    isSubmitting.value = true;
    try {
      await onValid(cloneValue(result.data));
    } finally {
      isSubmitting.value = false;
    }
  };

  return {
    values,
    meta,
    isSubmitting,
    handleSubmit,
    resetForm,
    setValues,
  };
}
