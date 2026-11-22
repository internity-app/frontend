import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useLayoutStore = defineStore('layout', () => {
  const isSidebarOpen = ref(false);

  const openSidebar = () => {
    isSidebarOpen.value = true;
  };

  const closeSidebar = () => {
    isSidebarOpen.value = false;
  };

  const toggleSidebar = () => {
    isSidebarOpen.value = !isSidebarOpen.value;
  };

  const isTourRunning = ref(false);
  const requestedGroup = ref<string | null>(null);

  const showMenuGroup = (name: string) => {
    requestedGroup.value = name;
  };

  return { isSidebarOpen, openSidebar, closeSidebar, toggleSidebar, isTourRunning, requestedGroup, showMenuGroup };
});
