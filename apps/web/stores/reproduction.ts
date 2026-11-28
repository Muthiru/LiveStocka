import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { BreedingEvent } from '~/composables/useBreedingEvents';
import { useBreedingEvents as useBreedingEventsComposable } from '~/composables/useBreedingEvents';

export const useReproductionStore = defineStore('reproduction', () => {
  const breedingEvents = ref<BreedingEvent[]>([]);
  const { fetchBreedingEvents: fetchEvents, createBreedingEvent, addBreedingEvent } = useBreedingEventsComposable();

  /**
   * Fetch breeding events for the current user's farm
   * Uses the composable which calls Vercel API routes
   */
  const fetchBreedingEvents = async () => {
    await fetchEvents();
  };

  /**
   * Create a new breeding event
   * @param eventData - Breeding event data
   */
  const createEvent = async (eventData: {
    cow_id: string;
    partner_id: string;
    date_bred: string;
    notes?: string;
  }) => {
    await createBreedingEvent({
      cow_id: eventData.cow_id,
      sire_id: eventData.partner_id,
      attempt_time: eventData.date_bred,
      notes: eventData.notes
    });
  };

  return {
    breedingEvents,
    fetchBreedingEvents,
    createEvent,
    addBreedingEvent
  };
});
