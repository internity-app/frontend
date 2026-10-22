import { ref } from 'vue';
import type { PreviewImage } from '@/types/Common/imagePreview';

/**
 * State untuk ImagePreviewDialog. Panggil `show` dengan daftar foto dan indeks yang pertama ditampilkan.
 */
export const useImagePreview = () => {
  const open = ref(false);
  const images = ref<PreviewImage[]>([]);
  const startIndex = ref(0);

  const show = (list: PreviewImage[], index = 0) => {
    if (list.length === 0) return;
    images.value = list;
    startIndex.value = Math.min(Math.max(index, 0), list.length - 1);
    open.value = true;
  };

  return { open, images, startIndex, show };
};
