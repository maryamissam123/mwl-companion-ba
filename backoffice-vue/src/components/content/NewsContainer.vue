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
            return SORT_OPTIONS.some(option => option.value === requested) ? (requested as string) : DEFAULT_SORT; // Fallback sort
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
            // Not translated yet: show the first variant's name instead, flagged in the template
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

            // If the page is past the end e.g. articles were deleted, jump to the last page
            if (currentPage > totalPages.value) goToPage(totalPages.value);
}, { immediate: true });
</script>

<template>
    <div class="px-5 mt-3">
        <div class="d-flex column-gap-5 mb-3">
            <!-- Carries the container id forward as ?parentId=... for Page.vue -->
            <RouterLink :to="{ name: NEWSPAGE_ROUTE_NAME, query: { parentId: pageId } }"
                        class="col-5 border rounded-2 border-2 text-center text-text fw-bold">
                <i class="bi bi-plus-lg" aria-hidden="true"></i>
                Add new page
            </RouterLink>
        </div>

        <!-- Sort picker: writes the choice into the URL query -->
        <div class="d-flex align-items-center column-gap-3 mb-3">
            <!-- Bootstrap icon in a wrapper -->
            <div class="search-wrapper">
                <i class="bi bi-search search-icon" aria-hidden="true"></i>
                <!-- Search by article name; the list updates shortly after typing stops -->
                <input class="search-input form-control"
                       type="search"
                       placeholder="Search"
                       v-model="searchInput"
                       @input="onSearchInput" />
            </div>
            <div class="d-flex col-6 column-gap-2 align-items-center sort-wrapper">
                <label for="article-sort" class="text-nowrap flex-shrink-0">Sort by</label>
                <select id="article-sort"
                        class="form-select w-auto sort-select"
                        :value="sort"
                        @change="setSort(($event.target as HTMLSelectElement).value)">
                    <option v-for="option in SORT_OPTIONS" :key="option.value" :value="option.value">
                        {{ option.label }}
                    </option>
                </select>
            </div>
        </div>

        <!-- Shown only when a search returned nothing -->
        <p v-if="search && !articles.length" class="display-4 text-center">
            No articles match "{{ search }}".
        </p>

        <div class="d-flex flex-column gap-3">
            <!-- Vertical stack of cards with a gap between them -->
            <RouterLink v-for="article in articles"
                        :key="article.id"
                        :to="{ name: NEWSPAGE_ROUTE_NAME, params: { id: article.id } }"
                        class="article-card d-flex align-items-center gap-3 p-3 bg-white border rounded-3 shadow-sm text-body text-decoration-none"
                        :style="{ '--state-color': article.publishClass }">
                <!-- Card: row layout, padding, white background, outline, rounded corners, shadow. Passes the state colour to the CSS -->
                <div class="icon-box d-flex align-items-center justify-content-center flex-shrink-0 rounded-3">
                    <!-- Rounded square on the left, never squashed -->
                    <i :class="['bi', article.iconInfo.icon]" aria-hidden="true"></i> <!-- Document-type icon -->
                </div>

                <div class="flex-grow-1 min-w-0">
                    <!-- Middle column takes the remaining width -->
                    <p class="card-title-clamp m-0 fw-bold fs-5 text-break">{{ article.displayName }}</p> <!-- Bold title, no margin, wraps long words -->

                    <div class="d-flex flex-wrap align-items-center column-gap-3 row-gap-1 mt-2">
                        <!-- Row with status pill and date, wraps on narrow screens -->
                        <span v-if="article.stateLabel"
                              class="d-inline-flex align-items-center gap-2 py-1 pe-3 ps-2 rounded-pill bg-body-secondary small fw-bold">
                            <!-- Status pill, only when this language has a variant -->
                            <span class="rounded-circle flex-shrink-0 state-dot" :style="{ backgroundColor: article.publishClass }"></span> <!-- Small round dot in the state colour -->
                            {{ formatStateLabel(article.stateLabel) }} <!-- e.g. "Published Pending Changes" -->
                        </span>
                        <span v-if="article.updateDate" class="d-inline-flex align-items-center gap-1 text-body-secondary small">
                            <!-- Date with clock icon -->
                            <i class="bi bi-clock" aria-hidden="true"></i> <!-- Clock icon -->
                            {{ article.updateDate }} <!-- Formatted last-edited date -->
                        </span>
                        <span v-if="article.missingCulture" class="text-body-secondary small">Not translated</span> <!-- Shown when this language has no variant -->
                    </div>

                    <div class="d-flex flex-wrap gap-1 mt-2">
                        <!-- Language chips in a row -->
                        <span v-for="c in article.cultureStates"
                              :key="c.isoCode"
                              class="badge"
                              :style="{ backgroundColor: c.color }">{{ c.isoCode }}</span> <!-- Bootstrap badge, coloured per language state -->
                    </div>
                </div>

                <i class="bi bi-chevron-right flex-shrink-0 text-body-secondary" aria-hidden="true"></i> <!-- Arrow on the right edge -->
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
    a {
        text-decoration: none;
    }

    .px-5 {
        max-width: var(--content-narrow-width);
        margin-inline: auto;
        padding-inline: var(--spacing-md) !important;
        padding-bottom: var(--spacing-2xl);
    }

    @media (min-width: 768px) {
        .px-5 {
            padding-inline: var(--spacing-lg) !important;
        }
    }

    a.col-5 {
        flex: 1 1 auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--spacing-sm);
        width: auto;
        min-height: var(--touch-target);
        border-width: 1px !important;
        border-radius: var(--radius-sm) !important;
        background: var(--color-white);
        color: var(--color-primary-emphasis);
        --bs-border-color: var(--color-primary-emphasis);
        transition: background var(--transition-fast), color var(--transition-fast);
    }

        a.col-5:hover,
        a.col-5:active {
            background: var(--color-primary-emphasis);
            color: var(--color-white);
        }

    @media (min-width: 576px) {
        a.col-5 {
            flex: 0 0 auto;
            padding-inline: var(--spacing-xl);
        }
    }

    .article-card {
        border-left: 4px solid var(--state-color, var(--bs-border-color)) !important; 
    }

    .icon-box {
        width: var(--icon-box-size); 
        height: var(--icon-box-size); 
        color: var(--state-color, var(--color-text-muted)); 
        background: color-mix(in srgb, currentColor var(--tint-soft), var(--color-white)); 
        font-size: var(--icon-box-font-size); 
    }

    .state-dot {
        width: 0.75rem; 
        height: 0.75rem; 
        box-shadow: 0 0 0 1px var(--bs-border-color); 
    }

    .card-title-clamp {
        display: -webkit-box;
        -webkit-line-clamp: 2; 
        line-clamp: 2; 
        -webkit-box-orient: vertical; 
        overflow: hidden; 
        line-height: 1.3;
    }

    .min-w-0 {
        min-width: 0; 
    }

    .search-wrapper {
        position: relative;
        flex: 1 1 0;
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
        padding-left: var(--spacing-2xl); 
    }

    .sort-wrapper {
        flex: 0 1 auto;
        width: auto;
        min-width: 0;
    }

        .sort-wrapper label {
            color: var(--color-text-muted);
            font-weight: 700;
        }

    .sort-select {
        min-width: 0;
        max-width: 11rem;
    }

    .news-pager {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: var(--spacing-md);
        margin: var(--spacing-xl) 0;
    }

    .np-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--spacing-sm);
        min-height: var(--touch-target);
        padding: 0 var(--spacing-lg);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
        background: var(--color-white);
        color: var(--color-text);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

        .np-btn:hover:not(:disabled) {
            border-color: var(--color-text-muted);
            background: var(--color-bg-neutral);
        }

        .np-btn:disabled {
            color: var(--color-text-muted);
            opacity: 0.6;
        }

    p.display-4 {
        padding: var(--spacing-xl) 0;
        color: var(--color-text-muted);
        font-size: var(--font-size-body);
        font-weight: 400;
    }
</style>