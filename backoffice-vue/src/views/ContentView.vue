<script setup lang="ts">
    // ContentView shows content blocks for the selected page, or the article list for a container. Owns the save bar for ordinary pages.
    import { computed } from 'vue';
    import { useRoute } from 'vue-router';
    import { useContentStore } from '@/stores/content';
    import { SavePublishBar, LanguageSwitcher, ContentBlocks, NewsContainer } from '@/components';

    const route = useRoute();
    const store = useContentStore();

    const isCollection = computed(() =>
        store.currentItem?.id === route.params.id
        && store.currentItem?.documentType?.collection != null
    );

    // Saves the currently loaded ordinary page
    async function saveContent(): Promise<string | undefined> {
        const id = route.params.id as string | undefined;
        if (!id) {
            store.saveError = 'No page selected — nothing to save.';
            return undefined;
        }

        await store.saveItem();
        return id;
    }
</script>

<template>
    <LanguageSwitcher />

    <div class="content-view">
        <NewsContainer v-if="isCollection" />
        <div v-else>
            <ContentBlocks />
        </div>
    </div>

    <SavePublishBar v-if="route.params.id && !isCollection" :on-save="saveContent" />
</template>