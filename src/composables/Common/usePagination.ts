import { ref } from 'vue';

/**
 * State halaman dan jumlah baris per halaman untuk tabel list. `BaseTable` memakai `pageIndex` dan `perPage`,
 * jadi view cukup membangun query dari kedua ref ini tanpa menyalin `page`/`per_page` ke objek filter.
 */
export const usePagination = (initialPerPage = 10) => {
  const pageIndex = ref(1);
  const perPage = ref(initialPerPage);

  const resetPage = () => {
    pageIndex.value = 1;
  };

  const handlePageChange = (page: number) => {
    pageIndex.value = page;
  };

  const handlePerPageChange = (value: number) => {
    perPage.value = value;
    pageIndex.value = 1;
  };

  const reset = () => {
    pageIndex.value = 1;
    perPage.value = initialPerPage;
  };

  return { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset };
};
