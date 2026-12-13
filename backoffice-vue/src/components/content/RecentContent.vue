<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useContentStore } from '@/stores/content';
import { resolveIcon } from '@/utils/iconHelper';
import { getPublicationColor } from '@/utils/publicationHelper';

const router = useRouter();
const store = useContentStore();

const recentItems = computed(() =>
        [...store.recentItems]
            .sort((a: any, b: any) =>
                Math.max(b.editedAt ?? 0, b.openedAt ?? 0)
                - Math.max(a.editedAt ?? 0, a.openedAt ?? 0)
            )
            .slice(0, 6)
);

function openItem(item: any) {
        router.push({
            name: item.isArticle ? 'NewsPage' : 'Content',
            params: { id: item.id },
        });
}

function activityLabel(item: any): string {
        const editedAt = item.editedAt ?? 0;
        const openedAt = item.openedAt ?? 0;
        if (editedAt >= openedAt && editedAt > 0) return 'Edited recently';
        if (openedAt > 0) return 'Opened recently';
        return 'Recent';
}
</script>

<template>
    <section v-if="recentItems.length" class="recent-content" aria-labelledby="recent-content-title">
        <div class="recent-content__header">
            <h1 id="recent-content-title">Recently</h1>
        </div>

        <div class="recent-content__list">
            <button v-for="item in recentItems"
                    :key="item.id"
                    type="button"
                    class="recent-card"
                    @click="openItem(item)">
                <span class="recent-card__icon"
                      :style="{ color: getPublicationColor(item.state) }">
                    <i :class="['bi', resolveIcon(item.icon).icon]" aria-hidden="true"></i>
                </span>
                <span class="recent-card__body">
                    <span class="recent-card__title">{{ item.name }}</span>
                    <span class="recent-card__meta">
                        <span class="recent-card__dot"
                              :style="{ backgroundColor: getPublicationColor(item.state) }"
                              aria-hidden="true"></span>
                        {{ activityLabel(item) }}
                    </span>
                </span>
                <i class="bi bi-chevron-right recent-card__chevron" aria-hidden="true"></i>
            </button>
        </div>
    </section>
</template>

<style scoped>
    .recent-content {
        width: min(100%, var(--content-narrow-width));
        margin-inline: auto;
        padding: var(--spacing-lg) var(--spacing-md) calc(var(--spacing-2xl) + env(safe-area-inset-bottom, 0px));
    }

    .recent-content__header {
        margin-bottom: var(--spacing-md);
    }

        .recent-content__header h1 {
            margin: 0;
            font-size: var(--font-size-subtitle);
        }

    .recent-content__list {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-sm);
    }

    .recent-card {
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        width: 100%;
        min-height: 78px;
        padding: var(--spacing-md);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-white);
        color: var(--color-text);
        text-align: left;
        box-shadow: var(--shadow-sm);
    }

        .recent-card:active {
            background: var(--color-bg-neutral);
        }

    .recent-card__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 48px;
        height: 48px;
        border-radius: var(--radius-md);
        background: color-mix(in srgb, currentColor var(--tint-soft), var(--color-white));
        font-size: 22px;
    }

    .recent-card__body {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
    }

    .recent-card__title {
        overflow: hidden;
        font-size: var(--font-size-body);
        font-weight: 700;
        line-height: 1.3;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .recent-card__meta {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        margin-top: var(--spacing-sm);
        color: var(--color-text-muted);
        font-size: var(--font-size-caption);
    }

    .recent-card__dot {
        width: 8px;
        height: 8px;
        border-radius: var(--radius-full);
    }

    .recent-card__chevron {
        flex-shrink: 0;
        color: var(--color-text-muted);
    }

    @media (min-width: 768px) {
        .recent-content {
            padding-inline: var(--spacing-lg);
        }

        .recent-card {
            transition: transform var(--transition-fast), box-shadow var(--transition-fast);
        }

            .recent-card:hover {
                transform: translateY(-1px);
                box-shadow: var(--shadow-md);
            }
    }
</style>
