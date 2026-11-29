// Original uploaded PDFs stay separate from interpretations and localStorage metadata.
const databaseName = 'aisep-knowledge-preview-pdf-v1';
function openStore() {
  return new Promise((resolve,reject) => {
    if (!globalThis.indexedDB) return reject(new Error('PDF storage is unavailable in this browser.'));
    const request = indexedDB.open(databaseName,1);
    request.onupgradeneeded = () => request.result.createObjectStore('sources',{keyPath:'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Could not open PDF storage. Your selected file is retained in the form.'));
  });
}
async function transaction(mode, operation) {
  const database = await openStore();
  try {
    return await new Promise((resolve,reject) => {
      const tx = database.transaction('sources',mode);
      let value;
      const request = operation(tx.objectStore('sources'));
      request.onsuccess = () => {value=request.result;};
      tx.oncomplete = () => resolve(value);
      tx.onerror = tx.onabort = () => reject(new Error('Could not save or read the original PDF. Your selected file is retained.'));
    });
  } finally {database.close();}
}
export const saveOriginalPdf = (source,file) => transaction('readwrite',store => store.put({id:source.id,source,file}));
export const readOriginalPdfs = () => transaction('readonly',store => store.getAll());
export const clearOriginalPdfs = () => transaction('readwrite',store => store.clear());
