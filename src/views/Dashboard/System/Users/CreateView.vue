<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { useUserFormOptionsQuery } from '@/hooks/System/Users/user.queries';
import { useCreateUserMutation } from '@/hooks/System/Users/user.mutations';
import { Users } from '@lucide/vue';
import type { StoreUserPayload } from '@/types/System/Users/user';
import UserForm from './_components/UserForm.vue';

const router = useRouter();
const { t } = useI18n();
const userForm = ref<InstanceType<typeof UserForm> | null>(null);

const { data: formOptions, isLoading: isOptionsLoading } = useUserFormOptionsQuery();
const { mutate: createUser, isPending } = useCreateUserMutation();

const onCreate = (payload: StoreUserPayload) => {
  createUser(payload, {
    onSuccess: () => router.push({ name: 'system.users.index' }),
    onError: (error) => userForm.value?.applyBackendErrors(error),
  });
};
</script>

<template>
  <div class="space-y-6 w-full pb-10">
    <SubpageHeader
      :title="t('system.users.create.title')"
      :subtitle="t('system.users.create.subtitle')"
      backUrl="/dashboard/system/users"
      :icon="Users"
    />

    <div v-if="isOptionsLoading" class="flex justify-center p-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
    </div>

    <div v-else class="w-full space-y-6">
      <div class="bg-blue-50/50 rounded-md border border-blue-100 p-4 text-sm text-blue-800 w-full">
        <h4 class="font-bold mb-1 text-blue-900">{{ t('system.users.create.guideTitle') }}</h4>
        <p>{{ t('system.users.create.guideBefore') }}<strong>{{ t('system.users.create.guideBold') }}</strong>{{ t('system.users.create.guideAfter') }}</p>
      </div>

      <div class="bg-white rounded-md border shadow-sm p-6 w-full">
        <UserForm ref="userForm" :form-options="formOptions?.data" :is-pending="isPending" @create="onCreate" />
      </div>
    </div>
  </div>
</template>
