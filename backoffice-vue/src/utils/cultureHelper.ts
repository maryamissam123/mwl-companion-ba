// Decides whether a value entry field, block property, variant, etc. with the given culture should be shown for the currently selected
// culture. null/undefined means the field is culture-invariant (Umbraco's "global" concept) and always shows, regardless of which language is active.
export function matchesCulture(fieldCulture: string | null | undefined, selectedCulture: string): boolean {
    return fieldCulture == null || fieldCulture === selectedCulture;
}

// Finds the variant for a culture. Invariant documents have a single variant with culture null, so that's the fallback. 
// Returns undefined when the document has no variant for this language yet, "not translated".
export function getVariantForCulture(variants: any[] | undefined, culture: string) {
    if (!variants?.length) return undefined
    return variants.find(v => v.culture === culture) ?? variants.find(v => v.culture == null)
}

// Deep-copies a value, swapping one culture for another everywhere inside it.
// Block grids carry `culture` on their blocks and expose entries too, so a shallow copy isn't enough. The reviver visits every nested key.
export function recultureValue<T>(value: T, from: string, to: string): T {
    return JSON.parse(JSON.stringify(value), (key, val) =>
        key === 'culture' && val === from ? to : val
    )
}