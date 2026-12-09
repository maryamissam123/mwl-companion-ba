<script setup lang="ts">
    import { computed, ref, watch } from 'vue'

    const props = defineProps<{
        currentItem: {
            id: string
            name: string
            url?: string | null
            width?: number
            height?: number
            variants?: Array<{
                id: string
                name: string
                url?: string | null
                width?: number
                height?: number
            }>
        }
    }>()

    defineEmits<{
        back: []
    }>()

    const variantItems = computed(() => {
        if (props.currentItem.variants?.length) {
            return props.currentItem.variants
        }

        return [{
            id: props.currentItem.id,
            name: props.currentItem.name,
            url: props.currentItem.url ?? null,
            width: props.currentItem.width,
            height: props.currentItem.height,
        }]
    })

    const selectedVariantId = ref(variantItems.value[0]?.id ?? props.currentItem.id)

    watch(() => props.currentItem.id, () => {
        selectedVariantId.value = variantItems.value[0]?.id ?? props.currentItem.id
    }, { immediate: true })

    const selectedVariant = computed(() =>
        variantItems.value.find(item => item.id === selectedVariantId.value) ?? variantItems.value[0]
    )

    function aspectRatio(item: { width?: number; height?: number } | undefined, fallback = '16 / 9') {
        if (!item?.width || !item.height) return fallback
        return `${item.width} / ${item.height}`
    }
</script>

<template>
    <div class="media-detail">
        <button type="button" class="media-detail__back" @click="$emit('back')">
            &larr; Back to Media
        </button>

        <h1 class="media-detail__title">{{ currentItem.name }}</h1>

        <div class="media-detail__preview-block">
            <div class="media-detail__main" :style="{ aspectRatio: aspectRatio(selectedVariant) }">
                <img v-if="selectedVariant?.url" :src="selectedVariant.url" :alt="currentItem.name" />
                <div v-else class="media-detail__no-preview" aria-hidden="true"></div>
            </div>

            <div v-if="selectedVariant?.width && selectedVariant?.height" class="media-detail__meta">
                {{ selectedVariant.width }} × {{ selectedVariant.height }}px
            </div>
        </div>

        <div class="media-detail__variants" aria-label="Image variants">
            <button v-for="item in variantItems"
                    :key="item.id"
                    type="button"
                    class="media-detail__variant"
                    :class="{ active: item.id === selectedVariantId }"
                    @click="selectedVariantId = item.id">
                <div class="media-detail__variant-preview" :style="{ aspectRatio: aspectRatio(item, '4 / 3') }">
                    <img v-if="item.url" :src="item.url" :alt="item.name" />
                    <div v-else class="media-detail__no-preview" aria-hidden="true"></div>
                </div>

                <div class="media-detail__variant-info">
                    <span class="media-detail__variant-name">{{ item.name }}</span>
                    <span v-if="item.width && item.height" class="media-detail__variant-size">
                        {{ item.width }} × {{ item.height }}px
                    </span>
                </div>
            </button>
        </div>
    </div>
</template>

<style scoped>
    .media-detail {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        padding: var(--spacing-lg);
        max-width: 1200px;
        margin: 0 auto;
    }

    .media-detail__back {
        align-self: flex-start;
        background: none;
        border: none;
        color: var(--color-primary-emphasis);
        padding: 0;
        font-size: var(--font-size-body);
        cursor: pointer;
    }

    .media-detail__title {
        font-size: clamp(1.4rem, 2vw, 2rem);
        margin: 0;
        word-break: break-word;
    }

    .media-detail__preview-block {
        display: flex;
        flex-direction: column;
        gap: 0.8rem;
    }

    .media-detail__main {
        width: 100%;
        border-radius: 10px;
        overflow: hidden;
        background: #f2f2f2;
        box-shadow: 0 10px 24px rgba(0, 0, 0, 0.06);
    }

    .media-detail__main img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center;
        display: block;
    }

    .media-detail__meta {
        font-size: 1rem;
        color: #3a3a3a;
        margin: 0;
        font-weight: 500;
    }

    .media-detail__variants {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(112px, 1fr));
        gap: 0.75rem;
        align-items: stretch;
    }

    .media-detail__variant {
        display: flex;
        flex-direction: column;
        border: 1px solid rgba(0, 0, 0, 0.12);
        border-radius: 8px;
        background: #f3f3f3;
        padding: 0.35rem;
        cursor: pointer;
        text-align: left;
        transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
    }

    .media-detail__variant:hover {
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
        transform: translateY(-1px);
    }

    .media-detail__variant.active {
        border-color: #1c6fe2;
        box-shadow: 0 0 0 2px rgba(28, 111, 226, 0.08);
    }

    .media-detail__variant-preview {
        width: 100%;
        border-radius: 6px;
        overflow: hidden;
        background: rgba(0, 0, 0, 0.02);
        margin-bottom: 0.35rem;
    }

    .media-detail__variant-preview img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center;
        display: block;
    }

    .media-detail__variant-info {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
        min-height: 2.4rem;
    }

    .media-detail__variant-name {
        font-size: 0.85rem;
        font-weight: 600;
        color: #1d1d1d;
        line-height: 1.2;
    }

    .media-detail__variant-size {
        font-size: 0.7rem;
        color: #5d5d5d;
    }

    .media-detail__no-preview {
        width: 100%;
        height: 100%;
        background: repeating-conic-gradient(#dfe3e8 0 25%, #f7f8fa 0 50%) 50%/12px 12px;
    }

    @media (max-width: 767px) {
        .media-detail {
            padding: var(--spacing-md);
        }

        .media-detail__variants {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.5rem;
        }

        .media-detail__variant {
            padding: 0.4rem;
        }

        .media-detail__variant-name {
            font-size: 0.78rem;
        }
    }
</style>