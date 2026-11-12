import type { ImportRowData } from '@/types/School/Imports/importBatch';

const text = (value: string | number | null | undefined) => (value === null || value === undefined ? '' : String(value).trim());

/** Batch yang diimpor sebelum backend menyimpan isi baris tidak punya `data`, jadi hasilnya kosong. */
export const summarizeImportRow = (data?: ImportRowData) => {
  if (!data) return { name: '', identity: '' };
  return {
    name: text(data.full_name) || text(data.name),
    identity: text(data.email) || text(data.nisn) || text(data.employee_number),
  };
};
