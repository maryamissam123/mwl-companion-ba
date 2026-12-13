<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ open: boolean; currentName: string; previewUrl?: string | null; title?: string }>()
const emit = defineEmits<{ save: [name: string]; close: [] }>()
const name = ref(props.currentName)

watch(() => props.currentName, value => { name.value = value })

function submit() {
            const nextName = name.value.trim()
            if (nextName) emit('save', nextName)
}
</script>

<template>
    <div v-if="open" class="rename-backdrop"
         @click.self="emit('close')">
        <form class="rename-popup"
              @submit.prevent="submit">
            <h2>{{ title ?? 'Rename' }}</h2>
            <img v-if="previewUrl"
                 class="rename-popup__preview"
                 :src="previewUrl"
                 alt="Selected image preview" />
            <label>
                Name
                <input v-model="name" type="text" autofocus />
            </label>
            <div class="rename-popup__actions">
                <button type="button"
                        @click="emit('close')">
                    Cancel
                </button>
                <button type="submit">Save</button>
            </div>
        </form>
    </div>
</template>

<style scoped>
    .rename-backdrop {
        position: fixed;
        inset: 0;
        z-index: 2000;
        display: grid;
        place-items: center;
        padding: var(--spacing-lg);
        background: var(--color-overlay);
    }

    .rename-popup {
        width: min(100%, 360px);
        padding: var(--spacing-lg);
        border: 1px solid var(--color-border-soft);
        border-radius: var(--radius-lg);
        background: var(--color-white);
        color: var(--color-text);
        box-shadow: var(--shadow-md);
    }

        .rename-popup h2 {
            margin: 0 0 var(--spacing-md);
            font-size: var(--font-size-subtitle);
        }

    .rename-popup__preview {
        display: block;
        width: 100%;
        max-height: 220px;
        margin-bottom: var(--spacing-md);
        border-radius: var(--radius-md);
        object-fit: contain;
        background: var(--color-bg-neutral);
    }

    .rename-popup label {
        display: grid;
        gap: var(--spacing-sm);
        color: var(--color-text-alt);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

    .rename-popup input {
        width: 100%;
        min-height: var(--touch-target);
        padding: 0 var(--spacing-md);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-white);
        color: var(--color-text);
    }

        .rename-popup input:focus-visible {
            outline: 2px solid var(--color-focus);
            outline-offset: 1px;
        }

    .rename-popup__actions {
        display: flex;
        justify-content: flex-end;
        gap: var(--spacing-sm);
        margin-top: var(--spacing-md);
    }

    .rename-popup button {
        min-height: var(--touch-target);
        padding: 0 var(--spacing-lg);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-white);
        color: var(--color-text);
        font-weight: 700;
    }

        .rename-popup button[type='submit'] {
            border-color: var(--color-success);
            background: var(--color-success);
            color: var(--color-on-primary);
        }
</style>