/* Documents de démonstration stockés dans IndexedDB, dans le navigateur.
   Aucun fichier n’est envoyé à un serveur. Toutes les opérations sont
   protégées : IndexedDB peut être indisponible en navigation privée. */

const DB_NAME = 'teknospace-demo'
const DB_VERSION = 1
const STORE = 'documents'

function openDatabase() {
  return new Promise((resolve, reject) => {
    try {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB indisponible dans ce navigateur.'))
        return
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' })
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error || new Error('IndexedDB indisponible.'))
    } catch (error) {
      reject(error)
    }
  })
}

async function withStore(mode, action) {
  const db = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode)
      const store = transaction.objectStore(STORE)
      let result
      try {
        result = action(store)
      } catch (error) {
        reject(error)
        return
      }
      transaction.oncomplete = () => resolve(result)
      transaction.onerror = () => reject(transaction.error || new Error('Erreur IndexedDB.'))
      transaction.onabort = () => reject(transaction.error || new Error('Opération IndexedDB annulée.'))
    })
  } finally {
    try {
      db.close()
    } catch {
      /* rien */
    }
  }
}

export async function listDemoDocuments() {
  try {
    const records = await withStore('readonly', (store) => {
      const request = store.getAll()
      const box = { value: [] }
      request.onsuccess = () => {
        box.value = request.result || []
      }
      return box
    })
    return records.value
      .map(({ blob, ...meta }) => meta)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  } catch {
    return []
  }
}

export async function saveDemoDocument(record) {
  await withStore('readwrite', (store) => store.put(record))
  return record
}

export async function getDemoDocument(id) {
  const record = await withStore('readonly', (store) => {
    const request = store.get(id)
    const box = { value: null }
    request.onsuccess = () => {
      box.value = request.result || null
    }
    return box
  })
  return record.value
}

export async function deleteDemoDocument(id) {
  await withStore('readwrite', (store) => store.delete(id))
}

export async function clearDemoDocuments() {
  await withStore('readwrite', (store) => store.clear())
}

/** Vérifie les vrais octets du fichier, pas seulement son extension. */
export async function hasValidSignature(file) {
  try {
    const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer())
    const startsWith = (signature, offset = 0) => signature.every((byte, index) => bytes[offset + index] === byte)
    if (startsWith([0x25, 0x50, 0x44, 0x46])) return 'application/pdf' // %PDF
    if (startsWith([0xff, 0xd8, 0xff])) return 'image/jpeg'
    if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
    return null
  } catch {
    return null
  }
}
