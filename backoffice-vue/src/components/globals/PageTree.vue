<script setup lang="ts">
// PageTree fetches and displays the root pages on load
            import { onMounted, watch, computed } from 'vue';
            import PageTreeItem from '@/components/globals/PageTreeItem.vue';
            import { useRoute } from 'vue-router';
            import { useContentStore } from '@/stores/content';
            import { useMediaStore } from '@/stores/media';
            import { useUiStore } from '@/stores/ui';
            import { hidesChildren } from '@/utils/treeHelper';

            const route = useRoute();
            const contentStore = useContentStore();
            const mediaStore = useMediaStore();
            const uiStore = useUiStore();

            // Point to the correct store based on current route section
            const activeStore = computed(() => {
                return route.path.startsWith('/media') ? mediaStore : contentStore
            })


            async function loadActiveTree() {
                await activeStore.value.fetchRootItems()
                await activeStore.value.fetchRecycleItems()

                for (const page of activeStore.value.items) {
                    // Collection pages list their own children
                    if (hidesChildren(page)) continue
                    await activeStore.value.fetchItemChildren(page.id)
                }
            }

            // Fetch when component loads
            onMounted(loadActiveTree)
            watch(() => route.path, loadActiveTree)
            watch(() => uiStore.isDrawerOpen, isOpen => {
                if (isOpen) activeStore.value.fetchRecycleItems()
            })

            watch(() => route.params.id, () => {
                if (uiStore.isDrawerOpen) uiStore.toggleDrawer()
            })

            // Watch route param and delegate fetching to the active store
            watch(() => route.params.id, async (id) => {
                if (id) {
                    // Resolve array vs string safely without using 'as string'
                    const singleId = Array.isArray(id) ? id[0] : id

                    await activeStore.value.loadPage(singleId)
                } else {
                    // Clear state when no page is selected
                    activeStore.value.currentItem = null
                    activeStore.value.ancestors = []
                }
            }, { immediate: true });

</script>

<template>
    <button type="button"
            class="tree-bar"
            :aria-expanded="uiStore.isDrawerOpen"
            aria-controls="page-tree-drawer"
            @click="uiStore.toggleDrawer">
        <i class="bi bi-diagram-3 tree-bar__icon" aria-hidden="true"></i>
        <span class="tree-bar__title">
            {{ route.path.startsWith('/media') ? 'Pick media' : activeStore.breadcrumb }}
        </span>
        <i class="bi bi-chevron-down tree-bar__chevron"
           :class="{ 'tree-bar__chevron--open': uiStore.isDrawerOpen }"
           aria-hidden="true"></i>
    </button>

    <Transition name="fade">
        <div v-show="uiStore.isDrawerOpen" class="tree-backdrop" @click="uiStore.toggleDrawer"></div>
    </Transition>

    <Transition name="slide">
        <div v-show="uiStore.isDrawerOpen" id="page-tree-drawer" class="tree-drawer">
            <!-- Loop through each root page and display its name -->
            <ul class="tree-list">
                <PageTreeItem v-for="item in activeStore.items"
                              :key="item.id"
                              :page="item"
                              :store="activeStore" />
            </ul>
            <section class="recycle-bin" aria-labelledby="recycle-bin-title">
                <div class="recycle-bin__header">
                    <h2 id="recycle-bin-title" class="recycle-bin__title">
                        <i class="bi bi-trash3" aria-hidden="true"></i>
                        <span>Recycle Bin</span>
                    </h2>
                    <span class="recycle-bin__count">{{ activeStore.recycleItems.length }}</span>
                </div>
                <p v-if="activeStore.recycleItems.length === 0" class="recycle-bin__empty">
                    No deleted items
                </p>
                <ul v-else class="recycle-bin__list">
                    <PageTreeItem v-for="item in activeStore.recycleItems"
                                  :key="item.id"
                                  :page="item"
                                  :store="activeStore"
                                  :is-recycle-item="true" />
                </ul>
            </section>
        </div>
    </Transition>
</template>

<style scoped>
    .tree-bar {
        position: sticky;
        top: var(--navbar-offset);
        z-index: 1020;
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        width: 100%;
        height: var(--treebar-height);
        padding: 0 var(--spacing-md);
        border: 0;
        border-bottom: 1px solid var(--color-border);
        background: var(--color-white);
        color: var(--color-text);
        text-align: left;
        font-size: 13px;
    }

    .tree-bar__icon {
        flex-shrink: 0;
        color: var(--color-primary-emphasis);
        font-size: 18px;
    }

    .tree-bar__title {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        font-weight: 700;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .tree-bar__chevron {
        flex-shrink: 0;
        color: var(--color-text-muted);
        transition: transform var(--transition-base);
    }

    .tree-bar__chevron--open {
        transform: rotate(180deg);
    }

    .tree-drawer {
        position: fixed;
        top: calc(var(--navbar-offset) + var(--treebar-height));
        left: 0;
        z-index: 1015;
        width: min(100%, 400px);
        max-height: calc(100vh - var(--navbar-offset) - var(--treebar-height));
        max-height: calc(100dvh - var(--navbar-offset) - var(--treebar-height));
        overflow-y: auto;
        overscroll-behavior: contain;
        background: var(--color-white);
        box-shadow: var(--shadow-md);
    }

    .tree-backdrop {
        position: fixed;
        top: calc(var(--navbar-offset) + var(--treebar-height));
        right: 0;
        bottom: 0;
        left: 0;
        z-index: 1010;
        background: var(--color-overlay);
    }

    .tree-list {
        margin: 0;
        padding: var(--spacing-sm) var(--spacing-sm) 0;
        list-style: none;
    }

    .recycle-bin {
        margin: var(--spacing-md) var(--spacing-sm) calc(var(--spacing-md) + env(safe-area-inset-bottom, 0px));
        padding-top: var(--spacing-md);
        border-top: 1px solid var(--color-border);
    }

    .recycle-bin__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: var(--touch-target);
        padding: 0 var(--spacing-md);
        border-radius: var(--radius-sm);
        background: var(--color-bg-neutral);
        color: var(--color-text-alt);
    }

    .recycle-bin__title {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        margin: 0;
        font-size: var(--font-size-body);
        font-weight: 700;
    }

        .recycle-bin__title i {
            color: var(--color-danger);
        }

    .recycle-bin__count {
        min-width: 1.5rem;
        padding: 0.1rem 0.4rem;
        border-radius: 999px;
        background: var(--color-white);
        color: var(--color-text-alt);
        font-size: var(--font-size-caption);
        text-align: center;
    }

    .recycle-bin__list {
        max-height: 12rem;
        margin: var(--spacing-sm) 0 0;
        padding: 0;
        overflow-y: auto;
        list-style: none;
    }

    .recycle-bin__empty {
        margin: var(--spacing-sm) var(--spacing-md) 0;
        color: var(--color-text-muted);
        font-size: var(--font-size-body);
    }

    .slide-enter-active,
    .slide-leave-active {
        overflow: hidden;
        transition: max-height 0.25s ease;
    }

    .slide-enter-from,
    .slide-leave-to {
        max-height: 0;
    }

    .fade-enter-active,
    .fade-leave-active {
        transition: opacity 0.2s ease;
    }

    .fade-enter-from,
    .fade-leave-to {
        opacity: 0;
    }
</style>