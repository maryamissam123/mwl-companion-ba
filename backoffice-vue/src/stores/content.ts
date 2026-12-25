import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import { getDocument, getContentTreeChildren, getContentTreeRoot, getDocumentAncestors, updateDocument, createDocument, renameDocument, deleteDocument, getDocumentRecycleBin, getDocumentRecycleBinChildren, restoreDocument, publishDocument, unpublishDocument, getContentArticles, } from '@/services/umbracoApi';
import { useInstanceStore } from '@/stores/instance';
import { useCultureStore } from '@/stores/culture';
import { recultureValue } from '@/utils/cultureHelper';
import { NEWSPAGE_DOCTYPE_ID, NEWSPAGE_TEMPLATE_ID, ARTICLES_PAGE_SIZE, NEWS_PROPS, EDITOR } from '@/constants';

export const useContentStore = defineStore('content', () => {
    const instanceStore = useInstanceStore();
    const cultureStore = useCultureStore()

    // Stores the currently viewed document
    const currentItem = ref<any>(null)

    // The fetched pages stored globally
    const items = ref<any[]>([]);
    const itemChilds = ref<Record<string, any[]>>({});
    const recycleItems = ref<any[]>([])
    const containerArticles = ref<Record<string, any[]>>({})
    const recentItems = ref<any[]>([])

    // Total article count per container, used to work out the number of pages
    const containerTotals = ref<Record<string, number>>({})

    // Bumped on every list request so a slow, older response can't overwrite a newer one
    let latestArticlesRequest = 0

    const isLoading = ref(false);
    const ancestors = ref<any[]>([])
    const itemCache = ref<Record<string, any>>({})
    const ancestorCache = ref<Record<string, any[]>>({})

    const isDirty = ref(false)
    const isSaving = ref(false)
    const saveError = ref<string | null>(null)

    function recentStorageKey(): string {
        return `mwl-recent-content:${instanceStore.selectedInstance || 'default'}`
    }

    function loadRecentItems() {
        if (typeof window === 'undefined') return
        try {
            const stored = JSON.parse(window.localStorage.getItem(recentStorageKey()) ?? '[]')
            recentItems.value = Array.isArray(stored) ? stored : []
        } catch {
            recentItems.value = []
        }
    }

    function persistRecentItems() {
        if (typeof window === 'undefined') return
        try {
            window.localStorage.setItem(recentStorageKey(), JSON.stringify(recentItems.value))
        } catch {

        }
    }

    function recordRecentItem(item: any, activity: 'opened' | 'edited') {
        if (!item?.id) return

        const variant = item.variants?.find((v: any) => v.culture === cultureStore.selectedCulture)
            ?? item.variants?.find((v: any) => v.culture == null)
            ?? item.variants?.[0]
        const heading = item.values?.find((v: any) =>
            v.alias === NEWS_PROPS.HEADING
            && (v.culture ?? null) === (cultureStore.selectedCulture ?? null)
        )?.value
        const name = heading || variant?.name || 'Untitled page'
        const existing = recentItems.value.find((entry: any) => entry.id === item.id)
        const timestamp = activity === 'edited'
            ? Date.now()
            : Math.max(existing?.openedAt ?? 0, existing?.editedAt ?? 0, Date.now())

        const entry = {
            id: item.id,
            name,
            icon: item.documentType?.icon ?? null,
            state: variant?.state ?? null,
            updateDate: variant?.updateDate ?? null,
            isArticle: item.documentType?.id === NEWSPAGE_DOCTYPE_ID,
            openedAt: activity === 'opened' ? timestamp : (existing?.openedAt ?? timestamp),
            editedAt: activity === 'edited' ? timestamp : (existing?.editedAt ?? 0),
        }

        recentItems.value = [
            entry,
            ...recentItems.value.filter((recent: any) => recent.id !== item.id),
        ].slice(0, 10)
        persistRecentItems()
    }

    watch(() => instanceStore.selectedInstance, loadRecentItems, { immediate: true })

    function todayAsUmbracoDate() {
        const now = new Date()
        const pad = (n: number) => String(n).padStart(2, '0')
        return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} 00:00:00`
    }

    async function fetchItem(id: string, options: { setCurrent?: boolean } = {}) {
        const { setCurrent = true } = options

        if (itemCache.value[id]) {
            if (setCurrent) currentItem.value = itemCache.value[id]
            return itemCache.value[id]
        }

        const data = await getDocument(id, instanceStore.selectedInstance)
        itemCache.value[id] = data
        if (setCurrent) currentItem.value = data
        return data
    }

    async function fetchRootItems() {
        if (!instanceStore.selectedInstance) {
            console.warn('No instance selected yet')
            return
        }
        if (items.value.length > 0) return

        isLoading.value = true
        const data = await getContentTreeRoot(instanceStore.selectedInstance)
        items.value = data.items
        isLoading.value = false
    }

    async function loadContainerArticles(
        containerId: string,
        options: { sort?: string; page?: number; search?: string } = {}
    ) {
        const { sort = 'index', page = 1, search = '' } = options

        const requestId = ++latestArticlesRequest

        const skip = (page - 1) * ARTICLES_PAGE_SIZE

        const data = await getContentArticles(containerId, instanceStore.selectedInstance, sort, skip, ARTICLES_PAGE_SIZE, search)

        const fullDocs = await Promise.all(
            data.items.map((item: any) => getDocument(item.id, instanceStore.selectedInstance))
        )

        if (requestId !== latestArticlesRequest) return

        containerArticles.value[containerId] = data.items.map((item: any, i: number) => ({
            id: item.id,
            details: fullDocs[i],
        }))
        containerTotals.value[containerId] = data.total
    }

    async function fetchRecycleItems() {
        if (!instanceStore.selectedInstance) return
        const data = await getDocumentRecycleBin(instanceStore.selectedInstance)
        recycleItems.value = data.items
    }

    async function fetchRecycleItemChildren(parentId: string) {
        if (!instanceStore.selectedInstance) return
        if (itemChilds.value[parentId]) return

        const data = await getDocumentRecycleBinChildren(parentId, instanceStore.selectedInstance)
        itemChilds.value[parentId] = data.items
    }

    async function fetchItemChildren(parentId: string) {
        if (!instanceStore.selectedInstance) {
            console.warn('No instance selected yet')
            return
        }
        if (itemChilds.value[parentId]) return

        isLoading.value = true
        const data = await getContentTreeChildren(parentId, instanceStore.selectedInstance)
        itemChilds.value[parentId] = data.items
        isLoading.value = false
    }

    async function fetchAncestors(id: string) {
        if (ancestorCache.value[id]) {
            ancestors.value = ancestorCache.value[id]
            return ancestorCache.value[id]
        }

        const data = await getDocumentAncestors(id, instanceStore.selectedInstance)
        ancestorCache.value[id] = data
        ancestors.value = data
        return data
    }

    async function loadPage(id: string) {
        await Promise.all([
            fetchAncestors(id),
            fetchItem(id),
        ])
        if (currentItem.value) recordRecentItem(currentItem.value, 'opened')
        isDirty.value = false
        saveError.value = null
    }

    async function refreshItem(id: string) {
        delete itemCache.value[id]
        await fetchItem(id)
    }

    const breadcrumb = computed(() => {
        if (!currentItem.value) return 'Pick a page'

        const ancestorNames = ancestors.value.map((a: any) => a.variants[0].name)

        const headingValue = currentItem.value.values?.find((v: any) => v.alias === NEWS_PROPS.HEADING)?.value
        const currentName = currentItem.value.id === null
            ? (headingValue || 'New page')
            : currentItem.value.variants[0].name

        ancestorNames.push(currentName)
        return ancestorNames.join(' > ')
    })

    async function publishItem(id: string) {
        isSaving.value = true
        saveError.value = null

        try {
            const isVariant = cultureStore.selectedCulture != null
            const payload = {
                publishSchedules: [{
                    culture: isVariant ? cultureStore.selectedCulture : null,
                    schedule: null,
                }],
            }

            await publishDocument(id, payload, instanceStore.selectedInstance)
            await refreshItem(id)
        } catch (err: any) {
            saveError.value = err?.message ?? 'Failed to publish document'
            throw err
        } finally {
            isSaving.value = false
        }
    }

    async function unpublishItem(id: string) {
        isSaving.value = true
        saveError.value = null

        try {
            const isVariant = cultureStore.selectedCulture != null
            const payload = {
                cultures: isVariant ? [cultureStore.selectedCulture] : []
            }

            await unpublishDocument(id, payload, instanceStore.selectedInstance)
            await refreshItem(id)
        } catch (err: any) {
            saveError.value = err?.message ?? 'Failed to unpublish document'
            throw err
        } finally {
            isSaving.value = false
        }
    }

    function clearCache() {
        items.value = []
        itemChilds.value = {}
        recycleItems.value = []
        itemCache.value = {}
        ancestorCache.value = {}
        currentItem.value = null
        ancestors.value = []
    }

    function updateValue(alias: string, value: any, culture: string | null = null, editorAlias: string | null = null) {
        if (!currentItem.value?.values) return

        const entry = currentItem.value.values.find(
            (v: any) => v.alias === alias && (v.culture ?? null) === culture
        )

        if (entry) {
            entry.value = value
            isDirty.value = true
        } else {
            currentItem.value.values.push({
                alias,
                culture,
                segment: null,
                value,
                editorAlias: editorAlias ?? '',
            })
            isDirty.value = true
        }
    }

    function applyDateDefault() {
        const dateEntry = currentItem.value?.values?.find(
            (v: any) => v.alias === NEWS_PROPS.PUBLISHING_DATE && (v.culture ?? null) === null
        )
        if (dateEntry && !dateEntry.value) dateEntry.value = todayAsUmbracoDate()
    }

    function syncNamesFromHeading() {
        currentItem.value?.variants?.forEach((variant: any) => {
            // Find the heading value for this variant's culture
            const headingValue = currentItem.value.values.find(
                (val: any) => val.alias === NEWS_PROPS.HEADING && (val.culture ?? null) === (variant.culture ?? null)
            )?.value

            // Only overwrite when there is a non-empty heading
            if (headingValue) variant.name = headingValue
        })
    }

    async function initNewItem(parentId?: string) {
        // new articles start in the language the editor has selected
        const culture = cultureStore.selectedCulture
        currentItem.value = {
            id: null, // null marks "not created yet"; createItem() assigns the real id
            values: [
                { alias: NEWS_PROPS.HEADING, culture, segment: null, value: '', editorAlias: EDITOR.TEXT_BOX }, // Heading 
                { alias: NEWS_PROPS.PUBLISHING_DATE, culture: null, segment: null, value: todayAsUmbracoDate(), editorAlias: EDITOR.DATE_TIME }, // Date
                { alias: NEWS_PROPS.ARTICLE_IMAGE, culture: null, segment: null, value: [], editorAlias: EDITOR.MEDIA_PICKER }, // Image
                { alias: NEWS_PROPS.PREVIEW_TEXT, culture, segment: null, value: '', editorAlias: EDITOR.TEXT_AREA }, // Preview 
                { alias: NEWS_PROPS.AUTHOR, culture: null, segment: null, value: '', editorAlias: EDITOR.TEXT_BOX }, // Author
            ],
            variants: [
                { culture, segment: null, name: '' }, 
            ],
            documentType: { id: NEWSPAGE_DOCTYPE_ID },
            template: { id: NEWSPAGE_TEMPLATE_ID },
        }
        isDirty.value = false
        saveError.value = null

        if (!parentId) {
            ancestors.value = []
            return
        }

        const [parentAncestors, parent] = await Promise.all([
            fetchAncestors(parentId),
            fetchItem(parentId, { setCurrent: false }),
        ])

        if (currentItem.value?.id !== null) return

        ancestors.value = [...parentAncestors, parent]
    }
    function ensureVariantForCulture() {
        const culture = cultureStore.selectedCulture
        const variants = currentItem.value?.variants
        if (!variants?.length || variants[0].culture == null) return
        if (variants.some((v: any) => v.culture === culture)) return
        if (!currentItem.value.values.some((v: any) => v.culture === culture)) return
        variants.push({ culture, segment: null, name: variants[0].name })
    }

    async function saveItem() {
        if (!currentItem.value) return

        isSaving.value = true
        saveError.value = null

        try {
            applyDateDefault()
            ensureVariantForCulture()
            syncNamesFromHeading()
            const payload = {
                values: currentItem.value.values.map((v: any) => ({
                    culture: v.culture ?? null,
                    segment: v.segment ?? null,
                    alias: v.alias,
                    value: v.value,
                })),
                variants: currentItem.value.variants.map((v: any) => ({
                    culture: v.culture ?? null,
                    segment: v.segment ?? null,
                    name: v.name,
                })),
                template: currentItem.value.template ?? null,
            }

            await updateDocument(currentItem.value.id, payload, instanceStore.selectedInstance)

            itemCache.value[currentItem.value.id] = currentItem.value
            recordRecentItem(currentItem.value, 'edited')
            isDirty.value = false
        } catch (err: any) {
            saveError.value = err?.message ?? 'Failed to save document'
            throw err
        } finally {
            isSaving.value = false
        }
    }

    async function createItem(parentId: string) {
        if (!currentItem.value) return

        isSaving.value = true
        saveError.value = null

        try {
            applyDateDefault()
            const newId = crypto.randomUUID()
            const source = cultureStore.selectedCulture
            const targets = cultureStore.availableCultures
                .map((c: any) => c.isoCode)
                .filter((c: string) => c !== source)

            const name = currentItem.value.values.find(
                (v: any) => v.alias === NEWS_PROPS.HEADING && v.culture === source
            )?.value as string
            if (!name) throw new Error('Heading is required.')

            const invariantValues = currentItem.value.values.filter((v: any) => v.culture == null);
            const sourceCultureValues = currentItem.value.values.filter((v: any) => v.culture === source && v.alias !== NEWS_PROPS.MAIN_CONTENT);
            const gridValues = currentItem.value.values.filter((v: any) => v.alias === NEWS_PROPS.MAIN_CONTENT);

            const copies = targets.flatMap((target: string) =>
                sourceCultureValues.map((v: any) => ({
                    ...v,
                    culture: target,
                    value: recultureValue(v.value, source, target),
                }))
            );

            const payload = {
                id: newId,
                parent: { id: parentId },
                documentType: currentItem.value.documentType,
                template: currentItem.value.template,
                values: [...invariantValues, ...sourceCultureValues, ...copies, ...gridValues].map((v: any) => ({
                    culture: v.culture ?? null,
                    segment: v.segment ?? null,
                    alias: v.alias,
                    value: v.value,
                })),
                variants: [source, ...targets].map((culture: string) => ({ culture, segment: null, name })),
            };

            await createDocument(payload, instanceStore.selectedInstance)

            currentItem.value.id = newId
            itemCache.value[newId] = currentItem.value
            recordRecentItem(currentItem.value, 'edited')
            isDirty.value = false
            return newId
        } catch (err: any) {
            saveError.value = err?.message ?? 'Failed to create document'
            throw err
        } finally {
            isSaving.value = false
        }
    }

    async function renameItem(id: string, name: string) {
        await renameDocument(id, name, instanceStore.selectedInstance)

        const updateName = (itemsToUpdate: any[]) => {
            const item = itemsToUpdate.find(itemToCheck => itemToCheck.id === id)
            if (item?.variants?.[0]) item.variants[0].name = name
        }

        updateName(items.value)
        Object.values(itemChilds.value).forEach(updateName)
        if (itemCache.value[id]?.variants?.[0]) itemCache.value[id].variants[0].name = name
        if (currentItem.value?.id === id && currentItem.value.variants?.[0]) currentItem.value.variants[0].name = name
    }

    async function deleteItem(id: string) {
        await deleteDocument(id, instanceStore.selectedInstance)

        items.value = items.value.filter(item => item.id !== id)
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
        await restoreDocument(id, instanceStore.selectedInstance)
        recycleItems.value = recycleItems.value.filter(item => item.id !== id)
        clearCache()
        await fetchRootItems()
    }

    return {
        articlesPageSize: ARTICLES_PAGE_SIZE,
        currentItem,
        ancestors,
        ancestorCache,
        containerTotals,
        items,
        itemCache,
        itemChilds,
        containerArticles,
        recentItems,
        loadContainerArticles,
        recycleItems,
        isLoading,
        isDirty,
        isSaving,
        saveError,
        fetchItem,
        fetchRootItems,
        fetchRecycleItems,
        fetchRecycleItemChildren,
        fetchItemChildren,
        fetchAncestors,
        loadPage,
        breadcrumb,
        clearCache,
        updateValue,
        initNewItem,
        saveItem,
        createItem,
        renameItem,
        deleteItem,
        restoreItem,
        publishItem,
        unpublishItem,
    }
})