<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Users } from '@lucide/vue';
import { getInitials } from '@/lib/domain/chat';
import { resolveStorageUrl } from '@/lib/file';

const props = withDefaults(defineProps<{
  name?: string | null;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg';
  isGroup?: boolean;
  online?: boolean | null;
}>(), {
  name: null,
  src: null,
  size: 'md',
  isGroup: false,
  online: null,
});

const { t } = useI18n();

const sizeClass = computed(() => ({ sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg' })[props.size]);
const failedUrl = ref<string | null>(null);
const imageUrl = computed(() => {
  const url = resolveStorageUrl(props.src);
  return url && url !== failedUrl.value ? url : '';
});
</script>

<template>
  <div class="relative shrink-0">
    <img
      v-if="imageUrl"
      :src="imageUrl"
      :alt="name ?? t('chats.avatar.alt')"
      :class="['rounded-full object-cover bg-slate-100', sizeClass]"
      @error="failedUrl = imageUrl"
    />
    <div v-else :class="['flex items-center justify-center rounded-full bg-teal-internity/10 font-bold text-teal-internity', sizeClass]">
      <Users v-if="isGroup" class="w-1/2 h-1/2" />
      <template v-else>{{ getInitials(name) }}</template>
    </div>
    <span
      v-if="online !== null"
      :class="['absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white', online ? 'bg-green-500' : 'bg-slate-300']"
    ></span>
  </div>
</template>
