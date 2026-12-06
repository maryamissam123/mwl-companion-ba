<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import { useCultureStore } from '@/stores/culture';

const cultureStore = useCultureStore();

onMounted(() => {
            cultureStore.fetchCultures();
            document.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
            document.removeEventListener('keydown', onKeydown);
});

// Display name for the current selection falls back to the raw isoCode if the fetched list hasn't loaded yet or doesn't include a match
const currentLabel = computed(() => {
            const match = cultureStore.availableCultures.find((c: any) => c.isoCode === cultureStore.selectedCulture);
            return match?.name ?? cultureStore.selectedCulture;
});

const currentCode = computed(() => cultureStore.selectedCulture.split('-')[0].toUpperCase());

const open = ref(false);

function onKeydown(event: KeyboardEvent) {
            if (event.key === 'Escape') open.value = false;
}

function selectCulture(isoCode: string) {
            cultureStore.setCulture(isoCode);
            open.value = false;
}
</script>

<template>
    <div class="lang-switcher-wrapper" :class="{ 'lang-switcher-wrapper--open': open }">
        <button type="button"
                class="lang-switcher"
                :aria-expanded="open"
                aria-haspopup="listbox"
                :aria-label="`Change language, current language: ${currentLabel}`"
                :title="currentLabel"
                @click="open = !open">
            <i class="bi bi-globe lang-switcher__globe" aria-hidden="true"></i>
            <span class="lang-switcher__code">{{ currentCode }}</span>
            <i class="bi bi-chevron-down lang-switcher__chevron"
               :class="{ 'lang-switcher__chevron--open': open }"
               aria-hidden="true"></i>
        </button>

        <div v-if="open" class="lang-switcher__backdrop" @click="open = false"></div>

        <ul v-if="open" class="lang-switcher__menu" role="listbox">
            <li v-for="culture in cultureStore.availableCultures" :key="culture.isoCode" role="none">
                <button type="button"
                        role="option"
                        class="lang-switcher__option"
                        :class="{ 'lang-switcher__option--active': culture.isoCode === cultureStore.selectedCulture }"
                        :aria-selected="culture.isoCode === cultureStore.selectedCulture"
                        @click="selectCulture(culture.isoCode)">
                    <span>{{ culture.name }}</span>
                    <i v-if="culture.isoCode === cultureStore.selectedCulture"
                       class="bi bi-check-lg"
                       aria-hidden="true"></i>
                </button>
            </li>
        </ul>
    </div>
</template>

<style scoped>
    .lang-switcher-wrapper {
        position: relative;
        z-index: 0;
        display: flex;
        justify-content: flex-end;
        margin: var(--spacing-sm) var(--spacing-md);
    }

    .lang-switcher-wrapper--open {
        z-index: 1001;
    }

    .lang-switcher {
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        min-width: 76px;
        min-height: 36px;
        padding: 0 var(--spacing-md);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-pill);
        background: var(--color-white);
        color: var(--color-text);
        cursor: pointer;
        font-family: var(--font-main);
        font-size: var(--font-size-small);
        font-weight: 700;
        transition: background var(--transition-fast);
    }

        .lang-switcher:hover {
            background: var(--color-bg-neutral);
        }

        .lang-switcher:focus-visible {
            outline-offset: -2px;
        }

    .lang-switcher__globe {
        color: var(--color-primary-emphasis);
        font-size: var(--font-size-body);
        line-height: 1;
    }

    .lang-switcher__code {
        letter-spacing: 0.04em;
    }

    .lang-switcher__chevron {
        color: var(--color-text-muted);
        transition: transform var(--transition-base);
    }

    .lang-switcher__chevron--open {
        transform: rotate(180deg);
    }

    .lang-switcher__backdrop {
        position: fixed;
        inset: 0;
        z-index: 1000;
        background: var(--color-overlay);
    }

    .lang-switcher__menu {
        position: absolute;
        top: calc(100% + var(--spacing-sm));
        right: 0;
        z-index: 1002;
        width: min(280px, calc(100vw - var(--spacing-lg) - var(--spacing-lg)));
        max-height: 60vh;
        max-height: 60dvh;
        margin: 0;
        padding: var(--spacing-sm);
        overflow-y: auto;
        overscroll-behavior: contain;
        background: var(--color-white);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        box-shadow: var(--shadow-md);
        list-style: none;
    }

    .lang-switcher__option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--spacing-md);
        width: 100%;
        min-height: var(--touch-target);
        padding: 0 var(--spacing-lg);
        border: 0;
        border-radius: var(--radius-sm);
        background: none;
        color: var(--color-text);
        font-family: var(--font-main);
        font-size: var(--font-size-body);
        text-align: left;
    }

    @media (hover: hover) {
        .lang-switcher__option:not(.lang-switcher__option--active):hover {
            background: var(--color-bg-neutral);
        }
    }

    .lang-switcher__option:not(.lang-switcher__option--active):active {
        background: var(--color-border-soft);
    }

    .lang-switcher__option--active {
        background: var(--color-primary-emphasis);
        box-shadow: inset 0 0 0 2px var(--color-focus);
        color: var(--color-white);
        font-weight: 700;
    }

        .lang-switcher__option--active i {
            color: var(--color-white);
        }
</style>