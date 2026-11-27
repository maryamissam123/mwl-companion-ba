import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUiStore = defineStore('ui', () => {
    // Tracks which pages are expanded in the tree
    const expandedPages = ref<Record<string, boolean>>({})

    // Tracks whether the page tree drawer is open
    const isDrawerOpen = ref(false)

    // Tracks which pages have their newPage dropdown open
    const newPageOpen = ref<string | null>(null)

    // Tracks which pages have their options dropdown open
    const optionsOpen = ref<string | null>(null)
    const renameOpen = ref<string | null>(null)

    // Toggle a page expanded/collapsed
    function toggleExpanded(pageId: string) {
        expandedPages.value[pageId] = !expandedPages.value[pageId]
    }

    // Toggle the drawer open/closed
    function toggleDrawer() {
        isDrawerOpen.value = !isDrawerOpen.value
    }

    // Toggle newPage or options dropdown per page closes the other when opening one
    function toggleDropdown(pageId: string, dropdown: 'newPage' | 'options') {
        if (dropdown === 'newPage') {
            newPageOpen.value = newPageOpen.value === pageId ? null : pageId
            optionsOpen.value = null
        } else {
            optionsOpen.value = optionsOpen.value === pageId ? null : pageId
            newPageOpen.value = null
        }
    }

    function openRename(pageId: string) {
        optionsOpen.value = null
        renameOpen.value = pageId
    }

    function closeRename() {
        renameOpen.value = null
    }

    return {
        expandedPages,
        isDrawerOpen,
        newPageOpen,
        optionsOpen,
        renameOpen,
        toggleExpanded,
        toggleDrawer,
        toggleDropdown,
        openRename,
        closeRename
    }
})