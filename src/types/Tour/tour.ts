export type TourRoleKey =
  | 'hubin'
  | 'kaprog'
  | 'homeroom'
  | 'schoolSupervisor'
  | 'schoolAdmin'
  | 'principal'
  | 'companyAdmin'
  | 'companyMentor'
  | 'guardian'
  | 'student';

export type TourRoleType = 'school' | 'company' | 'student' | 'guardian';

export type TourSide = 'top' | 'right' | 'bottom' | 'left';
export type TourAlign = 'start' | 'center' | 'end';

export type TourStepRequirement = 'signatureMissing';

export interface TourStepDefinition {
  id: string;
  titleKey: string;
  /** Daftar kunci dipakai berurutan: teks pertama yang ada dalam terjemahan yang dipilih. */
  descriptionKey: string | string[];
  /** Nilai atribut `data-tour`; langkah memakai elemen pertama yang terlihat, tanpa target berarti kartu di tengah layar. */
  targets?: string[];
  side?: TourSide;
  align?: TourAlign;
  sidebar?: boolean;
  /** Nama grup menu induk; grup dibuka dulu karena tautannya tersembunyi saat grup tertutup. */
  menuGroup?: string;
  /** Setelah langkah ini, tautan menu yang tampil di sidebar dijelaskan satu per satu. */
  withMenuLinks?: boolean;
  /** Elemen baru ada setelah pindah halaman, jadi dicari saat langkah ditampilkan, bukan saat panduan dimulai. */
  lazy?: boolean;
  navigateTo?: { name: string; query?: Record<string, string> };
  nextLabelKey?: string;
  requires?: TourStepRequirement;
}

export interface TourDefinition {
  id: string;
  version: number;
  scope: 'layout' | 'page';
  roles: TourRoleKey[];
  route?: string;
  steps: TourStepDefinition[];
}
