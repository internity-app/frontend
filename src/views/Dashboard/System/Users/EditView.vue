<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { useUserFormOptionsQuery, useUserDetailQuery } from '@/hooks/System/Users/user.queries';
import { useUpdateUserMutation } from '@/hooks/System/Users/user.mutations';
import { useAuthStore } from '@/stores/auth';
import { Users } from '@lucide/vue';
import type { UpdateUserPayload } from '@/types/System/Users/user';
import UserForm from './_components/UserForm.vue';

const router = useRouter();
const { t } = useI18n();
const userId = useRoute().params.id as string;
const userForm = ref<InstanceType<typeof UserForm> | null>(null);
const auth = useAuthStore();

/** Opsi form hanya bisa dibaca backend untuk pemilik izin create; tanpa itu form tetap jalan dengan peran pengguna saat ini. */
const canLoadFormOptions = ['school-users:create', 'rbac:create', 'companies:create'].some(auth.hasPermission);

const { data: userDetail, isLoading: isDetailLoading } = useUserDetailQuery(userId);
const { data: formOptions, isLoading: isOptionsLoading } = canLoadFormOptions ? useUserFormOptionsQuery() : { data: ref(undefined), isLoading: ref(false) };
const { mutate: updateUser, isPending } = useUpdateUserMutation();

const onUpdate = (payload: UpdateUserPayload) => {
  updateUser({ id: userId, payload }, {
    onSuccess: () => router.push({ name: 'system.users.index' }),
    onError: (error) => userForm.value?.applyBackendErrors(error),
  });
};
</script>

<template>
  <div class="space-y-6 w-full pb-10">
    <SubpageHeader
      :title="t('system.users.edit.title')"
      :subtitle="t('system.users.edit.subtitle')"
      backUrl="/dashboard/system/users"
      :icon="Users"
    />

    <div v-if="isOptionsLoading || isDetailLoading || !userDetail?.data" class="flex justify-center p-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
    </div>

    <div v-else class="bg-white rounded-md border shadow-sm p-6 w-full">
      <UserForm ref="userForm" :user="userDetail.data" :form-options="formOptions?.data" :is-pending="isPending" @update="onUpdate" />
    </div>
  </div>
</template>
