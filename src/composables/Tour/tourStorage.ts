import type { TourDefinition } from '@/types/Tour/tour';

const seenKey = (userId: number, tour: TourDefinition) => `internity_tour:${userId}:${tour.id}:v${tour.version}`;
const disabledKey = (userId: number) => `internity_tour:${userId}:disabled`;

const read = (key: string) => {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};

const write = (key: string) => {
  try {
    localStorage.setItem(key, '1');
  } catch {
    return;
  }
};

export const isTourSeen = (userId: number, tour: TourDefinition) => read(seenKey(userId, tour));
export const markTourSeen = (userId: number, tour: TourDefinition) => write(seenKey(userId, tour));
export const areToursDisabled = (userId: number) => read(disabledKey(userId));
export const disableTours = (userId: number) => write(disabledKey(userId));
