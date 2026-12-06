<script setup lang="ts">
// wraps a native date input, converting to/from Umbraco's DateTime value format ("YYYY-MM-DD HH:mm:ss"). Native input keeps this dependency-free; 
// swap the<input> for a styled library component later if the design needs it — the conversion logic stays the same.
const props = defineProps<{
    value: string | null   // Umbraco-format string, e.g. "2026-10-30 00:00:00"
    alias: string
    label: string | null
}>();

const emit = defineEmits<{
    (e: 'update:value', value: string | null): void
}>();

// Umbraco string -> native input's expected "YYYY-MM-DD"
function toInputFormat(value: string | null): string {
    if (!value) return '';
    // value looks like "2026-10-30 00:00:00" — just need the date part
    return value.split(' ')[0] ?? '';
}

// native input's "YYYY-MM-DD" -> Umbraco's "YYYY-MM-DD HH:mm:ss" Time is fixed at midnight since this field has no time-of-day UI;
// adjust here if a time component gets added later.
function toUmbracoFormat(inputValue: string): string | null {
    if (!inputValue) return null;
    return `${inputValue} 00:00:00`;
}

function handleChange(event: Event) {
    const inputValue = (event.target as HTMLInputElement).value;
    emit('update:value', toUmbracoFormat(inputValue));
}
</script>

<template>
    <div class="d-flex flex-column align-items-center">
        <label :for="alias" class="h5 fw-bold">{{ label }}</label>
        <input type="date"
               :id="alias"
               :name="alias"
               :value="toInputFormat(value)"
               class="form-control w-75"
               @change="handleChange" />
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