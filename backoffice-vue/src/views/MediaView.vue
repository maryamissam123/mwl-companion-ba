<script setup lang="ts">
            import { ref, computed, onMounted, watch } from 'vue'
            import { useRoute, useRouter } from 'vue-router'
            import { useMediaStore } from '@/stores/media'
            import { useInstanceStore } from '@/stores/instance'
            import { uploadMedia } from '@/services/umbracoApi'
            import MediaCard from '@/components/media/MediaCard.vue'
            import MediaDetail from '@/components/media/MediaDetail.vue'
            import Rename from '@/components/globals/Rename.vue'

            const route = useRoute()
            const router = useRouter()
            const mediaStore = useMediaStore()
            const instanceStore = useInstanceStore()

            const searchTerm = ref('')
            const fileInput = ref<HTMLInputElement | null>(null)
            const isUploading = ref(false)
            const uploadError = ref('')
            const pendingUpload = ref<File | null>(null)
            const pendingUploadName = ref('')
            const pendingUploadPreview = ref<string | null>(null)

            // Current page comes from the URL (?page=...), falling back to 1 if missing/invalid
            const page = computed(() => {
                const requested = Number(route.query.page)
                return Number.isInteger(requested) && requested >= 1 ? requested : 1
            })

            // Number of pages, worked out from the total the API reports for this folder
            const totalPages = computed(() =>
                Math.max(1, Math.ceil(mediaStore.pageTotal / mediaStore.mediaPageSize))
            )

            // Moves to another page by updating the URL; page 1 is the default so its key is dropped
            function goToPage(newPage: number) {
                router.push({ query: { ...route.query, page: newPage === 1 ? undefined : newPage } })
            }

            // Helper find the umbracoFile value's src, and prefix it with the active instance's base URL, since Umbraco returns a relative path (e.g.
            // "/media/ajmprmhg/kfcsite.png"), not a full URL.
            function resolveMediaUrl(src: string | null | undefined): string | null {
                if (!src) return null

                if (/^https?:\/\//i.test(src) || /^data:/i.test(src)) {
                    return src
                }

                const baseUrl = instanceStore.selectedInstanceBaseUrl?.trim()
                if (!baseUrl) {
                    return src.startsWith('/') ? src : `/${src}`
                }

                if (src.startsWith('/')) {
                    return `${baseUrl.replace(/\/$/, '')}${src}`
                }

                return new URL(src, `${baseUrl.replace(/\/$/, '')}/`).toString()
            }

            function getImageUrl(fullItem: any): string | null {
                if (fullItem?.id) return `${import.meta.env.VITE_API_BASE_URL as string}/api/media/${fullItem.id}/file?instance=${encodeURIComponent(instanceStore.selectedInstance)}`

                const fileValue = fullItem?.values?.find((v: any) => v.alias === 'umbracoFile')
                const src = fileValue?.value?.src ?? fileValue?.value?.url ?? fileValue?.value
                return resolveMediaUrl(src)
            }

            // Maps a light tree item (root list / children list) - no image data available here
            function mapLightItem(item: any) {
                return {
                    id: item.id,
                    name: item.variants?.[0]?.name ?? '(unnamed)',
                    thumbnailUrl: null as string | null,
                    isFolder: item.mediaType?.icon === 'icon-folder',
                }
            }

            const thumbnailCache = ref<Record<string, string | null>>({})

            function mapItems(items: any[]) {
                return items.map(item => ({
                    ...mapLightItem(item),
                    thumbnailUrl: thumbnailCache.value[item.id] ?? null,
                }))
            }

            const currentFolder = computed(() => {
                const item = mediaStore.currentItem
                return item?.mediaType?.icon === 'icon-folder' ? item : null
            })

            // The grid shows the one page the store has loaded (pageItems)
            const displayedItems = computed(() => mapItems(mediaStore.pageItems))

            // the filter only searches the items on the current page
            const filteredItems = computed(() =>
                displayedItems.value.filter(item =>
                    item.name.toLowerCase().includes(searchTerm.value.toLowerCase())
                )
            )

            // Fetch each non-folder item's full data so the grid can show thumbnails.
            async function loadThumbnails(items: any[]) {
                for (const item of items) {
                    if (item.mediaType?.icon === 'icon-folder') continue
                    if (thumbnailCache.value[item.id] !== undefined) continue

                    const full = await mediaStore.fetchItem(item.id, false)
                    thumbnailCache.value[item.id] = getImageUrl(full)
                }
            }

            function extractImageVariants(raw: any): Array<{
                id: string;
                name: string;
                url: string | null;
                width?: number;
                height?: number
            }> {
                const fileValue = raw?.values?.find((v: any) => v.alias === 'umbracoFile')?.value
                const baseUrl = getImageUrl(raw)

                const cropItems = Array.isArray(fileValue?.crops)
                    ? fileValue.crops
                    : fileValue && typeof fileValue.crops === 'object'
                        ? Object.values(fileValue.crops)
                        : []

                if (cropItems.length > 0) {
                    return cropItems.map((crop: any, index: number) => {
                        const variantName = crop.alias || crop.name || `Variant ${index + 1}`
                        const cropWidth = Number(crop.width ?? crop.dimensions?.width ?? crop.value?.width ?? 0)
                        const cropHeight = Number(crop.height ?? crop.dimensions?.height ?? crop.value?.height ?? 0)
                        const cropUrl = crop.src || crop.url || baseUrl

                        return {
                            id: `${raw.id}-${variantName}`,
                            name: variantName,
                            url: resolveMediaUrl(cropUrl)?.replace(/\?$/, '') ?? baseUrl,
                            width: cropWidth || undefined,
                            height: cropHeight || undefined,
                        }
                    })
                }

                const widthValue = raw.values?.find((v: any) => v.alias === 'umbracoWidth')?.value
                const heightValue = raw.values?.find((v: any) => v.alias === 'umbracoHeight')?.value

                return [{
                    id: raw.id,
                    name: raw.variants?.[0]?.name ?? 'Original',
                    url: baseUrl,
                    width: widthValue ? Number(widthValue) : undefined,
                    height: heightValue ? Number(heightValue) : undefined,
                }]
            }

            const currentItemMapped = computed(() => {
                const raw = mediaStore.currentItem
                if (!raw) return null

                const widthValue = raw.values?.find((v: any) => v.alias === 'umbracoWidth')?.value
                const heightValue = raw.values?.find((v: any) => v.alias === 'umbracoHeight')?.value
                const variants = extractImageVariants(raw)

                return {
                    id: raw.id,
                    name: raw.variants?.[0]?.name ?? '(unnamed)',
                    url: variants[0]?.url ?? getImageUrl(raw),
                    width: widthValue ? Number(widthValue) : variants[0]?.width,
                    height: heightValue ? Number(heightValue) : variants[0]?.height,
                    variants,
                }
            })

            async function loadForRoute() {
                const id = route.params.id as string | undefined

                if (!id) {
                    mediaStore.currentItem = null
                    mediaStore.ancestors = []
                }

                await mediaStore.fetchRootItems()

                if (id) {
                    await mediaStore.loadPage(id)

                    if (mediaStore.currentItem?.mediaType?.icon === 'icon-folder') {
                        // Load only the current page of this folder's children
                        await mediaStore.loadMediaPage(id, page.value)
                    }
                } else {
                    // Load only the current page of the media root
                    await mediaStore.loadMediaPage(null, page.value)
                }

                // If the page is past the end (e.g. items were deleted), jump to the last page
                if (page.value > totalPages.value) {
                    goToPage(totalPages.value)
                    return
                }

                await loadThumbnails(mediaStore.pageItems)
            }

            onMounted(() => {
                loadForRoute()
            })

            // Reload when the folder or the page in the URL changes
            watch([() => route.params.id, page], loadForRoute)

            function openItem(id: string) {
                // Pushing without a query also resets to page 1 in the new folder
                router.push({ name: 'Media', params: { id } })
            }

            function goBackToGrid() {
                router.push({ name: 'Media', params: { id: undefined } })
            }

            function startUpload(file: File) {
                // Uploads always go to the media root
                if (route.params.id) goBackToGrid()

                pendingUpload.value = file
                pendingUploadName.value = file.name
                pendingUploadPreview.value = URL.createObjectURL(file)
            }

            function openUploadPicker() {
                fileInput.value?.click()
            }

            function handleFileChosen(event: Event) {
                const input = event.target as HTMLInputElement
                const file = input.files?.[0]
                input.value = ''
                if (file) startUpload(file)
            }

            function cancelUpload() {
                if (pendingUploadPreview.value) URL.revokeObjectURL(pendingUploadPreview.value)
                pendingUpload.value = null
                pendingUploadName.value = ''
                pendingUploadPreview.value = null
            }

            async function saveUpload(name: string) {
                if (!pendingUpload.value) return

                const originalExtension = pendingUpload.value.name.includes('.')
                    ? `.${pendingUpload.value.name.split('.').pop()}`
                    : ''
                const fileName = name.includes('.') ? name : `${name}${originalExtension}`
                const file = pendingUpload.value

                isUploading.value = true
                uploadError.value = ''
                try {
                    await uploadMedia(file, instanceStore.selectedInstance, fileName)
                    cancelUpload()
                    mediaStore.clearCache()

                    // adds new media at the end of the folder, so after an upload we go to the last page, where the new item will be. 
                    await mediaStore.loadMediaPage(null, 1)
                    const lastPage = totalPages.value

                    if (lastPage === page.value) {
                        await loadForRoute()
                    } else {
                        // The page watcher above reloads the data for the new page
                        goToPage(lastPage)
                    }
                } catch (error) {
                    uploadError.value = error instanceof Error ? error.message : 'Upload failed.'
                } finally {
                    isUploading.value = false
                }
            }
</script>

<template>
    <div class="media-view">
        <input ref="fileInput"
               class="media-view__file-input"
               type="file"
               accept="image/*"
               @change="handleFileChosen" />

        <MediaDetail v-if="route.params.id && currentItemMapped && !currentFolder"
                     :current-item="currentItemMapped"
                     @back="goBackToGrid" />

        <div v-else class="media-view__grid-wrapper">
            <h1 class="media-view__title">{{ currentFolder?.variants?.[0]?.name ?? 'Media' }}</h1>

            <p v-if="uploadError" class="media-view__upload-error" role="alert">{{ uploadError }}</p>

            <div class="media-view__toolbar">
                <input v-model="searchTerm"
                       type="search"
                       class="media-view__filter"
                       placeholder="Type to filter media..."
                       aria-label="Filter media on this page" />
                <button type="button"
                        class="mv-btn media-view__upload"
                        :disabled="isUploading"
                        @click="openUploadPicker">
                    <span v-if="isUploading" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    <i v-else class="bi bi-upload" aria-hidden="true"></i>
                    <span>{{ isUploading ? 'Uploading...' : 'Upload' }}</span>
                </button>
            </div>

            <div v-if="mediaStore.isLoading" class="media-view__loading" role="status">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                <span>Loading...</span>
            </div>

            <div class="media-view__grid">
                <MediaCard v-for="item in filteredItems"
                           :key="item.id"
                           :id="item.id"
                           :name="item.name"
                           :thumbnail-url="item.thumbnailUrl"
                           :is-folder="item.isFolder"
                           @click="openItem(item.id)" />
            </div>

            <Rename :open="pendingUpload !== null && !isUploading"
                    :current-name="pendingUploadName"
                    :preview-url="pendingUploadPreview"
                    title="Upload"
                    @close="cancelUpload"
                    @save="saveUpload" />

            <nav v-if="totalPages > 1" class="media-view__pager" aria-label="Media pages">
                <button type="button"
                        class="mv-btn"
                        :disabled="page <= 1"
                        @click="goToPage(page - 1)">
                    Previous
                </button>
                <span>Page {{ page }} of {{ totalPages }}</span>
                <button type="button"
                        class="mv-btn"
                        :disabled="page >= totalPages"
                        @click="goToPage(page + 1)">
                    Next
                </button>
            </nav>

            <div v-if="!mediaStore.isLoading && filteredItems.length === 0" class="media-view__empty">
                <i class="bi bi-images" aria-hidden="true"></i>
                <p>No media found.</p>
            </div>
        </div>
    </div>
</template>

<style scoped>
    .media-view {
        width: 100%;
        max-width: var(--content-max-width);
        margin: 0 auto;
        padding: var(--spacing-md);
    }

    @media (min-width: 576px) {
        .media-view {
            padding: var(--spacing-lg);
        }
    }

    .media-view__title {
        margin: 0 0 var(--spacing-md);
        font-size: var(--font-size-title);
        font-weight: 700;
    }

    .media-view__toolbar {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        margin-bottom: var(--spacing-lg);
    }

    .media-view__file-input {
        display: none;
    }

    .mv-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.4rem;
        min-height: var(--touch-target);
        padding: 0 var(--spacing-lg);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
        background: var(--color-white);
        color: var(--color-text);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

        .mv-btn:hover:not(:disabled) {
            border-color: var(--color-text-muted);
            background: var(--color-bg-neutral);
        }

        .mv-btn:disabled {
            color: var(--color-text-muted);
            opacity: 0.6;
        }

    .media-view__filter {
        flex: 1;
        min-width: 0;
        min-height: var(--touch-target);
        padding: 0 var(--spacing-md);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
        background: var(--color-white);
        color: var(--color-text);
    }

    .media-view__upload {
    flex-shrink: 0;
    padding-inline: var(--spacing-md);
    border-color: var(--color-primary);
    background: var(--color-primary);
    color: var(--color-on-primary);
    }

    .media-view__upload:hover:not(:disabled) {
        border-color: var(--color-primary-hover);
        background: var(--color-primary-hover);
        color: var(--color-on-primary);
    }

    .media-view__upload:disabled {
        color: var(--color-on-primary);
        opacity: 0.7;
    }

        .media-view__filter:focus {
            outline: none;
            border-color: var(--color-primary-emphasis);
            box-shadow: 0 0 0 3px rgb(53 68 177 / 15%);
        }

    .media-view__upload-error {
        margin: 0 0 var(--spacing-md);
        color: var(--color-danger);
    }

    .media-view__grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--spacing-md);
    }

    @media (min-width: 640px) {
        .media-view__grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
        }
    }

    .media-view__pager {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: var(--spacing-md);
        margin: var(--spacing-xl) 0;
    }

    .media-view__loading {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        margin-bottom: var(--spacing-md);
        color: var(--color-text-muted);
    }

    .media-view__empty {
        margin-top: var(--spacing-2xl);
        color: var(--color-text-muted);
        text-align: center;
    }

        .media-view__empty i {
            font-size: 2rem;
        }

        .media-view__empty p {
            margin: var(--spacing-sm) 0 0;
        }
</style>