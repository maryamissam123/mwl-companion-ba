<script setup lang="ts">
            import { computed, ref, watch } from 'vue'
            import { useEditor, EditorContent } from '@tiptap/vue-3'
            import StarterKit from '@tiptap/starter-kit'
            import TextAlign from '@tiptap/extension-text-align'
            import { TextStyleKit } from '@tiptap/extension-text-style'

            // Shape Umbraco uses for rich text values: html in `markup`, block data in `blocks`
            type RichTextValue = {
                markup: string
                blocks: Record<string, unknown>
            }

            const props = defineProps<{
                value: RichTextValue | null
                alias: string
                culture: string | null
                label: string | null
            }>()

            const emit = defineEmits<{
                'update:value': [value: RichTextValue, culture: string | null]
            }>()

            // Used when the field has no value yet, so Umbraco still gets a valid blocks object
            const emptyBlocks = { layout: {}, contentData: [], settingsData: [], expose: [] }

            // Preset choices for the dropdowns
            const fontSizes = ['8pt', '10pt', '12pt', '14pt', '16pt', '18pt', '24pt', '26pt', '48pt']
            const lineHeights = ['1', '1.5', '2']
            const textAlignments = [
                { value: 'left', label: 'Align left', icon: 'bi-text-left' },
                { value: 'center', label: 'Align center', icon: 'bi-text-center' },
                { value: 'right', label: 'Align right', icon: 'bi-text-right' },
                { value: 'justify', label: 'Justify', icon: 'bi-justify' },
            ] as const
            type ToolbarMenu = 'format' | 'alignment' | 'list' | 'more' | null
            const activeToolbarMenu = ref<ToolbarMenu>(null)

            function toggleToolbarMenu(menu: Exclude<ToolbarMenu, null>) {
                activeToolbarMenu.value = activeToolbarMenu.value === menu ? null : menu
            }

            function closeToolbarMenu() {
                activeToolbarMenu.value = null
            }

            // Builds the editor and loads the existing markup into it
            const editor = useEditor({
                content: props.value?.markup ?? '',
                extensions: [
                    StarterKit.configure({
                        // Don't navigate away when a link is tapped inside the editor
                        link: { openOnClick: false },
                    }),
                    // Writes alignment as style="text-align: ..."
                    TextAlign.configure({ types: ['heading', 'paragraph'], alignments: ['left', 'center', 'right', 'justify'] }),
                    // Handles span styles: color, font-size, line-height and font-family (font-family is kept so existing content isn't stripped on load)
                    TextStyleKit,
                ],
                editorProps: {
                    attributes: {
                        'aria-label': props.alias + '-' + (props.culture || 'languageless'),
                        class: 'rte-content',
                    },
                },
                onUpdate({ editor }) {
                    emit(
                        'update:value',
                        {
                            // TipTap returns <p></p> for an empty editor; Umbraco expects an empty string
                            markup: editor.isEmpty ? '' : editor.getHTML(),
                            // Pass existing blocks through untouched so saving doesn't wipe them
                            blocks: props.value?.blocks ?? emptyBlocks,
                        },
                        props.culture
                    )
                },
            })

            // Keeps the editor in sync when the page changes from outside (e.g. navigating to another page)
            watch(
                () => props.value?.markup,
                (markup) => {
                    // Skip when it already matches, which is the case after our own edits
                    if (!editor.value || (markup ?? '') === (editor.value.isEmpty ? '' : editor.value.getHTML())) return
                    // Replace the content without triggering onUpdate (and a needless save)
                    editor.value.commands.setContent(markup ?? '', { emitUpdate: false })
                }
            )

            const currentFontSize = computed(() => editor.value?.getAttributes('textStyle').fontSize ?? '')
            const currentLineHeight = computed(() => editor.value?.getAttributes('textStyle').lineHeight ?? '')
            const currentAlignmentIcon = computed(() =>
                textAlignments.find(alignment => editor.value?.isActive({ textAlign: alignment.value }))?.icon ?? 'bi-text-left'
            )
            const currentListIcon = computed(() =>
                editor.value?.isActive('orderedList') ? 'bi-list-ol' : 'bi-list-ul'
            )

            // Includes the current size even if it isn't a preset, so the dropdown never shows blank by mistake
            const fontSizeOptions = computed(() =>
                currentFontSize.value && !fontSizes.includes(currentFontSize.value)
                    ? [...fontSizes, currentFontSize.value]
                    : fontSizes
)

            const lineHeightOptions = computed(() =>
                currentLineHeight.value && !lineHeights.includes(currentLineHeight.value)
                    ? [...lineHeights, currentLineHeight.value]
                    : lineHeights
            )

            // Applies a font size from the dropdown; empty value removes it
            function setFontSize(event: Event) {
                const size = (event.target as HTMLSelectElement).value
                const chain = editor.value?.chain().focus()
                if (!chain) return
                if (size) chain.setFontSize(size).run()
                else chain.unsetFontSize().run()
            }

            // Applies a line height from the dropdown; empty value removes it
            function setLineHeight(event: Event) {
                const height = (event.target as HTMLSelectElement).value
                const chain = editor.value?.chain().focus()
                if (!chain) return
                if (height) chain.setLineHeight(height).run()
                else chain.unsetLineHeight().run()
            }

            // <input type="color"> only accepts #rrggbb, but Umbraco stores rgb(r, g, b), so convert for display
            const currentColor = computed(() => {
                const color: string | undefined = editor.value?.getAttributes('textStyle').color
                if (!color) return '#000000'
                // Already hex: use as is (assumes #rrggbb, which is what the picker produces)
                if (color.startsWith('#')) return color.length === 7 ? color : '#000000'
                // rgb(r, g, b): pull out the three numbers and turn each into two hex digits
                const parts = color.match(/\d+/g)
                if (!parts || parts.length < 3) return '#000000'
                return '#' + parts.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')
            })

            // Applies the picked text color
            function setColor(event: Event) {
                editor.value?.chain().focus().setColor((event.target as HTMLInputElement).value).run()
            }

            // State for the small inline link form
            const showLinkForm = ref(false)
            const linkUrl = ref('')

            // Opens the link form, pre-filled if the cursor is already inside a link
            function openLinkForm() {
                linkUrl.value = editor.value?.getAttributes('link').href ?? ''
                showLinkForm.value = true
            }

            // Saves the link or removes it when the field is empty
            function applyLink() {
                const chain = editor.value?.chain().focus().extendMarkRange('link')
                if (!chain) return
                let url = linkUrl.value.trim()
                if (!url) {
                    // Empty field: remove the link
                    chain.unsetLink().run()
                } else {
                    // Add https:// when there's no scheme (http, https, mailto, tel, relative paths and #anchors are left alone)
                    if (!/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(url)) url = 'https://' + url
                    chain.setLink({ href: url }).run()
                }
                showLinkForm.value = false
            }
</script>

<template>
    <div class="d-flex flex-column align-items-center">
        <!-- Not a <label for>, since a contenteditable can't be labelled that way -->
        <span class="h5 fw-bold">{{ label }}</span>

        <div v-if="editor" class="rte w-100 border rounded-2 bg-white">
            <button v-if="activeToolbarMenu"
                    type="button"
                    class="rte-dropdown-backdrop"
                    aria-label="Close text formatting menu"
                    @click="closeToolbarMenu"></button>
            <div class="rte-toolbar" @keydown.esc="closeToolbarMenu">
                <div class="rte-tool">
                    <button type="button" class="btn btn-sm rte-btn rte-dropdown-trigger fw-bold"
                            title="Text formatting"
                            :class="{ active: editor.isActive('bold') || editor.isActive('italic') || editor.isActive('underline') }"
                            :aria-expanded="activeToolbarMenu === 'format'"
                            @mousedown.prevent @click="toggleToolbarMenu('format')">
                        B <i class="bi bi-chevron-down" aria-hidden="true"></i>
                    </button>
                    <div v-if="activeToolbarMenu === 'format'" class="rte-dropdown">
                        <button type="button" class="rte-dropdown__option fw-bold"
                                :class="{ active: editor.isActive('bold') }"
                                :aria-pressed="editor.isActive('bold')"
                                @mousedown.prevent @click="editor.chain().focus().toggleBold().run(); closeToolbarMenu()">
                            <span>B</span><span>Bold</span>
                        </button>
                        <button type="button" class="rte-dropdown__option fst-italic"
                                :class="{ active: editor.isActive('italic') }"
                                :aria-pressed="editor.isActive('italic')"
                                @mousedown.prevent @click="editor.chain().focus().toggleItalic().run(); closeToolbarMenu()">
                            <span>I</span><span>Italic</span>
                        </button>
                        <button type="button" class="rte-dropdown__option text-decoration-underline"
                                :class="{ active: editor.isActive('underline') }"
                                :aria-pressed="editor.isActive('underline')"
                                @mousedown.prevent @click="editor.chain().focus().toggleUnderline().run(); closeToolbarMenu()">
                            <span>U</span><span>Underline</span>
                        </button>
                    </div>
                </div>

                <div class="rte-tool">
                    <button type="button" class="btn btn-sm rte-btn rte-dropdown-trigger"
                            title="Text alignment"
                            :class="{ active: editor.isActive({ textAlign: 'left' }) || editor.isActive({ textAlign: 'center' }) || editor.isActive({ textAlign: 'right' }) || editor.isActive({ textAlign: 'justify' }) }"
                            :aria-expanded="activeToolbarMenu === 'alignment'"
                            @mousedown.prevent @click="toggleToolbarMenu('alignment')">
                        <i :class="['bi', currentAlignmentIcon]" aria-hidden="true"></i>
                        <i class="bi bi-chevron-down" aria-hidden="true"></i>
                    </button>
                    <div v-if="activeToolbarMenu === 'alignment'" class="rte-dropdown">
                        <button v-for="alignment in textAlignments" :key="alignment.value"
                                type="button" class="rte-dropdown__option"
                                :class="{ active: editor.isActive({ textAlign: alignment.value }) }"
                                :aria-label="alignment.label"
                                @mousedown.prevent
                                @click="editor.chain().focus().setTextAlign(alignment.value).run(); closeToolbarMenu()">
                            <i :class="['bi', alignment.icon]" aria-hidden="true"></i>
                            <span>{{ alignment.label }}</span>
                        </button>
                    </div>
                </div>

                <div class="rte-tool">
                    <button type="button" class="btn btn-sm rte-btn rte-dropdown-trigger"
                            title="Lists"
                            :class="{ active: editor.isActive('bulletList') || editor.isActive('orderedList') }"
                            :aria-expanded="activeToolbarMenu === 'list'"
                            @mousedown.prevent @click="toggleToolbarMenu('list')">
                        <i :class="['bi', currentListIcon]" aria-hidden="true"></i>
                        <i class="bi bi-chevron-down" aria-hidden="true"></i>
                    </button>
                    <div v-if="activeToolbarMenu === 'list'" class="rte-dropdown">
                        <button type="button" class="rte-dropdown__option"
                                :class="{ active: editor.isActive('bulletList') }"
                                :aria-pressed="editor.isActive('bulletList')"
                                @mousedown.prevent @click="editor.chain().focus().toggleBulletList().run(); closeToolbarMenu()">
                            <i class="bi bi-list-ul" aria-hidden="true"></i><span>Bulleted list</span>
                        </button>
                        <button type="button" class="rte-dropdown__option"
                                :class="{ active: editor.isActive('orderedList') }"
                                :aria-pressed="editor.isActive('orderedList')"
                                @mousedown.prevent @click="editor.chain().focus().toggleOrderedList().run(); closeToolbarMenu()">
                            <i class="bi bi-list-ol" aria-hidden="true"></i><span>Numbered list</span>
                        </button>
                    </div>
                </div>

                <button type="button" class="btn btn-sm rte-btn" title="Link"
                        :class="{ active: editor.isActive('link') || showLinkForm }"
                        @mousedown.prevent @click="openLinkForm">
                    <i class="bi bi-link-45deg" aria-hidden="true"></i>
                </button>

                <div class="rte-tool">
                    <button type="button" class="btn btn-sm rte-btn rte-dropdown-trigger"
                            title="More text options" :aria-expanded="activeToolbarMenu === 'more'"
                            @mousedown.prevent @click="toggleToolbarMenu('more')">
                        <i class="bi bi-three-dots" aria-hidden="true"></i>
                        <i class="bi bi-chevron-down" aria-hidden="true"></i>
                    </button>
                    <div v-if="activeToolbarMenu === 'more'" class="rte-dropdown rte-dropdown--more">
                        <label class="rte-dropdown__field">
                            <span>Font size</span>
                            <select class="form-select form-select-sm rte-select" aria-label="Font size"
                                    :value="currentFontSize" @change="setFontSize">
                                <option value="">Default</option>
                                <option v-for="size in fontSizeOptions" :key="size" :value="size">{{ size }}</option>
                            </select>
                        </label>
                        <label class="rte-dropdown__field">
                            <span>Line spacing</span>
                            <select class="form-select form-select-sm rte-select" aria-label="Line height"
                                    :value="currentLineHeight" @change="setLineHeight">
                                <option value="">Default</option>
                                <option v-for="height in lineHeightOptions" :key="height" :value="height">{{ height }}</option>
                            </select>
                        </label>
                        <label class="rte-dropdown__field">
                            <span>Text color</span>
                            <input type="color" :value="currentColor" aria-label="Text color" @change="setColor">
                        </label>
                    </div>
                </div>
            </div>

            <!-- Link form, only visible while adding or editing a link -->
            <div v-if="showLinkForm" class="d-flex gap-2 p-2 border-bottom">
                <input v-model="linkUrl" type="url" class="form-control form-control-sm rte-link-input"
                       placeholder="https://example.com" aria-label="Link address"
                       @keydown.enter.prevent="applyLink">
                <button type="button" class="btn btn-sm btn-primary" @click="applyLink">Save</button>
                <button type="button" class="btn btn-sm btn-outline-secondary" @click="showLinkForm = false">Cancel</button>
            </div>

            <!-- The actual editable area -->
            <editor-content :editor="editor" />
        </div>
    </div>
</template>

<style scoped>
    .flex-column.align-items-center {
        align-items: stretch !important;
    }

    .h5 {
        margin: 0 0 var(--spacing-sm);
        color: var(--color-text-alt);
        font-size: var(--font-size-body);
        font-weight: 700;
    }

    .rte {
        --bs-border-color: var(--color-border);
        position: relative;
        border-radius: var(--radius-sm) !important;
        transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }

        .rte:focus-within {
            --bs-border-color: var(--color-primary-emphasis);
            box-shadow: 0 0 0 3px var(--color-focus-ring);
        }

    .rte-dropdown-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1000;
        padding: 0;
        border: 0;
        background: transparent;
        cursor: default;
    }

    .rte-toolbar {
        position: relative;
        z-index: 1001;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--spacing-xs);
        padding: var(--spacing-sm);
        border-bottom: 1px solid var(--color-border);
        background: var(--color-bg-neutral);
    }

    .rte-tool {
        position: relative;
    }

    .rte-btn {
        --bs-btn-bg: var(--color-white);
        --bs-btn-border-color: var(--color-border-soft);
        --bs-btn-hover-bg: var(--color-bg-neutral);
        --bs-btn-hover-border-color: var(--color-border);
        --bs-btn-active-bg: var(--color-accent-soft);
        --bs-btn-active-border-color: var(--color-primary-emphasis);
        flex: 0 0 auto;
        min-width: 40px;
        height: 40px;
    }

        .rte-btn.active {
            border-color: var(--color-primary-emphasis);
            background: var(--color-accent-soft);
            color: var(--color-on-accent-soft);
        }

    .rte-dropdown-trigger {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--spacing-sm);
    }

        .rte-dropdown-trigger .bi-chevron-down {
            font-size: 10px;
        }

    .rte-dropdown {
        position: absolute;
        top: calc(100% + var(--spacing-xs));
        left: 0;
        z-index: 1002;
        min-width: 180px;
        padding: var(--spacing-xs);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-white);
        box-shadow: var(--shadow-md);
    }

    .rte-dropdown__option {
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        width: 100%;
        min-height: var(--touch-target);
        padding: 0 var(--spacing-md);
        border: 0;
        border-radius: var(--radius-sm);
        background: transparent;
        color: var(--color-text);
        font: inherit;
        text-align: left;
    }

        .rte-dropdown__option > :first-child {
            display: inline-flex;
            justify-content: center;
            width: 24px;
            font-size: var(--font-size-body);
        }

        .rte-dropdown__option:hover,
        .rte-dropdown__option.active {
            background: var(--color-accent-soft);
            color: var(--color-on-accent-soft);
        }

    .rte-dropdown--more {
        right: 0;
        left: auto;
        width: min(260px, calc(100vw - 2 * var(--spacing-lg)));
    }

    .rte-dropdown__field {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--spacing-md);
        min-height: var(--touch-target);
        color: var(--color-text);
        font-size: var(--font-size-small);
    }

        .rte-dropdown__field + .rte-dropdown__field {
            border-top: 1px solid var(--color-border-soft);
        }

        .rte-dropdown__field .rte-select {
            width: 105px;
            min-height: 36px;
            padding-block: 0;
            background-color: var(--color-white);
            color: var(--color-text);
        }

        .rte-dropdown__field input[type='color'] {
            width: 40px;
            height: 36px;
            padding: 2px;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            background: var(--color-white);
        }

    .rte-select {
        flex: 0 0 auto;
    }

    :deep(.rte-content) {
        font-size: 16px;
        min-height: 200px;
        padding: var(--spacing-md);
        outline: none;
        padding: 0.75rem;
    }

    :deep(.rte-content p) {
        margin-bottom: var(--spacing-sm);
    }

    :deep(.rte-content ul),
    :deep(.rte-content ol) {
        padding-left: var(--spacing-xl);
    }

    :deep(.rte-content a) {
        color: var(--color-primary-emphasis);
        text-decoration: underline;
    }
</style>