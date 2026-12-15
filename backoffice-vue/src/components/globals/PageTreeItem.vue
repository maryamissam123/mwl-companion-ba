<script setup lang="ts">
            // PageTreeItem recursive component that renders a page and its children
            import { useRoute, useRouter } from 'vue-router'
            import { useUiStore } from '@/stores/ui';
            import { computed, ref } from 'vue';
            import { resolveIcon } from '@/utils/iconHelper';
            import { hidesChildren } from '@/utils/treeHelper';
            import { getPublicationColor } from '@/utils/publicationHelper';
            import Rename from '@/components/globals/Rename.vue';

            const route = useRoute();
            const router = useRouter();
            const uiStore = useUiStore();
            const isMedia = computed(() => route.path.startsWith('/media'));
            const deleteConfirmationOpen = ref(false);

            const props = defineProps<{
                // The page item this component instance renders
                page: any
                // The active store passed down from PageTreeDrawer so this component is store-agnostic
                store: any
                isRecycleItem?: boolean
            }>()

            // Derive the route name based on the current section
            const routeName = computed(() => {
                return route.path.startsWith('/media') ? 'Media' : 'Content'
            })

            // Whether this item gets an expand arrow. Collection pages list their children in their own view, so they're not expandable, except in the recycle bin, where trashed
            // containers can still be opened.
            const canExpand = computed(() =>
                props.page.hasChildren && (props.isRecycleItem || !hidesChildren(props.page))
            )

            // Only documents have a publish state — media items have no `state` field at all, so the status line only ever shows for non-media tree items.
            const statusColor = computed(() =>
                !isMedia.value ? getPublicationColor(props.page.variants?.[0]?.state) : null
            );

            // "PublishedPendingChanges" -> "Published Pending Changes"
            const statusLabel = computed(() =>
                (props.page.variants?.[0]?.state ?? '').replace(/([a-z])([A-Z])/g, '$1 $2')
            );

            // Resolve whichever icon type is available on this item
            const { icon, color } = resolveIcon(
                props.page.documentType?.icon ?? props.page.mediaType?.icon ?? null
            )

            // Called when user taps the arrow fetches children and toggles expanded state
            async function togglePage(pageId: string) {
                if (props.isRecycleItem) {
                    await props.store.fetchRecycleItemChildren(pageId)
                } else {
                    await props.store.fetchItemChildren(pageId)
                }
                uiStore.toggleExpanded(pageId)
            }

            async function renamePage(name: string) {
                await props.store.renameItem(props.page.id, name)
                uiStore.closeRename()
            }

            function deletePage() {
                deleteConfirmationOpen.value = true
            }

            async function confirmDeletePage() {
                await props.store.deleteItem(props.page.id)
                deleteConfirmationOpen.value = false
                if (route.params.id === props.page.id) {
                    await router.push({ name: routeName.value })
                }
            }

            async function restorePage() {
                await props.store.restoreItem(props.page.id)
            }
</script>

<template>
    <li class="tree-item">
        <div :class="['tree-row', { 'tree-row--active': !isRecycleItem && route.params.id === page.id }]">
            <!-- Only show expand button if the page has children and isn't a collection page -->
            <button v-if="canExpand"
                    type="button"
                    class="tree-arrow"
                    :aria-label="uiStore.expandedPages[page.id] ? 'Collapse' : 'Expand'"
                    :aria-expanded="!!uiStore.expandedPages[page.id]"
                    @click="togglePage(page.id)">
               
                <i :class="['bi', 'bi-chevron-right', 'tree-arrow__icon', { expanded: uiStore.expandedPages[page.id] }]"
                   aria-hidden="true"></i>
            </button>

            <!-- Invisible placeholder to keep alignment when no children -->
            <span v-else class="tree-arrow" aria-hidden="true"></span>

            <!-- Recycle bin items are displayed without navigating into trashed content. -->
            <RouterLink v-if="!isRecycleItem"
                        :to="{ name: routeName, params: { id: page.id } }"
                        class="tree-link">
                <i :class="['bi', icon, 'tree-icon']" :style="{ color: color }"></i>

                <!-- name + status stacked in two lines -->
                <span class="tree-text">
                    <span class="tree-name">{{ page.variants[0].name }}</span>

                    <span v-if="statusColor" class="tree-status">
                        <span class="status-dot" :style="{ backgroundColor: statusColor }" aria-hidden="true"></span>
                        {{ statusLabel }}
                    </span>
                </span>
            </RouterLink>
            <div v-else class="tree-link tree-link--static">
                <i :class="['bi', icon, 'tree-icon']" :style="{ color: color }"></i>
                <span class="tree-text">
                    <span class="tree-name tree-name--muted">{{ page.variants[0].name }}</span>
                </span>
            </div>

            <div v-if="!isRecycleItem" class="tree-actions">
                <button type="button"
                        class="tree-action"
                        aria-label="Rename"
                        title="Rename"
                        @click.stop="uiStore.openRename(page.id)">
                    <i class="bi bi-pencil-square" aria-hidden="true"></i>
                </button>

                <button type="button"
                        class="tree-action tree-action--danger"
                        aria-label="Delete"
                        title="Delete"
                        @click.stop="deletePage">
                    <i class="bi bi-trash" aria-hidden="true"></i>
                </button>
            </div>
            <button v-else
                    type="button"
                    class="tree-action tree-action--success"
                    aria-label="Restore"
                    title="Restore"
                    @click.stop="restorePage">
                <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
            </button>
        </div>

        <Rename v-if="!isRecycleItem" :open="uiStore.renameOpen === page.id"
                :current-name="page.variants[0].name"
                title="Rename"
                @close="uiStore.closeRename"
                @save="renamePage" />

        <div v-if="deleteConfirmationOpen"
             class="delete-confirmation-backdrop"
             @click.self="deleteConfirmationOpen = false">
            <section class="delete-confirmation"
                     role="alertdialog"
                     aria-modal="true"
                     :aria-labelledby="`delete-confirmation-title-${page.id}`"
                     :aria-describedby="`delete-confirmation-message-${page.id}`">
                <h2 :id="`delete-confirmation-title-${page.id}`">Move to Recycle Bin?</h2>
                <p :id="`delete-confirmation-message-${page.id}`">
                    This {{ isMedia ? 'media' : 'page' }} will be moved to the Recycle Bin and can be restored later. Continue?
                </p>
                <div class="delete-confirmation__actions">
                    <button type="button"
                            class="delete-confirmation__button"
                            @click="deleteConfirmationOpen = false">
                        Cancel
                    </button>
                    <button type="button"
                            class="delete-confirmation__button delete-confirmation__button--danger"
                            @click="confirmDeletePage">
                        Move to Recycle Bin
                    </button>
                </div>
            </section>
        </div>

        <!-- Recursively render children using this same component -->
        <ul v-show="uiStore.expandedPages[page.id]" class="tree-children">
            <PageTreeItem v-for="child in (store.itemChilds[page.id] || [])"
                          :key="child.id"
                          :page="child"
                          :store="store"
                          :is-recycle-item="isRecycleItem" />
        </ul>
    </li>
</template>

<style scoped>
    .tree-item {
        list-style: none;
    }

        .tree-item::marker {
            content: none;
        }

    .tree-row {
        display: flex;
        align-items: center;
        min-height: var(--touch-target);
        border-radius: var(--radius-sm);
    }

    .tree-row--active {
        background: var(--color-accent-soft);
    }

    @media (hover: hover) {
        .tree-row:not(.tree-row--active):hover {
            background: var(--color-bg-neutral);
        }
    }

    .tree-arrow {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: var(--spacing-2xl);
        height: var(--touch-target);
        padding: 0;
        border: 0;
        border-radius: var(--radius-sm); 
        background: none;
    }

    button.tree-arrow {
        cursor: pointer;
    }

        button.tree-arrow:focus-visible {
            outline: 2px solid var(--color-focus);
            outline-offset: -2px;
        }

    .tree-arrow__icon {
        display: inline-block; 
        color: var(--color-text-muted); 
        font-size: var(--font-size-card-title); 
        line-height: 1;
        transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), color var(--transition-fast);
    }

        .tree-arrow__icon.expanded {
            transform: rotate(90deg);
        }

        button.tree-arrow:hover .tree-arrow__icon,
        .tree-arrow__icon.expanded {
            color: var(--color-text);
        }

    .tree-link {
        display: flex;
        align-items: center;
        flex: 1;
        gap: var(--spacing-md);
        min-width: 0;
        min-height: var(--touch-target);
        padding-block: var(--spacing-sm);
        color: var(--color-text);
        text-decoration: none;
    }

    .tree-icon {
        flex-shrink: 0;
        font-size: var(--icon-box-font-size);
    }

    .tree-text {
        display: flex;
        flex-direction: column;
        min-width: 0;
    }

    .tree-name {
        overflow: hidden;
        font-size: var(--font-size-body);
        font-weight: 700;
        line-height: 1.3;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .tree-name--muted {
        color: var(--color-text-muted);
        font-weight: 400;
    }

    .tree-status {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        overflow: hidden;
        color: var(--color-text-muted);
        font-size: var(--font-size-caption);
        line-height: 1.3;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .status-dot {
        flex-shrink: 0;
        width: var(--spacing-sm);
        height: var(--spacing-sm);
        border-radius: var(--radius-full);
        box-shadow: 0 0 0 1px var(--color-border);
    }

    .tree-actions {
        display: flex;
        align-items: center;
        flex-shrink: 0;
    }

    .tree-action {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: var(--touch-target);
        padding: 0;
        border: 0;
        border-radius: var(--radius-sm);
        background: none;
        color: var(--color-text-muted);
        font-size: var(--font-size-subtitle);
    }

        .tree-action:active {
            background: var(--color-border-soft);
        }

    .tree-action--danger {
        color: var(--color-danger);
    }

    .tree-action--success {
        color: var(--color-success);
    }

    .delete-confirmation-backdrop {
        position: fixed;
        inset: 0;
        z-index: 3000;
        display: grid;
        place-items: center;
        padding: var(--spacing-lg);
        background: var(--color-overlay);
    }

    .delete-confirmation {
        width: min(100%, 440px);
        padding: var(--spacing-xl);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-lg);
        background: var(--color-white);
        color: var(--color-text);
        box-shadow: var(--shadow-md);
    }

        .delete-confirmation h2 {
            margin: 0 0 var(--spacing-md);
            font-size: var(--font-size-subtitle);
        }

        .delete-confirmation p {
            margin: 0;
            color: var(--color-text-muted);
        }

    .delete-confirmation__actions {
        display: flex;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: var(--spacing-sm);
        margin-top: var(--spacing-xl);
    }

    .delete-confirmation__button {
        min-height: var(--touch-target);
        padding: var(--spacing-sm) var(--spacing-md);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
        background: var(--color-white);
        color: var(--color-text);
        font: inherit;
        cursor: pointer;
    }

    .delete-confirmation__button--danger {
        border-color: var(--color-danger);
        background: var(--color-danger);
        color: var(--color-on-primary);
    }

    .tree-children {
        margin: 0;
        padding-left: var(--spacing-lg);
        list-style: none;
    } 
</style>