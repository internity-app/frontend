<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Key, Loader2, Save, X, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-vue-next';
import { usePermissionsCatalogQuery, useRolePermissionsQuery, useRolesQuery } from '@/hooks/System/Roles/role.queries';
import { useRoleAccess } from '@/composables/Common/useRoleAccess';
import { useSyncRolePermissionsMutation } from '@/hooks/System/Roles/role.mutations';
import { useAuthStore } from '@/stores/auth';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();
const canUpdate = computed(() => authStore.hasPermission('rbac:update'));
const roleId = route.params.id as string;
const { canManageRole } = useRoleAccess();

const { data: rolesData } = useRolesQuery();
watch(rolesData, (roles) => {
  const role = roles?.data?.find((item) => String(item.id) === roleId);
  if (role && !canManageRole(role)) router.replace({ name: 'system.roles.index' });
}, { immediate: true });

const { data: catalogData, isLoading: isLoadingCatalog } = usePermissionsCatalogQuery();
const { data: rolePermData, isLoading: isLoadingRolePerm } = useRolePermissionsQuery(roleId);
const { mutate: syncPermissions, isPending: isSyncing } = useSyncRolePermissionsMutation();

const selectedPermissions = ref<number[]>([]);
const openModules = ref<Record<number, boolean>>({});

/**
 * Pilihan diisi hanya sekali saat data pertama dimuat, agar refetch (mis. fokus jendela)
 * tidak menimpa centang yang belum disimpan.
 */
let isPermissionsInitialized = false;
watch(rolePermData, (newData) => {
  if (newData?.data && !isPermissionsInitialized) {
    selectedPermissions.value = [...newData.data];
    isPermissionsInitialized = true;
  }
}, { immediate: true });

watch(catalogData, (newData) => {
  if (newData?.data) {
    newData.data.forEach(mod => {
      openModules.value[mod.id] = true;
    });
  }
}, { immediate: true });

const toggleModule = (id: number) => {
  openModules.value[id] = !openModules.value[id];
};

const isPermissionSelected = (permId: number) => selectedPermissions.value.includes(permId);

const togglePermission = (permId: number) => {
  const index = selectedPermissions.value.indexOf(permId);
  if (index === -1) {
    selectedPermissions.value.push(permId);
  } else {
    selectedPermissions.value.splice(index, 1);
  }
};

const handleSync = () => {
  syncPermissions({
    id: roleId,
    payload: { permission_ids: selectedPermissions.value }
  }, {
    onSuccess: () => {
      router.push({ name: 'system.roles.index' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full pb-20">
    <SubpageHeader
      :title="t('system.roles.permissions.title')"
      :subtitle="t('system.roles.permissions.subtitle')"
      backUrl="/dashboard/system/roles"
      :icon="Key"
    />

    <div v-if="isLoadingCatalog || isLoadingRolePerm" class="flex justify-center p-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
    </div>

    <div v-else-if="catalogData?.data" class="space-y-4">
      <div class="flex justify-between items-center bg-white p-4 rounded-md border shadow-sm sticky top-0 z-10">
        <div>
          <p class="text-sm font-semibold text-navy-internity">{{ t('system.roles.permissions.totalSelected') }}</p>
          <p class="text-2xl font-black text-teal-internity">{{ selectedPermissions.length }}</p>
        </div>
        <div class="flex gap-3">
          <Button variant="outline" @click="router.push('/dashboard/system/roles')">
            <X class="w-4 h-4" />
            {{ t('common.actions.cancel') }}
          </Button>
          <Button v-if="canUpdate" variant="navy" @click="handleSync" :disabled="isSyncing">
            <Loader2 v-if="isSyncing" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('system.roles.permissions.submit') }}
          </Button>
        </div>
      </div>

      <div v-for="mod in catalogData.data" :key="mod.id" class="bg-white rounded-md border shadow-sm overflow-hidden">
        <button 
          @click="toggleModule(mod.id)"
          class="w-full px-6 py-4 flex items-center justify-between bg-slate-50 hover:bg-slate-100 transition-colors border-b"
        >
          <div class="text-left">
            <h3 class="font-bold text-navy-internity text-base">{{ mod.name }}</h3>
            <p class="text-xs text-slate-500 mt-0.5">{{ mod.description || t('system.roles.permissions.noDescription') }}</p>
          </div>
          <ChevronUp v-if="openModules[mod.id]" class="w-5 h-5 text-slate-400" />
          <ChevronDown v-else class="w-5 h-5 text-slate-400" />
        </button>

        <div v-show="openModules[mod.id]" class="p-6">
          <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div v-for="res in mod.resources" :key="res.id" class="border rounded-md p-4 bg-slate-50/50">
              <div class="mb-4 pb-2 border-b">
                <h4 class="font-bold text-sm text-slate-800">{{ res.name }}</h4>
                <p class="text-xs text-slate-500 font-mono mt-1">{{ res.code }}</p>
              </div>
              
              <div class="grid grid-cols-2 gap-3">
                <label 
                  v-for="perm in res.permissions" 
                  :key="perm.id"
                  class="flex items-start gap-2.5 cursor-pointer group"
                >
                  <div class="relative flex items-center justify-center mt-0.5">
                    <input 
                      type="checkbox" 
                      :checked="isPermissionSelected(perm.id)"
                      @change="togglePermission(perm.id)"
                      class="peer sr-only"
                    />
                    <div class="w-4 h-4 rounded border border-slate-300 bg-white transition-colors peer-checked:bg-teal-internity peer-checked:border-teal-internity flex items-center justify-center group-hover:border-teal-internity">
                      <CheckCircle2 v-if="isPermissionSelected(perm.id)" class="w-3 h-3 text-white" />
                    </div>
                  </div>
                  <div class="flex flex-col">
                    <span class="text-sm font-medium text-slate-700 group-hover:text-teal-900 transition-colors leading-tight">
                      {{ perm.action.charAt(0).toUpperCase() + perm.action.slice(1) }}
                    </span>
                    <span class="text-xs text-slate-400 font-mono mt-0.5" :title="perm.code">
                      {{ perm.name }}
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
