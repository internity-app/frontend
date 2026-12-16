<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, shallowRef, type ObjectDirective } from 'vue';
import { useIntersectionObserver } from '@vueuse/core';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { ArrowRight, Building2, Check, GraduationCap, HelpCircle, MapPin, Menu, Minus, Plus, Quote, SlidersHorizontal, Smartphone, Sparkles, Square, Star, Users, X } from '@lucide/vue';
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/lib/toast';
import type { TestimonialPillItem } from './_components/TestimonialsPhysics.vue';

const TestimonialsPhysics = defineAsyncComponent(() => import('./_components/TestimonialsPhysics.vue'));
import internityLogoTransparent from '@/assets/InternityLogoTransparant.svg';
import mascotInternity from '@/assets/famale-internity-mascot.png';
import heroPhoneBg from '@/assets/hero-phone-bg.png';
import dashboardPreview from '@/assets/dashboard-preview.png';
import pairingBgVector from '@/assets/pairing-bg-vector.svg';
import ctaBgVector from '@/assets/cta-bg-vector.svg';
import ctaPhoneMockup from '@/assets/cta-phone-mockup.png';

const revealObserver = typeof IntersectionObserver !== 'undefined'
  ? new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    )
  : null;

const vReveal: ObjectDirective<HTMLElement> = {
  mounted(el) {
    el.classList.add('reveal-section');
    if (!revealObserver) {
      el.classList.add('is-visible');
      return;
    }
    revealObserver.observe(el);
  },
  unmounted(el) {
    revealObserver?.unobserve(el);
  },
};

onBeforeUnmount(() => {
  revealObserver?.disconnect();
});

const { t } = useI18n();
const authStore = useAuthStore();
const authTargetRoute = computed(() => ({ name: authStore.isAuthenticated ? 'dashboard' : 'login' }));
const isMobileMenuOpen = shallowRef(false);
const activeFeatureIndex = shallowRef(0);
const testimonialsSectionRef = ref<HTMLElement | null>(null);
const shouldMountTestimonials = shallowRef(false);

const { stop: stopTestimonialsObserver } = useIntersectionObserver(
  testimonialsSectionRef,
  ([entry]) => {
    if (entry?.isIntersecting) {
      shouldMountTestimonials.value = true;
      stopTestimonialsObserver();
    }
  },
  { rootMargin: '200px' },
);

const closeMobileMenu = () => {
  isMobileMenuOpen.value = false;
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isMobileMenuOpen.value) {
    closeMobileMenu();
  }
};

const handleDesktopMediaChange = (event: MediaQueryListEvent) => {
  if (event.matches && isMobileMenuOpen.value) {
    closeMobileMenu();
  }
};

let desktopMediaQuery: MediaQueryList | null = null;

const setActiveFeature = (index: number) => {
  activeFeatureIndex.value = index;
};

const createMarquee = (speed: number) => {
  const halfRef = ref<HTMLElement | null>(null);
  const offset = ref(0);
  const isDragging = ref(false);
  let dragStartX = 0;
  let dragStartOffset = 0;

  const wrapOffset = (value: number) => {
    const halfWidth = halfRef.value?.offsetWidth ?? 0;
    if (halfWidth <= 0) return 0;
    return ((value % halfWidth) - halfWidth) % halfWidth;
  };

  const step = () => {
    if (!isDragging.value && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      offset.value = wrapOffset(offset.value - speed);
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    isDragging.value = true;
    dragStartX = event.clientX;
    dragStartOffset = offset.value;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!isDragging.value) return;
    offset.value = wrapOffset(dragStartOffset + (event.clientX - dragStartX));
  };

  const onPointerUp = () => {
    isDragging.value = false;
  };

  return { halfRef, offset, step, onPointerDown, onPointerMove, onPointerUp };
};

const featuresMarquee = createMarquee(0.75);
const faqMarquee = createMarquee(0.75);
let marqueeRafId = 0;

const runMarquees = () => {
  featuresMarquee.step();
  faqMarquee.step();
  marqueeRafId = requestAnimationFrame(runMarquees);
};

onMounted(() => {
  marqueeRafId = requestAnimationFrame(runMarquees);
  window.addEventListener('keydown', handleKeydown);
  desktopMediaQuery = window.matchMedia('(min-width: 768px)');
  desktopMediaQuery.addEventListener('change', handleDesktopMediaChange);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(marqueeRafId);
  window.removeEventListener('keydown', handleKeydown);
  desktopMediaQuery?.removeEventListener('change', handleDesktopMediaChange);
});

const NAV_LINKS = [
  { key: 'about', href: '#tentang' },
  { key: 'features', href: '#fitur' },
  { key: 'howItWorks', href: '#cara-kerja' },
  { key: 'testimonials', href: '#kata-mereka' },
  { key: 'faq', href: '#faq' },
] as const;

const STATS = [
  { key: 'hours', value: '12M+' },
  { key: 'autoValidation', value: '98%' },
  { key: 'partners', value: '1.500+' },
  { key: 'schools', value: '40+' },
] as const;

const FEATURE_CARDS = [
  { number: '01', titleKey: 'oneTitle', descKey: 'oneDesc' },
  { number: '02', titleKey: 'twoTitle', descKey: 'twoDesc' },
  { number: '03', titleKey: 'threeTitle', descKey: 'threeDesc' },
] as const;

const HOW_IT_WORKS_STEPS = [
  { number: '01', titleKey: 'step1Title', descKey: 'step1Desc' },
  { number: '02', titleKey: 'step2Title', descKey: 'step2Desc' },
  { number: '03', titleKey: 'step3Title', descKey: 'step3Desc' },
] as const;

const PAIRING_CODE_CHARS = ['A', '7', 'K', '2', 'P', '9'] as const;

const TESTIMONIALS: readonly TestimonialPillItem[] = [
  { id: 'hendra', name: 'Hendra Wijaya, S.Kom.', roleKey: 'hendraRole', quoteKey: 'hendraQuote', pillClass: 'bg-teal-internity text-white' },
  { id: 'nabila', name: 'Nabila Putri Maharani', roleKey: 'nabilaRole', quoteKey: 'nabilaQuote', pillClass: 'bg-teal-dark-internity text-white' },
  { id: 'andi', name: 'Andi Firmansyah', roleKey: 'andiRole', quoteKey: 'andiQuote', pillClass: 'bg-navy-internity text-white' },
  { id: 'fajar', name: 'Fajar Nugroho, S.Kom.', roleKey: 'fajarRole', quoteKey: 'fajarQuote', pillClass: 'bg-teal-soft-internity text-navy-internity' },
  { id: 'ratna', name: 'Ratna Sari Dewi, M.Pd.', roleKey: 'ratnaRole', quoteKey: 'ratnaQuote', pillClass: 'bg-amber-500 text-navy-internity' },
  { id: 'bima', name: 'Bima Arya Pratama', roleKey: 'bimaRole', quoteKey: 'bimaQuote', pillClass: 'bg-blue-900 text-white' },
  { id: 'reza', name: 'Reza Kurniawan', roleKey: 'rezaRole', quoteKey: 'rezaQuote', pillClass: 'bg-blue-700 text-white' },
  { id: 'dimas', name: 'Dimas Pratama Putra', roleKey: 'dimasRole', quoteKey: 'dimasQuote', pillClass: 'bg-navy-internity text-white' },
  { id: 'bagas', name: 'Bagas Setiawan', roleKey: 'bagasRole', quoteKey: 'bagasQuote', pillClass: 'bg-blue-900 text-white' },
  { id: 'amanda', name: 'Amanda Kusuma', roleKey: 'amandaRole', quoteKey: 'amandaQuote', pillClass: 'bg-blue-600 text-white' },
  { id: 'rizky', name: 'Rizky Saputra, S.T.', roleKey: 'rizkyRole', quoteKey: 'rizkyQuote', pillClass: 'bg-teal-dark-active-internity text-white' },
  { id: 'siti', name: 'Siti Nurhaliza', roleKey: 'sitiRole', quoteKey: 'sitiQuote', pillClass: 'bg-amber-500 text-navy-internity' },
];

const FAQ_ITEMS = [
  { qKey: 'q1', aKey: 'a1' },
  { qKey: 'q2', aKey: 'a2' },
  { qKey: 'q3', aKey: 'a3' },
  { qKey: 'q4', aKey: 'a4' },
] as const;

const selectedTestimonial = ref<TestimonialPillItem | null>(null);
const isTestimonialDialogOpen = ref(false);
const openFaqIndex = ref<number | null>(0);

const openTestimonialDialog = (item: TestimonialPillItem) => {
  selectedTestimonial.value = item;
  isTestimonialDialogOpen.value = true;
};

const toggleFaq = (index: number) => {
  openFaqIndex.value = openFaqIndex.value === index ? null : index;
};

const handleDownloadGuide = () => {
  toast.info(t('landing.howItWorks.guideUnavailable'));
};

const scrollToSection = (href: string) => {
  isMobileMenuOpen.value = false;
  const target = document.querySelector(href);
  if (target instanceof HTMLElement) {
    const top = target.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top, behavior: 'smooth' });
  }
};
</script>

<template>
  <div class="min-h-screen bg-white text-navy-internity">
    <Transition name="mobile-backdrop">
      <div
        v-if="isMobileMenuOpen"
        aria-hidden="true"
        class="fixed inset-0 z-30 bg-navy-internity/40 backdrop-blur-xs md:hidden"
        @click="closeMobileMenu"
      />
    </Transition>

    <div class="fixed inset-x-0 top-3 z-40 mx-auto max-w-7xl px-4 sm:top-4 sm:px-6 lg:px-8">
      <header class="relative">
        <div class="flex items-center justify-between gap-3 rounded-full border border-navy-internity bg-white px-4 py-2 text-navy-internity shadow-brutal-teal-sm sm:gap-4 sm:px-6 sm:py-2.5 sm:shadow-brutal-teal">
          <RouterLink :to="{ name: 'landing' }" class="flex shrink-0 items-center gap-2 sm:gap-2.5" @click="closeMobileMenu">
            <img :src="internityLogoTransparent" :alt="t('landing.logoAlt')" class="size-6 object-contain sm:size-7" />
            <span class="text-lg font-extrabold tracking-tight text-navy-internity sm:text-xl">{{ t('landing.brand') }}</span>
          </RouterLink>

          <nav :aria-label="t('landing.nav.primaryNav')" class="hidden items-center gap-6 md:flex lg:gap-7">
            <a
              v-for="link in NAV_LINKS"
              :key="link.key"
              :href="link.href"
              class="cursor-pointer text-sm font-semibold text-navy-internity/75 transition-colors hover:text-teal-internity focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-internity lg:text-base"
              @click.prevent="scrollToSection(link.href)"
            >
              {{ t(`landing.nav.${link.key}`) }}
            </a>
          </nav>

          <div class="hidden items-center gap-3 md:flex">
            <LocaleSwitcher />
            <RouterLink
              :to="authTargetRoute"
              class="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-navy-internity px-5 text-sm font-semibold text-white shadow-brutal-teal-sm transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-teal-deep-internity active:translate-x-1 active:translate-y-1 active:shadow-none lg:text-base"
            >
              {{ authStore.isAuthenticated ? t('landing.nav.dashboard') : t('landing.nav.login') }}
            </RouterLink>
          </div>

          <div class="flex items-center gap-2 md:hidden">
            <LocaleSwitcher />
            <button
              type="button"
              class="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-navy-internity transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-internity"
              aria-controls="landing-mobile-nav"
              :aria-expanded="isMobileMenuOpen"
              :aria-label="isMobileMenuOpen ? t('landing.nav.closeMenu') : t('landing.nav.openMenu')"
              @click="isMobileMenuOpen = !isMobileMenuOpen"
            >
              <X v-if="isMobileMenuOpen" aria-hidden="true" class="size-4" />
              <Menu v-else aria-hidden="true" class="size-4" />
            </button>
          </div>
        </div>

        <Transition name="mobile-menu">
          <nav
            v-if="isMobileMenuOpen"
            id="landing-mobile-nav"
            :aria-label="t('landing.nav.primaryNav')"
            class="mobile-nav-panel mt-2.5 overflow-y-auto rounded-2xl border border-navy-internity bg-white p-3 text-navy-internity shadow-brutal-teal-sm md:hidden"
          >
            <div class="flex flex-col gap-1">
              <a
                v-for="link in NAV_LINKS"
                :key="link.key"
                :href="link.href"
                class="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-navy-internity/80 transition-colors hover:bg-teal-soft-internity/25 hover:text-teal-internity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-internity"
                @click.prevent="scrollToSection(link.href)"
              >
                <span>{{ t(`landing.nav.${link.key}`) }}</span>
                <ArrowRight aria-hidden="true" class="size-4 text-slate-400" />
              </a>
            </div>
            <div class="mt-2.5 border-t border-slate-100 pt-3">
              <RouterLink
                :to="authTargetRoute"
                class="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-navy-internity px-5 text-base font-semibold text-white shadow-brutal-teal-sm transition-all duration-200 hover:bg-teal-deep-internity active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                @click="closeMobileMenu"
              >
                {{ authStore.isAuthenticated ? t('landing.nav.dashboard') : t('landing.nav.login') }}
              </RouterLink>
            </div>
          </nav>
        </Transition>
      </header>
    </div>

    <section class="relative overflow-hidden rounded-b-3xl bg-navy-internity pt-24 pb-20 text-white sm:pt-28 sm:pb-24 md:rounded-b-4xl md:pt-32 md:pb-28">
      <div class="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-teal-internity/25 blur-3xl"></div>
      <div class="pointer-events-none absolute right-0 bottom-0 size-96 rounded-full bg-teal-deep-internity/35 blur-3xl"></div>

      <div class="relative z-10 mx-auto mt-4 max-w-7xl px-4 sm:mt-6 sm:px-6 md:mt-8 lg:px-8">
        <div class="grid grid-cols-1 items-center gap-10 sm:gap-12 lg:grid-cols-12">
          <div class="space-y-5 lg:col-span-6">
            <h1 class="text-hero-mobile font-extrabold leading-tight tracking-tight text-white sm:text-7xl lg:text-hero">
              <span class="block">{{ t('landing.hero.titleLine1') }}</span>
              <span class="block text-teal-internity">{{ t('landing.hero.titleLine2') }}</span>
            </h1>

            <p class="max-w-lg text-base leading-relaxed text-slate-300 sm:text-xl">
              {{ t('landing.hero.description') }}
            </p>

            <div class="flex flex-wrap items-center gap-4 pt-1">
              <RouterLink
                :to="authTargetRoute"
                class="group inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-teal-internity px-6 text-sm font-semibold uppercase tracking-wider text-white shadow-brutal-white transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-teal-hover-internity active:translate-x-1 active:translate-y-1 active:shadow-none sm:text-lg"
              >
                {{ authStore.isAuthenticated ? t('landing.hero.ctaDashboard') : t('landing.hero.ctaPrimary') }}
                <ArrowRight class="size-4 transition-transform duration-200 group-hover:translate-x-1" />
              </RouterLink>
              <a
                href="#fitur"
                class="inline-flex h-11 cursor-pointer items-center justify-center rounded-full border border-transparent bg-white px-6 text-sm font-semibold text-navy-internity transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-teal-internity hover:shadow-brutal-teal-sm active:translate-x-0.5 active:translate-y-0.5 active:shadow-none sm:text-lg"
                @click.prevent="scrollToSection('#fitur')"
              >
                {{ t('landing.hero.ctaSecondary') }}
              </a>
            </div>

            <div class="flex items-center gap-3 pt-1">
              <div class="flex -space-x-2">
                <span class="inline-flex size-9 items-center justify-center rounded-full border-2 border-navy-internity bg-teal-internity text-white">
                  <GraduationCap class="size-4" />
                </span>
                <span class="inline-flex size-9 items-center justify-center rounded-full border-2 border-navy-internity bg-teal-deep-internity text-white">
                  <Building2 class="size-4" />
                </span>
                <span class="inline-flex size-9 items-center justify-center rounded-full border-2 border-navy-internity bg-white text-navy-internity">
                  <Users class="size-4" />
                </span>
              </div>
              <p class="text-sm font-semibold text-white sm:text-base">
                10K+ <span class="font-normal text-slate-300">{{ t('landing.hero.connected') }}</span>
              </p>
            </div>
          </div>

          <div class="relative mx-auto w-full max-w-sm sm:max-w-md lg:col-span-6 lg:max-w-lg">
            <div class="relative mx-auto w-full sm:ml-auto sm:mr-0 sm:w-80">
              <div class="relative rounded-3xl border border-slate-200 bg-white p-4 text-navy-internity shadow-brutal-teal-sm sm:-rotate-2 sm:p-5 sm:shadow-brutal-teal">
                <div class="relative aspect-4/3 overflow-hidden rounded-2xl sm:aspect-auto">
                  <img
                    :src="heroPhoneBg"
                    alt="Internity Mobile Preview"
                    fetchpriority="high"
                    decoding="async"
                    class="h-full w-full object-cover object-bottom sm:h-56"
                  />
                  <span class="absolute top-3 left-3 rounded-full bg-navy-internity px-3 py-1 text-xs font-medium text-white sm:top-3.5 sm:left-3.5">
                    {{ t('landing.phone.today') }}
                  </span>
                  <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-internity/90 via-navy-internity/45 to-transparent px-3.5 pt-8 pb-3 text-white sm:px-4 sm:pt-10 sm:pb-3.5">
                    <p class="text-2xl font-extrabold leading-none sm:text-3xl">07:45 AM</p>
                    <p class="mt-1 text-xs font-medium text-slate-100 sm:text-sm">{{ t('landing.phone.radius') }}</p>
                  </div>
                </div>

                <div class="mt-4 space-y-3 sm:mt-5 sm:space-y-3.5">
                  <div class="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4">
                    <span class="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:size-10">
                      <Smartphone class="size-4 sm:size-5" />
                    </span>
                    <div class="flex-1 space-y-2">
                      <div class="h-2.5 w-3/4 rounded-full bg-slate-200"></div>
                      <div class="h-2 w-1/2 rounded-full bg-slate-200/80"></div>
                    </div>
                  </div>

                  <div class="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4">
                    <span class="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500 sm:size-10">
                      <MapPin class="size-4 sm:size-5" />
                    </span>
                    <div class="flex-1 space-y-2">
                      <div class="h-2.5 w-4/5 rounded-full bg-slate-200"></div>
                      <div class="h-2 w-2/5 rounded-full bg-slate-200/80"></div>
                    </div>
                  </div>
                </div>

                <div class="mt-4 rounded-xl bg-navy-internity py-3 text-center text-sm font-bold text-white sm:mt-5 sm:py-3.5">
                  {{ t('landing.phone.checkout') }}
                </div>
              </div>

              <div class="relative z-20 mx-auto -mt-5 w-fit sm:absolute sm:bottom-14 sm:-left-36 sm:mx-0 sm:mt-0 lg:-left-44">
                <img
                  :src="mascotInternity"
                  :alt="t('landing.logoAlt')"
                  loading="lazy"
                  decoding="async"
                  class="pointer-events-none relative z-0 hidden object-contain sm:-ml-3 sm:-mb-7 sm:block sm:size-24"
                />
                <div class="relative z-10 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-navy-internity shadow-lg sm:rotate-2 sm:gap-3.5 sm:border-navy-internity sm:px-6 sm:py-4 sm:shadow-brutal-teal-sm">
                  <span class="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-teal-soft-internity text-teal-internity sm:size-11">
                    <Check class="size-4 sm:size-5" />
                  </span>
                  <div class="whitespace-nowrap">
                    <p class="text-sm font-extrabold text-navy-internity sm:text-xl">{{ t('landing.phone.journalApproved') }}</p>
                    <p class="text-xs font-medium text-slate-500">{{ t('landing.phone.byMentor') }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div v-reveal class="relative z-30 mx-auto -mt-10 max-w-5xl px-4 sm:px-6 md:-mt-12 lg:px-8">
      <div class="rounded-3xl border border-teal-internity bg-white px-5 py-4 shadow-brutal-teal md:rounded-full md:px-8 md:py-5">
        <div class="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-0 md:divide-x md:divide-teal-internity">
          <div v-for="stat in STATS" :key="stat.key" class="flex flex-col items-center justify-center px-3 text-center">
            <span class="text-3xl font-extrabold tracking-tight text-navy-internity tabular-nums sm:text-4xl">
              {{ stat.value }}
            </span>
            <span class="mt-1 text-xs font-medium text-navy-internity sm:text-sm">
              {{ t(`landing.facts.${stat.key}`) }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <section id="tentang" v-reveal class="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
      <div class="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div class="space-y-5 lg:col-span-6">
          <div class="inline-flex items-center gap-2 rounded-full border border-teal-internity/30 bg-teal-soft-internity/30 px-4 py-1.5 text-sm font-semibold text-teal-internity">
            <SlidersHorizontal class="size-4" />
            <span>{{ t('landing.features.criteriaTitle') }}</span>
          </div>

          <h2 class="text-hero-mobile font-extrabold leading-tight tracking-tight text-navy-internity sm:text-7xl lg:text-hero">
            {{ t('landing.features.titleLine1') }} {{ t('landing.features.titleLine2') }}
          </h2>

          <p class="max-w-lg text-base leading-relaxed text-slate-600 sm:text-xl">
            {{ t('landing.features.criteriaDescription') }}
          </p>

          <div class="max-w-lg space-y-3 pt-1">
            <div class="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs transition-colors hover:border-teal-internity/50">
              <div class="flex items-center gap-3">
                <span class="inline-flex size-8 items-center justify-center rounded-lg bg-teal-soft-internity/50 text-teal-internity">
                  <Check class="size-4" />
                </span>
                <span class="text-sm font-semibold text-navy-internity sm:text-base">{{ t('landing.features.criteriaDiscipline') }}</span>
              </div>
              <div class="flex items-center gap-1">
                <Star
                  v-for="n in 5"
                  :key="`disc-star-${n}`"
                  :class="n <= 4 ? 'size-4 fill-amber-400 text-amber-400' : 'size-4 text-slate-300'"
                />
              </div>
            </div>

            <div class="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs transition-colors hover:border-teal-internity/50">
              <div class="flex items-center gap-3">
                <span class="inline-flex size-8 items-center justify-center rounded-lg bg-teal-soft-internity/50 text-teal-internity">
                  <Check class="size-4" />
                </span>
                <span class="text-sm font-semibold text-navy-internity sm:text-base">{{ t('landing.features.criteriaProblemSolving') }}</span>
              </div>
              <div class="flex items-center gap-1">
                <Star
                  v-for="n in 5"
                  :key="`prob-star-${n}`"
                  :class="n <= 3 ? 'size-4 fill-amber-400 text-amber-400' : 'size-4 text-slate-300'"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="lg:col-span-6">
          <div class="relative mx-auto max-w-lg overflow-hidden rounded-2xl border-2 border-navy-internity bg-white shadow-brutal-navy lg:ml-auto lg:mr-0">
            <div class="flex items-center justify-between bg-teal-internity px-4 py-2.5 text-white">
              <span class="text-base font-extrabold tracking-wide uppercase sm:text-lg">
                {{ t('landing.features.ourDashboard') }}
              </span>
              <div class="flex items-center gap-2">
                <Minus class="size-4" />
                <Square class="size-3.5" />
                <X class="size-4" />
              </div>
            </div>

            <div class="relative">
              <img :src="dashboardPreview" :alt="t('landing.features.ourDashboard')" loading="lazy" decoding="async" class="max-h-80 w-full object-cover object-top" />
              <div class="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-navy-internity/40 to-transparent"></div>
              <div class="absolute inset-x-4 bottom-4 flex justify-center sm:inset-x-6 sm:bottom-5">
                <RouterLink
                  :to="authTargetRoute"
                  class="inline-flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-white bg-teal-internity px-5 py-2.5 text-center text-xs font-extrabold uppercase tracking-wider text-white shadow-brutal-navy-sm transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-teal-hover-internity active:translate-x-0.5 active:translate-y-0.5 active:shadow-none sm:text-sm"
                >
                  {{ authStore.isAuthenticated ? t('landing.features.openDashboard') : t('landing.features.signInToLearnMore') }}
                  <ArrowRight class="size-4" />
                </RouterLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div
      class="cursor-grab overflow-hidden border-y border-navy-internity bg-teal-internity py-3.5 text-white select-none active:cursor-grabbing"
      @pointerdown="featuresMarquee.onPointerDown"
      @pointermove="featuresMarquee.onPointerMove"
      @pointerup="featuresMarquee.onPointerUp"
      @pointercancel="featuresMarquee.onPointerUp"
    >
      <div
        class="flex w-max items-center will-change-transform"
        :style="{ transform: `translate3d(${featuresMarquee.offset.value}px, 0, 0)` }"
      >
        <div :ref="(el) => { featuresMarquee.halfRef.value = el as HTMLElement | null; }" class="flex shrink-0 items-center gap-8 pr-8">
          <div v-for="n in 8" :key="`marquee-a-${n}`" class="flex shrink-0 items-center gap-8">
            <span class="text-lg font-bold tracking-wide sm:text-xl">{{ t('landing.features.marqueeLabel') }}</span>
            <Sparkles class="size-5 shrink-0 fill-white text-white" />
          </div>
        </div>
        <div aria-hidden="true" class="flex shrink-0 items-center gap-8 pr-8">
          <div v-for="n in 8" :key="`marquee-b-${n}`" class="flex shrink-0 items-center gap-8">
            <span class="text-lg font-bold tracking-wide sm:text-xl">{{ t('landing.features.marqueeLabel') }}</span>
            <Sparkles class="size-5 shrink-0 fill-white text-white" />
          </div>
        </div>
      </div>
    </div>

    <section id="fitur" v-reveal class="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
      <h2 class="text-center text-hero-mobile font-extrabold tracking-tight text-navy-internity sm:text-7xl lg:text-hero">
        {{ t('landing.features.mainFeaturesTitle') }}
      </h2>

      <div class="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 md:items-start">
        <button
          v-for="(card, index) in FEATURE_CARDS"
          :key="card.number"
          type="button"
          :aria-pressed="activeFeatureIndex === index"
          :class="[
            'group relative flex min-h-88 cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-7 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-internity motion-reduce:transition-none sm:p-8',
            activeFeatureIndex === index
              ? 'border-navy-internity bg-teal-internity text-white shadow-brutal-navy md:-translate-y-3'
              : 'border-navy-internity bg-navy-internity text-white',
          ]"
          @mouseenter="setActiveFeature(index)"
          @focus="setActiveFeature(index)"
          @click="setActiveFeature(index)"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 240 260"
            fill="none"
            :class="[
              'pointer-events-none absolute inset-0 m-auto size-96 opacity-15 transition-all duration-500 motion-reduce:transition-none',
              activeFeatureIndex === index
                ? 'scale-125 rotate-180'
                : 'scale-110 rotate-0',
            ]"
          >
            <path
              d="M36 44C120 20 198 46 198 110C198 166 112 184 82 146C58 116 96 76 146 92C194 108 214 176 168 232"
              stroke="currentColor"
              stroke-width="28"
              stroke-linecap="round"
            />
          </svg>

          <div class="relative z-10 space-y-6">
            <span
              :class="[
                'inline-flex items-center justify-center rounded-full px-5 py-1.5 text-3xl font-extrabold transition-colors',
                activeFeatureIndex === index
                  ? 'bg-navy-internity text-white'
                  : 'bg-white text-navy-internity',
              ]"
            >
              {{ card.number }}
            </span>

            <h3 class="text-3xl font-extrabold leading-snug text-white sm:text-4xl">
              {{ t(`landing.features.cards.${card.titleKey}`) }}
            </h3>
          </div>

          <p class="relative z-10 mt-8 text-base leading-relaxed text-white/90 sm:text-lg">
            {{ t(`landing.features.cards.${card.descKey}`) }}
          </p>
        </button>
      </div>

      <div class="mt-8 flex items-center justify-center gap-2.5">
        <button
          v-for="(card, index) in FEATURE_CARDS"
          :key="`dot-${card.number}`"
          type="button"
          :aria-label="t(`landing.features.cards.${card.titleKey}`)"
          :aria-pressed="activeFeatureIndex === index"
          :class="[
            'h-2.5 cursor-pointer rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-internity motion-reduce:transition-none',
            activeFeatureIndex === index ? 'w-8 bg-teal-internity' : 'w-2.5 bg-slate-300 hover:bg-slate-400',
          ]"
          @mouseenter="setActiveFeature(index)"
          @focus="setActiveFeature(index)"
          @click="setActiveFeature(index)"
        />
      </div>
    </section>

    <section id="cara-kerja" v-reveal class="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
      <div class="flex flex-col items-center text-center">
        <h2 class="text-hero-mobile font-extrabold leading-tight tracking-tight text-navy-internity sm:text-7xl lg:text-hero">
          <span class="block">{{ t('landing.howItWorks.titleLine1') }}</span>
          <span class="mt-1 inline-block -rotate-1 border border-navy-internity bg-teal-soft-internity/35 px-5 py-1 shadow-brutal-navy-sm">
            {{ t('landing.howItWorks.titleLine2') }}
          </span>
        </h2>
      </div>

      <div class="mt-12 flex flex-col items-stretch gap-5 md:flex-row md:items-center md:gap-4">
        <template v-for="(step, index) in HOW_IT_WORKS_STEPS" :key="step.number">
          <div class="flex-1 rounded-2xl border border-navy-internity bg-white p-6 shadow-brutal-navy transition-transform duration-200 hover:-translate-y-1">
            <span class="inline-flex items-center justify-center rounded-full bg-navy-internity px-4 py-1 text-2xl font-extrabold text-white sm:text-3xl">
              {{ step.number }}
            </span>
            <h3 class="mt-5 text-xl font-extrabold text-navy-internity sm:text-2xl">
              {{ t(`landing.howItWorks.${step.titleKey}`) }}
            </h3>
            <p class="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              {{ t(`landing.howItWorks.${step.descKey}`) }}
            </p>
          </div>

          <div v-if="index < HOW_IT_WORKS_STEPS.length - 1" class="hidden shrink-0 items-center justify-center text-navy-internity md:flex">
            <ArrowRight class="size-5" />
          </div>
        </template>
      </div>

      <div class="mt-10 flex justify-center">
        <button
          type="button"
          class="inline-flex cursor-pointer items-center justify-center rounded-full border border-navy-internity bg-teal-internity px-8 py-3.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-brutal-navy-sm transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-teal-hover-internity active:translate-x-0.5 active:translate-y-0.5 active:shadow-none sm:text-base"
          @click="handleDownloadGuide"
        >
          {{ t('landing.howItWorks.downloadGuide') }}
        </button>
      </div>
    </section>

    <section v-reveal class="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <div class="relative overflow-hidden rounded-3xl border-2 border-teal-internity bg-navy-internity p-6 text-white sm:p-10 lg:p-12">
        <img
          :src="pairingBgVector"
          aria-hidden="true"
          alt=""
          loading="lazy"
          decoding="async"
          class="pointer-events-none absolute inset-0 m-auto h-full w-full object-contain"
        />

        <div class="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div class="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center lg:col-span-6">
            <div class="flex items-center justify-center rounded-full border border-teal-internity bg-teal-soft-internity px-4 py-2 text-xs font-bold text-navy-internity sm:hidden">
              {{ t('landing.guardianPairing.badge') }}
            </div>

            <div class="hidden shrink-0 items-center justify-center rounded-full border border-teal-internity bg-teal-soft-internity px-2.5 py-6 text-xs font-bold tracking-wide text-navy-internity sm:flex">
              <span class="writing-vertical-rl rotate-180">{{ t('landing.guardianPairing.badge') }}</span>
            </div>

            <div class="flex-1 rounded-2xl border-2 border-teal-internity bg-white p-6 text-center text-navy-internity shadow-lg sm:p-8">
              <img :src="internityLogoTransparent" :alt="t('landing.logoAlt')" class="mx-auto size-8 object-contain" />
              <h3 class="mt-3 text-xl font-extrabold text-navy-internity sm:text-2xl">
                {{ t('landing.guardianPairing.cardTitle') }}
              </h3>
              <p class="mt-1 text-xs text-slate-500 sm:text-sm">
                {{ t('landing.guardianPairing.cardSubtitle') }}
              </p>

              <div class="mt-5 grid grid-cols-6 gap-2">
                <div
                  v-for="char in PAIRING_CODE_CHARS"
                  :key="char"
                  class="flex aspect-square items-center justify-center rounded-lg bg-slate-100 text-lg font-extrabold text-navy-internity sm:text-xl"
                >
                  {{ char }}
                </div>
              </div>

              <p class="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                {{ t('landing.guardianPairing.exampleLabel') }}
              </p>
              <p class="mt-1 text-xs font-semibold text-teal-internity sm:text-sm">
                {{ t('landing.guardianPairing.singleUse') }}
              </p>
            </div>
          </div>

          <div class="space-y-5 lg:col-span-6">
            <h2 class="text-hero-mobile font-extrabold leading-tight tracking-tight text-white sm:text-7xl lg:text-hero">
              <span class="block">{{ t('landing.guardianPairing.headingLine1') }}</span>
              <span class="block">{{ t('landing.guardianPairing.headingLine2') }}</span>
            </h2>

            <p class="max-w-lg text-base leading-relaxed text-slate-300 sm:text-xl">
              {{ t('landing.guardianPairing.description') }}
            </p>

            <div class="pt-1">
              <RouterLink
                :to="{ name: 'pairing.claim' }"
                class="inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-teal-internity px-7 text-sm font-extrabold uppercase tracking-wider text-white shadow-brutal-white transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-teal-hover-internity active:translate-x-1 active:translate-y-1 active:shadow-none sm:text-base"
              >
                {{ t('landing.guardianPairing.cta') }}
              </RouterLink>
            </div>

            <p class="text-xs text-slate-400 sm:text-sm">
              {{ t('landing.guardianPairing.footnote') }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <section id="kata-mereka" ref="testimonialsSectionRef" v-reveal class="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
      <div class="flex flex-col items-center text-center">
        <h2 class="text-hero-mobile font-extrabold leading-tight tracking-tight text-navy-internity sm:text-7xl lg:text-hero">
          <span class="block">{{ t('landing.testimonials.titleLine1') }}</span>
          <span class="mt-1 inline-block -rotate-1 border border-navy-internity bg-teal-soft-internity/35 px-5 py-1 shadow-brutal-navy-sm">
            {{ t('landing.testimonials.titleLine2') }}
          </span>
        </h2>
        <p class="mt-4 text-xs text-slate-500 sm:text-sm">
          {{ t('landing.testimonials.hint') }}
        </p>
      </div>

      <TestimonialsPhysics v-if="shouldMountTestimonials" :items="TESTIMONIALS" @select="openTestimonialDialog" />
      <div v-else class="mt-8 h-96" aria-hidden="true" />
    </section>

    <Dialog v-model:open="isTestimonialDialogOpen">
      <DialogContent class="border-2 border-navy-internity shadow-brutal-teal sm:max-w-lg">
        <DialogHeader v-if="selectedTestimonial">
          <div class="mb-2 inline-flex size-10 items-center justify-center rounded-xl bg-teal-soft-internity/50 text-teal-internity">
            <Quote class="size-5" />
          </div>
          <DialogTitle class="text-xl font-extrabold text-navy-internity">
            {{ selectedTestimonial.name }}
          </DialogTitle>
          <DialogDescription class="text-sm font-medium text-teal-internity">
            {{ t(`landing.testimonials.items.${selectedTestimonial.roleKey}`) }}
          </DialogDescription>
        </DialogHeader>
        <p v-if="selectedTestimonial" class="mt-2 text-base leading-relaxed text-slate-700">
          "{{ t(`landing.testimonials.items.${selectedTestimonial.quoteKey}`) }}"
        </p>
      </DialogContent>
    </Dialog>

    <div
      class="cursor-grab overflow-hidden border-y border-navy-internity bg-teal-internity py-3.5 text-white select-none active:cursor-grabbing"
      @pointerdown="faqMarquee.onPointerDown"
      @pointermove="faqMarquee.onPointerMove"
      @pointerup="faqMarquee.onPointerUp"
      @pointercancel="faqMarquee.onPointerUp"
    >
      <div
        class="flex w-max items-center will-change-transform"
        :style="{ transform: `translate3d(${faqMarquee.offset.value}px, 0, 0)` }"
      >
        <div :ref="(el) => { faqMarquee.halfRef.value = el as HTMLElement | null; }" class="flex shrink-0 items-center gap-8 pr-8">
          <div v-for="n in 16" :key="`faq-marquee-a-${n}`" class="flex shrink-0 items-center gap-8">
            <span class="text-lg font-bold tracking-wide uppercase sm:text-xl">{{ t('landing.faq.badge') }}</span>
            <Sparkles class="size-5 shrink-0 fill-white text-white" />
          </div>
        </div>
        <div aria-hidden="true" class="flex shrink-0 items-center gap-8 pr-8">
          <div v-for="n in 16" :key="`faq-marquee-b-${n}`" class="flex shrink-0 items-center gap-8">
            <span class="text-lg font-bold tracking-wide uppercase sm:text-xl">{{ t('landing.faq.badge') }}</span>
            <Sparkles class="size-5 shrink-0 fill-white text-white" />
          </div>
        </div>
      </div>
    </div>

    <section id="faq" v-reveal class="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
      <div class="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <div class="space-y-4 lg:col-span-5">
          <div class="inline-flex items-center gap-2 rounded-full border border-teal-internity/30 bg-teal-soft-internity/30 px-4 py-1.5 text-sm font-semibold text-teal-internity">
            <HelpCircle class="size-4" />
            <span>{{ t('landing.faq.badge') }}</span>
          </div>

          <h2 class="text-hero-mobile font-extrabold leading-tight tracking-tight text-navy-internity sm:text-7xl lg:text-hero">
            <span class="block">{{ t('landing.faq.titleLine1') }}</span>
            <span class="block">{{ t('landing.faq.titleLine2') }}</span>
          </h2>

          <p class="max-w-md text-base leading-relaxed text-slate-600 sm:text-xl">
            {{ t('landing.faq.subtitle') }}
          </p>
        </div>

        <div class="space-y-4 lg:col-span-7">
          <div
            v-for="(item, index) in FAQ_ITEMS"
            :key="item.qKey"
            :class="[
              'rounded-lg border border-navy-internity bg-white transition-all duration-300',
              openFaqIndex === index ? 'shadow-brutal-teal' : 'hover:border-teal-internity',
            ]"
          >
            <button
              type="button"
              class="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
              @click="toggleFaq(index)"
            >
              <span class="text-lg font-bold text-navy-internity sm:text-2xl">
                {{ t(`landing.faq.items.${item.qKey}`) }}
              </span>
              <span class="shrink-0 text-navy-internity transition-transform duration-300">
                <Minus v-if="openFaqIndex === index" class="size-5" />
                <Plus v-else class="size-5" />
              </span>
            </button>
            <div :class="['accordion-body', openFaqIndex === index ? 'is-open' : '']">
              <div class="overflow-hidden">
                <p class="px-5 pb-5 text-sm leading-relaxed text-slate-500 sm:px-6 sm:pb-6 sm:text-base">
                  {{ t(`landing.faq.items.${item.aKey}`) }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section v-reveal class="mx-auto max-w-7xl px-4 pt-12 pb-20 sm:px-6 md:pt-20 md:pb-28 lg:px-8">
      <div class="relative overflow-visible rounded-3xl bg-teal-internity p-8 text-white shadow-brutal-navy-lg sm:p-12 lg:px-14 lg:py-16">
        <img
          :src="ctaBgVector"
          aria-hidden="true"
          alt=""
          loading="lazy"
          decoding="async"
          class="pointer-events-none absolute inset-0 h-full w-full rounded-3xl object-cover"
        />

        <div class="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div class="space-y-5 lg:col-span-7">
            <h2 class="text-hero-mobile font-extrabold leading-tight tracking-tight text-white sm:text-7xl lg:text-hero">
              {{ t('landing.ctaBanner.title') }}
            </h2>

            <p class="max-w-lg text-base leading-relaxed text-white/90 sm:text-xl">
              {{ t('landing.ctaBanner.subtitle') }}
            </p>

            <div class="pt-2">
              <RouterLink
                :to="{ name: 'changelog.public' }"
                class="group inline-flex cursor-pointer items-center justify-center gap-2 border-2 border-navy-internity bg-white px-7 py-3.5 text-center text-sm font-extrabold uppercase tracking-wider text-teal-internity shadow-brutal-navy transition-all duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:bg-navy-internity hover:text-white hover:shadow-brutal-white active:translate-x-1 active:translate-y-1 active:shadow-none sm:text-base"
              >
                {{ t('landing.ctaBanner.button') }}
                <ArrowRight class="size-4 transition-transform duration-200 group-hover:translate-x-1" />
              </RouterLink>
            </div>
          </div>

          <div class="relative flex justify-center lg:col-span-5 lg:justify-end">
            <img
              :src="ctaPhoneMockup"
              alt="Internity App Preview"
              loading="lazy"
              decoding="async"
              class="w-64 cursor-pointer object-contain drop-shadow-2xl transition-transform duration-500 ease-out hover:-translate-y-4 hover:-rotate-3 hover:scale-105 sm:w-72 lg:-my-28 lg:w-80"
            />
          </div>
        </div>
      </div>
    </section>

    <footer class="border-t border-white/10 bg-navy-internity text-white">
      <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-14 lg:px-8">
        <div class="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div class="space-y-4 md:col-span-6">
            <RouterLink to="/" class="inline-flex items-center gap-2.5">
              <img :src="internityLogoTransparent" :alt="t('landing.logoAlt')" loading="lazy" decoding="async" class="size-7 brightness-0 invert" />
              <span class="text-xl font-extrabold tracking-tight text-white">{{ t('landing.brand') }}</span>
            </RouterLink>

            <p class="max-w-sm text-sm leading-relaxed text-slate-300">
              {{ t('landing.footer.description') }}
            </p>
          </div>

          <div class="grid grid-cols-2 gap-8 md:col-span-6 md:justify-items-end">
            <div class="space-y-3">
              <h3 class="text-xs font-bold uppercase tracking-wider text-teal-internity">
                {{ t('landing.footer.platform') }}
              </h3>
              <ul class="space-y-2.5 text-sm text-slate-300">
                <li>
                  <a
                    href="#fitur"
                    class="cursor-pointer transition-colors hover:text-white"
                    @click.prevent="scrollToSection('#fitur')"
                  >
                    {{ t('landing.footer.features') }}
                  </a>
                </li>
                <li>
                  <RouterLink :to="{ name: 'changelog.public' }" class="transition-colors hover:text-white">
                    {{ t('landing.footer.changelog') }}
                  </RouterLink>
                </li>
              </ul>
            </div>

            <div class="space-y-3">
              <h3 class="text-xs font-bold uppercase tracking-wider text-teal-internity">
                {{ t('landing.footer.legal') }}
              </h3>
              <ul class="space-y-2.5 text-sm text-slate-300">
                <li>
                  <RouterLink :to="{ name: 'legal.public', params: { type: 'privacy' } }" class="transition-colors hover:text-white">
                    {{ t('landing.footer.privacy') }}
                  </RouterLink>
                </li>
                <li>
                  <RouterLink :to="{ name: 'legal.public', params: { type: 'terms' } }" class="transition-colors hover:text-white">
                    {{ t('landing.footer.terms') }}
                  </RouterLink>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div class="mt-10 border-t border-white/10 pt-6 text-center text-xs text-slate-400 sm:text-sm">
          {{ t('landing.footer.copyright') }}
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.mobile-nav-panel {
  max-block-size: calc(100dvh - 6rem);
}

.mobile-menu-enter-active,
.mobile-menu-leave-active {
  transition: opacity 0.2s ease-out, translate 0.2s ease-out;
}

.mobile-menu-enter-from,
.mobile-menu-leave-to {
  opacity: 0;
  translate: 0 -0.5rem;
}

.mobile-backdrop-enter-active,
.mobile-backdrop-leave-active {
  transition: opacity 0.2s ease-out;
}

.mobile-backdrop-enter-from,
.mobile-backdrop-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .mobile-menu-enter-active,
  .mobile-menu-leave-active,
  .mobile-backdrop-enter-active,
  .mobile-backdrop-leave-active {
    transition: none;
  }
}
</style>
