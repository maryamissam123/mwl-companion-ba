<script setup lang="ts">
        import { computed, nextTick, ref, useId, watch } from 'vue'
        import iconCatalog from '@/data/fontawesome-icons.json'

        const props = defineProps<{
            value: string | null
            alias: string
            culture: string | null
            label: string | null
        }>()

        const emit = defineEmits<{
            'update:value': [value: string, culture: string | null]
        }>()

        type IconCatalogEntry = {
            name: string
            styles: string[]
        }

        const solidIcons = (iconCatalog as IconCatalogEntry[])
            .filter(icon => icon.styles.includes('fa-solid'))
        const pickerId = useId()
        const isPickerOpen = ref(false)
        const searchTerm = ref('')
        const searchInput = ref<HTMLInputElement | null>(null)

        const icon = computed(() => {
            const parts = (props.value ?? '').trim().split(/\s+/).filter(Boolean)
            const styleAliases: Record<string, string> = {
                fa: 'fa-solid',
                fas: 'fa-solid',
                far: 'fa-regular',
                fab: 'fa-brands',
                'fa-solid': 'fa-solid',
                'fa-regular': 'fa-regular',
                'fa-brands': 'fa-brands',
            }
            const style = parts.map(part => styleAliases[part]).find(Boolean) ?? 'fa-solid'
            const name = parts.find(part => /^fa-[a-z0-9][a-z0-9-]*$/.test(part) && !styleAliases[part])

            return { style, name }
        })

        const filteredIcons = computed(() => {
            const query = searchTerm.value.trim().toLowerCase().replace(/\s+/g, '-')
            return solidIcons.filter(icon => icon.name.includes(query))
        })

        watch(isPickerOpen, async open => {
            if (open) {
                await nextTick()
                searchInput.value?.focus()
            }
        })

        function openPicker() {
            searchTerm.value = ''
            isPickerOpen.value = true
        }

        function selectIcon(name: string) {
            emit('update:value', `fa-${name}`, props.culture)
            isPickerOpen.value = false
        }

        function clearIcon() {
            emit('update:value', '', props.culture)
            isPickerOpen.value = false
        }

        function closePicker() {
            isPickerOpen.value = false
        }
</script>

<template>
    <div class="icon-field" @keydown.esc.stop.prevent="closePicker">
        <label :for="pickerId + '-trigger'" class="icon-field__label">
            {{ label }}
        </label>

        <button :id="pickerId + '-trigger'"
                type="button"
                class="form-control icon-field__preview"
                :aria-label="`Choose ${label || 'icon'}${value ? ` (currently ${value})` : ''}`"
                :aria-expanded="isPickerOpen"
                :aria-controls="pickerId"
                @click="openPicker">
            <i v-if="icon.name"
               :class="[icon.style, icon.name]"
               aria-hidden="true"></i>
            <span v-else class="icon-field__empty">No icon selected</span>
        </button>

        <section v-if="isPickerOpen"
                 :id="pickerId"
                 class="icon-picker"
                 role="dialog"
                 aria-modal="true"
                 :aria-labelledby="pickerId + '-title'">
            <header class="icon-picker__header">
                <h2 :id="pickerId + '-title'">Icon Picker</h2>
                <div class="icon-picker__actions">
                    <button type="button" class="icon-picker__clear" @click="clearIcon">Clear</button>
                    <button type="button"
                            class="icon-picker__close"
                            aria-label="Close icon picker"
                            @click="closePicker">
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>
            </header>

            <div class="icon-picker__search">
                <input ref="searchInput"
                       v-model="searchTerm"
                       type="search"
                       class="form-control"
                       placeholder="Search solid icons..."
                       aria-label="Search solid icons">
                <span class="icon-picker__count" aria-live="polite">
                    {{ filteredIcons.length }} / {{ solidIcons.length }}
                </span>
            </div>

            <div class="icon-picker__grid" role="group" aria-label="Solid icons">
                <button type="button"
                        class="icon-picker__option icon-picker__none"
                        aria-label="No icon"
                        @click="clearIcon">
                    None
                </button>
                <button v-for="entry in filteredIcons"
                        :key="entry.name"
                        type="button"
                        class="icon-picker__option"
                        :class="{ 'is-selected': icon.name === `fa-${entry.name}` }"
                        :aria-label="entry.name.replace(/-/g, ' ')"
                        :aria-pressed="icon.name === `fa-${entry.name}`"
                        :title="entry.name.replace(/-/g, ' ')"
                        @click="selectIcon(entry.name)">
                    <i :class="['fa-solid', `fa-${entry.name}`]" aria-hidden="true"></i>
                </button>
            </div>
        </section>
    </div>
</template>

<style scoped>
    .icon-field {
        display: flex;
        flex-direction: column;
    }

    .icon-field__label {
        margin-bottom: var(--spacing-sm);
        color: var(--color-text-alt);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

    .icon-field__preview {
        display: flex;
        min-height: 44px;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
    }

    .icon-picker {
        position: fixed;
        z-index: 2000;
        inset: 0;
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 16px;
        background: var(--bs-body-bg, #fff);
        color: var(--bs-body-color, #212529);
    }

    .icon-picker__header {
        display: flex;
        min-height: 48px;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--bs-border-color, #dee2e6);
    }

        .icon-picker__header h2 {
            margin: 0;
            font-size: 1.25rem;
            font-weight: 600;
        }

    .icon-picker__actions {
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .icon-picker__clear,
    .icon-picker__close {
        min-height: 38px;
        border: 1px solid var(--bs-border-color, #dee2e6);
        border-radius: 10px;
        background: var(--bs-body-bg, #fff);
        color: var(--bs-body-color, #212529);
    }

    .icon-picker__clear {
        padding: 0 14px;
    }

    .icon-picker__close {
        width: 40px;
        font-size: 1.75rem;
        line-height: 1;
    }

    .icon-picker__search {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        gap: 12px;
    }

        .icon-picker__search input {
            min-width: 0;
            min-height: 42px;
            font-size: 1rem;
        }

    .icon-picker__count {
        color: var(--bs-secondary-color, #6c757d);
        white-space: nowrap;
    }

    .icon-picker__grid {
        display: grid;
        min-height: 0;
        flex: 1;
        grid-template-columns: repeat(auto-fill, minmax(60px, 1fr));
        align-content: start;
        gap: 12px;
        overflow-y: auto;
        padding: 1px 0 8px;
    }

    .icon-picker__option {
        display: flex;
        min-width: 0;
        aspect-ratio: 1;
        align-items: center;
        justify-content: center;
        border: 1px dashed var(--bs-border-color, #dee2e6);
        border-radius: 12px;
        background: var(--bs-body-bg, #fff);
        color: var(--bs-body-color, #111);
        font-size: 1.75rem;
    }

        .icon-picker__option:hover,
        .icon-picker__option:focus-visible,
        .icon-picker__option.is-selected {
            border-color: var(--bs-primary, #0d6efd);
            background: var(--bs-tertiary-bg, #f8f9fa);
        }

    .icon-picker__none {
        border-style: solid;
        color: var(--bs-primary, #0d6efd);
        font-size: 1rem;
    }

    @media (max-width: 420px) {
        .icon-picker {
            gap: 12px;
            padding: 12px;
        }

        .icon-picker__grid {
            grid-template-columns: repeat(auto-fill, minmax(52px, 1fr));
            gap: 8px;
        }
    }

    .icon-field__empty {
        color: var(--color-text-muted);
        font-size: var(--font-size-body);
    }
</style>
