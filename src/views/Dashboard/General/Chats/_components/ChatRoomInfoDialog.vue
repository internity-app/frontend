<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import {
  Bell,
  BellOff,
  Crown,
  DoorOpen,
  Eraser,
  FileText,
  ImagePlus,
  Loader2,
  Pin,
  PinOff,
  Plus,
  Save,
  Search,
  Shield,
  ShieldOff,
  Trash2,
  UserMinus,
  X,
} from 'lucide-vue-next';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { confirmThen } from '@/lib/confirm';
import { formatChatLastSeen } from '@/lib/chat';
import { resolveStorageUrl } from '@/lib/file';
import { getRoleTypeLabel } from '@/lib/display';
import { useAuthStore } from '@/stores/auth';
import { useChatContactsQuery, useChatMediaQuery, useChatRoomDetailQuery } from '@/hooks/Chat/chat.queries';
import {
  useAddGroupMembersMutation,
  useClearChatMutation,
  useDisbandGroupMutation,
  useKickGroupMemberMutation,
  useLeaveGroupMutation,
  useMuteChatMutation,
  useSetGroupMemberRoleMutation,
  useToggleChatPinMutation,
  useTransferGroupOwnershipMutation,
  useUpdateGroupMutation,
} from '@/hooks/Chat/chat.mutations';
import { CHAT_MEDIA_TYPE_OPTIONS } from '@/types/Chat/chat';
import type { ChatContact, ChatMediaType, ChatRoomMember } from '@/types/Chat/chat';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import ChatAvatar from './ChatAvatar.vue';

const props = defineProps<{
  open: boolean;
  roomId: number | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'room-removed'): void;
}>();

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const { t } = useI18n();

const muteOptions = computed(() => [
  { value: '1h', label: t('chats.roomInfo.mute.1h') },
  { value: '8h', label: t('chats.roomInfo.mute.8h') },
  { value: '1w', label: t('chats.roomInfo.mute.1w') },
  { value: 'forever', label: t('chats.roomInfo.mute.forever') },
]);

const authStore = useAuthStore();
const currentUserId = computed(() => authStore.user?.id ?? null);
const roomIdRef = computed(() => props.roomId);
const isOpen = computed(() => props.open);

const { data: detailData } = useChatRoomDetailQuery(roomIdRef);
const room = computed(() => detailData.value?.data ?? null);
const isGroup = computed(() => room.value?.type === 'group');
const permissions = computed(() => room.value?.permissions ?? null);

const mediaType = ref<ChatMediaType>('all');
const { data: mediaData, isLoading: isLoadingMedia, hasNextPage: hasMoreMedia, isFetchingNextPage: isFetchingMoreMedia, fetchNextPage: fetchMoreMedia } = useChatMediaQuery(roomIdRef, mediaType, isOpen);
const mediaItems = computed(() => mediaData.value?.pages.flatMap((page) => page.data.data) ?? []);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const openMediaImage = (itemId: number) => {
  const images = mediaItems.value.filter((item) => item.message_type === 'image');
  showPreview(
    images.map((item) => ({
      url: resolveStorageUrl(item.attachment?.file_path),
      title: item.attachment?.file_name ?? t('chats.roomInfo.imageAlt'),
    })),
    images.findIndex((item) => item.id === itemId),
  );
};

const { mutate: togglePin } = useToggleChatPinMutation();
const { mutate: muteRoom } = useMuteChatMutation();
const { mutate: clearChat } = useClearChatMutation();
const { mutate: updateGroup, isPending: isUpdatingGroup } = useUpdateGroupMutation();
const { mutate: addMembers, isPending: isAddingMembers } = useAddGroupMembersMutation();
const { mutate: kickMember } = useKickGroupMemberMutation();
const { mutate: setMemberRole } = useSetGroupMemberRoleMutation();
const { mutate: transferOwnership } = useTransferGroupOwnershipMutation();
const { mutate: leaveGroup, isPending: isLeaving } = useLeaveGroupMutation();
const { mutate: disbandGroup } = useDisbandGroupMutation();

const groupSchema = computed(() => toTypedSchema(z.object({
  name: z.string({ required_error: t('chats.roomInfo.groupNameRequired') }).trim().min(1, t('chats.roomInfo.groupNameRequired')).max(150, t('chats.roomInfo.groupNameMax')),
  avatar: z.custom<File | null>().nullable().optional().refine(
    (file) => !file || (AVATAR_TYPES.includes(file.type) && file.size <= MAX_AVATAR_BYTES),
    t('chats.roomInfo.avatarInvalid')
  ),
})));

const groupForm = useForm({
  validationSchema: groupSchema,
  initialValues: { name: '', avatar: null as File | null },
});

const avatarPreview = ref<string | null>(null);

watch(
  room,
  (value) => {
    if (value && isGroup.value) {
      groupForm.resetForm({ values: { name: value.name ?? '', avatar: null } });
      avatarPreview.value = null;
    }
  },
  { immediate: true }
);

const handleAvatarChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  input.value = '';
  groupForm.setFieldValue('avatar', file);
  avatarPreview.value = file ? URL.createObjectURL(file) : null;
};

const handleUpdateGroup = groupForm.handleSubmit((values) => {
  if (!props.roomId) return;
  updateGroup({ roomId: props.roomId, payload: { name: values.name, avatar: values.avatar ?? null } });
});

const handlePin = () => {
  if (!props.roomId || !room.value) return;
  togglePin({ roomId: props.roomId, isPinned: !room.value.is_pinned });
};

const handleMute = (value: string) => {
  if (!props.roomId) return;
  const now = new Date();
  const durations: Record<string, number> = { '1h': 3600000, '8h': 28800000, '1w': 604800000, forever: 315360000000 };
  const until = value === 'off' ? null : new Date(now.getTime() + (durations[value] ?? 0)).toISOString();
  muteRoom({ roomId: props.roomId, payload: { muted_until: until } });
};

const handleClear = () => {
  const roomId = props.roomId;
  if (!roomId) return;
  confirmThen({ title: t('chats.roomInfo.clearTitle'), message: t('chats.roomInfo.clearMessage') }, () => clearChat(roomId));
};

const canManageMember = (member: ChatRoomMember): boolean =>
  member.id !== currentUserId.value && member.id !== room.value?.created_by;

const canKick = (member: ChatRoomMember): boolean =>
  !!permissions.value?.can_kick_members && canManageMember(member) && (!member.is_admin || !!room.value?.is_creator);

const handleKick = (member: ChatRoomMember) => {
  const roomId = props.roomId;
  if (!roomId) return;
  confirmThen({ title: t('chats.roomInfo.kickTitle'), message: t('chats.roomInfo.kickMessage', { name: member.full_name }) }, () => kickMember({ roomId, memberId: member.id }));
};

const handleRole = (member: ChatRoomMember) => {
  if (!props.roomId) return;
  setMemberRole({ roomId: props.roomId, memberId: member.id, isAdmin: !member.is_admin });
};

const handleTransfer = (member: ChatRoomMember) => {
  const roomId = props.roomId;
  if (!roomId) return;
  confirmThen({ title: t('chats.roomInfo.transferTitle'), message: t('chats.roomInfo.transferMessage', { name: member.full_name }) }, () => transferOwnership({ roomId, newOwnerId: member.id }));
};

const isAddOpen = ref(false);
const addSearch = ref('');
const debouncedAddSearch = useDebounce(addSearch, 400);
const addEnabled = computed(() => isAddOpen.value && props.open);
const { data: contactsData, isFetching: isFetchingContacts, hasNextPage: hasMoreContacts, isFetchingNextPage: isFetchingMoreContacts, fetchNextPage: fetchMoreContacts } = useChatContactsQuery(debouncedAddSearch, addEnabled);
const memberIds = computed(() => new Set(room.value?.members.map((member) => member.id) ?? []));
const addCandidates = computed(() => (contactsData.value?.pages.flatMap((page) => page.data.data) ?? []).filter((contact) => !memberIds.value.has(contact.id)));
const selectedNewMembers = ref<ChatContact[]>([]);

const toggleNewMember = (contact: ChatContact) => {
  selectedNewMembers.value = selectedNewMembers.value.some((item) => item.id === contact.id)
    ? selectedNewMembers.value.filter((item) => item.id !== contact.id)
    : [...selectedNewMembers.value, contact];
};

const closeAdd = () => {
  isAddOpen.value = false;
  addSearch.value = '';
  selectedNewMembers.value = [];
};

const handleAddMembers = () => {
  if (!props.roomId || selectedNewMembers.value.length === 0) return;
  addMembers({ roomId: props.roomId, memberIds: selectedNewMembers.value.map((contact) => contact.id) }, { onSuccess: closeAdd });
};

const successorId = ref<string>('');
const successorOptions = computed(() => room.value?.members.filter((member) => member.id !== currentUserId.value) ?? []);

const handleLeave = () => {
  const roomId = props.roomId;
  const currentRoom = room.value;
  if (!roomId || !currentRoom) return;
  if (currentRoom.is_creator && !successorId.value && successorOptions.value.length > 0) {
    return;
  }
  confirmThen({ title: t('chats.roomInfo.leaveTitle'), message: t('chats.roomInfo.leaveMessage') }, () => leaveGroup(
    { roomId, payload: { new_creator_id: currentRoom.is_creator && successorId.value ? Number(successorId.value) : null } },
    {
      onSuccess: () => {
        emit('update:open', false);
        emit('room-removed');
      },
    }
  ));
};

const handleDisband = () => {
  const roomId = props.roomId;
  if (!roomId) return;
  confirmThen({ title: t('chats.roomInfo.disbandTitle'), message: t('chats.roomInfo.disbandMessage') }, () => disbandGroup(roomId, {
    onSuccess: () => {
      emit('update:open', false);
      emit('room-removed');
    },
  }));
};

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    mediaType.value = 'all';
    successorId.value = '';
    closeAdd();
  }
);
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{{ t('chats.roomInfo.title') }}</DialogTitle>
        <DialogDescription>{{ isGroup ? t('chats.roomInfo.descriptionGroup') : t('chats.roomInfo.descriptionPrivate') }}</DialogDescription>
      </DialogHeader>

      <div v-if="!room" class="flex justify-center py-10">
        <Loader2 class="w-6 h-6 animate-spin text-teal-internity" />
      </div>

      <template v-else>
        <div class="flex items-center gap-3">
          <ChatAvatar :name="room.name" :src="room.avatar" :is-group="isGroup" size="lg" />
          <div class="min-w-0">
            <p class="truncate text-base font-bold text-navy-internity">{{ room.name }}</p>
            <p class="text-xs text-slate-500">
              {{ isGroup ? t('chats.roomInfo.groupSummary', { count: room.members_count }) : t('chats.roomInfo.privateChat') }}
              <template v-if="isGroup && room.creator_name"> · {{ t('chats.roomInfo.createdBy', { name: room.creator_name }) }}</template>
            </p>
          </div>
        </div>

        <div class="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" @click="handlePin">
            <PinOff v-if="room.is_pinned" class="w-4 h-4" />
            <Pin v-else class="w-4 h-4" />
            {{ room.is_pinned ? t('chats.roomInfo.unpin') : t('chats.roomInfo.pin') }}
          </Button>
          <Button v-if="room.is_muted" type="button" variant="outline" size="sm" @click="handleMute('off')">
            <Bell class="w-4 h-4" /> {{ t('chats.roomInfo.unmute') }}
          </Button>
          <Select v-else @update:model-value="handleMute(String($event))">
            <SelectTrigger class="w-44">
              <BellOff class="w-4 h-4" />
              <SelectValue :placeholder="t('chats.roomInfo.mutePlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="option in muteOptions" :key="option.value" :value="option.value">{{ option.label }}</SelectItem>
            </SelectContent>
          </Select>
          <Button type="button" variant="outline" size="sm" @click="handleClear">
            <Eraser class="w-4 h-4" /> {{ t('chats.roomInfo.clearHistory') }}
          </Button>
        </div>

        <form v-if="isGroup && permissions?.can_edit_group" class="space-y-3 rounded-lg border border-slate-200 p-3" @submit="handleUpdateGroup">
          <p class="text-sm font-semibold text-navy-internity">{{ t('chats.roomInfo.groupInfo') }}</p>
          <div class="flex items-start gap-3">
            <label class="relative flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-teal-internity">
              <img v-if="avatarPreview || room.avatar" :src="avatarPreview ?? resolveStorageUrl(room.avatar)" :alt="t('chats.roomInfo.groupPhotoAlt')" class="h-full w-full object-cover" />
              <ImagePlus v-else class="w-5 h-5" />
              <input type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="handleAvatarChange" />
            </label>
            <FormField v-slot="{ componentField }" name="name">
              <FormItem class="flex-1 space-y-1">
                <FormLabel>{{ t('chats.roomInfo.groupNameLabel') }}</FormLabel>
                <FormControl>
                  <Input v-bind="componentField" />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>
          <p v-if="groupForm.errors.value.avatar" class="text-xs text-red-500">{{ groupForm.errors.value.avatar }}</p>
          <div class="flex justify-end">
            <Button type="submit" variant="navy" size="sm" :disabled="isUpdatingGroup">
              <Loader2 v-if="isUpdatingGroup" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" />
              {{ t('chats.roomInfo.save') }}
            </Button>
          </div>
        </form>

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <p class="text-sm font-semibold text-navy-internity">{{ t('chats.roomInfo.members', { count: room.members_count }) }}</p>
            <Button v-if="isGroup && permissions?.can_add_members && !isAddOpen" type="button" variant="outline" size="sm" @click="isAddOpen = true">
              <Plus class="w-4 h-4" /> {{ t('chats.roomInfo.add') }}
            </Button>
          </div>

          <div v-if="isAddOpen" class="space-y-2 rounded-lg border border-slate-200 p-3">
            <div class="flex items-center gap-2">
              <div class="relative flex-1">
                <Search class="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-slate-400" />
                <Input v-model="addSearch" :placeholder="t('chats.roomInfo.searchContacts')" class="pl-9" />
              </div>
              <Button type="button" variant="ghost" size="icon-sm" @click="closeAdd"><X class="size-4" /></Button>
            </div>
            <div class="max-h-40 space-y-1 overflow-y-auto">
              <p v-if="isFetchingContacts && addCandidates.length === 0" class="py-3 text-center text-xs text-slate-500">{{ t('chats.roomInfo.loading') }}</p>
              <p v-else-if="addCandidates.length === 0" class="py-3 text-center text-xs text-slate-500">{{ t('chats.roomInfo.noCandidates') }}</p>
              <Button
                v-for="contact in addCandidates"
                :key="contact.id"
                type="button"
                :variant="selectedNewMembers.some((item) => item.id === contact.id) ? 'secondary' : 'ghost'"
                class="h-auto w-full justify-between px-2 py-1.5 font-normal"
                @click="toggleNewMember(contact)"
              >
                <span class="truncate">{{ contact.full_name }}</span>
                <span class="text-xs text-slate-400">@{{ contact.username }}</span>
              </Button>
              <Button v-if="hasMoreContacts" type="button" variant="outline" size="sm" class="w-full" :disabled="isFetchingMoreContacts" @click="fetchMoreContacts()">
                <Loader2 v-if="isFetchingMoreContacts" class="w-4 h-4 animate-spin" />
                {{ t('chats.index.loadMore') }}
              </Button>
            </div>
            <Button type="button" variant="navy" size="sm" class="w-full" :disabled="selectedNewMembers.length === 0 || isAddingMembers" @click="handleAddMembers">
              <Loader2 v-if="isAddingMembers" class="w-4 h-4 animate-spin" />
              {{ selectedNewMembers.length ? t('chats.roomInfo.addMembers', { count: selectedNewMembers.length }) : t('chats.roomInfo.addMembersNoCount') }}
            </Button>
          </div>

          <div v-for="member in room.members" :key="member.id" class="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50">
            <ChatAvatar :name="member.full_name" :src="member.avatar" size="sm" :online="member.is_online ?? false" />
            <div class="min-w-0 flex-1">
              <p class="flex items-center gap-1.5 truncate text-sm font-medium text-navy-internity">
                {{ member.full_name }}
                <span v-if="member.id === currentUserId" class="text-xs font-normal text-slate-400">{{ t('chats.roomInfo.you') }}</span>
                <Crown v-if="member.id === room.created_by" class="w-3.5 h-3.5 text-amber-500" />
                <Shield v-else-if="member.is_admin" class="w-3.5 h-3.5 text-teal-internity" />
              </p>
              <p class="truncate text-xs text-slate-500">
                {{ getRoleTypeLabel(member.role_type) }} · {{ member.is_online ? t('chats.window.online') : formatChatLastSeen(member.last_seen) }}
              </p>
            </div>
            <div v-if="isGroup" class="flex shrink-0 gap-1">
              <Button
                v-if="permissions?.can_change_roles && canManageMember(member)"
                type="button"
                variant="ghost"
                size="icon-xs"
                :title="member.is_admin ? t('chats.roomInfo.revokeAdmin') : t('chats.roomInfo.makeAdmin')"
                @click="handleRole(member)"
              >
                <ShieldOff v-if="member.is_admin" />
                <Shield v-else />
              </Button>
              <Button
                v-if="permissions?.can_transfer_ownership && member.id !== currentUserId"
                type="button"
                variant="ghost"
                size="icon-xs"
                :title="t('chats.roomInfo.makeOwner')"
                @click="handleTransfer(member)"
              >
                <Crown />
              </Button>
              <Button
                v-if="canKick(member)"
                type="button"
                variant="destructive"
                size="icon-xs"
                :title="t('chats.roomInfo.kick')"
                @click="handleKick(member)"
              >
                <UserMinus />
              </Button>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <p class="text-sm font-semibold text-navy-internity">{{ t('chats.roomInfo.media') }}</p>
          <div class="flex flex-wrap gap-1.5">
            <Button
              v-for="option in CHAT_MEDIA_TYPE_OPTIONS"
              :key="option.value"
              type="button"
              :variant="mediaType === option.value ? 'teal' : 'secondary'"
              size="xs"
              class="rounded-full"
              @click="mediaType = option.value"
            >
              {{ t(`chats.roomInfo.mediaTypes.${option.value}`) }}
            </Button>
          </div>
          <div v-if="isLoadingMedia" class="flex justify-center py-4"><Loader2 class="w-5 h-5 animate-spin text-teal-internity" /></div>
          <p v-else-if="mediaItems.length === 0" class="py-4 text-center text-xs text-slate-500">{{ t('chats.roomInfo.noMedia') }}</p>
          <div v-else class="grid grid-cols-3 gap-2">
            <template v-for="item in mediaItems" :key="item.id">
              <button
                v-if="item.message_type === 'image'"
                type="button"
                class="flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-slate-400 hover:border-teal-internity"
                :aria-label="item.attachment?.file_name ?? t('chats.roomInfo.imageAlt')"
                @click="openMediaImage(item.id)"
              >
                <img :src="resolveStorageUrl(item.attachment?.file_path)" :alt="item.attachment?.file_name ?? t('chats.roomInfo.imageAlt')" class="h-full w-full object-cover" />
              </button>
              <a
                v-else
                :href="resolveStorageUrl(item.attachment?.file_path)"
                target="_blank"
                rel="noopener noreferrer"
                class="flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-slate-400 hover:border-teal-internity"
              >
                <span class="flex flex-col items-center gap-1 px-1 text-center">
                  <FileText class="w-6 h-6" />
                  <span class="line-clamp-2 text-xs">{{ item.attachment?.file_name }}</span>
                </span>
              </a>
            </template>
          </div>
          <Button v-if="hasMoreMedia" type="button" variant="outline" size="sm" class="w-full" :disabled="isFetchingMoreMedia" @click="fetchMoreMedia()">
            <Loader2 v-if="isFetchingMoreMedia" class="w-4 h-4 animate-spin" />
            {{ t('chats.index.loadMore') }}
          </Button>
        </div>

        <div v-if="isGroup" class="space-y-2 border-t border-slate-200 pt-3">
          <div v-if="permissions?.can_leave" class="space-y-2">
            <div v-if="room.is_creator && successorOptions.length > 0" class="space-y-1">
              <p class="text-xs text-slate-500">{{ t('chats.roomInfo.successorHint') }}</p>
              <Select v-model="successorId">
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('chats.roomInfo.successorPlaceholder')" /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="member in successorOptions" :key="member.id" :value="String(member.id)">{{ member.full_name }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              variant="outline"
              class="w-full"
              :disabled="isLeaving || (room.is_creator && successorOptions.length > 0 && !successorId)"
              @click="handleLeave"
            >
              <Loader2 v-if="isLeaving" class="w-4 h-4 animate-spin" />
              <DoorOpen v-else class="w-4 h-4" />
              {{ t('chats.roomInfo.leaveGroup') }}
            </Button>
          </div>
          <Button v-if="permissions?.can_disband" type="button" variant="destructive" class="w-full" @click="handleDisband">
            <Trash2 class="w-4 h-4" /> {{ t('chats.roomInfo.disbandGroup') }}
          </Button>
        </div>
      </template>

      <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
    </DialogContent>
  </Dialog>
</template>
