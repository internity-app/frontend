<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, ArrowUpRight, Book, Building2, Check, GraduationCap, MapPin, Users } from '@lucide/vue'
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue'
import { intlLocale } from '@/lib/locale'
import internityLogoTransparent from '@/assets/InternityLogoTransparant.svg'
import internityLogoWhiteBg from '@/assets/InternityLogoWhiteBG.svg'

gsap.registerPlugin(ScrollTrigger)
gsap.ticker.lagSmoothing(0)

const { t } = useI18n()

const root = ref<HTMLElement | null>(null)
const isScrolled = ref(false)

const FACTS = [
  { key: 'hours', value: 12, suffix: 'M+' },
  { key: 'autoValidation', value: 98, suffix: '%' },
  { key: 'partners', value: 1500, suffix: '+' },
  { key: 'schools', value: 40, suffix: '+' },
] as const

const formatCount = (value: number, suffix: string) => `${Math.round(value).toLocaleString(intlLocale())}${suffix}`

const handleScroll = () => {
  isScrolled.value = window.scrollY > 24
}

let matchMedia: gsap.MatchMedia | null = null

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })

  if (!root.value) return

  matchMedia = gsap.matchMedia(root.value)
  matchMedia.add('(prefers-reduced-motion: no-preference)', () => {
    const intro = gsap.timeline({ defaults: { ease: 'power4.out' } })
    intro
      .from('[data-hero-line]', { yPercent: 115, duration: 1.1, stagger: 0.14 })
      .from('[data-hero-fade]', { y: 28, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' }, '-=0.7')
      .from('[data-phone]', { y: 90, opacity: 0, rotate: 5, duration: 1.3, ease: 'power3.out' }, '-=1.1')
      .from('[data-notif]', { scale: 0.5, opacity: 0, duration: 0.8, ease: 'back.out(1.8)' }, '-=0.5')

    gsap.to('[data-notif]', { y: -12, duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 2 })
    gsap.to('[data-glow-a]', { x: 60, y: 40, duration: 9, ease: 'sine.inOut', repeat: -1, yoyo: true })
    gsap.to('[data-glow-b]', { x: -50, y: -40, duration: 11, ease: 'sine.inOut', repeat: -1, yoyo: true })

    gsap.to('[data-phone]', {
      yPercent: -10,
      ease: 'none',
      scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: 1 },
    })

    gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) => {
      gsap.from(element, {
        y: 40,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: element, start: 'top 85%', once: true },
      })
    })

    gsap.set('[data-bento]', { y: 70, opacity: 0 })
    ScrollTrigger.batch('[data-bento]', {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 0.9, stagger: 0.14, ease: 'power3.out', clearProps: 'transform' }),
    })

    gsap.to('[data-radar]', { scale: 1.5, opacity: 0, duration: 2.2, ease: 'power1.out', repeat: -1, stagger: 0.7 })

    gsap.from('[data-dot]', {
      scale: 0,
      duration: 0.5,
      ease: 'back.out(2.5)',
      stagger: 0.07,
      scrollTrigger: { trigger: '[data-criteria]', start: 'top 80%', once: true },
    })

    gsap.from('[data-activity]', {
      x: 60,
      opacity: 0,
      duration: 0.9,
      stagger: 0.18,
      ease: 'power3.out',
      scrollTrigger: { trigger: '[data-activity-list]', start: 'top 82%', once: true },
    })

    gsap.utils.toArray<HTMLElement>('[data-count-to]').forEach((element) => {
      const target = Number(element.dataset.countTo)
      const suffix = element.dataset.suffix ?? ''
      const state = { value: 0 }
      element.textContent = formatCount(0, suffix)
      gsap.to(state, {
        value: target,
        duration: 2,
        ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        onUpdate: () => {
          element.textContent = formatCount(state.value, suffix)
        },
      })
    })
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
  matchMedia?.revert()
  matchMedia = null
})
</script>

<template>
  <div ref="root" class="flex min-h-screen flex-col overflow-x-clip font-sans bg-background selection:bg-teal-internity/20 selection:text-navy-internity text-navy-internity">
    <header
      class="sticky top-0 z-50 w-full transition-all duration-300"
      :class="isScrolled ? 'border-b border-slate-200/60 bg-white/80 backdrop-blur-xl' : 'border-b border-transparent bg-transparent'"
    >
      <div
        class="mx-auto container flex items-center justify-between px-6 transition-all duration-300 lg:px-10"
        :class="isScrolled ? 'h-16' : 'h-24'"
      >
        <div class="flex items-center">
          <img :src="internityLogoTransparent" :alt="t('landing.logoAlt')" class="w-11 h-11 object-contain" />
          <span class="text-xl font-extrabold tracking-tight">{{ t('landing.brand') }}</span>
        </div>

        <nav class="hidden md:flex items-center gap-10 bg-white px-8 py-3 rounded-full shadow-sm border border-slate-200/50">
          <a href="#fitur" class="text-sm font-bold text-slate-500 hover:text-navy-internity transition-colors">
            {{ t('landing.nav.features') }}
          </a>
          <a href="#fakta" class="text-sm font-bold text-slate-500 hover:text-navy-internity transition-colors">
            {{ t('landing.nav.impact') }}
          </a>
        </nav>

        <div class="flex items-center gap-3">
          <LocaleSwitcher />
          <RouterLink to="/login" class="bg-navy-internity text-white px-6 py-2.5 rounded-full font-bold text-sm hover:opacity-90 transition-opacity">{{ t('landing.nav.login') }}</RouterLink>
        </div>
      </div>
    </header>

    <main class="flex-1 w-full mx-auto container px-4 md:px-8 mt-2">
      <section data-hero class="relative w-full bg-navy-internity rounded-3xl overflow-hidden flex flex-col lg:flex-row items-center p-8 md:p-16 lg:p-20 gap-12 lg:gap-20 shadow-2xl shadow-navy-internity/20">
        <div data-glow-a class="absolute -top-1/4 -left-1/4 w-full max-w-xl aspect-square bg-teal-internity/20 blur-3xl rounded-full pointer-events-none"></div>
        <div data-glow-b class="absolute -bottom-1/4 -right-1/4 w-full max-w-lg aspect-square bg-blue-500/20 blur-3xl rounded-full pointer-events-none"></div>
        <div class="absolute inset-0 bg-grid-dots opacity-20 pointer-events-none"></div>

        <div class="relative z-10 w-full lg:w-1/2 flex flex-col items-start gap-8">
          <h1 class="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tighter text-white leading-none">
            <span class="block overflow-hidden pb-1">
              <span data-hero-line class="block">{{ t('landing.hero.titleLine1') }}</span>
            </span>
            <span class="block overflow-hidden pb-2">
              <span data-hero-line class="block text-transparent bg-clip-text bg-linear-to-r from-teal-internity to-teal-dark-internity">
                {{ t('landing.hero.titleLine2') }}
              </span>
            </span>
          </h1>

          <p data-hero-fade class="text-lg md:text-xl text-white/70 max-w-lg leading-relaxed font-medium">
            {{ t('landing.hero.description') }}
          </p>

          <div data-hero-fade class="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <RouterLink
              to="/login"
              class="group inline-flex items-center gap-2 rounded-full bg-teal-internity px-8 py-4 text-sm font-bold text-white transition-colors hover:bg-teal-hover-internity"
            >
              {{ t('landing.hero.ctaPrimary') }}
              <ArrowRight class="size-4 transition-transform group-hover:translate-x-1" />
            </RouterLink>
            <a
              href="#fitur"
              class="inline-flex items-center rounded-full border border-white/20 px-8 py-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              {{ t('landing.hero.ctaSecondary') }}
            </a>
          </div>

          <div data-hero-fade class="flex items-center gap-3">
            <div class="flex -space-x-3">
              <span class="flex size-10 items-center justify-center rounded-full border-2 border-navy-internity bg-teal-internity text-white"><GraduationCap class="size-4" /></span>
              <span class="flex size-10 items-center justify-center rounded-full border-2 border-navy-internity bg-teal-dark-internity text-white"><Building2 class="size-4" /></span>
              <span class="flex size-10 items-center justify-center rounded-full border-2 border-navy-internity bg-white text-navy-internity"><Users class="size-4" /></span>
            </div>
            <span class="text-white/80 text-sm font-medium"><strong class="text-white">10K+</strong> {{ t('landing.hero.connected') }}</span>
          </div>
        </div>

        <div class="relative z-10 w-full lg:w-1/2 min-h-96 flex items-center justify-center">
          <div data-phone class="relative z-20">
            <div class="relative w-72 bg-white rounded-3xl shadow-2xl overflow-hidden border-8 border-white/10 -rotate-2 hover:rotate-0 transition-transform duration-700">
              <div class="bg-teal-internity text-white p-6 pb-8 relative rounded-b-3xl">
                <div class="flex justify-between items-center mb-6">
                  <div class="font-bold text-lg tracking-tight">{{ t('landing.phone.today') }}</div>
                  <div class="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md">
                    <div class="w-2 h-2 rounded-full bg-white"></div>
                  </div>
                </div>
                <div class="text-3xl font-extrabold mb-1 tracking-tight">07:45 AM</div>
                <div class="text-teal-100 text-sm font-medium">{{ t('landing.phone.radius') }}</div>
              </div>
              <div class="p-6 space-y-4">
                <div class="w-full bg-slate-50 rounded-2xl border border-slate-100 p-4 flex gap-4 items-center">
                  <div class="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-500 shrink-0">
                    <Book :size="20" />
                  </div>
                  <div class="space-y-2 flex-1">
                    <div class="w-2/3 h-3 bg-slate-200 rounded-full"></div>
                    <div class="w-1/2 h-3 bg-slate-200 rounded-full"></div>
                  </div>
                </div>
                <div class="w-full bg-slate-50 rounded-2xl border border-slate-100 p-4 flex gap-4 items-center mb-6">
                  <div class="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-500 shrink-0">
                    <MapPin :size="20" />
                  </div>
                  <div class="space-y-2 flex-1">
                    <div class="w-3/4 h-3 bg-slate-200 rounded-full"></div>
                    <div class="w-1/3 h-3 bg-slate-200 rounded-full"></div>
                  </div>
                </div>
                <div class="w-full h-12 bg-navy-internity rounded-xl flex items-center justify-center text-white font-bold text-sm">
                  {{ t('landing.phone.checkout') }}
                </div>
              </div>
            </div>
          </div>

          <div data-notif class="absolute bottom-10 left-0 z-30">
            <div class="bg-white rounded-2xl p-4 shadow-xl flex items-center gap-4 rotate-3">
              <div class="w-12 h-12 bg-teal-internity/10 rounded-full flex items-center justify-center text-teal-internity shrink-0">
                <Check :size="24" :stroke-width="3" />
              </div>
              <div>
                <p class="text-navy-internity font-extrabold tracking-tight">{{ t('landing.phone.journalApproved') }}</p>
                <p class="text-slate-500 text-xs font-semibold">{{ t('landing.phone.byMentor') }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="fitur" class="py-24 space-y-16 scroll-mt-20">
        <div data-reveal class="max-w-3xl">
          <h2 class="text-4xl md:text-5xl font-extrabold tracking-tighter text-navy-internity mb-6 leading-tight">
            {{ t('landing.features.titleLine1') }}<br class="hidden md:block" />{{ t('landing.features.titleLine2') }}
          </h2>
          <p class="text-lg text-slate-500 font-medium leading-relaxed">
            {{ t('landing.features.description') }}
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div data-bento class="lg:col-span-7 bg-navy-internity rounded-3xl p-8 sm:p-10 lg:p-14 text-white flex flex-col justify-between overflow-hidden relative group shadow-xl min-h-96">
            <div class="relative z-10 max-w-lg mb-12">
              <div class="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mb-8 backdrop-blur-md">
                <MapPin class="text-teal-internity" :size="28" />
              </div>
              <h3 class="text-3xl lg:text-4xl font-extrabold tracking-tight mb-4 leading-tight">
                {{ t('landing.features.geofenceTitleLine1') }}<br />{{ t('landing.features.geofenceTitleLine2') }}
              </h3>
              <p class="text-white/70 text-lg font-medium leading-relaxed">
                {{ t('landing.features.geofenceDescription') }}
              </p>
            </div>

            <div class="absolute right-0 bottom-0 w-3/4 h-2/3 translate-x-10 translate-y-10 group-hover:translate-x-4 group-hover:translate-y-4 transition-transform duration-700">
              <div class="w-full h-full bg-slate-800 rounded-tl-3xl border-t-8 border-l-8 border-slate-700/50 p-6 flex flex-col gap-4 shadow-2xl relative overflow-hidden">
                <div class="absolute top-0 right-0 w-32 h-32 bg-teal-internity/20 blur-3xl rounded-full"></div>
                <div class="w-full h-32 bg-slate-900 rounded-xl relative overflow-hidden shrink-0">
                  <div data-radar class="absolute top-1/2 left-1/2 w-32 h-32 bg-teal-internity/20 rounded-full -translate-x-1/2 -translate-y-1/2 border border-teal-internity/50"></div>
                  <div data-radar class="absolute top-1/2 left-1/2 w-32 h-32 bg-teal-internity/20 rounded-full -translate-x-1/2 -translate-y-1/2 border border-teal-internity/50"></div>
                  <div class="absolute top-1/2 left-1/2 w-32 h-32 bg-teal-internity/30 rounded-full -translate-x-1/2 -translate-y-1/2 border border-teal-internity/50 flex items-center justify-center">
                    <div class="w-4 h-4 bg-teal-internity rounded-full shadow-lg shadow-teal-internity"></div>
                  </div>
                </div>
                <div class="w-3/4 h-6 bg-slate-700 rounded-md"></div>
                <div class="w-1/2 h-6 bg-slate-700 rounded-md"></div>
              </div>
            </div>
          </div>

          <div data-bento data-criteria class="lg:col-span-5 bg-white rounded-3xl p-8 sm:p-10 lg:p-14 border border-slate-200/80 shadow-xl shadow-slate-200/40 flex flex-col relative overflow-hidden group min-h-96">
            <h3 class="text-3xl font-extrabold tracking-tight text-navy-internity mb-4">
              100+
            </h3>
            <p class="text-slate-800 font-bold text-lg mb-2">{{ t('landing.features.criteriaTitle') }}</p>
            <p class="text-slate-500 font-medium leading-relaxed mb-10">
              {{ t('landing.features.criteriaDescription') }}
            </p>

            <div class="mt-auto space-y-4 relative z-10 w-full transform group-hover:-translate-y-2 transition-transform duration-500">
              <div class="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
                <span class="font-bold text-navy-internity text-sm">{{ t('landing.features.criteriaDiscipline') }}</span>
                <div class="flex gap-1">
                  <span data-dot class="w-3 h-3 bg-teal-internity rounded-full"></span><span data-dot class="w-3 h-3 bg-teal-internity rounded-full"></span><span data-dot class="w-3 h-3 bg-teal-internity rounded-full"></span><span data-dot class="w-3 h-3 bg-teal-internity rounded-full"></span><span data-dot class="w-3 h-3 bg-slate-200 rounded-full"></span>
                </div>
              </div>
              <div class="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
                <span class="font-bold text-navy-internity text-sm">{{ t('landing.features.criteriaProblemSolving') }}</span>
                <div class="flex gap-1">
                  <span data-dot class="w-3 h-3 bg-teal-internity rounded-full"></span><span data-dot class="w-3 h-3 bg-teal-internity rounded-full"></span><span data-dot class="w-3 h-3 bg-teal-internity rounded-full"></span><span data-dot class="w-3 h-3 bg-slate-200 rounded-full"></span><span data-dot class="w-3 h-3 bg-slate-200 rounded-full"></span>
                </div>
              </div>
            </div>
          </div>

          <div data-bento class="lg:col-span-12 bg-white rounded-3xl p-8 sm:p-10 lg:p-14 border border-slate-200/80 shadow-xl shadow-slate-200/40 flex flex-col md:flex-row items-center justify-between gap-12 group">
            <div class="w-full md:w-1/2 max-w-xl">
              <h3 class="text-3xl lg:text-4xl font-extrabold tracking-tight text-navy-internity mb-6 leading-tight">
                {{ t('landing.features.journalTitleLine1') }}<br />{{ t('landing.features.journalTitleLine2') }}
              </h3>
              <p class="text-slate-500 text-lg font-medium leading-relaxed mb-8">
                {{ t('landing.features.journalDescription') }}
              </p>
              <RouterLink to="/login" class="inline-flex items-center gap-2 font-bold text-teal-internity hover:text-teal-dark-internity transition-colors">
                {{ t('landing.features.journalExplore') }} <ArrowUpRight :size="20" />
              </RouterLink>
            </div>

            <div data-activity-list class="w-full md:w-1/2 bg-slate-50 rounded-3xl p-8 border border-slate-100 flex flex-col gap-4 transform group-hover:-translate-x-2 transition-transform duration-500">
              <div class="flex items-center justify-between mb-2">
                <span class="font-bold text-navy-internity text-lg tracking-tight">{{ t('landing.features.recentActivity') }}</span>
              </div>
              <div data-activity class="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4">
                <div class="w-12 h-12 bg-teal-internity/10 text-teal-internity rounded-xl flex items-center justify-center shrink-0">
                  <Check :size="24" :stroke-width="2.5" />
                </div>
                <div>
                  <p class="font-bold text-navy-internity">{{ t('landing.features.activityOneTitle') }}</p>
                  <p class="text-sm text-slate-500 mt-1 font-medium">{{ t('landing.features.activityOneMeta') }}</p>
                </div>
              </div>
              <div data-activity class="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4">
                <div class="w-12 h-12 bg-teal-internity/10 text-teal-internity rounded-xl flex items-center justify-center shrink-0">
                  <Check :size="24" :stroke-width="2.5" />
                </div>
                <div>
                  <p class="font-bold text-navy-internity">{{ t('landing.features.activityTwoTitle') }}</p>
                  <p class="text-sm text-slate-500 mt-1 font-medium">{{ t('landing.features.activityTwoMeta') }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="fakta" class="py-24 border-t border-slate-200/50 scroll-mt-20">
        <div data-reveal class="text-center mb-16 px-4">
          <h3 class="text-2xl font-bold tracking-tight text-navy-internity">{{ t('landing.facts.title') }}</h3>
        </div>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-y-12 gap-x-6 md:gap-12 text-center md:divide-x divide-slate-200/50">
          <div v-for="fact in FACTS" :key="fact.key" class="px-2 md:px-6">
            <div class="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-navy-internity mb-4">
              <span :data-count-to="fact.value" :data-suffix="fact.suffix">{{ formatCount(fact.value, fact.suffix) }}</span>
            </div>
            <div class="text-slate-500 font-bold text-xs md:text-sm">{{ t(`landing.facts.${fact.key}`) }}</div>
          </div>
        </div>
      </section>
    </main>

    <footer class="w-full bg-white border-t border-slate-200/60 mt-auto pt-16 pb-8">
      <div class="mx-auto container px-6 lg:px-10">
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-10 mb-16">
          <div>
            <div class="flex items-center gap-3 mb-4">
              <div class="h-10 w-10 overflow-hidden rounded-xl bg-navy-internity flex items-center justify-center p-2">
                <img :src="internityLogoWhiteBg" :alt="t('landing.logoAlt')" class="object-contain" />
              </div>
              <span class="text-2xl font-extrabold tracking-tight">{{ t('landing.brand') }}</span>
            </div>
            <p class="text-slate-500 font-medium max-w-sm">{{ t('landing.footer.description') }}</p>
          </div>

          <div class="flex gap-8">
            <div class="flex flex-col gap-4">
              <div class="font-bold text-navy-internity">{{ t('landing.footer.platform') }}</div>
              <a href="#fitur" class="text-sm font-medium text-slate-500 hover:text-teal-internity">{{ t('landing.footer.features') }}</a>
              <RouterLink to="/changelog" class="text-sm font-medium text-slate-500 hover:text-teal-internity">{{ t('landing.footer.changelog') }}</RouterLink>
            </div>
            <div class="flex flex-col gap-4">
              <div class="font-bold text-navy-internity">{{ t('landing.footer.legal') }}</div>
              <RouterLink to="/legal/privacy-policy" class="text-sm font-medium text-slate-500 hover:text-teal-internity">{{ t('landing.footer.privacy') }}</RouterLink>
              <RouterLink to="/legal/terms-and-conditions" class="text-sm font-medium text-slate-500 hover:text-teal-internity">{{ t('landing.footer.terms') }}</RouterLink>
            </div>
          </div>
        </div>

        <div class="pt-8 border-t border-slate-200/60 text-sm font-medium text-slate-400">
          <p>{{ t('landing.footer.copyright') }}</p>
        </div>
      </div>
    </footer>
  </div>
</template>
