import { ref } from 'vue';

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
