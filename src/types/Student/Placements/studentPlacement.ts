/**
 * Respons `GET v1/student/placements` memakai bentuk yang sama dengan penempatan sekolah
 * (`Placement` di `@/types/School/Placements/placement`); backend hanya membatasinya ke milik siswa atau anaknya.
 */
export interface StudentPlacementFilters {
  page?: number;
  per_page?: number;
  status?: string;
  internship_period_id?: number;
}
