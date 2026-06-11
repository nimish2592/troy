/** Raw Indian Kanoon API shapes (partial — fields vary by endpoint). */

export interface RawSearchDoc {
    tid?: number | string;
    title?: string;
    headline?: string;
    docsource?: string;
    docsize?: number | string;
    publishdate?: string;
    publishDate?: string;
    citeList?: RawCitation[];
    [key: string]: unknown;
}

export interface RawCategoryFacet {
    formInput?: string;
    value?: string;
}

export interface RawSearchResponse {
    found?: number | string;
    docs?: RawSearchDoc[];
    categories?: Array<[string, RawCategoryFacet[]]>;
    encodedformInput?: string;
    formInput?: string;
    [key: string]: unknown;
}

export interface RawCitation {
    tid?: number | string;
    title?: string;
    citation?: string;
    [key: string]: unknown;
}

export interface RawDocumentResponse {
    tid?: number | string;
    title?: string;
    doc?: string;
    headline?: string;
    docsource?: string;
    citeList?: RawCitation[];
    citedbyList?: RawCitation[];
    [key: string]: unknown;
}

export interface RawDocumentMetadata {
    tid?: number | string;
    title?: string;
    docsource?: string;
    publishdate?: string;
    publishDate?: string;
    author?: string;
    bench?: string;
    docsize?: number | string;
    [key: string]: unknown;
}

export interface RawDocumentFragmentResponse {
    tid?: number | string;
    title?: string;
    headline?: string;
    formInput?: string;
    doc?: string;
    fragments?: Array<{ text?: string; headline?: string }>;
    [key: string]: unknown;
}

/** Normalized shapes returned to the Troy frontend. */

export interface SearchOptions {
    formInput: string;
    pagenum?: number;
    maxpages?: number;
    maxcites?: number;
    doctypes?: string;
    fromdate?: string;
    todate?: string;
    title?: string;
    cite?: string;
    author?: string;
    bench?: string;
}

export interface Citation {
    id: number | null;
    title: string | null;
    citation: string | null;
}

export interface Court {
    name: string;
    code: string | null;
}

export interface Category {
    label: string;
    facets: Array<{ query: string; label: string }>;
}

export interface SearchResult {
    id: number;
    title: string;
    headline: string | null;
    court: string | null;
    publishDate: string | null;
    citations: Citation[];
    docSize: number | null;
}

export interface SearchResponse {
    found: number;
    results: SearchResult[];
    categories: Category[];
    query: string;
    page: number;
}

export interface DocumentResponse {
    id: number;
    title: string;
    html: string;
    court: string | null;
    citations: Citation[];
    citedBy: Citation[];
    url: string;
}

export interface DocumentMetadata {
    id: number;
    title: string;
    court: string | null;
    publishDate: string | null;
    author: string | null;
    bench: string | null;
    docSize: number | null;
    url: string;
}

export interface DocumentFragment {
    text: string;
    headline: string | null;
}

export interface DocumentFragmentResponse {
    id: number;
    title: string;
    query: string;
    headline: string | null;
    fragments: DocumentFragment[];
    documentUrl: string;
}
