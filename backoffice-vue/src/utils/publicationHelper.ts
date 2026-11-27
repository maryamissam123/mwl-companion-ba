// maps an Umbraco variant's publish state to a display color. Shared by PageTreeItem, tree squares and NewsContainer, article list squares, 
// so the color mapping only exists in one place.
export function getPublicationColor(state: string | null | undefined): string {
    switch (state) {
        case 'Published': return 'var(--color-success)'
        case 'PublishedPendingChanges': return 'var(--color-warning)'
        case 'Draft': return 'var(--color-border)'
        default: return 'var(--color-danger)'
    }
}