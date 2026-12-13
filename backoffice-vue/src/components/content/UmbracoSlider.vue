<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{
                value: { from: number; to: number } | null
                alias: string
                culture: string | null
}>()

// Emits the full { from, to } object up to the parent on every change parent decides what to do with it (e.g. store.updateValue)
const emit = defineEmits<{
                'update:value': [value: { from: number; to: number }, culture: string | null]
}>()

// Sensible fallback so the sliders have something to render before any value has been set on a new item
const from = computed(() => props.value?.from ?? 0.5)
const to = computed(() => props.value?.to ?? 0.5)

// Moves the "from" handle. Clamped so "from" can never exceed "to" they can be equal (a single-point selection) but never cross.
function handleFromInput(event: Event) {
                const newFrom = Math.min(Number((event.target as HTMLInputElement).value), to.value)
                emit('update:value', { from: newFrom, to: to.value }, props.culture)
}

// Moves the "to" handle. Clamped so "to" can never go below "from".
function handleToInput(event: Event) {
                const newTo = Math.max(Number((event.target as HTMLInputElement).value), from.value)
                emit('update:value', { from: from.value, to: newTo }, props.culture)
}
</script>

<template>
    <div class="px-5">
        <label :for="alias + '-' + (culture || 'languageless')" class="form-label">
            {{ alias }} ({{ from }} – {{ to }})
        </label>
        <div class="range-slider" :id="alias + '-' + (culture || 'languageless')">
            <input type="range"
                   class="form-range range-slider__input"
                   min="0" max="1.0" step="0.1"
                   :value="from"
                   @input="handleFromInput">
            <input type="range"
                   class="form-range range-slider__input"
                   min="0" max="1.0" step="0.1"
                   :value="to"
                   @input="handleToInput">
        </div>
    </div>
</template>

<style scoped>

    .range-slider {
        position: relative;
        height: 1.5rem;
    }

    .range-slider__input {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        pointer-events: none;
        background: none;
    }

        .range-slider__input::-webkit-slider-thumb {
            pointer-events: auto;
        }

        .range-slider__input::-moz-range-thumb {
            pointer-events: auto;
        }
</style>