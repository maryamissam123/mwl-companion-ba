export function formatDate(isoString: string | null | undefined): string {
    if (!isoString) return ''

    const date = new Date(isoString)
    if (isNaN(date.getTime())) return '' 

    const formatted = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    }).format(date)

    return formatted.replace(/(\d{2}):(\d{2}):(\d{2})/, '$1.$2.$3')
}