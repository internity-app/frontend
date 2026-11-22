import axios from "axios"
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

export const numericInput = (schema: ZodNumber) => preprocess(toNumber, schema) as ZodType<number, ZodTypeDef, number>

export const optionalNumericInput = (schema: ZodNumber) =>
  preprocess(toNumber, schema.optional()) as ZodType<number | undefined, ZodTypeDef, number | undefined>

export const nullableNumericInput = (schema: ZodNumber) =>
  preprocess((value) => toNumber(value) ?? null, schema.nullable()) as ZodType<number | null, ZodTypeDef, number | null>

export const isTransientRequestError = (error: unknown): boolean =>
  axios.isAxiosError(error) && (!error.response || error.response.status === 429)
