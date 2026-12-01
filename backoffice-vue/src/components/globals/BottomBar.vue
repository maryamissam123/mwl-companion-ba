<script setup lang="ts">
    // fixed bar at the bottom of the app.
    import { computed } from 'vue'
    import { useRoute } from 'vue-router'

    const route = useRoute()
    const section = computed(() => (route.path.startsWith('/media') ? 'media' : 'content'))
</script>

<template>
    <footer class="bottom-bar">
        <nav class="bottom-bar__nav" aria-label="Sections">
            <router-link class="bottom-bar__link"
                         :class="{ 'is-active': section === 'content' }"
                         :aria-current="section === 'content' ? 'page' : undefined"
                         :to="{ name: 'Content' }">
                <span>Content</span>
            </router-link>
            <router-link class="bottom-bar__link"
                         :class="{ 'is-active': section === 'media' }"
                         :aria-current="section === 'media' ? 'page' : undefined"
                         :to="{ name: 'Media' }">
                <span>Media</span>
            </router-link>
        </nav>
    </footer>
</template>

<style scoped>
    .bottom-bar {
        position: fixed;
        right: 0;
        bottom: 0;
        left: 0;
        z-index: 1005;
        box-sizing: border-box;
        display: flex;
        justify-content: center;
        height: var(--bottom-bar-offset);
        padding: var(--spacing-xs) var(--spacing-lg) env(safe-area-inset-bottom, 0px);
        border-top: 1px solid var(--color-border-soft);
        background: var(--color-white);
        box-shadow: var(--shadow-md);
    }

    .bottom-bar__nav {
        position: absolute;
        top: 0;
        right: 0;
        bottom: env(safe-area-inset-bottom, 0px);
        left: 0;
        display: grid;
        grid-template-columns: 1fr 1fr;
        padding: 0 var(--spacing-md);
    }

    .bottom-bar__link {
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 0;
        min-height: calc(100% - var(--spacing-md));
        margin: var(--spacing-sm) var(--spacing-xs);
        border-radius: var(--radius-md);
        background: var(--color-white);
        color: var(--color-text-muted);
        font-size: var(--font-size-body);
        font-weight: 600;
        line-height: 1;
        text-decoration: none;
        transition: color var(--transition-fast), background-color var(--transition-fast);
    }

        .bottom-bar__link:hover,
        .bottom-bar__link.is-active {
            color: var(--color-primary-emphasis);
        }

        .bottom-bar__link.is-active {
            background: var(--color-accent);
            font-weight: 700;
        }

</style>

<!-- Not scoped: keeps the end of every page from being hidden behind the fixed bar -->
<style>
    body {
        padding-bottom: var(--bottom-bar-offset);
    }
</style>