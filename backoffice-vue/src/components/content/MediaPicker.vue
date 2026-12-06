<script setup lang="ts">
import { computed, ref } from 'vue'
import { useInstanceStore } from '@/stores/instance'
import {
			getMediaTreeRoot,
			getMediaTreeChildren,
			getMedia,
			getMediaFileUrl,
} from '@/services/umbracoApi'

type MediaPickerValue = {
			key?: string
			mediaKey?: string
			mediaTypeAlias?: string
			crops?: unknown[]
			focalPoint?: unknown
}

interface MediaTreeItem {
			id: string
			name: string
			[key: string]: unknown
}

interface MediaBrowserItem extends MediaTreeItem {
			isImage: boolean
			imageUrl: string | null
			loading: boolean
}

const props = withDefaults(
			defineProps<{
				modelValue?: MediaPickerValue[] | null
				label?: string
			}>(),
			{
				modelValue: null,
				label: 'Media',
			}
)

const emit = defineEmits<{
			'update:modelValue': [value: MediaPickerValue[]]
}>()

const instanceStore = useInstanceStore()

const imageFailed = ref(false)

const pickerOpen = ref(false)

const loading = ref(false)

const errorMessage = ref('')

const mediaItems = ref<MediaBrowserItem[]>([])

const currentFolder = ref<string | null>(null)

const currentFolderName = ref('Media')

const folderHistory = ref<
			Array<{
				id: string | null
				name: string
			}>
>([])

const searchInput = ref('')

const selectedMedia = computed(
			() => props.modelValue?.[0] ?? null
)

const mediaId = computed(
			() =>
				selectedMedia.value?.mediaKey ??
				selectedMedia.value?.key ??
				null
)

const imageUrl = computed(() => {
			if (
				!mediaId.value ||
				!instanceStore.selectedInstance
			) {
				return null
			}

			return getMediaFileUrl(
				mediaId.value,
				instanceStore.selectedInstance
			)
})

const filteredMediaItems = computed(() => {
			const search = searchInput.value
				.trim()
				.toLowerCase()

			if (!search) {
				return mediaItems.value
			}

			return mediaItems.value.filter(item =>
				item.name
					.toLowerCase()
					.includes(search)
			)
})

function getTreeItems(response: any): any[] {
			if (Array.isArray(response)) {
				return response
			}

			if (
				response &&
				Array.isArray(response.items)
			) {
				return response.items
			}

			return []
}

function getItemId(item: any): string | null {
			const id =
				item?.id ??
				item?.key ??
				item?.unique

			if (!id) {
				return null
			}

			return String(id)
}

function getItemName(item: any): string {
			return (
				item?.name ??
				item?.displayName ??
				item?.variants?.[0]?.name ??
				'Unnamed media'
			)
}

function hasMediaFile(media: any): boolean {
			const values = Array.isArray(media?.values)
				? media.values
				: []

			return values.some((value: any) => {
				const raw = value?.value

				if (!raw || typeof raw !== 'object') {
					return false
				}

				return (
					typeof raw.src === 'string' &&
					raw.src.length > 0
				)
			})
}

function getMediaTypeAlias(media: any): string | undefined {
			return (
				media?.mediaType?.alias ??
				media?.mediaTypeAlias
			)
}

async function createBrowserItems(
			items: any[]
): Promise<MediaBrowserItem[]> {
			const normalizedItems = items
				.map(item => {
					const id = getItemId(item)

					if (!id) {
						return null
					}

					return {
						id,
						name: getItemName(item),
						raw: item,
					}
				})
				.filter(
					(
						item
					): item is {
						id: string
						name: string
						raw: any
					} => item !== null
				)

			return Promise.all(
				normalizedItems.map(
					async item => {
						let isImage = false

						try {
							if (
								!instanceStore.selectedInstance
							) {
								throw new Error(
									'No Umbraco instance selected.'
								)
							}

							const media = await getMedia(
								item.id,
								instanceStore.selectedInstance
							)

							isImage = hasMediaFile(media)
						} catch {
							isImage = false
						}

						return {
							id: item.id,
							name: item.name,
							isImage,
							imageUrl: isImage &&
								instanceStore.selectedInstance
								? getMediaFileUrl(
									item.id,
									instanceStore.selectedInstance
								)
								: null,
							loading: false,
							...item.raw,
						}
					}
				)
			)
}

async function loadMediaFolder(
			folderId: string | null,
			folderName = 'Media'
) {
			if (!instanceStore.selectedInstance) {
				errorMessage.value =
					'No Umbraco instance is selected.'
				return
			}

			loading.value = true
			errorMessage.value = ''

			try {
				const response = folderId
					? await getMediaTreeChildren(
						folderId,
						instanceStore.selectedInstance
					)
					: await getMediaTreeRoot(
						instanceStore.selectedInstance
					)

				const items = getTreeItems(response)

				mediaItems.value =
					await createBrowserItems(items)

				currentFolder.value = folderId
				currentFolderName.value = folderName
			} catch (error) {
				console.error(
					'Failed to load media:',
					error
				)

				mediaItems.value = []

				errorMessage.value =
					error instanceof Error
						? error.message
						: 'Failed to load media.'
			} finally {
				loading.value = false
			}
}

async function openPicker() {
			pickerOpen.value = true
			searchInput.value = ''
			errorMessage.value = ''

			folderHistory.value = []

			await loadMediaFolder(null, 'Media')
}

function closePicker() {
			pickerOpen.value = false
			searchInput.value = ''
			errorMessage.value = ''
}

async function openMediaItem(
			item: MediaBrowserItem
) {
			if (
				!instanceStore.selectedInstance
			) {
				return
			}

			loading.value = true
			errorMessage.value = ''

			try {
				const media = await getMedia(
					item.id,
					instanceStore.selectedInstance
				)

				if (hasMediaFile(media)) {
					selectMedia(
						item.id,
						media
					)

					return
				}

				folderHistory.value.push({
					id: currentFolder.value,
					name: currentFolderName.value,
				})

				await loadMediaFolder(
					item.id,
					item.name
				)

				searchInput.value = ''
			} catch (error) {
				console.error(
					'Failed to open media item:',
					error
				)

				errorMessage.value =
					error instanceof Error
						? error.message
						: 'Failed to open media item.'
			} finally {
				loading.value = false
			}
}

async function goBack() {
			const previous =
				folderHistory.value.pop()

			if (!previous) {
				await loadMediaFolder(
					null,
					'Media'
				)

				return
			}

			await loadMediaFolder(
				previous.id,
				previous.name
			)

			searchInput.value = ''
}

function selectMedia(
			id: string,
			media: any
) {
			const mediaTypeAlias =
				getMediaTypeAlias(media)

			const selectedValue: MediaPickerValue = {
				key: id,
				mediaKey: id,
			}

			if (mediaTypeAlias) {
				selectedValue.mediaTypeAlias =
					mediaTypeAlias
			}

			emit(
				'update:modelValue',
				[selectedValue]
			)

			imageFailed.value = false

			closePicker()
}

function clearSelection() {
			emit(
				'update:modelValue',
				[]
			)

			imageFailed.value = false
}

function handlePreviewError() {
			imageFailed.value = true
}
</script>

<template>
	<section class="media-picker"
			 :aria-label="label">
		<div class="media-picker__header">
			<span class="media-picker__label">
				{{ label }}
			</span>

			<div class="media-picker__actions">
			
				<button type="button"
						class="mp-btn mp-btn--primary"
						@click="openPicker">
					Choose from Media
				</button>

				<button v-if="selectedMedia"
						type="button"
						class="mp-btn"
						@click="clearSelection">
					Clear
				</button>
			</div>
		</div>

		<div class="media-picker__preview"
			 :class="{ 'media-picker__preview--checker': imageUrl && !imageFailed }">
			<img v-if="imageUrl && !imageFailed"
				 :src="imageUrl"
				 :alt="label"
				 @error="handlePreviewError" />

			<span v-else
				  class="media-picker__empty">
				{{
                    selectedMedia
                        ? 'Preview unavailable'
                        : 'No media selected'
				}}
			</span>
		</div>

		<!-- Media browser -->
		<div v-if="pickerOpen"
			 class="media-picker__overlay"
			 @click.self="closePicker">
			<div class="media-picker__modal"
				 role="dialog"
				 aria-modal="true"
				 aria-label="Select media">
				<header class="media-picker__modal-header">
					<div>
						<p class="media-picker__modal-eyebrow">
							Select media
						</p>

						<h2 class="media-picker__modal-title">
							{{ currentFolderName }}
						</h2>
					</div>

					<button type="button"
							class="mp-btn"
							@click="closePicker">
						Close
					</button>
				</header>

				<div class="media-picker__toolbar">
					<button v-if="folderHistory.length > 0"
							type="button"
							class="mp-btn"
							:disabled="loading"
							@click="goBack">
						<i class="bi bi-arrow-left" aria-hidden="true"></i>
						Back
					</button>

					<input v-model="searchInput"
						   type="search"
						   class="media-picker__search"
						   placeholder="Search media"
						   aria-label="Search media"
						   :disabled="loading" />
				</div>

				<div v-if="errorMessage"
					 class="media-picker__error"
					 role="alert">
					{{ errorMessage }}
				</div>

				<div v-if="loading"
					 class="media-picker__loading"
					 role="status">
					<span class="spinner-border spinner-border-sm"
						  aria-hidden="true"></span>

					<span>
						Loading media...
					</span>
				</div>

				<div v-else-if="filteredMediaItems.length"
					 class="media-picker__grid">
					<button v-for="item in filteredMediaItems"
							:key="item.id"
							type="button"
							class="media-picker__item"
							:title="item.name"
							@click="openMediaItem(item)">
						<div class="media-picker__item-preview"
							 :class="{ 'media-picker__item-preview--checker': item.isImage && item.imageUrl }">
							<img v-if="item.isImage && item.imageUrl"
								 :src="item.imageUrl"
								 :alt="item.name"
								 loading="lazy" />

							<i v-else
							   class="bi bi-folder media-picker__folder-icon"
							   aria-hidden="true"></i>
						</div>

						<span class="media-picker__item-name">
							{{ item.name }}
						</span>
					</button>
				</div>

				<div v-else
					 class="media-picker__empty-browser">
					<i class="bi bi-images"
					   aria-hidden="true"></i>

					<p>
						No media found.
					</p>
				</div>
			</div>
		</div>
	</section>
</template>

<style scoped>
	.media-picker {
		display: flex;
		flex-direction: column;
		width: 100%;
		margin-bottom: var(--spacing-lg);
	}

	.media-picker__header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: var(--spacing-md);
		margin-bottom: var(--spacing-sm);
	}

	.media-picker__label {
		color: var(--color-text);
		font-size: var(--font-size-body);
		font-weight: 700;
	}

	.media-picker__actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--spacing-sm);
	}

	.mp-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--spacing-sm);
		min-height: var(--touch-target);
		padding: 0 var(--spacing-lg);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-white);
		color: var(--color-text);
		font-size: var(--font-size-body);
		font-weight: 700;
		white-space: nowrap;
	}

		.mp-btn:hover:not(:disabled) {
			border-color: var(--color-text-muted);
			background: var(--color-bg-neutral);
		}

		.mp-btn:disabled {
			color: var(--color-text-muted);
			opacity: 0.6;
		}

	.mp-btn--primary {
		border-color: var(--color-primary);
		background: var(--color-primary);
		color: var(--color-white);
	}

		.mp-btn--primary:hover:not(:disabled) {
			border-color: var(--color-primary-hover);
			background: var(--color-primary-hover);
		}

	.media-picker__preview {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		min-height: 120px;
		max-width: 320px;
		overflow: hidden;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-white);
	}

	.media-picker__preview--checker,
	.media-picker__item-preview--checker {
		background-color: var(--color-white);
		background-image: linear-gradient(45deg, var(--color-checker) 25%, transparent 25%), linear-gradient(-45deg, var(--color-checker) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--color-checker) 75%), linear-gradient(-45deg, transparent 75%, var(--color-checker) 75%);
		background-size: 16px 16px;
		background-position: 0 0, 0 8px, 8px -8px, -8px 0;
	}

	.media-picker__preview img {
		display: block;
		width: 100%;
		max-height: 240px;
		object-fit: contain;
	}

	.media-picker__empty {
		padding: var(--spacing-lg);
		color: var(--color-text-muted);
	}

	.media-picker__overlay {
		position: fixed;
		inset: 0;
		z-index: 2000;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: var(--spacing-md);
		background: var(--color-overlay);
	}

	.media-picker__modal {
		display: flex;
		flex-direction: column;
		width: min(900px, 100%);
		max-height: min(700px, 90vh);
		max-height: min(700px, 90dvh);
		overflow: hidden;
		border-radius: var(--radius-lg);
		background: var(--color-white);
		box-shadow: var(--shadow-md);
	}

	.media-picker__modal-header,
	.media-picker__toolbar,
	.media-picker__error,
	.media-picker__loading {
		flex-shrink: 0;
	}

	.media-picker__modal-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--spacing-md);
		padding: var(--spacing-md) var(--spacing-lg);
		border-bottom: 1px solid var(--color-border-soft);
	}

	.media-picker__modal-eyebrow {
		margin: 0 0 var(--spacing-xs);
		color: var(--color-text-muted);
		font-size: var(--font-size-caption);
	}

	.media-picker__modal-title {
		margin: 0;
		color: var(--color-text);
		font-size: var(--font-size-subtitle);
		font-weight: 700;
	}

	.media-picker__toolbar {
		display: flex;
		gap: var(--spacing-sm);
		padding: var(--spacing-md) var(--spacing-lg);
		border-bottom: 1px solid var(--color-border-soft);
	}

	.media-picker__search {
		flex: 1;
		min-width: 0;
		min-height: var(--touch-target);
		padding: 0 var(--spacing-md);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-white);
		color: var(--color-text);
		font-size: 16px;
	}

		.media-picker__search:focus {
			outline: none;
			border-color: var(--color-primary-emphasis);
			box-shadow: 0 0 0 3px rgb(53 68 177 / 15%);
		}

	.media-picker__error {
		margin: var(--spacing-md) var(--spacing-lg) 0;
		padding: var(--spacing-md);
		border-radius: var(--radius-sm);
		background: var(--color-accent-soft);
		color: var(--color-danger);
	}

	.media-picker__loading {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--spacing-md);
		min-height: 180px;
		color: var(--color-text-muted);
	}

	.media-picker__grid {
		display: grid;
		flex: 1 1 auto;
		min-height: 0;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-auto-rows: max-content;
		align-content: start;
		gap: var(--spacing-md);
		padding: var(--spacing-lg);
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	@media (min-width: 576px) {
		.media-picker__grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (min-width: 768px) {
		.media-picker__grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	.media-picker__item {
		display: flex;
		flex-direction: column;
		min-width: 0;
		padding: 0;
		overflow: hidden;
		border: 1px solid var(--color-border-soft);
		border-radius: var(--radius-md);
		background: var(--color-white);
		box-shadow: var(--shadow-sm);
		color: var(--color-text);
		text-align: left;
		cursor: pointer;
		transition: border-color var(--transition-fast), box-shadow var(--transition-base);
	}

	@media (hover: hover) {
		.media-picker__item:hover {
			border-color: var(--color-primary-emphasis);
			box-shadow: var(--shadow-md);
		}
	}

	.media-picker__item:active {
		border-color: var(--color-primary-emphasis);
	}

	.media-picker__item-preview {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		background: var(--color-bg-neutral);
	}

		.media-picker__item-preview img {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: contain;
		}

	.media-picker__folder-icon {
		color: var(--color-text);
		font-size: var(--icon-box-font-size);
		font-size: 2.5rem;
	}

	.media-picker__item-name {
		display: block;
		padding: var(--spacing-md);
		overflow: hidden;
		border-top: 1px solid var(--color-border-soft);
		font-size: var(--font-size-body);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.media-picker__empty-browser {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 180px;
		color: var(--color-text-muted);
	}

		.media-picker__empty-browser i {
			margin-bottom: var(--spacing-sm);
			font-size: 2rem;
		}

		.media-picker__empty-browser p {
			margin: 0;
		}
</style>