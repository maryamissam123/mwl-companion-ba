
const BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

// Shared fetch helper throws a descriptive error if the request fails
async function apiFetch(path: string, errorMessage: string) {
    const response = await fetch(`${BASE_URL}${path}`)

    if (!response.ok) {
        throw new Error(`${errorMessage} (${response.status})`)
    }

    return response.json()
}

async function apiPut(path: string, body: unknown, errorMessage: string) {
    const response = await fetch(`${BASE_URL}${path}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    })

    if (!response.ok) {
        const detail = await response.text().catch(() => '')

        throw new Error(
            `${errorMessage} (${response.status})${detail ? `: ${detail}` : ''}`
        )
    }
}

async function apiPost(path: string, body: unknown, errorMessage: string) {
    const response = await fetch(`${BASE_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    })

    if (!response.ok) {
        const detail = await response.text().catch(() => '')

        throw new Error(
            `${errorMessage} (${response.status})${detail ? `: ${detail}` : ''}`
        )
    }

    return response.json()
}

async function apiDelete(path: string, errorMessage: string) {
    const response = await fetch(`${BASE_URL}${path}`, {
        method: 'DELETE'
    })

    if (!response.ok) {
        throw new Error(`${errorMessage} (${response.status})`)
    }
}

// Instances
export function getInstances() {
    return apiFetch(
        '/api/instances',
        'Failed to fetch instances'
    )
}

// Fetches the configured languages for the current Umbraco instance
export function getLanguages(instance: string) {
    return apiFetch(`/api/languages?instance=${encodeURIComponent(instance)}`, 'Failed to fetch languages')
}

// Content
export function getContentTreeRoot(instance: string) {
    return apiFetch(
        `/api/content/tree/root?instance=${encodeURIComponent(instance)}`,
        'Failed to fetch content tree root'
    )
}

export function getContentTreeChildren(
    parentId: string,
    instance: string
) {
    return apiFetch(
        `/api/content/tree/children/${parentId}?instance=${encodeURIComponent(instance)}`,
        `Failed to fetch content children for ${parentId}`
    )
}
export function getContentArticles(
    parentId: string,
    instance: string,
    sort: string,
    skip: number,
    take: number,
    search = ''
) {
    // Only send the search param when there is a term
    const searchPart = search
        ? `&search=${encodeURIComponent(search)}`
        : ''

    return apiFetch(
        `/api/content/articles/${parentId}?instance=${encodeURIComponent(instance)}&sort=${sort}&skip=${skip}&take=${take}${searchPart}`,
        `Failed to fetch articles for ${parentId}`
    )
}

export function getDocument(
    id: string,
    instance: string
) {
    return apiFetch(
        `/api/content/document/${id}?instance=${encodeURIComponent(instance)}`,
        `Failed to fetch document ${id}`
    )
}

export function getDocumentAncestors(
    id: string,
    instance: string
) {
    return apiFetch(
        `/api/content/document/${id}/ancestors?instance=${encodeURIComponent(instance)}`,
        `Failed to fetch ancestors for ${id}`
    )
}

// public URLs, document type and template of a document for the Info tab
export function getDocumentInfo(
    id: string,
    instance: string,
    documentTypeId?: string,
    templateId?: string
) {
    const params = new URLSearchParams({ instance })
    if (documentTypeId) params.set('documentTypeId', documentTypeId)
    if (templateId) params.set('templateId', templateId)

    return apiFetch(
        `/api/content/document/${id}/info?${params.toString()}`,
        `Failed to fetch info for ${id}`
    )
}

export function updateDocument(
    id: string,
    payload: unknown,
    instance: string
) {
    return apiPut(
        `/api/content/document/${id}?instance=${encodeURIComponent(instance)}`,
        payload,
        `Failed to update document ${id}`
    )
}

export function createDocument(
    payload: unknown,
    instance: string
) {
    return apiPost(
        `/api/content/document?instance=${encodeURIComponent(instance)}`,
        payload,
        'Failed to create document'
    )
}

export function renameDocument(
    id: string,
    name: string,
    instance: string
) {
    return apiPut(
        `/api/content/document/${id}/name?instance=${encodeURIComponent(instance)}`,
        { name },
        `Failed to rename page ${id}`
    )
}

// Publishes a document
export function publishDocument(
    id: string,
    payload: unknown,
    instance: string
) {
    return apiPut(
        `/api/content/document/${id}/publish?instance=${encodeURIComponent(instance)}`,
        payload,
        `Failed to publish document ${id}`
    )
}

// Unpublishes a document
export function unpublishDocument(
    id: string,
    payload: unknown,
    instance: string
) {
    return apiPut(
        `/api/content/document/${id}/unpublish?instance=${encodeURIComponent(instance)}`,
        payload,
        `Failed to unpublish document ${id}`
    )
}

export function deleteDocument(
    id: string,
    instance: string
) {
    return apiDelete(
        `/api/content/document/${id}?instance=${encodeURIComponent(instance)}`,
        `Failed to delete page ${id}`
    )
}

export function getDocumentRecycleBin(instance: string) {
    return apiFetch(
        `/api/content/recycle-bin?instance=${encodeURIComponent(instance)}`,
        'Failed to fetch deleted pages'
    )
}

export function getDocumentRecycleBinChildren(
    parentId: string,
    instance: string
) {
    return apiFetch(
        `/api/content/recycle-bin/children/${parentId}?instance=${encodeURIComponent(instance)}`,
        `Failed to fetch deleted page children for ${parentId}`
    )
}

export function restoreDocument(
    id: string,
    instance: string
) {
    return apiPut(
        `/api/content/recycle-bin/${id}/restore?instance=${encodeURIComponent(instance)}`,
        {},
        `Failed to restore page ${id}`
    )
}

// Media
// optional skip/take
export function getMediaTreeRoot(
    instance: string,
    skip = 0,
    take = 100
) {
    return apiFetch(
        `/api/media/tree/root?instance=${encodeURIComponent(instance)}&skip=${skip}&take=${take}`,
        'Failed to fetch media tree root'
    )
}
export function getMediaTreeChildren(
    parentId: string,
    instance: string,
    skip = 0,
    take = 100
) {
    return apiFetch(
        `/api/media/tree/children/${parentId}?instance=${encodeURIComponent(instance)}&skip=${skip}&take=${take}`,
        `Failed to fetch media children for ${parentId}`
    )
}

export function getMedia(
    id: string,
    instance: string
) {
    return apiFetch(
        `/api/media/${id}?instance=${encodeURIComponent(instance)}`,
        `Failed to fetch media ${id}`
    )
}
export function getMediaFileUrl(
    id: string,
    instance: string
) {
    return `${BASE_URL}/api/media/${id}/file?instance=${encodeURIComponent(instance)}`
}

export function getMediaAncestors(
    id: string,
    instance: string
) {
    return apiFetch(
        `/api/media/${id}/ancestors?instance=${encodeURIComponent(instance)}`,
        `Failed to fetch media ancestors for ${id}`
    )
}

export function renameMedia(
    id: string,
    name: string,
    instance: string
) {
    return apiPut(
        `/api/media/${id}?instance=${encodeURIComponent(instance)}`,
        { name },
        `Failed to rename media ${id}`
    )
}

export function deleteMedia(
    id: string,
    instance: string
) {
    return apiDelete(
        `/api/media/${id}?instance=${encodeURIComponent(instance)}`,
        `Failed to delete media ${id}`
    )
}

export function getMediaRecycleBin(instance: string) {
    return apiFetch(
        `/api/media/recycle-bin?instance=${encodeURIComponent(instance)}`,
        'Failed to fetch deleted media'
    )
}

export function getMediaRecycleBinChildren(
    parentId: string,
    instance: string
) {
    return apiFetch(
        `/api/media/recycle-bin/children/${parentId}?instance=${encodeURIComponent(instance)}`,
        `Failed to fetch deleted media children for ${parentId}`
    )
}

export function restoreMedia(
    id: string,
    instance: string
) {
    return apiPut(
        `/api/media/recycle-bin/${id}/restore?instance=${encodeURIComponent(instance)}`,
        {},
        `Failed to restore media ${id}`
    )
}

export async function uploadMedia(
    file: File,
    instance: string,
    fileName = file.name
): Promise<{ id?: string }> {
    const form = new FormData()

    form.append(
        'file',
        file,
        fileName
    )

    const response = await fetch(
        `${BASE_URL}/api/media/upload?instance=${encodeURIComponent(instance)}`,
        {
            method: 'POST',
            body: form,
        }
    )

    if (!response.ok) {
        throw new Error(
            `Failed to upload media (${response.status})`
        )
    }

    return response.json()
}