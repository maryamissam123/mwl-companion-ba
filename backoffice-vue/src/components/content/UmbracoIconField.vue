<script setup lang="ts">
    import { computed, nextTick, ref, watch } from 'vue'

    const props = defineProps<{
        value: string | null
        alias: string
        culture: string | null
        label: string | null
    }>()

    const emit = defineEmits<{
        'update:value': [value: string, culture: string | null]
    }>()

    const isEditing = ref(false)
    const input = ref<HTMLInputElement | null>(null)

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

    watch(isEditing, async editing => {
        if (editing) {
            await nextTick()
            input.value?.focus()
            input.value?.select()
        }
    })

    function updateValue(event: Event) {
        emit('update:value', (event.target as HTMLInputElement).value, props.culture)
    }

    function finishEditing() {
        isEditing.value = false
    }
</script>

<template>
    <div class="icon-field">
        <label :for="alias + '-' + (culture || 'languageless')" class="icon-field__label">
            {{ label }}
        </label>

        <input v-if="isEditing"
               :id="alias + '-' + (culture || 'languageless')"
               ref="input"
               :value="value ?? ''"
               type="text"
               class="form-control"
               :aria-label="label || 'Icon name'"
               @input="updateValue"
               @blur="finishEditing"
               @keydown.enter.prevent="finishEditing">

        <button v-else
                type="button"
                class="form-control icon-field__preview"
                :aria-label="`Edit ${label || 'icon'}: ${value || 'no icon selected'}`"
                :title="`Edit ${label || 'icon'}: ${value || 'no icon selected'}`"
                @click="isEditing = true">
            <i v-if="icon.name"
               :class="[icon.style, icon.name]"
               aria-hidden="true"></i>
            <span v-else class="icon-field__empty">No icon selected</span>
        </button>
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

    .icon-field__empty {
        color: var(--color-text-muted);
        font-size: var(--font-size-body);
    }
</style>
