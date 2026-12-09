<script setup lang="ts">
import { ref, watch } from 'vue'

// single grid item: thumbnail or placeholder, a folder icon for folders, and the filename below.
const props = defineProps<{
      id: string
      name: string
      thumbnailUrl?: string | null
      isFolder?: boolean
}>()

const imageFailed = ref(false)
watch(() => props.thumbnailUrl, () => { imageFailed.value = false })

defineEmits<{ click: [] }>()
</script>

<template>
    <button type="button" class="media-card" :title="name" @click="$emit('click')">
        <div :class="['media-card__thumb', { 'media-card__thumb--checker': !isFolder }]">
            <img v-if="thumbnailUrl && !imageFailed"
                 :src="thumbnailUrl"
                 :alt="name"
                 loading="lazy"
                 @error="imageFailed = true" />
            <div v-else-if="isFolder" class="media-card__folder">
                <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                    <path d="M4 6a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z" />
                </svg>
            </div>
        </div>
        <span class="media-card__name">{{ name }}</span>
    </button>
</template>

<style scoped>
    .media-card {
        display: flex;
        flex-direction: column;
        width: 100%;
        padding: 0;
        overflow: hidden;
        border: 1px solid var(--color-border-soft);
        border-radius: var(--radius-md);
        background: var(--color-white);
        box-shadow: var(--shadow-sm);
        text-align: left;
        cursor: pointer;
        transition: border-color var(--transition-fast), box-shadow var(--transition-base);
    }

    @media (hover: hover) {
        .media-card:hover {
            border-color: var(--color-primary-emphasis);
            box-shadow: var(--shadow-md);
        }
    }

    .media-card:active {
        border-color: var(--color-primary-emphasis);
    }

    .media-card__thumb {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        aspect-ratio: 4 / 3;
        overflow: hidden;
    }
    .media-card__thumb--checker {
        background-color: var(--color-white);
        background-image: linear-gradient(45deg, var(--color-checker) 25%, transparent 25%), linear-gradient(-45deg, var(--color-checker) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--color-checker) 75%), linear-gradient(-45deg, transparent 75%, var(--color-checker) 75%);
        background-size: 16px 16px;
        background-position: 0 0, 0 8px, 8px -8px, -8px 0;
    }

    .media-card__thumb img {
        width: 100%;
        height: 100%;
        object-fit: contain;
    }

    .media-card__folder {
        color: var(--color-text);
    }

    .media-card__name {
        padding: var(--spacing-md);
        border-top: 1px solid var(--color-border-soft);
        background: var(--color-white);
        color: var(--color-text);
        font-size: var(--font-size-body);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
</style>