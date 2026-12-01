<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ open: boolean; currentName: string; previewUrl?: string | null; title?: string }>()
const emit = defineEmits<{ save: [name: string]; close: [] }>()
const name = ref(props.currentName)

watch(() => props.currentName, value => { name.value = value })

function submit() {
    const nextName = name.value.trim()
    if (nextName) emit('save', nextName)
}
</script>

<template>
    <div v-if="open" class="rename-backdrop" 
         @click.self="emit('close')">
        <form class="rename-popup" 
              @submit.prevent="submit">
            <h2>{{ title ?? 'Rename' }}</h2>
            <img v-if="previewUrl"
                 class="rename-popup__preview"
                 :src="previewUrl"
                 alt="Selected image preview" />
            <label>
                Name
                <input v-model="name" type="text" autofocus />
            </label>
            <div class="rename-popup__actions">
                <button type="button" 
                        @click="emit('close')">Cancel
                </button>
                <button type="submit">Save</button>
            </div>
        </form>
    </div>
</template>

<style scoped>
.rename-backdrop { 
    position: fixed; 
    inset: 0;
    z-index: 2000;
    display: grid; 
    place-items: center; 
    padding: 1rem;
    background: rgb(0 0 0 / 45%); 

}
.rename-popup { 
    width: min(100%, 360px); 
    padding: 1.25rem; 
    background: white; 
    border-radius: 8px; 
    box-shadow: 0 12px 35px rgb(0 0 0 / 25%); 

}
.rename-popup h2 { 
    margin: 0 0 1rem; 
    font-size: 1.25rem; 

}
.rename-popup__preview {
    display: block;
    width: 100%;
    max-height: 220px;
    margin-bottom: 1rem;
    border-radius: 4px;
    object-fit: contain;
    background: #f3f3f5;
}
.rename-popup label { 
    display: grid; 
    gap: .35rem; 

}
.rename-popup input { 
    width: 100%; 
    padding: .5rem; 
    border: 1px solid #aaa; 
    border-radius: 4px; 

}
.rename-popup__actions { 
    display: flex; 
    justify-content: flex-end; 
    gap: .5rem; 
    margin-top: 1rem; 

}
.rename-popup button { 
    padding: .45rem .8rem; 
    border: 1px solid #aaa; 
    border-radius: 4px; 
    background: white; 

}
.rename-popup button[type='submit'] { 
    color: white; 
    border-color: #198754; 
    background: #198754; 

}
</style>