<script setup lang="ts">
// he Info tab for the open document (Visit button, status, dates, type, template, id).
import { ref, computed, watch } from 'vue';
import { useContentStore } from '@/stores/content';
import { useCultureStore } from '@/stores/culture';
import { useInstanceStore } from '@/stores/instance';
import { getDocumentInfo } from '@/services/umbracoApi';
import { getVariantForCulture, matchesCulture } from '@/utils/cultureHelper';
import { getPublicationColor } from '@/utils/publicationHelper';
import { formatDate } from '@/utils/dateHelper';
import { resolveIcon } from '@/utils/iconHelper';

const store = useContentStore();
const cultureStore = useCultureStore();
const instanceStore = useInstanceStore();

const info = ref<any>(null);
const loading = ref(false);
const error = ref('');

// Ignore answers from an older request when the page changes quickly
let latestRequest = 0;

// The open document's variant in the selected language (undefined = not translated yet)
const variant = computed(() =>
        getVariantForCulture(store.currentItem?.variants, cultureStore.selectedCulture)
);

// Page name shown on the Visit card: the selected language, else the first variant that has a name
const pageName = computed(() =>
        variant.value?.name || store.currentItem?.variants?.find((v: any) => v.name)?.name || ''
);

const stateLabel = computed(() =>
        (variant.value?.state ?? '').replace(/([a-z])([A-Z])/g, '$1 $2')
);
const stateColor = computed(() => getPublicationColor(variant.value?.state));

const isLive = computed(() =>
        ['Published', 'PublishedPendingChanges'].includes(variant.value?.state)
);

// Turns a relative URL from Umbraco into a full one using the selected instance's address
function toFullUrl(url: string): string {
        if (/^https?:\/\//i.test(url)) return url;
        const base = instanceStore.selectedInstanceBaseUrl?.trim().replace(/\/$/, '') ?? '';
        return base ? `${base}${url.startsWith('/') ? '' : '/'}${url}` : url;
}

// One entry per public URL for the selected language, straight from Umbraco's URL list
const links = computed(() => {
        const urlInfos: any[] = info.value?.urls?.[0]?.urlInfos ?? [];
        return urlInfos
            .filter((entry) => typeof entry?.url === 'string' && entry.url
                && matchesCulture(entry.culture, cultureStore.selectedCulture))
            .map((entry) => ({
                culture: entry.culture as string | null,
                label: entry.url as string,
                href: toFullUrl(entry.url),
            }));
});

const documentTypeIcon = computed(() => resolveIcon(info.value?.documentType?.icon ?? null));

async function load() {
        const item = store.currentItem;
        if (!item?.id || !instanceStore.selectedInstance) {
            info.value = null;
            return;
        }

        const requestId = ++latestRequest;
        loading.value = true;
        error.value = '';

        try {
            const data = await getDocumentInfo(
                item.id,
                instanceStore.selectedInstance,
                item.documentType?.id,
                item.template?.id
            );
            if (requestId !== latestRequest) return;
            info.value = data;
        } catch (err: any) {
            if (requestId !== latestRequest) return;
            info.value = null;
            error.value = err?.message ?? 'Failed to load info';
        } finally {
            if (requestId === latestRequest) loading.value = false;
        }
}

// Reload when the page changes, or when it gets published/unpublished (the links change then)
watch(() => [store.currentItem?.id, variant.value?.state], load, { immediate: true });
</script>

<template>
    <div class="info">
        <p v-if="error" class="info-error" role="alert">{{ error }}</p>

        <!-- Visit card: status on the left, blue Visit button on the right, page name below -->
        <section class="info-card" aria-labelledby="info-visit-title">
            <div class="visit-top">
                <span v-if="variant" class="info-status">
                    <span class="info-status__dot" :style="{ backgroundColor: stateColor }" aria-hidden="true"></span>
                    {{ stateLabel }}
                </span>
                <span v-else class="info-status">Not translated</span>

                <!-- One blue Visit button per public link. Opens the real page in a new tab. -->
                <div v-if="links.length" class="visit-buttons">
                    <a v-for="link in links"
                       :key="link.href"
                       class="info-visit"
                       :href="link.href"
                       target="_blank"
                       rel="noopener noreferrer"
                       :title="link.label">
                        Visit
                        <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                    </a>
                </div>
            </div>

            <h2 id="info-visit-title" class="visit-title">
                <i class="bi bi-file-earmark-text" aria-hidden="true"></i>
                <span>{{ pageName }}</span>
            </h2>

            <div class="visit-footer">
                <div v-if="loading" class="info-loading" role="status">
                    <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    <span>Loading link...</span>
                </div>

                <!-- The link addresses can see where Visit goes -->
                <ul v-else-if="links.length" class="visit-urls">
                    <li v-for="link in links" :key="link.href" class="visit-url">
                        <span v-if="link.culture" class="visit-url__culture">{{ link.culture }}</span>
                        <span class="visit-url__text">{{ link.label }}</span>
                    </li>
                </ul>

                <p v-else-if="!isLive" class="info-hint">
                    <i class="bi bi-exclamation-circle" aria-hidden="true"></i>
                    This item is not published
                </p>
                <p v-else class="info-hint">
                    <i class="bi bi-exclamation-circle" aria-hidden="true"></i>
                    No link is available for this item
                </p>
            </div>
        </section>

        <!-- General -->
        <section class="info-card" aria-labelledby="info-general-title">
            <h2 id="info-general-title" class="info-card__title">General</h2>

            <div class="info-card__body">
                <dl class="info-list">
                    <div v-if="variant?.createDate" class="info-item">
                        <dt>Created</dt>
                        <dd>{{ formatDate(variant.createDate) }}</dd>
                    </div>

                    <div v-if="variant?.updateDate" class="info-item">
                        <dt>Last edited</dt>
                        <dd>{{ formatDate(variant.updateDate) }}</dd>
                    </div>

                    <div v-if="info?.documentType?.name" class="info-item">
                        <dt>Document Type</dt>
                        <dd class="info-chip">
                            <i :class="['bi', documentTypeIcon.icon]" :style="{ color: documentTypeIcon.color }" aria-hidden="true"></i>
                            {{ info.documentType.name }}
                        </dd>
                    </div>

                    <div v-if="info?.template?.name" class="info-item">
                        <dt>Template</dt>
                        <dd class="info-chip">
                            <i class="bi bi-file-earmark-code" aria-hidden="true"></i>
                            {{ info.template.name }}
                        </dd>
                    </div>

                    <div v-if="store.currentItem?.id" class="info-item">
                        <dt>Id</dt>
                        <dd class="info-id">{{ store.currentItem.id }}</dd>
                    </div>
                </dl>
            </div>
        </section>
    </div>
</template>

<style scoped>
    .info {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-lg);
        width: 100%;
        max-width: var(--content-narrow-width);
        margin: 0 auto;
        padding: var(--spacing-lg) var(--spacing-md) calc(var(--spacing-2xl) + env(safe-area-inset-bottom, 0px));
    }

    .info-error {
        margin: 0;
        padding: var(--spacing-md);
        border-radius: var(--radius-sm);
        background: var(--color-accent-soft);
        color: var(--color-danger);
        overflow-wrap: anywhere;
    }

    .info-card {
        overflow: hidden;
        border: 1px solid var(--color-border-soft);
        border-radius: var(--radius-md);
        background: var(--color-white);
        box-shadow: var(--shadow-sm);
    }

    .info-card__title {
        margin: 0;
        padding: var(--spacing-md) var(--spacing-lg);
        border-bottom: 1px solid var(--color-border-soft);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

    .info-card__body {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-md);
        padding: var(--spacing-lg);
    }

    .visit-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--spacing-md);
        padding: var(--spacing-lg) var(--spacing-lg) 0;
    }

    .visit-buttons {
        display: flex;
        flex-wrap: wrap;
        gap: var(--spacing-sm);
    }

    .info-visit {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--spacing-sm);
        min-height: var(--touch-target);
        padding: 0 var(--spacing-lg);
        border-radius: var(--radius-sm);
        background: var(--color-primary-emphasis);
        color: var(--color-white);
        font-weight: 700;
        text-decoration: none;
        transition: background var(--transition-fast);
    }

        .info-visit:active {
            background: var(--color-primary);
            color: var(--color-white);
        }

    @media (hover: hover) {
        .info-visit:hover {
            background: var(--color-primary);
            color: var(--color-white);
        }
    }

    .visit-title {
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        margin: 0;
        padding: var(--spacing-lg);
        font-size: var(--font-size-subtitle);
        font-weight: 700;
    }

        .visit-title i {
            flex-shrink: 0;
            color: var(--color-text-muted);
        }

        .visit-title span {
            min-width: 0;
            overflow-wrap: anywhere;
        }

    .visit-footer {
        padding: var(--spacing-md) var(--spacing-lg);
        border-top: 1px solid var(--color-border-soft);
    }

    .visit-urls {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-sm);
        margin: 0;
        padding: 0;
        list-style: none;
    }

    .visit-url {
        display: flex;
        align-items: baseline;
        gap: var(--spacing-sm);
        color: var(--color-text-muted);
        font-size: var(--font-size-small);
    }

    .visit-url__culture {
        flex-shrink: 0;
        font-weight: 700;
    }

    .visit-url__text {
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .info-hint {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        margin: 0;
        color: var(--color-danger);
        font-size: var(--font-size-small);
    }

    .info-loading {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        color: var(--color-text-muted);
    }

    .info-status {
        display: inline-flex;
        align-items: center;
        gap: var(--spacing-sm);
        padding: var(--spacing-xs) var(--spacing-md) var(--spacing-xs) var(--spacing-sm);
        border-radius: var(--radius-pill);
        background: var(--color-bg-neutral);
        font-size: var(--font-size-caption);
        font-weight: 700;
    }

    .info-status__dot {
        width: var(--spacing-md);
        height: var(--spacing-md);
        border-radius: var(--radius-full);
        box-shadow: 0 0 0 1px var(--color-border);
    }

    .info-list {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-lg);
        margin: 0;
    }

    .info-item dt {
        margin-bottom: var(--spacing-xs);
        font-weight: 700;
    }

    .info-item dd {
        margin: 0;
        overflow-wrap: anywhere;
    }

    .info-chip {
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        min-height: var(--touch-target);
        padding: 0 var(--spacing-md);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
    }

    .info-id {
        color: var(--color-text-alt);
        font-size: var(--font-size-small);
    }

    @media (min-width: 992px) {
        .info {
            display: grid;
            grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
            align-items: start;
            max-width: var(--content-max-width);
        }
    }
</style>