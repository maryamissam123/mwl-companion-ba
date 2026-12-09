<script setup lang="ts">
        import { RouterView } from 'vue-router';
        import { onMounted, ref } from 'vue';
        import { useInstanceStore } from '@/stores/instance';
        import NavBar from '@/components/globals/NavBar.vue';
        import PageTree from '@/components/globals/PageTree.vue';
        import BottomBar from '@/components/globals/BottomBar.vue'

        const instanceStore = useInstanceStore()
        const ready = ref(false)

        // Fetch instances when app first loads
        onMounted(async () => {
            await instanceStore.fetchInstances()
            // Only render the app after instances are loaded
            ready.value = true
        })

</script>

<template>
    <NavBar />
    <PageTree v-if="ready" />
    <RouterView v-if="ready" />
    <BottomBar v-if="ready" />   
</template>

<style>
    body {
        min-height: 100vh;
        min-height: 100dvh;
        background-color: var(--color-bg-neutral);
        color: var(--color-text);
        font-family: var(--font-main);
        font-size: var(--font-size-body);
        -webkit-tap-highlight-color: transparent;
    }

    h1, h2, h3, h4, h5, h6 {
        color: var(--color-text);
        font-weight: 700;
    }

    :focus-visible {
        outline: 2px solid var(--color-focus);
        outline-offset: 2px;
    }

    .bg-white {
        background-color: var(--color-white) !important;
    }

    .app-main {
        min-height: 50vh;
    }

    .app-loading {
        display: flex;
        justify-content: center;
        padding: var(--spacing-2xl);
        color: var(--color-primary-emphasis);
    }

    .app-pager {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--spacing-md);
        margin: var(--spacing-xl) 0;
    }

    .checkerboard {
        background-color: var(--color-white);
        background-image: linear-gradient(45deg, var(--color-checker) 25%, transparent 25%), linear-gradient(-45deg, var(--color-checker) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--color-checker) 75%), linear-gradient(-45deg, transparent 75%, var(--color-checker) 75%);
        background-size: 16px 16px;
        background-position: 0 0, 0 8px, 8px -8px, -8px 0;
    }

    .btn {
        --bs-btn-border-radius: var(--radius-sm);
        --bs-btn-font-weight: 700;
        --bs-btn-font-size: var(--font-size-body);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.4rem;
        min-height: 40px;
    }

    .btn-sm {
        min-height: 34px;
    }

    @media (pointer: coarse) {
        .btn {
            min-height: var(--touch-target);
        }

        .btn-sm {
            min-height: 40px;
        }
    }

    .btn-primary {
        --bs-btn-bg: var(--color-primary);
        --bs-btn-border-color: var(--color-primary);
        --bs-btn-hover-bg: var(--color-primary-hover);
        --bs-btn-hover-border-color: var(--color-primary-hover);
        --bs-btn-active-bg: var(--color-primary-hover);
        --bs-btn-active-border-color: var(--color-primary-hover);
        --bs-btn-disabled-bg: var(--color-primary);
        --bs-btn-disabled-border-color: var(--color-primary);
    }

    .btn-success {
        --bs-btn-bg: var(--color-success);
        --bs-btn-border-color: var(--color-success);
        --bs-btn-hover-bg: var(--color-success-hover);
        --bs-btn-hover-border-color: var(--color-success-hover);
        --bs-btn-active-bg: var(--color-success-hover);
        --bs-btn-active-border-color: var(--color-success-hover);
        --bs-btn-disabled-bg: var(--color-success);
        --bs-btn-disabled-border-color: var(--color-success);
    }

    .btn-danger {
        --bs-btn-bg: var(--color-danger);
        --bs-btn-border-color: var(--color-danger);
        --bs-btn-hover-bg: var(--color-danger-hover);
        --bs-btn-hover-border-color: var(--color-danger-hover);
        --bs-btn-active-bg: var(--color-danger-hover);
        --bs-btn-active-border-color: var(--color-danger-hover);
    }

    .btn-outline-secondary {
        --bs-btn-color: var(--color-text);
        --bs-btn-bg: var(--color-white);
        --bs-btn-border-color: var(--color-border);
        --bs-btn-hover-color: var(--color-text);
        --bs-btn-hover-bg: var(--color-bg-neutral);
        --bs-btn-hover-border-color: var(--color-text-muted);
        --bs-btn-active-color: var(--color-text);
        --bs-btn-active-bg: var(--color-border-soft);
        --bs-btn-active-border-color: var(--color-text-muted);
        --bs-btn-disabled-color: var(--color-text-muted);
        --bs-btn-disabled-bg: var(--color-white);
        --bs-btn-disabled-border-color: var(--color-border);
    }

    .btn-outline-danger {
        --bs-btn-color: var(--color-danger);
        --bs-btn-border-color: var(--color-danger);
        --bs-btn-hover-color: var(--color-white);
        --bs-btn-hover-bg: var(--color-danger);
        --bs-btn-hover-border-color: var(--color-danger);
        --bs-btn-active-color: var(--color-white);
        --bs-btn-active-bg: var(--color-danger-hover);
        --bs-btn-active-border-color: var(--color-danger-hover);
        --bs-btn-disabled-color: var(--color-danger);
        --bs-btn-disabled-border-color: var(--color-danger);
    }

    .form-control,
    .form-select {
        min-height: 40px;
        border-color: var(--color-border);
        border-radius: var(--radius-sm);
        background-color: var(--color-white);
        color: var(--color-text); 
    }

        .form-control:focus,
        .form-select:focus {
            border-color: var(--color-primary-emphasis);
            box-shadow: 0 0 0 3px var(--color-focus-ring);
        }

        .form-control:focus-visible,
        .form-select:focus-visible {
            outline: none;
        }

    @media (pointer: coarse) {
        .form-control, .form-select {
            min-height: var(--touch-target);
        }
    }

    .dropdown-menu {
        --bs-dropdown-border-radius: var(--radius-md);
        --bs-dropdown-border-color: var(--color-border-soft);
        --bs-dropdown-box-shadow: var(--shadow-md);
        --bs-dropdown-font-size: var(--font-size-body);
        --bs-dropdown-link-hover-bg: var(--color-bg-neutral);
        --bs-dropdown-link-active-bg: var(--color-accent-soft);
        --bs-dropdown-link-active-color: var(--color-text);
    }

    .dropdown-item {
        display: flex;
        align-items: center;
        min-height: var(--touch-target);
    }

    @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
        }
    }
</style>