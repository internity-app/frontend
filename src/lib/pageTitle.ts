import type { RouteLocationNormalizedLoaded } from 'vue-router';
import { MENU_CONFIG } from '@/constants/menuConfig';
import { i18n } from '@/lib/plugins/i18n';

export const APP_TITLE = 'Internity';

export const formatPageTitle = (pageTitle?: string | null): string => {
  const trimmed = pageTitle?.trim();
  return trimmed ? `${trimmed} | ${APP_TITLE}` : APP_TITLE;
};

const resolveMenuFallbackTitle = (path: string): string => {
  if (!path || path === '/dashboard') {
    return i18n.global.t('menu.dashboard');
  }

  for (const menu of MENU_CONFIG) {
    if (menu.href && menu.href !== '/dashboard' && path.startsWith(menu.href)) {
      return i18n.global.t(menu.name);
    }

    if (menu.subItems) {
      const sortedSubs = [...menu.subItems].sort((a, b) => (b.href?.length ?? 0) - (a.href?.length ?? 0));
      for (const sub of sortedSubs) {
        if (sub.href && path.startsWith(sub.href)) {
          const baseTitle = i18n.global.t(sub.name);
          if (path.endsWith('/create')) return `${i18n.global.t('menu.breadcrumb.create')} ${baseTitle}`;
          if (path.endsWith('/edit')) return `${i18n.global.t('menu.breadcrumb.edit')} ${baseTitle}`;
          if (/\/\d+$/.test(path)) return `${i18n.global.t('menu.breadcrumb.detail')} ${baseTitle}`;
          return baseTitle;
        }
      }
    }
  }

  return '';
};

export const resolveRouteTitle = (route: RouteLocationNormalizedLoaded): string => {
  const metaTitleKey = route.meta.titleKey;
  if (typeof metaTitleKey === 'string' && i18n.global.te(metaTitleKey)) {
    return i18n.global.t(metaTitleKey);
  }

  if (route.name) {
    const normalizedKey = String(route.name).replace(/[.-]/g, '_');
    const routeTitleKey = `pageTitles.routes.${normalizedKey}`;
    if (i18n.global.te(routeTitleKey)) {
      return i18n.global.t(routeTitleKey);
    }
  }

  if (route.path.startsWith('/dashboard')) {
    return resolveMenuFallbackTitle(route.path);
  }

  return '';
};
