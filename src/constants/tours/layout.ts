import { SHARED_STEPS as S, roleStep } from './steps';
import type { TourDefinition, TourRoleKey } from '@/types/Tour/tour';

const TOPBAR_STEPS = [S.chat, S.announcements, S.notifications, S.language, S.profile, S.guide];

export const SIGNATURE_ROLES: TourRoleKey[] = ['hubin', 'kaprog', 'principal', 'schoolSupervisor', 'companyMentor'];

const ROLES: TourRoleKey[] = [
  'hubin',
  'kaprog',
  'homeroom',
  'schoolSupervisor',
  'schoolAdmin',
  'principal',
  'companyAdmin',
  'companyMentor',
  'guardian',
  'student',
];

export const LAYOUT_TOURS: TourDefinition[] = ROLES.map((role) => ({
  id: `layout-${role}`,
  version: 5,
  scope: 'layout',
  roles: [role],
  steps: [
    roleStep(role),
    S.sidebar,
    ...TOPBAR_STEPS,
    ...(SIGNATURE_ROLES.includes(role) ? [S.signatureIntro, S.signatureForm] : []),
  ],
}));
