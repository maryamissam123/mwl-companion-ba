<script setup lang="ts">
        const props = defineProps<{
            value: boolean
            alias: string
            culture: string | null
        }>()

        const emit = defineEmits<{
            'update:value': [value: boolean, culture: string | null]
        }>()

        function handleChange(event: Event) {
            const newValue = (event.target as HTMLInputElement).checked
            emit('update:value', newValue, props.culture)
        }
</script>

<template>
    <div class="form-check form-switch">
        <input class="form-check-input"
               type="checkbox"
               role="switch"
               :id="alias + '-' + (culture || 'languageless')"
               :checked="value ?? false"
               @change="handleChange">
        <label class="form-check-label" :for="alias + '-' + (culture || 'languageless')">{{ alias }}</label>
    </div>
</template>