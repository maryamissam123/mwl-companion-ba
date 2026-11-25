// Document type and template of a news page 
export const NEWSPAGE_DOCTYPE_ID = '56758070-807f-4f2b-ae36-0eec8aaa126b'; // Document type id
export const NEWSPAGE_TEMPLATE_ID = 'c651401b-47e6-458a-a948-843485167b01'; // Template id

// Name of the news page route in the router
export const NEWSPAGE_ROUTE_NAME = 'NewsPage'; // Used by RouterLink and router.push

// Property aliases on the news page document type
export const NEWS_PROPS = {
    HEADING: 'heading', // Article name
    PREVIEW_TEXT: 'previewText', // Short preview 
    PUBLISHING_DATE: 'publishingDate', // Invariant
    ARTICLE_IMAGE: 'articleImage', // Invariant
    AUTHOR: 'author', // Invariant
    MAIN_CONTENT: 'mainContent', // Block grid 
} as const; 

// Container list settings
export const ARTICLES_PAGE_SIZE = 20; // Articles shown per page
export const DEFAULT_SORT = 'index'; // Sort used when the URL has none
export const SEARCH_DEBOUNCE_MS = 300; // Wait after the last keystroke before searching

// Sort choices shown in the dropdown
export const SORT_OPTIONS = [
    { value: 'index', label: 'Index' }, // Tree order
    { value: 'updated', label: 'Last edited' }, // Newest edit first
    { value: 'name', label: 'Name' }, // Alphabetical
] as const; // Read-only list