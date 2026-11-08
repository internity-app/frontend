<script setup lang="ts">
import { computed, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { CircleHelp } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { useGuidedTour } from '@/composables/Tour/useGuidedTour';
import { Badge } from './badge';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: Component;
  badge?: string;
}

const props = defineProps<PageHeaderProps>();

const { t } = useI18n();
const { hasPageTour, startPageTour } = useGuidedTour();

const badgeText = computed(() => props.badge || props.title);
</script>

<template>
  <div class="relative flex min-h-40 w-full items-center overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-card md:min-h-44 lg:min-h-48">
    <Button
      v-if="hasPageTour"
      type="button"
      variant="outline"
      size="icon-sm"
      class="absolute right-4 top-4 z-20 rounded-full bg-white"
      :title="t('tour.ui.pageGuide')"
      @click="startPageTour"
    >
      <CircleHelp class="size-4" />
    </Button>
    <!-- Gelombang lembut di sisi kiri, mengikuti bentuk "Rectangle 1" pada Figma pageHeader-svg. -->
    <svg class="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 2170 725" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="page-header-wave" x1="657.5" y1="139" x2="657.5" y2="725" gradientUnits="userSpaceOnUse">
          <stop offset="0.098" stop-color="#DBE8FC" />
          <stop offset="0.356" stop-color="#E9F7FD" />
          <stop offset="0.977" stop-color="#DAEFFC" />
        </linearGradient>
      </defs>
      <path
        d="M1 186C82.0399 143.948 175.163 157.638 381.5 194.5C587.837 231.362 888 144 959.5 102C1031 60 1091 -1 1091 -1H2169.5V724.5H0L1 186Z"
        fill="url(#page-header-wave)"
        fill-opacity="0.75"
      />
    </svg>

    <!--
      Lapisan elips dan bintang: di mobile menjadi latar besar di belakang tombol, di desktop menempati dua pertiga kanan.
      Di layar sangat lebar lebarnya dikunci 4:1 terhadap tinggi header, karena dua pertiga lebar membuat gambar terlalu besar sehingga puncak elips terpotong.
    -->
    <svg
      class="pointer-events-none absolute inset-x-0 bottom-0 h-52 w-full md:inset-y-0 md:left-auto md:right-0 md:h-full md:w-2/3 2xl:w-auto 2xl:aspect-4/1"
      viewBox="0 0 2170 725"
      preserveAspectRatio="xMaxYMax slice"
      fill="none"
      aria-hidden="true"
    >
      <path d="M2461 540.5C2461 700.11 2225.95 829.5 1936 829.5C1646.05 829.5 1411 700.11 1411 540.5C1411 380.89 1646.05 174 1936 174C2225.95 174 2461 380.89 2461 540.5Z" fill="#41BAC8" />
      <path d="M2312 675.5C2312 835.11 2076.95 964.5 1787 964.5C1497.05 964.5 1262 835.11 1262 675.5C1262 515.89 1497.05 309 1787 309C2076.95 309 2312 515.89 2312 675.5Z" fill="#37B8C0" />
      <path d="M1912 732.5C1912 892.11 1676.95 1021.5 1387 1021.5C1097.05 1021.5 862 892.11 862 732.5C862 572.89 1097.05 366 1387 366C1676.95 366 1912 572.89 1912 732.5Z" fill="#A7DFE8" />
      <path d="M2040 732.5C2040 892.11 1804.95 1021.5 1515 1021.5C1225.05 1021.5 990 892.11 990 732.5C990 572.89 1225.05 366 1515 366C1804.95 366 2040 572.89 2040 732.5Z" fill="#70D2D3" />
      <path d="M2109 732.22C2109 891.709 1912.45 1021 1670 1021C1427.55 1021 1231 891.709 1231 732.22C1231 572.732 1427.55 366 1670 366C1912.45 366 2109 572.732 2109 732.22Z" fill="#99E0E1" />
      <path d="M1936 732.22C1936 891.709 1753.56 1021 1528.5 1021C1303.44 1021 1121 891.709 1121 732.22C1121 572.732 1303.44 366 1528.5 366C1753.56 366 1936 572.732 1936 732.22Z" fill="#1897AE" />
      <path d="M1962 732.22C1962 891.709 1798.36 1021 1596.5 1021C1394.64 1021 1231 891.709 1231 732.22C1231 572.732 1394.64 366 1596.5 366C1798.36 366 1962 572.732 1962 732.22Z" fill="#118CA6" />
      <path d="M1469.27 261.137C1445.89 257.3 1431.3 250.129 1415.58 222.731C1415.06 221.832 1413.63 222.194 1413.59 223.23C1412.74 248.581 1403.27 262.509 1380.02 278.164C1379.26 278.675 1379.52 279.868 1380.42 280.023C1402.8 283.857 1416.86 290.972 1431.27 316.11C1431.74 316.918 1432.97 316.728 1433.17 315.817C1439.34 287.293 1449.29 275.001 1469.62 263.042C1470.44 262.56 1470.21 261.291 1469.27 261.137Z" fill="#05ADBF" />
      <path d="M2093.82 462.826C2076.55 459.902 2065.58 454.399 2053.89 434.364C2053.37 433.469 2051.92 433.824 2051.87 434.86C2051.03 453.491 2043.87 463.974 2026.74 475.621C2025.98 476.135 2026.24 477.332 2027.14 477.491C2043.74 480.419 2054.33 485.879 2065.11 504.429C2065.57 505.235 2066.82 505.044 2067.02 504.134C2071.69 483.039 2079.17 473.697 2094.18 464.746C2094.99 464.259 2094.76 462.985 2093.82 462.826Z" fill="white" />
      <path d="M2030.48 291.882C2015.28 289.267 2005.55 284.335 1995.22 266.792C1994.69 265.899 1993.24 266.262 1993.18 267.298C1992.35 283.646 1985.97 292.955 1970.92 303.238C1970.16 303.755 1970.42 304.953 1971.32 305.114C1985.96 307.736 1995.37 312.629 2004.91 328.946C2005.38 329.75 2006.63 329.559 2006.84 328.649C2010.99 310.074 2017.63 301.738 2030.83 293.808C2031.65 293.318 2031.41 292.043 2030.48 291.882Z" fill="white" fill-opacity="0.6" />
    </svg>

    <img
      src="/ava-internity.png"
      alt=""
      class="pointer-events-none absolute bottom-0 hidden object-contain object-bottom md:right-8 md:block md:h-40 md:translate-y-3 lg:right-12 lg:h-44"
    />

    <!-- Konten: di mobile teks di atas pita dekorasi, di desktop dibatasi setengah kiri agar tidak menimpa ilustrasi. -->
    <div class="relative z-10 flex w-full flex-col justify-center px-6 pb-6 pt-5 md:px-8 md:py-6">
      <div class="flex w-full flex-col items-start justify-center gap-1 md:w-1/2 md:gap-2.5 xl:w-2/3">
        <Badge variant="teal" class="border-transparent bg-teal-internity/10 px-3 py-1 text-sm font-bold text-teal-internity">
          {{ badgeText }}
        </Badge>

        <h1 class="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-navy-internity md:text-4xl">
          <component :is="icon" v-if="icon" :size="28" class="shrink-0 text-navy-internity" />
          {{ title }}
        </h1>

        <p v-if="subtitle" class="text-sm font-semibold leading-relaxed text-slate-600 md:text-lg">
          {{ subtitle }}
        </p>

        <div
          v-if="$slots.action"
          class="mt-3 grid w-full grid-cols-2 gap-2 *:h-auto *:min-h-9 *:w-full *:whitespace-normal *:text-center *:odd:last:col-span-2 md:flex md:*:whitespace-nowrap md:w-auto md:flex-wrap md:items-center md:gap-3 md:*:w-auto md:*:odd:last:col-span-1"
        >
          <slot name="action"></slot>
        </div>
      </div>
    </div>
  </div>
</template>
