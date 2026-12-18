export const DOCUMENT_CHANGE_EVENT = 'epu:document-change'

export function emitDocumentChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DOCUMENT_CHANGE_EVENT))
  }
}
