<script setup lang="ts">
    const props = defineProps<{
        value: string | null
        alias: string
        culture: string | null
        label: string | null
    }>()

    const emit = defineEmits<{
        'update:value': [value: string, culture: string | null]
    }>()

    function handleInput(event: Event) {
        const newValue = (event.target as HTMLInputElement).value
        emit('update:value', newValue, props.culture)
    }
</script>

<template>
    <div class="d-flex flex-column align-items-center">
        <label :for="alias + '-' + (culture || 'languageless')" class="h5 fw-bold">{{ label }}</label>
        <input :value="value ?? ''"
               type="text"
               class="form-control w-75"
               :aria-label="alias + '-' + (culture || 'languageless')"
               @input="handleInput">
    </div>
</template>

<style scoped>
    /* Root: label above the field, both left-aligned and full width */
    .flex-column.align-items-center {
        align-items: stretch !important;
    }

    label.h5 {
        margin: 0 0 var(--spacing-sm);
        color: var(--color-text-alt);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

    .form-control.w-75 {
        width: 100% !important;
    }
</style>