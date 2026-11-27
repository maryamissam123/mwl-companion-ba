import { defineStore } from 'pinia';
import { ref } from 'vue';
import { getLanguages } from '@/services/umbracoApi';
import { useInstanceStore } from '@/stores/instance';
import { DEFAULT_CULTURE } from '@/constants';

// Global culture selection 
export const useCultureStore = defineStore('culture', () => {
    const instanceStore = useInstanceStore();
    const availableCultures = ref<any[]>([]);
    const selectedCulture = ref(DEFAULT_CULTURE);

    const isLoaded = ref(false);

    async function fetchCultures() {
        if (isLoaded.value) return; // only fetch once per session
        if (!instanceStore.selectedInstance) return;

        const data = await getLanguages(instanceStore.selectedInstance);
        availableCultures.value = data.items; 
        isLoaded.value = true;
    }

    function setCulture(isoCode: string) {
        selectedCulture.value = isoCode;
    }

    return { availableCultures, selectedCulture, isLoaded, fetchCultures, setCulture };
});