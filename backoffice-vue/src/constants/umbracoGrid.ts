export const ONE_COLUMN_CONTENT_TYPE_ID = 'a800773d-795e-498a-8dd0-605f7826a98e';
export const ONE_COLUMN_AREA_KEY = 'c73744c3-7bca-4488-8dca-0d9d99c81938';
export const ONE_COLUMN_SETTINGS_TYPE_ID = '07daf962-cc3e-4762-8b3b-09516eeb16cd';

export const RICHTEXT_BLOCK_CONTENT_TYPE_ID = 'ad1b96e4-4a70-4c9a-adde-c889edd2f242';
export const RICHTEXT_SETTINGS_TYPE_ID = 'bbfdd29d-ef93-4962-8b09-0f3b99c667ee';

export const MEDIA_BLOCK_CONTENT_TYPE_ID = 'ecb5c394-f00e-40bd-b7cb-e361dca86570';
export const MEDIA_SETTINGS_TYPE_ID = '3edf8286-1bcf-44d0-a438-b2e27c4ec12c';

export function defaultRowSettings() {
    return [
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'fullWidth', value: false },
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'noVerticalColumnCollapse', value: false },
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'hideBlockOnMobile', value: false },
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'animateElement', value: false },
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'animationPlayOnce', value: false },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'animationDuration', value: 0 },
        { editorAlias: 'Umbraco.Slider', culture: null, segment: null, alias: 'bgOpacity', value: { from: 0, to: 0 } },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'gridRowGap', value: 0 },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'gridColumnGap', value: 0 },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'gridRowGapMobile', value: 0 },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'gridColumnGapMobile', value: 0 },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'maxContentWidth', value: 0 },
    ];
}

export function defaultRichTextSettings() {
    return [
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'showMore', value: false },
        { editorAlias: 'Umbraco.Slider', culture: null, segment: null, alias: 'bgOpacity', value: { from: 0, to: 0 } },
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'hideBlockOnMobile', value: false },
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'animateElement', value: false },
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'animationPlayOnce', value: false },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'animationDuration', value: 0 },
    ];
}

export function defaultMediaSettings() {
    return [
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'imageWidth', value: 0 },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'imageHeight', value: 0 },
        { editorAlias: 'Umbraco.Slider', culture: null, segment: null, alias: 'overlayOpacity', value: { from: 0, to: 0 } },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'imageWidthMobile', value: 0 },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'imageHeightMobile', value: 0 },
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'hideBlockOnMobile', value: false },
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'animateElement', value: false },
        { editorAlias: 'Umbraco.TrueFalse', culture: null, segment: null, alias: 'animationPlayOnce', value: false },
        { editorAlias: 'Umbraco.Integer', culture: null, segment: null, alias: 'animationDuration', value: 0 },
    ];
}

// Structure of the block grid value
export const GRID_COLUMNS = 12; 
export const BLOCK_GRID_LAYOUT_TYPE = 'BlockGridLayoutItem'; 
export const GRID_ALIAS_EXCLUDES = ['footer', 'header']; // Grids whose alias contains these are skipped

// Property aliases inside the blocks
export const BLOCK_PROPS = {
    RICH_TEXT: 'richtext', 
    IMAGE: 'image', 
} as const; 