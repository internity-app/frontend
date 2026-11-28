<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { useI18n } from 'vue-i18n';
import { Check, Loader2, Pencil, Plus, Save, Trash2, X } from '@lucide/vue';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { confirmThen } from '@/lib/confirm';
import { flattenChatRooms } from '@/lib/domain/chat';
import { useChatFiltersQuery, useChatRoomsInfiniteQuery } from '@/hooks/Chat/chat.queries';
import {
  useCreateChatFilterMutation,
  useDeleteChatFilterMutation,
  useUpdateChatFilterMutation,
} from '@/hooks/Chat/chat.mutations';
import type { ChatFilter } from '@/types/Chat/chat';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const isOpen = computed(() => props.open);
const roomFilters = ref({ filter: 'all' as const });
const { data: roomsData, hasNextPage: hasMoreRooms, isFetchingNextPage: isFetchingMoreRooms, fetchNextPage: fetchMoreRooms } = useChatRoomsInfiniteQuery(roomFilters, isOpen);
const { data: filtersData } = useChatFiltersQuery();

const rooms = computed(() => flattenChatRooms(roomsData.value));
const filters = computed(() => filtersData.value?.data ?? []);

const { mutate: createFilter, isPending: isCreating } = useCreateChatFilterMutation();
const { mutate: updateFilter, isPending: isUpdating } = useUpdateChatFilterMutation();
const { mutate: deleteFilter } = useDeleteChatFilterMutation();

const formSchema = computed(() => z.object({
  name: z.string({ error: t('chats.filters.nameRequired') }).trim().min(1, t('chats.filters.nameRequired')).max(50, t('chats.filters.nameMax')),
  room_ids: z.array(z.number()),
}));

const form = useZodForm({
  schema: formSchema,
  initialValues: { name: '', room_ids: [] as number[] },
});

const editing = ref<ChatFilter | null>(null);
const isFormOpen = ref(false);

watch(
  () => props.open,
  (open) => {
    if (open) closeForm();
  }
);

const openCreate = () => {
  editing.value = null;
  form.resetForm({ values: { name: '', room_ids: [] } });
  isFormOpen.value = true;
};

const openEdit = (filter: ChatFilter) => {
  editing.value = filter;
  form.resetForm({ values: { name: filter.name, room_ids: [...filter.room_ids] } });
  isFormOpen.value = true;
};

const closeForm = () => {
  editing.value = null;
  isFormOpen.value = false;
};

const toggleRoom = (roomId: number) => {
  const current = form.values.room_ids ?? [];
  form.values.room_ids = current.includes(roomId) ? current.filter((id) => id !== roomId) : [...current, roomId];
};

const handleSubmit = form.handleSubmit((values) => {
  if (editing.value) {
    updateFilter({ filterId: editing.value.id, payload: values }, { onSuccess: closeForm });
  } else {
    createFilter(values, { onSuccess: closeForm });
  }
});

const handleDelete = (filter: ChatFilter) => {
  confirmThen({ title: t('chats.filters.deleteTitle'), message: t('chats.filters.deleteMessage', { name: filter.name }) }, () => deleteFilter(filter.id));
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('chats.filters.title') }}</DialogTitle>
        <DialogDescription>{{ t('chats.filters.description') }}</DialogDescription>
      </DialogHeader>

      <template v-if="!isFormOpen">
        <p v-if="filters.length === 0" class="py-4 text-center text-sm text-slate-500">{{ t('chats.filters.empty') }}</p>
        <div v-for="filter in filters" :key="filter.id" class="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-navy-internity">{{ filter.name }}</p>
            <p class="text-xs text-slate-500">{{ t('chats.filters.roomsCount', { count: filter.rooms_count }) }}</p>
          </div>
          <div class="flex gap-1">
            <Button type="button" variant="outline" size="icon" :title="t('chats.filters.edit')" @click="openEdit(filter)">
              <Pencil class="w-4 h-4" />
            </Button>
            <Button type="button" variant="destructive" size="icon" :title="t('chats.filters.delete')" @click="handleDelete(filter)">
              <Trash2 class="w-4 h-4" />
            </Button>
          </div>
        </div>
        <Button type="button" variant="navy" class="w-full" @click="openCreate">
          <Plus class="w-4 h-4" /> {{ t('chats.filters.add') }}
        </Button>
      </template>

      <form v-else class="space-y-4" @submit="handleSubmit">
        <div class="space-y-2">
          <Label>{{ t('chats.filters.nameLabel') }}</Label>
          <Input v-model="form.values.name" :placeholder="t('chats.filters.namePlaceholder')" />
        </div>

        <div class="space-y-1">
          <p class="text-sm font-medium">{{ t('chats.filters.roomsLabel') }}</p>
          <div class="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-1">
            <p v-if="rooms.length === 0" class="py-4 text-center text-xs text-slate-500">{{ t('chats.filters.noRooms') }}</p>
            <Button
              v-for="room in rooms"
              :key="room.id"
              type="button"
              variant="ghost"
              class="h-auto w-full justify-between px-2 py-1.5 font-normal"
              @click="toggleRoom(room.id)"
            >
              <span class="truncate">{{ room.name }}</span>
              <Check v-if="form.values.room_ids?.includes(room.id)" class="size-4 text-teal-internity" />
            </Button>
            <Button v-if="hasMoreRooms" type="button" variant="outline" size="sm" class="w-full" :disabled="isFetchingMoreRooms" @click="fetchMoreRooms()">
              <Loader2 v-if="isFetchingMoreRooms" class="w-4 h-4 animate-spin" />
              {{ t('chats.index.loadMore') }}
            </Button>
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <Button type="button" variant="outline" @click="closeForm">
            <X class="w-4 h-4" /> {{ t('chats.filters.cancel') }}
          </Button>
          <Button type="submit" variant="navy" :disabled="isCreating || isUpdating">
            <Loader2 v-if="isCreating || isUpdating" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('chats.filters.save') }}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
