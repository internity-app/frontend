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
  descriptionKey: string | string[];
  targets?: string[];
  side?: TourSide;
  align?: TourAlign;
  sidebar?: boolean;
  menuGroup?: string;
  withMenuLinks?: boolean;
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
