<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useContentStore } from '@/stores/content';
import { useCultureStore } from '@/stores/culture';
import { getVariantForCulture } from '@/utils/cultureHelper'
import { resolveIcon } from '@/utils/iconHelper';
import { formatDate } from '@/utils/dateHelper';
import { getPublicationColor } from '@/utils/publicationHelper';
import { SORT_OPTIONS, DEFAULT_SORT, SEARCH_DEBOUNCE_MS, NEWSPAGE_ROUTE_NAME } from '@/constants'; 

const route = useRoute();
const router = useRouter();
const store = useContentStore();
const cultureStore = useCultureStore()

const pageId = computed(() => route.params.id as string);

// Current sort comes from the URL (?sort=...), falling back to index if missing/invalid
const sort = computed(() => {
                const requested = route.query.sort as string | undefined;
                return SORT_OPTIONS.some(option => option.value === requested) ? (requested as string) : DEFAULT_SORT; 
});

// Current page comes from the URL (?page=...), falling back to 1 if missing/invalid
const page = computed(() => {
                const requested = Number(route.query.page);
                return Number.isInteger(requested) && requested >= 1 ? requested : 1;
});

// Active search term comes from the URL (?search=...), empty when not searching
const search = computed(() => (route.query.search as string | undefined) ?? '');

// What's typed in the box right now the URL only updates after typing pauses
const searchInput = ref(search.value);

// Keep the box in sync when the URL changes from elsewhere e.g. the back button, but leave it alone if it already matches, so trailing spaces mid-typing survive
watch(search, (value) => {
                if (value !== searchInput.value.trim()) searchInput.value = value;
});

// Timer handle for the debounce
let searchTimer: ReturnType<typeof setTimeout> | undefined;

// "PublishedPendingChanges" -> "Published Pending Changes" real spaces, so the badge can wrap
function formatStateLabel(state: string | null | undefined): string {
            if (!state) return '';
            return state.replace(/([a-z])([A-Z])/g, '$1 $2');
}

// Waits 300ms after the last keystroke, then writes the term into the URL. replace (not push) so every search doesn't add a back-button step.
function onSearchInput() {
                clearTimeout(searchTimer);
                searchTimer = setTimeout(() => {
                    const term = searchInput.value.trim();
                    if (term === search.value) return;
                    router.replace({ query: { ...route.query, search: term || undefined, page: undefined } });
                }, SEARCH_DEBOUNCE_MS);
}

onBeforeUnmount(() => clearTimeout(searchTimer));

const total = computed(() => store.containerTotals[pageId.value] ?? 0);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / store.articlesPageSize)));

// Changing the sort updates the URL and resets to page 1 undefined removes the key
function setSort(newSort: string) {
                router.push({ query: { ...route.query, sort: newSort, page: undefined } });
}

// Moves to another page by updating the URL; page 1 is the default so its key is dropped
function goToPage(newPage: number) {
                router.push({ query: { ...route.query, page: newPage === 1 ? undefined : newPage } });
}


// The current page's articles, with the display fields the template needs
const articles = computed(() =>
        (store.containerArticles[pageId.value] ?? []).map((article: any) => {
            // The variant for the language selected in the switcher (undefined if not translated yet)
            const variant = getVariantForCulture(article.details?.variants, cultureStore.selectedCulture)

            return {
                ...article,
                // Icon comes from the full document, since list items only carry an id
                iconInfo: resolveIcon(article.details?.documentType?.icon ?? null),
                // Not translated yet show the first variant's name instead, flagged in the template
                displayName: (variant ?? article.details?.variants?.[0])?.name,
                missingCulture: !variant,
                // State is the one string shown under the icon
                stateLabel: variant?.state,
                publishClass: getPublicationColor(variant?.state),
                updateDate: formatDate(variant?.updateDate),
                // One chip per language, colored by that language's state
                cultureStates: cultureStore.availableCultures.map((c: any) => ({
                    isoCode: c.isoCode,
                    color: getPublicationColor(getVariantForCulture(article.details?.variants, c.isoCode)?.state),
                })),
            }
        })
)

// Reload whenever the container, sort, page or search changes
watch([pageId, sort, page, search], async ([id, currentSort, currentPage, currentSearch]) => {
                if (!id) return;
                await store.loadContainerArticles(id, { sort: currentSort, page: currentPage, search: currentSearch });

                // Ignore an older request if the user has already changed the list state.
                if (pageId.value !== id
                    || sort.value !== currentSort
                    || page.value !== currentPage
                    || search.value !== currentSearch) return;

                // If the page is past the end e.g. articles were deleted, jump to the last page
                if (currentPage > totalPages.value) goToPage(totalPages.value);
}, { immediate: true });
</script>

<template>
    <div class="news-container">
        <div class="news-controls">
            <div class="search-wrapper">
                <i class="bi bi-search search-icon" aria-hidden="true"></i>
                <input class="search-input form-control"
                       type="search"
                       placeholder="Search"
                       v-model="searchInput"
                       @input="onSearchInput" />
            </div>
            <div class="sort-wrapper">
                <label for="article-sort">Sort by</label>
                <select id="article-sort"
                        class="sort-select form-select"
                        :value="sort"
                        @change="setSort(($event.target as HTMLSelectElement).value)">
                    <option v-for="option in SORT_OPTIONS" :key="option.value" :value="option.value">
                        {{ option.label }}
                    </option>
                </select>
            </div>
        </div>

        <div class="news-actions">
            <!-- Carries the container id forward as ?parentId=... for Page.vue -->
            <RouterLink :to="{ name: NEWSPAGE_ROUTE_NAME, query: { parentId: pageId } }"
                        class="add-page">
                <i class="bi bi-plus-lg" aria-hidden="true"></i>
                Add new page
            </RouterLink>
        </div>

        <!-- Shown only when a search returned nothing -->
        <p v-if="search && !articles.length" class="display-4 text-center">
            No articles match "{{ search }}".
        </p>

        <div class="news-list">
            <!-- Vertical stack of cards with a gap between them -->
            <RouterLink v-for="article in articles"
                        :key="article.id"
                        :to="{ name: NEWSPAGE_ROUTE_NAME, params: { id: article.id } }"
                        class="article-card"
                        :style="{ '--state-color': article.publishClass }">
                <div class="icon-box">
                    <i :class="['bi', article.iconInfo.icon]" aria-hidden="true"></i> 
                </div>

                <div class="article-content">
                    <p class="card-title-clamp">{{ article.displayName }}</p>

                    <div class="article-meta">
                        <span v-if="article.stateLabel"
                              class="state-pill">
                            <span class="state-dot" :style="{ backgroundColor: article.publishClass }"></span>
                            {{ formatStateLabel(article.stateLabel) }}
                        </span>
                        <span v-if="article.updateDate" class="article-date">
                            <i class="bi bi-clock" aria-hidden="true"></i>
                            {{ article.updateDate }}
                        </span>
                        <span v-if="article.missingCulture" class="article-date">Not translated</span>
                    </div>

                    <div class="culture-list">
                        <span v-for="c in article.cultureStates"
                              :key="c.isoCode"
                              class="culture-badge"
                              :style="{ backgroundColor: c.color }">{{ c.isoCode }}</span>
                    </div>
                </div>

                <i class="bi bi-chevron-right article-chevron" aria-hidden="true"></i>
            </RouterLink>
        </div>

        <nav v-if="totalPages > 1" class="news-pager" aria-label="Article pages">
            <button type="button" class="np-btn" :disabled="page <= 1" @click="goToPage(page - 1)">
                Previous
            </button>
            <span>Page {{ page }} of {{ totalPages }}</span>
            <button type="button" class="np-btn" :disabled="page >= totalPages" @click="goToPage(page + 1)">
                Next
            </button>
        </nav>
    </div>
</template>

<style scoped>
    .news-container {
        width: min(100%, var(--content-narrow-width));
        margin-inline: auto;
        padding: var(--spacing-md) var(--spacing-md) calc(var(--spacing-2xl) + env(safe-area-inset-bottom, 0px));
    }

    .news-controls {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(130px, 0.55fr);
        align-items: center;
        gap: var(--spacing-sm);
    }

    .search-wrapper {
        position: relative;
        min-width: 0;
    }

    .search-icon {
        position: absolute;
        top: 50%;
        left: var(--spacing-md);
        transform: translateY(-50%);
        color: var(--color-text-muted);
        pointer-events: none;
    }

    .search-input {
        min-width: 0;
        padding-left: calc(var(--spacing-2xl) + var(--spacing-sm));
        border-radius: var(--radius-pill);
        background: var(--color-white);
    }

        .search-input::-webkit-search-cancel-button {
            cursor: pointer;
        }

    .sort-wrapper {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        min-width: 0;
    }

        .sort-wrapper label {
            flex-shrink: 0;
            color: var(--color-text-muted);
            font-size: var(--font-size-caption);
            font-weight: 700;
        }

    .sort-select {
        min-width: 0;
        width: 100%;
        padding-right: 2rem;
        border-radius: var(--radius-pill);
        background-color: var(--color-white);
    }

    .news-actions {
        display: flex;
        margin: var(--spacing-md) 0 var(--spacing-lg);
    }

    .add-page {
        display: inline-flex;
        flex: 1;
        align-items: center;
        justify-content: center;
        gap: var(--spacing-sm);
        width: 100%;
        min-height: var(--touch-target);
        padding: 0 var(--spacing-lg);
        border: 1px solid var(--color-primary);
        border-radius: var(--radius-pill);
        background: var(--color-primary);
        color: var(--color-on-primary);
        font-weight: 700;
        text-decoration: none;
        transition: background var(--transition-fast), transform var(--transition-fast);
    }

        .add-page:hover {
            transform: translateY(-1px);
            background: var(--color-primary-hover);
            color: var(--color-on-primary);
        }

    .news-list {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-md);
    }

    .article-card {
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        height: 112px;
        min-width: 0;
        padding: var(--spacing-sm) var(--spacing-md);
        overflow: hidden;
        border: 1px solid var(--color-border) !important;
        border-left: 4px solid var(--state-color, var(--color-border)) !important;
        border-radius: var(--radius-lg);
        background: var(--color-white);
        color: var(--color-text);
        text-decoration: none;
        box-shadow: var(--shadow-sm);
        transition: transform var(--transition-fast), box-shadow var(--transition-fast), border-color var(--transition-fast);
    }

        .article-card:hover {
            transform: translateY(-2px);
            border-color: var(--color-border-soft) !important;
            border-left-color: var(--state-color) !important;
            color: var(--color-text);
            box-shadow: var(--shadow-md);
        }

        .article-card:focus-visible {
            outline-offset: 3px;
        }

    .icon-box {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 42px;
        height: 42px;
        border-radius: var(--radius-md);
        background: color-mix(in srgb, var(--state-color, var(--color-text-muted)) var(--tint-soft), var(--color-white));
        color: var(--state-color, var(--color-text-muted));
        font-size: var(--icon-box-font-size);
    }

    .article-content {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: var(--spacing-xs);
        flex: 1;
        min-width: 0;
        height: 100%;
    }

    .card-title-clamp {
        display: -webkit-box;
        margin: 0;
        overflow: hidden;
        color: var(--color-text);
        font-size: var(--font-size-body);
        font-weight: 700;
        line-height: 1.3;
        overflow-wrap: anywhere;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        line-clamp: 2;
    }

    .article-meta {
        display: flex;
        align-items: center;
        flex-wrap: nowrap;
        gap: var(--spacing-sm) var(--spacing-md);
        min-width: 0;
        min-height: 24px;
        margin-top: 0;
        overflow: hidden;
    }

    .state-pill {
        display: inline-flex;
        align-items: center;
        gap: var(--spacing-sm);
        min-height: 24px;
        min-width: 0;
        overflow: hidden;
        padding: 0 var(--spacing-md);
        border-radius: var(--radius-pill);
        background: var(--color-bg-neutral);
        color: var(--color-text);
        font-size: var(--font-size-caption);
        font-weight: 700;
        white-space: nowrap;
    }

    .state-dot {
        flex-shrink: 0;
        width: 0.65rem;
        height: 0.65rem;
        border-radius: var(--radius-full);
        box-shadow: 0 0 0 1px var(--color-border);
    }

    .article-date {
        display: inline-flex;
        align-items: center;
        gap: var(--spacing-xs);
        color: var(--color-text-muted);
        font-size: var(--font-size-caption);
        white-space: nowrap;
    }

    .culture-list {
        display: flex;
        flex-wrap: nowrap;
        gap: var(--spacing-xs);
        min-width: 0;
        margin-top: 0;
        overflow-x: auto;
        scrollbar-width: none;
    }

        .culture-list::-webkit-scrollbar {
            display: none;
        }

    .culture-badge {
        flex-shrink: 0;
        padding: 0.2rem 0.5rem;
        border-radius: var(--radius-sm);
        color: var(--color-white);
        font-size: var(--font-size-caption);
        font-weight: 700;
        line-height: 1.2;
    }

    .article-chevron {
        flex-shrink: 0;
        color: var(--color-text-muted);
        transition: transform var(--transition-fast), color var(--transition-fast);
    }

    .article-card:hover .article-chevron {
        transform: translateX(2px);
        color: var(--color-primary-emphasis);
    }

    .news-pager {
        display: flex;
        justify-content: center;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--spacing-md);
        margin: var(--spacing-xl) 0;
        color: var(--color-text-muted);
        font-size: var(--font-size-caption);
        font-weight: 700;
    }

    .np-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: var(--touch-target);
        padding: 0 var(--spacing-lg);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-pill);
        background: var(--color-white);
        color: var(--color-text);
        font: inherit;
        font-size: var(--font-size-body);
        font-weight: 700;
        transition: background var(--transition-fast), border-color var(--transition-fast);
    }

        .np-btn:hover:not(:disabled) {
            border-color: var(--color-primary-emphasis);
            background: var(--color-accent-soft);
        }

        .np-btn:disabled {
            color: var(--color-text-muted);
            opacity: 0.55;
        }

    p.display-4 {
        padding: var(--spacing-xl) 0;
        color: var(--color-text-muted);
        font-size: var(--font-size-body);
        font-weight: 400;
    }

    @media (min-width: 768px) {
        .news-container {
            padding-inline: var(--spacing-lg);
        }

        .news-controls {
            grid-template-columns: minmax(0, 1fr) minmax(220px, 0.55fr);
            gap: var(--spacing-md);
        }

        .sort-wrapper {
            gap: var(--spacing-md);
        }

            .sort-wrapper label {
                font-size: var(--font-size-body);
            }

        .article-card {
            padding-inline: var(--spacing-lg);
        }
    }

    @media (max-width: 380px) {
        .news-controls {
            grid-template-columns: minmax(0, 1fr) minmax(112px, 0.6fr);
        }

        .sort-wrapper label {
            display: none;
        }

        .card-title-clamp {
            font-size: var(--font-size-body);
        }
    }
</style>