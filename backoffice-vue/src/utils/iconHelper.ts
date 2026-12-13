// iconHelper.ts translates Umbraco's icon string into a Bootstrap icon class + a colour.
const iconMap: Record<string, string> = {
    'fallback': 'question-diamond',
    'home': 'house-add',
    'page-add': 'file-earmark-plus',
    'newspaper': 'newspaper',
    'box-alt': 'archive',
    'document-settings': 'file-earmark-text',
    'folder': 'folder',
    'picture': 'image',
}

export function resolveIcon(itemIcon: string | null) {
    if (!itemIcon) return { icon: 'bi-question-circle', color: '' }

    const [iconPart, colorPart] = itemIcon.split(' ')
    const iconName = iconPart.replace('icon-', '')
    const color = colorPart ? `var(--icon-${colorPart.replace('color-', '')}, currentColor)` : ''

    return {
        icon: 'bi-' + (iconMap[iconName] ? iconMap[iconName] : iconMap['fallback']),
        color,
    }
}