import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getInstances } from '@/services/umbracoApi'

export const useInstanceStore = defineStore('instance', () => {
    // All available instances fetched from the API
    const instances = ref<{ name: string; baseUrl: string }[]>([])
    const selectedInstance = ref<string>('')

    async function fetchInstances() {
        instances.value = await getInstances()
        selectedInstance.value = instances.value[0]?.name ?? ''
    }

    const selectedInstanceBaseUrl = computed(() => instances.value.find(i => i.name === selectedInstance.value)?.baseUrl ?? '')

    function setInstance(name: string) {
        if (name === selectedInstance.value) return
        selectedInstance.value = name
    }

    function addInstance(name: string) {
        const trimmed = name.trim()
        if (!trimmed) return

        const existing = instances.value.find(instance => instance.name.toLowerCase() === trimmed.toLowerCase())
        if (existing) {
            selectedInstance.value = existing.name
            return
        }

        instances.value.push({ name: trimmed, baseUrl: '' })
        selectedInstance.value = trimmed
    }

    return {
        instances,
        selectedInstance,
        fetchInstances,
        setInstance,
        addInstance,
        selectedInstanceBaseUrl,
    }
})