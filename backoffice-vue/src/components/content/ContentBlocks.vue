<script setup lang="ts">
import { ref, computed, watch } from 'vue'; 
import { useRoute } from 'vue-router';
import { useContentStore } from '@/stores/content';
import { useCultureStore } from '@/stores/culture';
import { matchesCulture } from '@/utils/cultureHelper';
import { EDITOR, GRID_COLUMNS, BLOCK_GRID_LAYOUT_TYPE, GRID_ALIAS_EXCLUDES, BLOCK_PROPS, NEWSPAGE_ROUTE_NAME } from '@/constants';
import { MediaPicker, UmbracoRichText, UmbracoTextBox } from '@/components';
import UmbracoIconField from '@/components/content/UmbracoIconField.vue';
import type {
                BlockValue,
                ContentBlock,
                BlockGridValue,
                GridContentEntry,
                GridSettingsEntry,
} from '@/types/content';
import {
                ONE_COLUMN_CONTENT_TYPE_ID,
                ONE_COLUMN_AREA_KEY,
                ONE_COLUMN_SETTINGS_TYPE_ID,
                RICHTEXT_BLOCK_CONTENT_TYPE_ID,
                RICHTEXT_SETTINGS_TYPE_ID,
                MEDIA_BLOCK_CONTENT_TYPE_ID,
                MEDIA_SETTINGS_TYPE_ID,
                defaultRowSettings,
                defaultRichTextSettings,
                defaultMediaSettings,
} from '@/constants/umbracoGrid';

const route = useRoute();
const store = useContentStore();
const cultureStore = useCultureStore();

// Clones a value so the store doesn't share a reference with the picker/grid.
function cloneValue<T>(value: T): T {
        // Pass null/undefined straight through, since JSON.parse(undefined) throws
        if (value === undefined || value === null) return value;
        // Deep copy to strip reactive proxies
        return JSON.parse(JSON.stringify(value));
}

// Local state for the new-article content builder
const newArticleRichText = ref<{ markup: string; blocks: any } | null>(null);
const newArticleMedia = ref<any[] | null>(null);
const mediaAboveText = ref(true);

const isNewArticleBuilder = computed(() =>
        route.name === NEWSPAGE_ROUTE_NAME && !route.params.id && !!route.query.parentId
);

const gridEntry = computed<BlockValue | undefined>(() => {
        return (store.currentItem?.values ?? []).find(
            (item: BlockValue) =>
                item.editorAlias === EDITOR.BLOCK_GRID && // Only block grids
                !GRID_ALIAS_EXCLUDES.some((part) => item.alias?.toLowerCase().includes(part)) // Skip footer and header grids
        );
});

const gridValue = computed<BlockGridValue | undefined>(() => {
                return gridEntry.value?.value;
});

/* Helper Functions */

function isRichText(value: any): boolean {
                return (
                    value && typeof value === 'object' && typeof value.markup === 'string'
                );
}

function isString(value: any): boolean {
                return typeof value === 'string';
}

function isEditableField(field: BlockValue): boolean {
        return field.editorAlias !== EDITOR.PLAIN_JSON
                    && matchesCulture(field.culture, cultureStore.selectedCulture);
}

function blockHasContent(block: ContentBlock): boolean {
        return (block.values ?? []).some((field: BlockValue) => {
            if (!isEditableField(field)) return false;

            const value = field.value;
            if (value === null || value === undefined) return false;

            if (typeof value === 'string') return value.trim().length > 0;
            if (Array.isArray(value)) return value.length > 0;

            if (typeof value === 'object') {
                if (isRichText(value)) {
                    return value.markup.trim().length > 0;
                }
                return Object.keys(value).length > 0;
            }

            return true;
        });
}

// keys of blocks that have been shown on this page. A block stays visible after the user clears its image or text, so there is still a field to fill in again.
const shownBlockKeys = ref<string[]>([]);

// start over when another page or language is opened declared before the watch below, so it runs first
watch(
        () => [store.currentItem?.id, cultureStore.selectedCulture],
        () => { shownBlockKeys.value = []; }
);

// the blocks that have content right now
const blocksWithContent = computed<ContentBlock[]>(() =>
        (gridValue.value?.contentData ?? []).filter(blockHasContent)
);

// remember every block that has had content
watch(
        blocksWithContent,
        (list) => {
            list.forEach((block) => {
                if (block.key && !shownBlockKeys.value.includes(block.key)) {
                    shownBlockKeys.value.push(block.key);
                }
            });
        },
        { immediate: true }
);

// a block is shown if it has content or has had content earlier on this page
const blocks = computed<ContentBlock[]>(() =>
        (gridValue.value?.contentData ?? []).filter(
            (block: ContentBlock) =>
                blockHasContent(block) || (!!block.key && shownBlockKeys.value.includes(block.key))
        )
);

function uppercaseFirstLetter(value: string | undefined): string {
                if (!value) return 'Content';

                const formatted = value
                    .replace(/([a-z])([A-Z])/g, '$1 $2')
                    .replace(/[-_]/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim()
                    .toLowerCase();
                return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function blockLabel(block: ContentBlock): string {
                if (block.values?.[0]?.alias) {
                    return uppercaseFirstLetter(block.values[0].alias);
                }
                if (block.displayName) {
                    return uppercaseFirstLetter(block.displayName);
                }
                if (block.contentTypeName) {
                    return uppercaseFirstLetter(block.contentTypeName);
                }
                return 'Grid';
}

function fieldLabel(value: BlockValue): string {
                return uppercaseFirstLetter(value.alias);
}

function isBoolean(value: any): boolean {
                return typeof value === 'boolean';
}

function isNumber(value: any): boolean {
                return typeof value === 'number';
}

function isRichTextField(field: BlockValue): boolean {
        return field.editorAlias === EDITOR.RICH_TEXT || isRichText(field.value);
}

function isTextBoxField(field: BlockValue): boolean {
        return field.editorAlias === EDITOR.TEXT_BOX || (isString(field.value) && field.editorAlias !== EDITOR.TEXT_AREA);
}

function isIconField(field: BlockValue): boolean {
        return field.alias.toLowerCase() === 'icon' && isString(field.value);
}

function updateBlockValue(block: ContentBlock, field: BlockValue, nextValue: any) {
        if (!gridEntry.value?.value) return;

        const updatedGrid: BlockGridValue = cloneValue(gridEntry.value.value);
        const targetBlock = updatedGrid.contentData?.find((item: ContentBlock) => item.key === block.key);
        if (!targetBlock?.values) return;

        const targetValue = targetBlock.values.find((item: BlockValue) => item.alias === field.alias);
        if (!targetValue) return;

        targetValue.value = nextValue;
        store.updateValue(gridEntry.value.alias, updatedGrid, gridEntry.value.culture ?? null);
}

function syncNewArticleBlocks() {
        if (!newArticleRichText.value?.markup?.trim()) return;

        // Every culture the document is created with
        const cultures: string[] = cultureStore.availableCultures.map((c: any) => c.isoCode);

        // Normalise the rich text so blocks is always a complete object
        const richTextValue = {
            markup: newArticleRichText.value.markup, // Keep the markup the editor produced
            blocks: newArticleRichText.value.blocks ?? {
                layout: {}, // No block layout inside the rich text
                contentData: [], // No inline content blocks
                settingsData: [], // No inline settings blocks
                expose: [], // Nothing to expose
            },
        };

        // Builds one complete grid for a single culture, with its own fresh keys
        const buildGrid = (culture: string) => {
            const richTextKey = crypto.randomUUID(); // Key for the rich text block
            const richTextSettingsKey = crypto.randomUUID(); // Key for its settings
            const mediaKey = newArticleMedia.value ? crypto.randomUUID() : null; // Key for the image block, if any
            const mediaSettingsKey = newArticleMedia.value ? crypto.randomUUID() : null; // Key for its settings
            const rowKey = crypto.randomUUID(); // Key for the row block
            const rowSettingsKey = crypto.randomUUID(); // Key for the row settings

            // Builds one grid layout item for a block
            const layoutItem = (contentKey: string, settingsKey: string) => ({
                columnSpan: GRID_COLUMNS, // Full width
                rowSpan: 1, // Single row
                areas: [], // No nested areas
                contentUdi: null, // Legacy field, unused
                settingsUdi: null, // Legacy field, unused
                contentKey, // Links to the contentData entry
                settingsKey, // Links to the settingsData entry
            });

            const areaItems: any[] = []; // Items inside the one-column row, in display order
            if (newArticleMedia.value && mediaAboveText.value) areaItems.push(layoutItem(mediaKey!, mediaSettingsKey!)); // Image above the text
            areaItems.push(layoutItem(richTextKey, richTextSettingsKey)); // The text block is always present
            if (newArticleMedia.value && !mediaAboveText.value) areaItems.push(layoutItem(mediaKey!, mediaSettingsKey!)); // Image below the text

            const contentData: GridContentEntry[] = [
                { contentTypeKey: ONE_COLUMN_CONTENT_TYPE_ID, key: rowKey, values: [] }, // Row block, no content values
                {
                    contentTypeKey: RICHTEXT_BLOCK_CONTENT_TYPE_ID, // Rich text element type
                    key: richTextKey, // Links to the layout item
                    values: [
                        {
                            editorAlias: EDITOR.RICH_TEXT, // Rich text editor
                            culture, // The richtext property varies, so it carries this grid's culture
                            segment: null, // No segments
                            alias: BLOCK_PROPS.RICH_TEXT, // Property alias on the element type
                            value: cloneValue(richTextValue), // Own copy of the markup for this culture
                        },
                    ],
                },
            ];

            const settingsData: GridSettingsEntry[] = [
                { contentTypeKey: ONE_COLUMN_SETTINGS_TYPE_ID, key: rowSettingsKey, values: defaultRowSettings() }, // Row settings
                { contentTypeKey: RICHTEXT_SETTINGS_TYPE_ID, key: richTextSettingsKey, values: defaultRichTextSettings() }, // Rich text settings
            ];

            const expose: { contentKey: string; culture: string | null; segment: string | null }[] = [
                { contentKey: rowKey, culture: null, segment: null }, // The row element type is invariant
                { contentKey: richTextKey, culture, segment: null }, // The rich text element type varies, so expose it for this culture
            ];

            if (newArticleMedia.value) {
                contentData.push({
                    contentTypeKey: MEDIA_BLOCK_CONTENT_TYPE_ID, // Media element type
                    key: mediaKey!, // Links to the layout item
                    values: [
                        {
                            editorAlias: EDITOR.MEDIA_PICKER, // Media picker
                            culture: null, // The image Property is invariant 
                            segment: null, // No segments
                            alias: BLOCK_PROPS.IMAGE, // Property alias on the element type
                            value: cloneValue(newArticleMedia.value), // Plain copy of the picked media
                        },
                    ],
                });
                settingsData.push({ contentTypeKey: MEDIA_SETTINGS_TYPE_ID, key: mediaSettingsKey!, values: defaultMediaSettings() }); // Media settings
                expose.push({ contentKey: mediaKey!, culture, segment: null }); // The media element type varies, so expose it for this culture
            }

            return {
                layout: {
                    'Umbraco.BlockGrid': [
                        {
                            $type: BLOCK_GRID_LAYOUT_TYPE, // Required discriminator
                            columnSpan: GRID_COLUMNS, // Full width row
                            rowSpan: 1, // Single row
                            areas: [{ key: ONE_COLUMN_AREA_KEY, items: areaItems }], // The blocks inside the row
                            contentUdi: null, // Legacy field, unused
                            settingsUdi: null, // Legacy field, unused
                            contentKey: rowKey, // Links to the row's contentData entry
                            settingsKey: rowSettingsKey, // Links to the row's settingsData entry
                        },
                    ],
                },
                contentData, // All block content
                settingsData, // All block settings
                expose, // Which blocks render in which culture
            };
        };

        // The grid property varies by culture, so write one grid per culture
        cultures.forEach((culture) => {
            store.updateValue('mainContent', buildGrid(culture), culture, EDITOR.BLOCK_GRID); // Culture on the property itself
        });
}

// Lets the parent build the grid right before saving
defineExpose({ syncNewArticleBlocks });
</script>

<template>
    <div class="content-blocks">
        <div v-if="isNewArticleBuilder" class="field">
            <UmbracoRichText :value="newArticleRichText"
                             alias="richtext"
                             :culture="cultureStore.selectedCulture"
                             label="Content"
                             @update:value="newArticleRichText = cloneValue($event)" />

            <label class="toggle-field mt-3">
                <input type="checkbox"
                       :checked="mediaAboveText"
                       @change="mediaAboveText = ($event.target as HTMLInputElement).checked" />
                <span class="toggle"></span>
                <span class="toggle-text">{{ mediaAboveText ? 'Image above text' : 'Image below text' }}</span>
            </label>

            <MediaPicker :model-value="newArticleMedia"
                         label="Image (optional)"
                         class="mt-3"
                         @update:model-value="newArticleMedia = cloneValue($event)" />
        </div>

        <div v-else-if="!route.params.id" class="empty-state">
            <div class="empty-state-icon">
                <i class="bi bi-layout-text-window"></i>
            </div>
        </div>

        <div v-else>
            <header class="content-header">
                <div>
                    <span class="content-header-text">
                        {{ gridEntry?.alias ? uppercaseFirstLetter(gridEntry.alias) : 'Content' }}
                    </span>
                    <h1>Content</h1>
                    <p class="content-description">
                        {{ blocks.length }} {{ blocks.length === 1 ? 'content block' : 'content blocks' }}
                    </p>
                </div>
            </header>

            <div v-if="blocks.length === 0" class="no-blocks">
                <div class="no-blocks-icon">
                    <i class="bi bi-grid"></i>
                </div>
                <div>
                    <h3>No content blocks</h3>
                    <p>This page does not contain any Block Grid content.</p>
                </div>
            </div>

            <section v-for="(block, blockIndex) in blocks"
                     :key="block.key ?? blockIndex"
                     class="content-block">
                <div class="block-header">
                    <div class="block-icon">
                        <i class="bi bi-grid-1x2"></i>
                    </div>
                    <div class="block-title">
                        <h2>{{ blockLabel(block) }}</h2>
                    </div>
                </div>

                <div class="block-fields">
                    <div v-for="(field, fieldIndex) in block.values ?? []"
                         :key="`${block.key}-${field.alias}-${fieldIndex}`"
                         v-show="isEditableField(field)"
                         class="field">
                        <UmbracoRichText v-if="isRichTextField(field)"
                                         :value="field.value"
                                         :alias="field.alias"
                                         :culture="field.culture ?? null"
                                         :label="fieldLabel(field)"
                                         @update:value="updateBlockValue(block, field, $event)" />

                        <label v-else-if="isBoolean(field.value)" class="toggle-field">
                            <input type="checkbox"
                                   :checked="field.value"
                                   @change="updateBlockValue(block, field, ($event.target as HTMLInputElement).checked)" />
                            <span class="toggle"></span>
                            <span class="toggle-text">
                                {{ field.value ? 'Enabled' : 'Disabled' }}
                            </span>
                        </label>

                        <MediaPicker v-else-if="field.editorAlias === 'Umbraco.MediaPicker3'"
                                     :model-value="field.value"
                                     :label="fieldLabel(field)"
                                     @update:model-value="updateBlockValue(block, field, cloneValue($event))" />

                        <textarea v-else-if="isString(field.value) && field.editorAlias === 'Umbraco.TextArea'"
                                  class="field-input"
                                  rows="3"
                                  :value="field.value"
                                  @input="updateBlockValue(block, field, ($event.target as HTMLTextAreaElement).value)"></textarea>

                        <UmbracoIconField v-else-if="isIconField(field)"
                                          :value="field.value"
                                          :alias="field.alias"
                                          :culture="field.culture ?? null"
                                          :label="fieldLabel(field)"
                                          @update:value="updateBlockValue(block, field, $event)" />

                        <UmbracoTextBox v-else-if="isTextBoxField(field)"
                                        :value="field.value"
                                        :alias="field.alias"
                                        :culture="field.culture ?? null"
                                        :label="fieldLabel(field)"
                                        @update:value="updateBlockValue(block, field, $event)" />

                        <input v-else-if="isNumber(field.value)"
                               type="number"
                               class="field-input"
                               :value="field.value"
                               @input="updateBlockValue(block, field, ($event.target as HTMLInputElement).valueAsNumber)" />

                        <div v-else class="unsupported-field">
                            <i class="bi bi-info-circle"></i>
                            <span>{{ fieldLabel(field) }}</span>
                            <small>This field type is not editable yet.</small>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    </div>
</template>

<style scoped>
    .content-blocks {
        width: 100%;
        max-width: var(--content-narrow-width);
        margin: 0 auto;
        padding: var(--spacing-lg) var(--spacing-md) var(--spacing-xl);
    }

    .content-header {
        margin-bottom: var(--spacing-xl);
    }

    .content-header-text {
        display: block;
        margin-bottom: var(--spacing-sm);
        color: var(--color-text-muted);
        font-size: var(--font-size-caption);
        font-weight: 700;
        letter-spacing: 0.09em;
        text-transform: none;
    }

    .content-header h1 {
        margin: 0;
        color: var(--color-text);
        font-size: var(--font-size-title);
        font-weight: 700;
        line-height: 1.2;
    }

    .content-description {
        margin: var(--spacing-sm) 0 0;
        color: var(--color-text-muted);
        font-size: var(--font-size-body);
    }

    .content-block {
        overflow: hidden;
        margin-bottom: var(--spacing-lg);
        border: 1px solid var(--color-border-soft);
        border-radius: var(--radius-md);
        background: var(--color-white);
        box-shadow: var(--shadow-sm);
    }

    .block-header {
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        padding: var(--spacing-md);
        border-bottom: 1px solid var(--color-border-soft);
        background: var(--color-bg-neutral);
    }

    .block-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 40px;
        height: 40px;
        border-radius: var(--radius-md);
        background: var(--color-white);
        color: var(--color-primary-emphasis);
        font-size: 18px;
    }

    .block-title {
        min-width: 0;
    }

        .block-title h2 {
            overflow: hidden;
            margin: 0;
            color: var(--color-text);
            font-size: var(--font-size-subtitle);
            font-weight: 700;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

    .block-fields {
        padding: 0 var(--spacing-md);
    }

    .field {
        padding: var(--spacing-lg) 0;
        border-bottom: 1px solid var(--color-border-soft);
    }

    .block-fields .field:last-child {
        border-bottom: 0;
    }

    .field-label {
        display: block;
        margin-bottom: var(--spacing-sm);
        color: var(--color-text-alt);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

    .field-input {
        display: block;
        width: 100%;
        min-height: var(--touch-target);
        padding: 10px var(--spacing-md);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
        outline: none;
        background: var(--color-white);
        color: var(--color-text);
        font-family: inherit;
        line-height: 1.5;
        resize: vertical;
        transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }

        .field-input:focus {
            border-color: var(--color-primary-emphasis);
            box-shadow: 0 0 0 3px var(--color-focus-ring);
        }

    .toggle-field {
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        min-height: var(--touch-target);
        cursor: pointer;
    }

        .toggle-field input {
            position: absolute;
            opacity: 0;
            pointer-events: none;
        }

    .toggle {
        position: relative;
        flex-shrink: 0;
        width: 48px;
        height: 28px;
        border-radius: var(--radius-pill);
        background: var(--color-border);
        transition: background var(--transition-base);
    }

        .toggle::after {
            position: absolute;
            top: 3px;
            left: 3px;
            width: 22px;
            height: 22px;
            border-radius: var(--radius-full);
            background: var(--color-white);
            box-shadow: var(--shadow-sm);
            content: '';
            transition: transform var(--transition-base);
        }

    .toggle-field input:checked + .toggle {
        background: var(--color-primary-emphasis);
    }

        .toggle-field input:checked + .toggle::after {
            transform: translateX(20px);
        }

    .toggle-field input:focus-visible + .toggle {
        outline: 2px solid var(--color-focus);
        outline-offset: 2px;
    }

    .toggle-text {
        color: var(--color-text-alt);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

    .unsupported-field {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--spacing-sm);
        padding: var(--spacing-md);
        border-radius: var(--radius-sm);
        background: var(--color-bg-neutral);
        color: var(--color-text-muted);
        font-size: var(--font-size-body);
    }

        .unsupported-field small {
            width: 100%;
            margin-left: 22px;
            font-size: var(--font-size-caption);
        }

    .empty-state {
        padding: var(--spacing-2xl) var(--spacing-lg);
        text-align: center;
    }

    .empty-state-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 56px;
        height: 56px;
        margin: 0 auto var(--spacing-lg);
        border-radius: var(--radius-lg);
        background: var(--color-white);
        color: var(--color-primary-emphasis);
        font-size: 24px;
        box-shadow: var(--shadow-sm);
    }

    .empty-state h2 {
        margin: 0;
        color: var(--color-text);
        font-size: var(--font-size-subtitle);
        font-weight: 700;
    }

    .empty-state p {
        max-width: 360px;
        margin: var(--spacing-sm) auto 0;
        color: var(--color-text-muted);
        font-size: var(--font-size-body);
        line-height: 1.5;
    }

    .no-blocks {
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        padding: var(--spacing-lg);
        border: 1px solid var(--color-border-soft);
        border-radius: var(--radius-md);
        background: var(--color-white);
    }

    .no-blocks-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 44px;
        height: 44px;
        border-radius: var(--radius-md);
        background: var(--color-bg-neutral);
        color: var(--color-primary-emphasis);
        font-size: 20px;
    }

    .no-blocks h3 {
        margin: 0;
        color: var(--color-text);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

    .no-blocks p {
        margin: var(--spacing-xs) 0 0;
        color: var(--color-text-muted);
        font-size: var(--font-size-caption);
    }

    @media (min-width: 768px) {
        .content-blocks {
            padding: var(--spacing-xl) var(--spacing-lg) 120px;
        }

        .block-fields {
            padding: 0 var(--spacing-lg);
        }
    }
</style>