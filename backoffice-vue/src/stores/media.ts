import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { getMedia, getMediaTreeChildren, getMediaTreeRoot, getMediaAncestors, renameMedia, deleteMedia, getMediaRecycleBin, getMediaRecycleBinChildren, restoreMedia } from '@/services/umbracoApi';
import { useInstanceStore } from '@/stores/instance';

// Media items shown per page in the grid
const MEDIA_PAGE_SIZE = 8

export const useMediaStore = defineStore('media', () => {
    const instanceStore = useInstanceStore();

    // Stores the currently viewed document
    const currentItem = ref<any>(null)

    // The fetched pages stored globally 
    const items = ref<any[]>([]);
    const itemChilds = ref<Record<string, any[]>>({});
    const recycleItems = ref<any[]>([])
    const pageItems = ref<any[]>([])
    const pageTotal = ref(0)

    // Bumped on every page request so a slow, older response can't overwrite a newer one
    let latestPageRequest = 0

    // Track loading state so we can show a spinner
    const isLoading = ref(false);
    const ancestors = ref<any[]>([])
    const itemCache = ref<Record<string, any>>({})
    const ancestorCache = ref<Record<string, any[]>>({})

    async function fetchItem(id: string, setAsCurrent = true) {
        // Return cached version if already fetched
        if (itemCache.value[id]) {
            if (setAsCurrent) currentItem.value = itemCache.value[id]
            return itemCache.value[id]
        }

        const data = await getMedia(id, instanceStore.selectedInstance)
        // Store in cache before returning
        itemCache.value[id] = data
        if (setAsCurrent) currentItem.value = data
        console.log(data)
        return data
    }

    // Fetch root pages only fetches if not already loaded
    async function fetchRootItems() {
        // Wait until an instance is selected before fetching
        if (!instanceStore.selectedInstance) {
            console.warn('No instance selected yet')
            return
        }
        if (items.value.length > 0) return // Already loaded, skip fetch

        isLoading.value = true
        const data = await getMediaTreeRoot(instanceStore.selectedInstance)
        items.value = data.items
        isLoading.value = false
    }

    // Loads one page of a folder's items, parentId null = the media root.
    async function loadMediaPage(parentId: string | null, page: number) {
        if (!instanceStore.selectedInstance) {
            console.warn('No instance selected yet')
            return
        }

        const requestId = ++latestPageRequest

        // Page number -> number of items to skip
        const skip = (page - 1) * MEDIA_PAGE_SIZE

        isLoading.value = true
        try {
            const data = parentId
                ? await getMediaTreeChildren(parentId, instanceStore.selectedInstance, skip, MEDIA_PAGE_SIZE)
                : await getMediaTreeRoot(instanceStore.selectedInstance, skip, MEDIA_PAGE_SIZE)

            if (requestId !== latestPageRequest) return

            const received: any[] = data.items ?? []
            pageItems.value = received.length > MEDIA_PAGE_SIZE
                ? received.slice(skip, skip + MEDIA_PAGE_SIZE)
                : received

            pageTotal.value = data.total
        } finally {
            // Only the newest request switches the spinner off
            if (requestId === latestPageRequest) isLoading.value = false
        }
    }

    async function fetchRecycleItems() {
        if (!instanceStore.selectedInstance) return
        const data = await getMediaRecycleBin(instanceStore.selectedInstance)
        recycleItems.value = data.items
    }

    async function fetchRecycleItemChildren(parentId: string) {
        if (!instanceStore.selectedInstance) return
        if (itemChilds.value[parentId]) return

        const data = await getMediaRecycleBinChildren(parentId, instanceStore.selectedInstance)
        itemChilds.value[parentId] = data.items
    }

    async function fetchItemChildren(parentId: string) {
        // Wait until an instance is selected before fetching
        if (!instanceStore.selectedInstance) {
            console.warn('No instance selected yet')
            return
        }
        if (itemChilds.value[parentId]) return // Already loaded, skip fetch

        isLoading.value = true
        const data = await getMediaTreeChildren(parentId, instanceStore.selectedInstance)
        itemChilds.value[parentId] = data.items
        isLoading.value = false
    }

    // Fetch ancestors for a given page ID
    async function fetchAncestors(id: string) {
        // Return cached ancestors if already fetched for this page
        if (ancestorCache.value[id]) {
            ancestors.value = ancestorCache.value[id]
            return ancestorCache.value[id]
        }

        const data = await getMediaAncestors(id, instanceStore.selectedInstance)
        // Store in cache before returning
        ancestorCache.value[id] = data
        ancestors.value = data
        return data
    }

    // Load a page and its ancestors together
    async function loadPage(id: string) {
        await Promise.all([
            fetchAncestors(id),
            fetchItem(id),
        ])
    }

    async function renameItem(id: string, name: string) {
        await renameMedia(id, name, instanceStore.selectedInstance)

        const updateName = (itemsToUpdate: any[]) => {
            const item = itemsToUpdate.find(itemToCheck => itemToCheck.id === id)
            if (item?.variants?.[0]) item.variants[0].name = name
        }

        updateName(items.value)
        updateName(pageItems.value) 
        Object.values(itemChilds.value).forEach(updateName)
        if (itemCache.value[id]?.variants?.[0]) itemCache.value[id].variants[0].name = name
        if (currentItem.value?.id === id && currentItem.value.variants?.[0]) currentItem.value.variants[0].name = name
    }

    async function deleteItem(id: string) {
        await deleteMedia(id, instanceStore.selectedInstance)

        items.value = items.value.filter(item => item.id !== id)
        pageItems.value = pageItems.value.filter(item => item.id !== id) 
        Object.keys(itemChilds.value).forEach(parentId => {
            itemChilds.value[parentId] = itemChilds.value[parentId].filter(item => item.id !== id)
        })
        delete itemChilds.value[id]
        delete itemCache.value[id]
        delete ancestorCache.value[id]
        if (currentItem.value?.id === id) currentItem.value = null
        await fetchRecycleItems()
    }

    async function restoreItem(id: string) {
        await restoreMedia(id, instanceStore.selectedInstance)
        recycleItems.value = recycleItems.value.filter(item => item.id !== id)
        clearCache()
        await fetchRootItems()
    }

    // Derived breadcrumb built from ancestors + current page name
    const breadcrumb = computed(() => {
        if (!currentItem.value) return 'Pick media'

        const ancestorNames = ancestors.value.map((a: any) => a.variants[0].name)
        ancestorNames.push(currentItem.value.variants[0].name)

        return ancestorNames.join(' > ')
    })

    // Clear all cached content called when switching instances
    function clearCache() {
        items.value = []
        pageItems.value = []
        pageTotal.value = 0
        itemChilds.value = {}
        recycleItems.value = []
        itemCache.value = {}
        ancestorCache.value = {}
        currentItem.value = null
        ancestors.value = []
    }

    return {
        mediaPageSize: MEDIA_PAGE_SIZE,
        currentItem,
        ancestors,
        items,
        pageItems,
        pageTotal,
        itemChilds,
        recycleItems,
        isLoading,
        fetchItem,
        fetchRootItems,
        loadMediaPage,
        fetchRecycleItems,
        fetchRecycleItemChildren,
        fetchItemChildren,
        fetchAncestors,
        loadPage,
        renameItem,
        deleteItem,
        restoreItem,
        breadcrumb,
        clearCache
    }
})