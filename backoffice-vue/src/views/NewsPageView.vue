<script setup lang="ts">
                // NewsPageView used for viewing and making new newspages / blogs. 
                import { ref, computed } from 'vue';
                import { useRoute, useRouter } from 'vue-router';
                import { useContentStore } from '@/stores/content';
                import { SavePublishBar, LanguageSwitcher, ContentBlocks, ContentInfo, Page } from '@/components';

                const route = useRoute();
                const router = useRouter();
                const store = useContentStore();

                const pageId = computed(() => route.params.id as string | undefined);
                const parentIdFromQuery = computed(() => route.query.parentId as string | undefined);

                // which tab is open. Info only exists for pages that are already created.
                const tab = ref<'content' | 'info'>('content');
                const showInfo = computed(() => tab.value === 'info' && !!pageId.value);

                // Template ref to reach Page's exposed validate()
                const articleEditor = ref<InstanceType<typeof Page> | null>(null);

                // Template ref to reach ContentBlocks' exposed syncNewArticleBlocks()
                const contentBlocks = ref<InstanceType<typeof ContentBlocks> | null>(null);

                function validateArticle(): boolean {
                    return articleEditor.value?.validate() ?? true;
                }

                async function saveArticle(): Promise<string | undefined> {
                    if (pageId.value) {
                        // Normal save, no grid rebuild (it would overwrite the real grid)
                        await store.saveItem();
                        return pageId.value;
                    }

                    const parentId = parentIdFromQuery.value;
                    if (!parentId) {
                        store.saveError = 'No parent container specified — cannot create page.';
                        return undefined;
                    }

                    // Build the grid into currentItem.values right before creating (new pages only)
                    contentBlocks.value?.syncNewArticleBlocks();

                    const newId = await store.createItem(parentId);
                    if (newId) router.push({ name: 'NewsPage', params: { id: newId } });
                    return newId;
                }
</script>

<template>
    <LanguageSwitcher />

    <!-- Content / Info tabs, only for existing pages -->
    <nav v-if="pageId" class="page-tabs" aria-label="Page views">
        <button type="button"
                class="page-tab"
                :class="{ 'page-tab--active': tab === 'content' }"
                :aria-current="tab === 'content' ? 'page' : undefined"
                @click="tab = 'content'">
            <i class="bi bi-file-earmark-text" aria-hidden="true"></i>
            Content
        </button>
        <button type="button"
                class="page-tab"
                :class="{ 'page-tab--active': tab === 'info' }"
                :aria-current="tab === 'info' ? 'page' : undefined"
                @click="tab = 'info'">
            <i class="bi bi-info-circle" aria-hidden="true"></i>
            Info
        </button>
    </nav>

    <!-- v-show keeps the editors mounted, so unsaved edits survive a switch to Info -->
    <div v-show="!showInfo" class="content-view">
        <Page ref="articleEditor" />
        <ContentBlocks ref="contentBlocks" />
    </div>

    <ContentInfo v-if="showInfo" />

    <SavePublishBar v-show="!showInfo" :validate="validateArticle" :on-save="saveArticle" />
</template>

<style scoped>
    .page-tabs {
        display: flex;
        background: var(--color-white);
        border-bottom: 1px solid var(--color-border);
    }

    .page-tab {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: 1;
        gap: var(--spacing-sm);
        min-height: var(--touch-target);
        padding: 0 var(--spacing-md);
        border: 0;
        border-bottom: 4px solid transparent;
        background: none;
        color: var(--color-text-muted);
        font-family: var(--font-main);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

    .page-tab--active {
        border-bottom-color: var(--color-accent);
        color: var(--color-text);
    }

    @media (hover: hover) {
        .page-tab:not(.page-tab--active):hover {
            background: var(--color-bg-neutral);
        }
    }

    @media (min-width: 768px) {
        .page-tab {
            flex: 0 0 auto;
            min-width: 140px;
        }
    }
</style>