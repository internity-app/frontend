import { computed, nextTick, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useQueryClient } from '@tanstack/vue-query';
import { useAuthStore } from '@/stores/auth';
import { useLayoutStore } from '@/stores/layout';
import { masterSignatureQuery } from '@/hooks/Authentication/settings.queries';
import { MENU_CONFIG } from '@/constants/menuConfig';
import { findLayoutTour, findPageTour, resolveTourRole } from '@/constants/tours';
import { areToursDisabled, disableTours, isTourSeen, markTourSeen } from './tourStorage';
import type { DriveStep, Driver } from 'driver.js';
import type { TourDefinition, TourStepDefinition } from '@/types/Tour/tour';

const running = ref(false);


const isMobile = () => window.matchMedia('(max-width: 767px)').matches;

const STAGE_PADDING = 6;
const STAGE_RADIUS = 12;
/** Mengikuti sudut sidebar melayang di desktop (rounded-3xl); di HP sidebar berupa drawer tanpa sudut. */
const SIDEBAR_STAGE_RADIUS = 24;
/**
 * Tunggu drawer sidebar HP selesai bergeser (300 ms) dan transisi langkah driver.js selesai (400 ms).
 * Refresh lebih awal masih memakai elemen langkah sebelumnya, sehingga kartu tergambar di tengah layar.
 */
const DRAWER_SETTLE_MS = 450;
const isVisible = (element: Element) => element.getClientRects().length > 0;

const findTarget = (targets: string[]): Element | undefined => {
  for (const target of targets) {
    const element = document.querySelector(`[data-tour="${target}"]`);
    if (element && isVisible(element)) return element;
  }
  return undefined;
};

const waitForTarget = (targets: string[], timeout = 3000) =>
  new Promise<void>((resolve) => {
    const startedAt = Date.now();
    const check = () => {
      if (findTarget(targets) || Date.now() - startedAt >= timeout) {
        resolve();
        return;
      }
      window.setTimeout(check, 100);
    };
    check();
  });

const createAction = (label: string, onClick: () => void) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tour-action';
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
};

export const useGuidedTour = () => {
  const route = useRoute();
  const router = useRouter();
  const { t, te } = useI18n();
  const authStore = useAuthStore();
  const layoutStore = useLayoutStore();
  const queryClient = useQueryClient();

  const isSignatureMissing = async () => {
    try {
      return !(await queryClient.fetchQuery(masterSignatureQuery));
    } catch {
      return false;
    }
  };

  const roleKey = computed(() =>
    resolveTourRole((authStore.user?.roles ?? []).map((role) => (typeof role === 'string' ? role : role.name)))
  );
  const layoutTour = computed(() => (roleKey.value ? findLayoutTour(roleKey.value) : undefined));
  const pageTour = computed(() =>
    roleKey.value && typeof route.name === 'string' ? findPageTour(roleKey.value, route.name) : undefined
  );

  const roleType = computed(() => (['school', 'company', 'student', 'guardian'] as const).find((type) => authStore.hasRoleType(type)));

  const findMenuGroup = (name: string) => MENU_CONFIG.find((group) => group.subItems?.some((sub) => sub.name === name))?.name;

  /** Langkah dibuat dari tautan menu yang benar-benar dirender sidebar, jadi otomatis mengikuti izin pengguna. */
  const menuLinkSteps = (): TourStepDefinition[] =>
    [...document.querySelectorAll<HTMLElement>('[data-tour^="menu-menu."]')].flatMap((element) => {
      const target = element.dataset.tour as string;
      const name = target.slice('menu-'.length);
      if (name === 'menu.dashboard' || name.startsWith('menu.groups.')) return [];

      const id = name.split('.').pop() as string;
      const descriptionKey = [`tour.menu.${id}.${roleType.value}`, `tour.menu.${id}.all`];
      if (!descriptionKey.some((key) => te(key))) return [];

      return [{ id: `menu-${id}`, titleKey: name, descriptionKey, targets: [target], side: 'right', align: 'center', sidebar: true, lazy: true, menuGroup: findMenuGroup(name) }];
    });

  const isBlocked = () =>
    authStore.pendingLegalDocuments.length > 0 ||
    !!authStore.user?.must_change_password ||
    (route.path.startsWith('/dashboard/company') && authStore.isCompanyUser && !authStore.companyId);

  const startTour = async (tour: TourDefinition) => {
    const userId = authStore.user?.id;
    if (!userId || running.value) return;

    running.value = true;
    layoutStore.isTourRunning = true;
    try {
      const signatureMissing = tour.steps.some((step) => step.requires === 'signatureMissing') && (await isSignatureMissing());
      const activeSteps = tour.steps
        .flatMap((step) => (step.withMenuLinks ? [step, ...menuLinkSteps()] : [step]))
        .filter((step) => step.requires !== 'signatureMissing' || signatureMissing);

      let driverObj: Driver | null = null;
      let openedGroup: string | null = null;
      const shownSteps: TourStepDefinition[] = [];

      /** Grup menu dibuka sebelum pindah ke langkahnya, supaya sorotan dan kartu langsung menghadap posisi akhir tautan. */
      const prepare = async (step: TourStepDefinition | undefined) => {
        if (!step?.menuGroup || step.menuGroup === openedGroup) return;
        openedGroup = step.menuGroup;
        layoutStore.showMenuGroup(step.menuGroup);
        await nextTick();
        await new Promise<void>((resolve) => window.setTimeout(resolve, 80));
      };

      const go = async (index: number, direction: 1 | -1) => {
        const target = shownSteps[index + direction];
        const { navigateTo } = shownSteps[index];
        if (direction === 1 && navigateTo) {
          await router.push(navigateTo);
          if (target?.targets) await waitForTarget(target.targets);
        }
        await prepare(target);
        if (direction === 1) driverObj?.moveNext();
        else driverObj?.movePrevious();
      };

      const resolveElement = (step: TourStepDefinition): DriveStep['element'] | null => {
        if (!step.targets) return undefined;
        if (step.lazy) return `[data-tour="${step.targets[0]}"]`;
        return findTarget(step.targets) ?? null;
      };

      const resolveDescription = (key: string | string[]) => t(Array.isArray(key) ? (key.find((item) => te(item)) ?? key[0]) : key);

      /**
       * Sorotan seluruh sidebar dibuat rapat dan mengikuti sudutnya; dengan jarak dan sudut bawaan,
       * latar halaman yang terang terlihat seperti bingkai putih di sekeliling sidebar.
       */
      const applyStage = (step: TourStepDefinition) => {
        if (!driverObj) return;
        const wholeSidebar = step.targets?.includes('sidebar') ?? false;
        const stagePadding = wholeSidebar ? 0 : STAGE_PADDING;
        const stageRadius = wholeSidebar ? (isMobile() ? 0 : SIDEBAR_STAGE_RADIUS) : STAGE_RADIUS;
        const config = driverObj.getConfig();
        if (config.stagePadding === stagePadding && config.stageRadius === stageRadius) return;
        driverObj.setConfig({ ...config, stagePadding, stageRadius });
      };

      /** Di HP sisi kanan sidebar hanya tersisa sedikit ruang, jadi kartu di kanan akan menutupi menu. */
      const resolveSide = (step: TourStepDefinition) => (step.sidebar && isMobile() ? 'bottom' : step.side);
      const resolveAlign = (step: TourStepDefinition) => (step.sidebar && isMobile() ? 'center' : step.align);

      const steps = activeSteps.flatMap<DriveStep>((step) => {
        const element = resolveElement(step);
        if (element === null) return [];

        const index = shownSteps.push(step) - 1;

        return [{
          element,
          popover: {
            title: t(step.titleKey),
            description: resolveDescription(step.descriptionKey),
            side: resolveSide(step),
            align: resolveAlign(step),
            ...(step.nextLabelKey ? { nextBtnText: t(step.nextLabelKey) } : {}),
            onNextClick: () => void go(index, 1),
            onPrevClick: () => void go(index, -1),
          },
          onHighlightStarted: () => {
            applyStage(step);
            if (!isMobile()) return;
            if (step.sidebar) {
              layoutStore.openSidebar();
              window.setTimeout(() => driverObj?.refresh(), DRAWER_SETTLE_MS);
            } else {
              layoutStore.closeSidebar();
            }
          },
        }];
      });

      if (steps.length < 2) {
        running.value = false;
        layoutStore.isTourRunning = false;
        return;
      }

      const [{ driver }] = await Promise.all([import('driver.js'), import('driver.js/dist/driver.css')]);
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      driverObj = driver({
        steps,
        popoverClass: 'tour-popover',
        overlayClickBehavior: 'none',
        showProgress: true,
        progressText: t('tour.ui.progress', { current: '{{current}}', total: '{{total}}' }),
        nextBtnText: t('tour.ui.next'),
        prevBtnText: t('tour.ui.previous'),
        doneBtnText: t('tour.ui.done'),
        closeBtnLabel: t('tour.ui.close'),
        stagePadding: STAGE_PADDING,
        stageRadius: STAGE_RADIUS,
        popoverOffset: 20,
        animate: !reduceMotion,
        smoothScroll: !reduceMotion,
        onPopoverRender: (popover, { state, config }) => {
          const actions = document.createElement('div');
          actions.className = 'tour-actions';

          const isLastStep = state.activeIndex === (config.steps?.length ?? 0) - 1;
          if (!isLastStep) actions.append(createAction(t('tour.ui.skip'), () => driverObj?.destroy()));
          actions.append(createAction(t('tour.ui.disable'), () => {
            disableTours(userId);
            driverObj?.destroy();
          }));

          popover.wrapper.append(actions);
        },
        onDestroyed: (_element, _step, { reason }) => {
          if (reason !== 'replaced') markTourSeen(userId, tour);
          if (isMobile()) layoutStore.closeSidebar();
          running.value = false;
          layoutStore.isTourRunning = false;
        },
      });

      driverObj.drive();
    } catch {
      running.value = false;
      layoutStore.isTourRunning = false;
    }
  };

  const startLayoutTour = () => {
    if (layoutTour.value) void startTour(layoutTour.value);
  };

  const startPageTour = () => {
    if (pageTour.value) void startTour(pageTour.value);
  };

  const autoStart = () => {
    const user = authStore.user;
    if (!user || running.value || areToursDisabled(user.id) || isBlocked()) return;

    const layout = layoutTour.value;
    if (layout && route.name === 'dashboard' && !isTourSeen(user.id, layout)) {
      void startTour(layout);
      return;
    }

    const page = pageTour.value;
    if (page && layout && isTourSeen(user.id, layout) && !isTourSeen(user.id, page)) void startTour(page);
  };

  return {
    isRunning: running,
    hasLayoutTour: computed(() => !!layoutTour.value),
    hasPageTour: computed(() => !!pageTour.value),
    startLayoutTour,
    startPageTour,
    autoStart,
  };
};
