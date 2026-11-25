export interface BlockValue {
    alias: string;
    value: any;
    culture?: string | null;
    editorAlias?: string;
}

export interface ContentBlock {
    key?: string;
    contentTypeKey?: string;
    name?: string;
    displayName?: string;
    contentTypeName?: string;
    values?: BlockValue[];
}

export interface BlockGridValue {
    contentData?: ContentBlock[];
    layout?: any;
    settingsData?: any[];
}

export interface GridContentValue {
    editorAlias: string;
    culture: string | null;
    segment: string | null;
    alias: string;
    value: any;
}

export interface GridContentEntry {
    contentTypeKey: string;
    key: string;
    values: GridContentValue[];
}

export interface GridSettingsEntry {
    contentTypeKey: string;
    key: string;
    values: {
        editorAlias: string;
        culture: string | null;
        segment: string | null;
        alias: string;
        value: any;
    }[];
}