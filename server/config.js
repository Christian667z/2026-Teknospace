/* Configuration publique renvoyée aux clients (aucun secret). */
export function appConfig() {
  return {
    demoMode: false,
    testMode: false,
    studentCanBrowseAll: true,
    maxMessageChars: 800,
    maxDocumentBytes: 5 * 1024 * 1024,
    maxDocumentsPerStudent: 20,
  }
}
