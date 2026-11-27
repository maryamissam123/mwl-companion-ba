import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import { THEME_LIGHT, THEME_DARK, THEME_STORAGE_KEY, THEME_COLOR_VARIABLE } from '@/constants';

type Theme = typeof THEME_LIGHT | typeof THEME_DARK;

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

function isTheme(value: unknown): value is Theme {
    return value === THEME_LIGHT || value === THEME_DARK;
}

function readSaved(): Theme | null {
    try {
        const value = localStorage.getItem(THEME_STORAGE_KEY);
        return isTheme(value) ? value : null;
    } catch {
        return null;
    }
}

export const useThemeStore = defineStore('theme', () => {
    const saved = ref<Theme | null>(readSaved());

    const systemTheme = ref<Theme>(prefersDark.matches ? THEME_DARK : THEME_LIGHT);

    const theme = computed<Theme>(() => saved.value ?? systemTheme.value);
    const isDark = computed(() => theme.value === THEME_DARK);

    prefersDark.addEventListener('change', (event) => {
        systemTheme.value = event.matches ? THEME_DARK : THEME_LIGHT;
    });

    function apply(value: Theme) {
        const root = document.documentElement;
        root.setAttribute('data-theme', value);
        root.setAttribute('data-bs-theme', value);

        let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
        if (!meta) {
            meta = document.createElement('meta');
            meta.name = 'theme-color';
            document.head.appendChild(meta);
        }
        meta.content = getComputedStyle(root).getPropertyValue(THEME_COLOR_VARIABLE).trim();
    }

    watch(theme, apply, { immediate: true });

    function setTheme(value: Theme) {
        saved.value = value;
        try {
            localStorage.setItem(THEME_STORAGE_KEY, value);
        } catch {
        }
    }

    function toggleTheme() {
        setTheme(isDark.value ? THEME_LIGHT : THEME_DARK);
    }

    function followSystem() {
        saved.value = null;
        try {
            localStorage.removeItem(THEME_STORAGE_KEY);
        } catch {
        }
    }

    return { theme, isDark, setTheme, toggleTheme, followSystem };
});