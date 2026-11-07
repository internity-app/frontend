import type { ClassValue } from "clsx"
import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { preprocess } from "zod"
import type { ZodNumber, ZodType, ZodTypeDef } from "zod"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const toStr = (value: number | null | undefined) => (value ? String(value) : undefined)

const toNumber = (value: unknown): number | undefined => (value === '' || value === null || value === undefined ? undefined : Number(value))

/**
 * Isian angka dari Input bisa datang sebagai teks atau angka. Skema ini mengubahnya ke angka lebih dulu (kosong menjadi
 * undefined, jadi dilaporkan sebagai wajib diisi), sementara tipe nilai form tetap `number`.
 */
export const numericInput = (schema: ZodNumber) => preprocess(toNumber, schema) as ZodType<number, ZodTypeDef, number>

export const optionalNumericInput = (schema: ZodNumber) =>
  preprocess(toNumber, schema.optional()) as ZodType<number | undefined, ZodTypeDef, number | undefined>

export const nullableNumericInput = (schema: ZodNumber) =>
  preprocess((value) => toNumber(value) ?? null, schema.nullable()) as ZodType<number | null, ZodTypeDef, number | null>
