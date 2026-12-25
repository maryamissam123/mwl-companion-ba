import { useCultureStore } from '@/stores/culture' // the date follows the language the editor has selected

// used when the selected language isn't a valid locale. 
const FALLBACK_LOCALE = 'en-GB'

// English keeps day first dates, like before. Other languages (da, da-DK ...) use their own format.
function pickLocale(culture: string | null | undefined): string {
    if (!culture || culture.toLowerCase().startsWith('en')) return FALLBACK_LOCALE
    return culture
}

export function formatDate(isoString: string | null | undefined): string {
    if (!isoString) return ''

    const date = new Date(isoString)
    if (isNaN(date.getTime())) return ''

    const options: Intl.DateTimeFormatOptions = {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    }

    const locale = pickLocale(useCultureStore().selectedCulture)

    let formatted: string
    try {
        formatted = new Intl.DateTimeFormat(locale, options).format(date)
    } catch {
        formatted = new Intl.DateTimeFormat(FALLBACK_LOCALE, options).format(date)
    }

    return formatted.replace(/(\d{2}):(\d{2}):(\d{2})/, '$1.$2.$3')
}