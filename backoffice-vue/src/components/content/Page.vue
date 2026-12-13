<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useContentStore } from '@/stores/content';
import { useCultureStore } from '@/stores/culture';
import { MediaPicker, UmbracoTextBox, UmbracoDatePicker } from '@/components';
import { NEWS_PROPS } from '@/constants';

const route = useRoute();
const store = useContentStore();
const cultureStore = useCultureStore();

// route.params.id can be string | string[] | undefined depending on router match
const pageId = computed(() => route.params.id as string | undefined);

const parentIdFromQuery = computed(() => route.query.parentId as string | undefined);

// Raw values array off currentItem same shape for a loaded page or a freshly initNewItem()'d blank one
const itemContent = computed(() => store.currentItem?.values ?? []);

// Pulls one field's value by alias + culture. Culture is fixed per alias here (not user-selectable)
function getFieldValue(alias: string, culture: string | null) {
                return itemContent.value.find(
                    (v: any) => v.alias === alias && (v.culture ?? null) === culture
                )?.value ?? null;
}

const heading = computed(() => getFieldValue(NEWS_PROPS.HEADING, cultureStore.selectedCulture));
const publishingDate = computed(() => getFieldValue(NEWS_PROPS.PUBLISHING_DATE, null));
const articleImage = computed(() => getFieldValue(NEWS_PROPS.ARTICLE_IMAGE, null));
const previewText = computed(() => getFieldValue(NEWS_PROPS.PREVIEW_TEXT, cultureStore.selectedCulture));
const author = computed(() => getFieldValue(NEWS_PROPS.AUTHOR, null));

// True after a failed save attempt with an empty heading; drives the inline hint
const showHeadingError = ref(false);

// Hide the hint as soon as the user types a heading
watch(heading, (value) => {
            if (value && String(value).trim()) showHeadingError.value = false;
});

// Returns true if the page can be saved otherwise shows the hint and returns false
function validate(): boolean {
            if (!heading.value || !String(heading.value).trim()) {
                showHeadingError.value = true;
                return false;
            }
            return true;
}

// Loads the real page when there's an id in the route otherwise resets currentItem to a blank newsPage.
watch([pageId, parentIdFromQuery], ([id, parentId]) => {
            // Start every loaded page without a leftover validation hint
            showHeadingError.value = false;

            if (id) {
                store.loadPage(id);
            } else if (parentId) {
                store.initNewItem(parentId);
            } else {
                store.currentItem = null;
            }
}, { immediate: true });

defineExpose({ validate });

</script>

<template>
    <div v-if="itemContent.length" class="mt-5 pb-3 mx-3 d-flex flex-column row-gap-3 rounded-2 shadow-sm">
        <div class="mt-3">
            <UmbracoTextBox :value="heading"
                            alias="heading"
                            :culture="cultureStore.selectedCulture"
                            label="Article name"
                            :class="{ 'mb-4': !showHeadingError }"
                            @update:value="store.updateValue('heading', $event, cultureStore.selectedCulture)" />

            <!-- Inline hint, shown after a save attempt with no heading -->
            <p v-if="showHeadingError" class="text-danger text-center m-0 mb-3">Heading is required.</p>
        </div>

        <UmbracoDatePicker :value="publishingDate"
                           alias="publishingDate"
                           label="Publishing Date"
                           @update:value="store.updateValue('publishingDate', $event, null)" />

        <MediaPicker :model-value="articleImage"
                     label="Article Image (for preview)"
                     class="mt-4"
                     @update:model-value="store.updateValue('articleImage', $event, null)" />

        <UmbracoTextBox :value="previewText"
                        alias="previewText"
                        :culture="cultureStore.selectedCulture"
                        label="Preview Text"
                        @update:value="store.updateValue('previewText', $event, cultureStore.selectedCulture)" />

        <UmbracoTextBox :value="author"
                        alias="author"
                        :culture="null"
                        label="Author"
                        @update:value="store.updateValue('author', $event, null)" />
    </div>
</template>

<style scoped>
    .shadow-sm {
        background: var(--color-white); 
        margin-top: var(--spacing-lg) !important;
        margin-bottom: var(--spacing-lg);
        margin-inline: max(var(--spacing-md), calc((100% - var(--content-narrow-width)) / 2)) !important;
        padding: var(--spacing-md) var(--spacing-md) 0;
        border: 1px solid var(--color-border-soft);
        border-radius: var(--radius-md) !important;
        box-shadow: var(--shadow-sm) !important;
        row-gap: var(--spacing-lg) !important;
    }

    .text-danger {
        font-size: var(--font-size-body);
        font-weight: 700;
    }

    @media (min-width: 768px) {
        .shadow-sm {
            padding: var(--spacing-lg) var(--spacing-lg) 0;
        }
    }
</style>