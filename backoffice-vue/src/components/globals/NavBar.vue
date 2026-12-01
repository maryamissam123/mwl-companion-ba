<script setup lang="ts">
            import { ref } from 'vue'
            import { useInstanceStore } from '@/stores/instance'
            import { useContentStore } from '@/stores/content'
            import { useMediaStore } from '@/stores/media'
            import { useThemeStore } from '@/stores/theme'

            const instanceStore = useInstanceStore()
            const contentStore = useContentStore()
            const mediaStore = useMediaStore()
            const themeStore = useThemeStore() 

            const showAddInput = ref(false)
            const newInstanceName = ref('')

            function selectInstance(name: string) {
                instanceStore.setInstance(name)
                contentStore.clearCache()
                mediaStore.clearCache()
            }

            function confirmAddInstance() {
                if (!newInstanceName.value.trim()) return
                instanceStore.addInstance(newInstanceName.value)
                newInstanceName.value = ''
                showAddInput.value = false
            }

            function cancelAddInstance() {
                newInstanceName.value = ''
                showAddInput.value = false
            }
</script>

<template>
    <header class="mwl-navbar">
        <div class="mwl-navbar__inner">
            <router-link class="mwl-brand" :to="{ name: 'Content' }" aria-label="Go to content">
                <img src="@/assets/logo.svg" alt="Umbraco" class="mwl-logo-img" />
            </router-link>

            <div class="mwl-right">
                <div class="dropdown">
                    <button class="env-toggle dropdown-toggle"
                            type="button"
                            data-bs-toggle="dropdown"
                            aria-expanded="false"
                            aria-label="Switch environment">
                        <i class="bi bi-globe" aria-hidden="true"></i>
                        <span>{{ instanceStore.selectedInstance || '...' }}</span>
                    </button>

                    <ul class="dropdown-menu dropdown-menu-end">
                        <li v-for="inst in instanceStore.instances" :key="inst.name">
                            <button type="button"
                                    class="dropdown-item justify-content-between"
                                    :class="{ active: inst.name === instanceStore.selectedInstance }"
                                    @click="selectInstance(inst.name)">
                                {{ inst.name }}
                                <span v-if="inst.name === instanceStore.selectedInstance" class="badge-current">current</span>
                            </button>
                        </li>

                        <li><hr class="dropdown-divider" /></li>

                        <li v-if="!showAddInput">
                            <button type="button" class="dropdown-item" @click.stop="showAddInput = true">
                                + Add environment
                            </button>
                        </li>
                        <li v-else class="px-2 py-1">
                            <div class="d-flex gap-1">
                                <input v-model="newInstanceName"
                                       type="text"
                                       class="env-input"
                                       placeholder="Environment name"
                                       @keyup.enter="confirmAddInstance"
                                       @keyup.escape="cancelAddInstance"
                                       @click.stop
                                       autofocus />
                                <button type="button" class="env-add" @click.stop="confirmAddInstance">Add</button>
                            </div>
                        </li>
                    </ul>
                </div>

                <button type="button"
                        class="theme-toggle"
                        :aria-label="themeStore.isDark ? 'Switch to light mode' : 'Switch to dark mode'"
                        :title="themeStore.isDark ? 'Switch to light mode' : 'Switch to dark mode'"
                        @click="themeStore.toggleTheme()">
                    <i :class="['bi', themeStore.isDark ? 'bi-sun' : 'bi-moon-stars']" aria-hidden="true"></i>
                </button>

                <button type="button" class="login-icon" aria-label="Login">
                    <i class="bi bi-person-circle" aria-hidden="true"></i>
                </button>
            </div>
        </div>
    </header>
</template>

<style scoped>
   
    .mwl-navbar {
        position: sticky;
        top: 0;
        z-index: 1030;
        padding-top: env(safe-area-inset-top, 0px);
        background-color: var(--color-primary);
        color: var(--color-on-primary); 
    }

    .mwl-navbar__inner {
        display: flex;
        align-items: stretch;
        gap: var(--spacing-sm);
        height: var(--navbar-height);
        padding: 0 var(--spacing-md);
    }

    .mwl-brand {
        display: flex;
        align-items: center;
        padding-right: var(--spacing-sm);
    }

    .mwl-logo-img {
        height: 32px;
        width: auto;
    }

    .mwl-right {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        margin-left: auto;
    }

    .env-toggle {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        min-height: 40px;
        padding: 0 var(--spacing-md);
        border: 1px solid color-mix(in srgb, var(--color-on-primary) 35%, transparent);
        border-radius: var(--radius-pill);
        background: transparent;
        color: var(--color-on-primary);
        font-weight: 700;
        white-space: nowrap;
    }

        .env-toggle:hover,
        .env-toggle:focus,
        .env-toggle.show {
            border-color: color-mix(in srgb, var(--color-on-primary) 70%, transparent);
            background: var(--color-primary-hover);
            color: var(--color-on-primary);
        }

    .dropdown-menu {
        --bs-dropdown-bg: var(--color-white);
        --bs-dropdown-color: var(--color-text); 
        --bs-dropdown-divider-bg: var(--color-border-soft);
        --bs-dropdown-border-radius: var(--radius-md);
        --bs-dropdown-border-color: var(--color-border-soft);
        --bs-dropdown-box-shadow: var(--shadow-md);
        --bs-dropdown-font-size: var(--font-size-body);
        --bs-dropdown-padding-x: var(--spacing-sm);
        --bs-dropdown-padding-y: var(--spacing-sm);
        --bs-dropdown-link-color: var(--color-text);
        --bs-dropdown-link-hover-bg: var(--color-bg-neutral);
        --bs-dropdown-link-hover-color: var(--color-text);
        --bs-dropdown-link-active-bg: var(--color-primary-emphasis);
        --bs-dropdown-link-active-color: var(--color-white);
        min-width: 220px;
    }

    .dropdown-item {
        display: flex;
        align-items: center;
        min-height: var(--touch-target);
        padding: 0 var(--spacing-lg);
        border-radius: var(--radius-sm);
    }

        .dropdown-item.active {
            box-shadow: inset 0 0 0 2px var(--color-focus);
            font-weight: 700;
        }

    .badge-current {
        color: var(--color-white);
        font-size: var(--font-size-caption);
        font-weight: 700;
    }

    .env-input {
        flex: 1;
        min-width: 0;
        min-height: 40px;
        padding: 0 var(--spacing-md);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
        background: var(--color-white);
        color: var(--color-text);
        font-size: 16px;
    }

        .env-input:focus {
            outline: none;
            border-color: var(--color-primary-emphasis);
            box-shadow: 0 0 0 3px var(--color-focus-ring);
        }

    .env-add {
        min-height: 40px;
        padding: 0 var(--spacing-md);
        border: 0;
        border-radius: var(--radius-sm);
        background: var(--color-primary);
        color: var(--color-on-primary);
        font-weight: 700;
    }

        .env-add:hover {
            background: var(--color-primary-hover);
        }

    .theme-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 40px;
        height: 40px;
        padding: 0;
        border: 0;
        border-radius: var(--radius-full);
        background: transparent;
        color: var(--color-on-primary);
        font-size: 20px;
    }

        .theme-toggle:hover {
            background: var(--color-primary-hover);
        }

    .login-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 40px;
        height: 40px;
        padding: 0;
        border: 2px solid var(--color-on-primary);
        border-radius: var(--radius-full);
        background: transparent;
        color: var(--color-on-primary);
        font-size: 20px;
    }

        .login-icon:hover {
            background: var(--color-primary-hover);
        }

    @media (max-width: 400px) {
        .mwl-navbar__inner {
            padding: 0 var(--spacing-sm);
        }

        .env-toggle span,
        .env-toggle.dropdown-toggle::after {
            display: none;
        }

        .theme-toggle,
        .login-icon {
            width: 36px;
            height: 36px;
        }
    }
</style>