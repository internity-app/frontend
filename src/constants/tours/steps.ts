import type { TourStepDefinition } from '@/types/Tour/tour';

const shared = (id: string, extra: Partial<TourStepDefinition> = {}): TourStepDefinition => ({
  id,
  titleKey: `tour.steps.${id}.title`,
  descriptionKey: `tour.steps.${id}.description`,
  ...extra,
});

export const roleStep = (roleKey: string): TourStepDefinition => ({
  id: 'welcome',
  titleKey: `tour.roles.${roleKey}.welcome.title`,
  descriptionKey: `tour.roles.${roleKey}.welcome.description`,
});

export const SHARED_STEPS = {
  sidebar: shared('sidebar', { targets: ['sidebar'], side: 'right', align: 'start', sidebar: true, withMenuLinks: true }),

  chat: shared('chat', { targets: ['topbar-chat'], side: 'bottom', align: 'end' }),
  announcements: shared('announcements', { targets: ['topbar-announcements'], side: 'bottom', align: 'end' }),
  notifications: shared('notifications', { targets: ['topbar-notifications'], side: 'bottom', align: 'end' }),
  language: shared('language', { targets: ['topbar-language'], side: 'bottom', align: 'end' }),
  profile: shared('profile', { targets: ['topbar-profile'], side: 'bottom', align: 'end' }),
  guide: shared('guide', { targets: ['topbar-guide'], side: 'bottom', align: 'end' }),

  signatureIntro: shared('signatureIntro', {
    requires: 'signatureMissing',
    nextLabelKey: 'tour.steps.signatureIntro.next',
    navigateTo: { name: 'settings', query: { tab: 'signature' } },
  }),
  signatureForm: shared('signatureForm', {
    requires: 'signatureMissing',
    targets: ['settings-signature'],
    side: 'top',
    align: 'center',
    lazy: true,
  }),
} satisfies Record<string, TourStepDefinition>;
