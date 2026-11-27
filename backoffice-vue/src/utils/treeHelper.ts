// treeHelper.ts shared tree rules, so PageTree and PageTreeItem agree
const HIDDEN_CHILDREN_DOCTYPE_IDS: string[] = [
]
export function hidesChildren(page: any): boolean {
    return !!page?.documentType?.collection
        || HIDDEN_CHILDREN_DOCTYPE_IDS.includes(page?.documentType?.id)
}