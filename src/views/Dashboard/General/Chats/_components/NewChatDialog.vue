<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { Check, ImagePlus, Loader2, Search, Users, X } from 'lucide-vue-next';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useChatContactsQuery } from '@/hooks/Chat/chat.queries';
import { useCreateGroupMutation, useCreatePrivateRoomMutation } from '@/hooks/Chat/chat.mutations';
import { getRoleTypeLabel } from '@/lib/role';
import type { ChatContact } from '@/types/Chat/chat';
import ChatAvatar from './ChatAvatar.vue';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'room-created', roomId: number): void;
}>();

const { t } = useI18n();

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const tab = ref<'private' | 'group'>('private');
const searchInput = ref('');
const debouncedSearch = useDebounce(searchInput, 400);
const isOpen = computed(() => props.open);

const { data: contactsData, isFetching } = useChatContactsQuery(debouncedSearch, isOpen);
const contacts = computed(() => contactsData.value?.data.data ?? []);

const { mutate: createPrivateRoom, isPending: isCreatingPrivate } = useCreatePrivateRoomMutation();
const { mutate: createGroup, isPending: isCreatingGroup } = useCreateGroupMutation();

const groupSchema = computed(() => toTypedSchema(z.object({
  name: z.string({ required_error: t('chats.newChat.groupNameRequired') }).trim().min(1, t('chats.newChat.groupNameRequired')).max(150, t('chats.newChat.groupNameMax')),
  member_ids: z.array(z.number()).min(1, t('chats.newChat.membersMin')),
  avatar: z.custom<File | null>().nullable().optional().refine(
    (file) => !file || (AVATAR_TYPES.includes(file.type) && file.size <= MAX_AVATAR_BYTES),
    t('chats.newChat.avatarInvalid')
  ),
})));

const form = useForm({
  validationSchema: groupSchema,
  initialValues: { name: '', member_ids: [] as number[], avatar: null as File | null },
});

const selectedContacts = ref<ChatContact[]>([]);
const avatarPreview = ref<string | null>(null);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    tab.value = 'private';
    searchInput.value = '';
    selectedContacts.value = [];
    avatarPreview.value = null;
    form.resetForm({ values: { name: '', member_ids: [], avatar: null } });
  }
);

const isSelected = (contact: ChatContact) => selectedContacts.value.some((item) => item.id === contact.id);

const toggleContact = (contact: ChatContact) => {
  selectedContacts.value = isSelected(contact)
    ? selectedContacts.value.filter((item) => item.id !== contact.id)
    : [...selectedContacts.value, contact];
  form.setFieldValue('member_ids', selectedContacts.value.map((item) => item.id));
};

const handleAvatarChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  input.value = '';
  form.setFieldValue('avatar', file);
  avatarPreview.value = file ? URL.createObjectURL(file) : null;
};

const handlePrivate = (contact: ChatContact) => {
  createPrivateRoom({ recipient_id: contact.id }, {
    onSuccess: (res) => {
      emit('update:open', false);
      emit('room-created', res.data.id);
    },
  });
};

const handleCreateGroup = form.handleSubmit((values) => {
  createGroup({ name: values.name, member_ids: values.member_ids, avatar: values.avatar ?? null }, {
    onSuccess: (res) => {
      emit('update:open', false);
      emit('room-created', res.data.id);
    },
  });
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('chats.newChat.title') }}</DialogTitle>
        <DialogDescription>{{ t('chats.newChat.description') }}</DialogDescription>
      </DialogHeader>

      <div class="flex gap-1 rounded-lg bg-slate-100 p-1">
        <button
          type="button"
          :class="['flex-1 rounded-md px-3 py-1.5 text-sm font-medium', tab === 'private' ? 'bg-white text-navy-internity shadow-sm' : 'text-slate-500']"
          @click="tab = 'private'"
        >
          {{ t('chats.newChat.tabPrivate') }}
        </button>
        <button
          type="button"
          :class="['flex-1 rounded-md px-3 py-1.5 text-sm font-medium', tab === 'group' ? 'bg-white text-navy-internity shadow-sm' : 'text-slate-500']"
          @click="tab = 'group'"
        >
          {{ t('chats.newChat.tabGroup') }}
        </button>
      </div>

      <form v-if="tab === 'group'" id="new-group-form" class="space-y-4" @submit="handleCreateGroup">
        <div class="flex items-start gap-3">
          <label class="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-teal-internity">
            <img v-if="avatarPreview" :src="avatarPreview" :alt="t('chats.newChat.groupPhotoAlt')" class="h-full w-full object-cover" />
            <ImagePlus v-else class="w-6 h-6" />
            <input type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="handleAvatarChange" />
          </label>
          <FormField v-slot="{ componentField }" name="name">
            <FormItem class="flex-1 space-y-1">
              <FormLabel>{{ t('chats.newChat.groupNameLabel') }}</FormLabel>
              <FormControl>
                <Input :placeholder="t('chats.newChat.groupNamePlaceholder')" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>
        <p v-if="form.errors.value.avatar" class="text-xs text-red-500">{{ form.errors.value.avatar }}</p>

        <div v-if="selectedContacts.length > 0" class="flex flex-wrap gap-1.5">
          <span v-for="contact in selectedContacts" :key="contact.id" class="flex items-center gap-1 rounded-full bg-teal-internity/10 px-2.5 py-1 text-xs text-teal-internity">
            {{ contact.full_name }}
            <button type="button" @click="toggleContact(contact)"><X class="w-3 h-3" /></button>
          </span>
        </div>
        <p v-if="form.errors.value.member_ids" class="text-xs text-red-500">{{ form.errors.value.member_ids }}</p>
      </form>

      <div class="relative">
        <Search class="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-slate-400" />
        <Input v-model="searchInput" :placeholder="t('chats.newChat.searchContacts')" class="pl-9" />
      </div>

      <div class="max-h-64 space-y-1 overflow-y-auto">
        <div v-if="isFetching && contacts.length === 0" class="flex justify-center py-6">
          <Loader2 class="w-5 h-5 animate-spin text-teal-internity" />
        </div>
        <p v-else-if="contacts.length === 0" class="py-6 text-center text-sm text-slate-500">{{ t('chats.newChat.contactNotFound') }}</p>

        <button
          v-for="contact in contacts"
          :key="contact.id"
          type="button"
          :disabled="tab === 'private' && isCreatingPrivate"
          class="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50 disabled:opacity-60"
          @click="tab === 'private' ? handlePrivate(contact) : toggleContact(contact)"
        >
          <ChatAvatar :name="contact.full_name" :src="contact.avatar ?? contact.avatar_url" size="sm" />
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium text-navy-internity">{{ contact.full_name }}</p>
            <p class="truncate text-xs text-slate-500">@{{ contact.username }}<template v-if="contact.role_type"> · {{ getRoleTypeLabel(contact.role_type) }}</template></p>
          </div>
          <Check v-if="tab === 'group' && isSelected(contact)" class="w-4 h-4 text-teal-internity" />
        </button>
      </div>

      <DialogFooter v-if="tab === 'group'">
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('chats.newChat.cancel') }}
        </Button>
        <Button type="submit" form="new-group-form" variant="navy" :disabled="isCreatingGroup">
          <Loader2 v-if="isCreatingGroup" class="w-4 h-4 animate-spin" />
          <Users v-else class="w-4 h-4" />
          {{ t('chats.newChat.createGroup') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
