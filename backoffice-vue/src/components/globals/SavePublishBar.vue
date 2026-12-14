<script setup lang="ts">
import { ref, computed, onBeforeUnmount } from 'vue'; 
import { useContentStore } from '@/stores/content';
import { useCultureStore } from '@/stores/culture'
import { getVariantForCulture } from '@/utils/cultureHelper'
import { PUBLISHED_STATES, SAVE_FEEDBACK_MS } from '@/constants';

const store = useContentStore();
const cultureStore = useCultureStore()

const props = defineProps<{
                validate?: () => boolean;
                onSave: () => Promise<string | undefined>;
}>();

const activeAction = ref<'save' | 'publish' | 'unpublish' | null>(null);

const doneAction = ref<'save' | 'publish' | 'unpublish' | null>(null);
let doneTimer: ReturnType<typeof setTimeout> | undefined; 

// Shows "<label> ✓" on the given button for SAVE_FEEDBACK_MS
function flashDone(action: 'save' | 'publish' | 'unpublish') {
                clearTimeout(doneTimer);
                doneAction.value = action;
                doneTimer = setTimeout(() => { doneAction.value = null }, SAVE_FEEDBACK_MS);
}

onBeforeUnmount(() => clearTimeout(doneTimer));

const isPublished = computed(() =>
            PUBLISHED_STATES.includes(
                getVariantForCulture(store.currentItem?.variants, cultureStore.selectedCulture)?.state
            )
)

async function handleSave(publish = false) {
                if (props.validate && !props.validate()) return;

                // Save and publish runs as one user action, so it's labeled 'publish' throughout the button they clicked is the one that shows feedback
                const action = publish ? 'publish' : 'save';
                activeAction.value = action;
                doneAction.value = null;

                try {
                    const id = await props.onSave();
                    if (publish && id) await store.publishItem(id);
                    // Only flash success if we got an id back
                    if (id) flashDone(action);
                } catch {
                } finally {
                    activeAction.value = null;
                }
}

async function handleUnpublish() {
                if (!store.currentItem?.id) return;

                activeAction.value = 'unpublish';
                doneAction.value = null;

                try {
                    await store.unpublishItem(store.currentItem.id);
                    flashDone('unpublish');
                } catch {
                } finally {
                    activeAction.value = null;
                }
}
</script>

<template>
    <div class="save-bar">
        <div class="save-bar-inner" :class="{ 'save-bar-inner--published': isPublished }">
            <!-- Error sits above the buttons so it can wrap on a narrow screen -->
            <p v-if="store.saveError" class="save-bar-error" role="alert">{{ store.saveError }}</p>

            <!-- Unpublish outlined red, less alarming next to the main actions -->
            <button v-if="isPublished" @click="handleUnpublish" :disabled="store.isSaving" class="sp-btn sp-btn--danger">
                {{ activeAction === 'unpublish' ? 'Working...' : doneAction === 'unpublish' ? 'Unpublished ✓' : 'Unpublish' }}
            </button>
            <!-- Save light button with green text, like "Save…" in backoffice -->
            <button @click="handleSave(false)" :disabled="store.isSaving" class="sp-btn sp-btn--secondary">
                {{ activeAction === 'save' ? 'Working...' : doneAction === 'save' ? 'Saved ✓' : 'Save' }}
            </button>
            <!-- Save and publish solid green, like "Save and publish…" in backoffice -->
            <button @click="handleSave(true)" :disabled="store.isSaving" class="sp-btn sp-btn--positive">
                {{ activeAction === 'publish' ? 'Working...' : doneAction === 'publish' ? 'Published ✓' : 'Save and publish' }}
            </button>
        </div>
    </div>
</template>

<style scoped>
    .save-bar {
        width: min(calc(100% - var(--spacing-xl)), var(--content-narrow-width));
        margin: var(--spacing-lg) auto var(--spacing-2xl);
        box-sizing: border-box;
    }

    .save-bar-inner {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--spacing-md); 
    }

    .save-bar-inner--published {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.35fr);
    }

    .save-bar-error {
        grid-column: 1 / -1;
        margin: 0;
        color: var(--color-danger);
        font-size: var(--font-size-body);
        font-weight: 700; 
    }

    .sp-btn {
        min-width: 0;
        min-height: 48px;
        padding: var(--spacing-sm);
        border: 1px solid;
        border-radius: var(--radius-pill);
        font-size: clamp(13px, 3.6vw, var(--font-size-body));
        font-weight: 700;
        line-height: 1.25;
        box-shadow: var(--shadow-sm); 
        transition: background-color var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast), transform var(--transition-fast), box-shadow var(--transition-fast); /* CHANGED: transform og box-shadow er med */
    }

        .sp-btn:focus-visible {
            outline: 2px solid var(--color-focus);
            outline-offset: 2px;
        }

        .sp-btn:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: var(--shadow-md);
        }

        .sp-btn:active:not(:disabled) {
            transform: translateY(0);
            box-shadow: var(--shadow-sm);
        }

        .sp-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            box-shadow: none; 
        }

    .sp-btn--secondary {
        border-color: var(--color-border);
        background: var(--color-white);
        color: var(--color-text);
    }

        .sp-btn--secondary:hover:not(:disabled) {
            border-color: var(--color-text-muted);
            background: var(--color-bg-neutral);
        }

    .sp-btn--positive {
        border-color: var(--color-success);
        background: var(--color-success);
        color: var(--color-white);
    }

        .sp-btn--positive:hover:not(:disabled) {
            border-color: var(--color-success-hover);
            background: var(--color-success-hover);
        }

    .sp-btn--danger {
        border-color: var(--color-danger);
        background: var(--color-white);
        color: var(--color-danger);
    }

        .sp-btn--danger:hover:not(:disabled) {
            background: var(--color-danger);
            color: var(--color-white);
        }

    @media (min-width: 768px) {
        .sp-btn {
            min-height: var(--touch-target);
            padding: 0 var(--spacing-lg);
            font-size: var(--font-size-body);
        }
    }
</style>