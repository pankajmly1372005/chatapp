const DB_NAME = "chat-media-db";
const STORE = "media";

export const openDB = () => {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);

    req.onupgradeneeded = (e: any) => {
      const db = e.target.result;

      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

export const saveMedia = async (id: string, blob: Blob) => {
  const db = await openDB();

  const tx = db.transaction(STORE, "readwrite");
  const store = tx.objectStore(STORE);

  store.put({
    id,
    blob,
  });
};

export const getMedia = async (id: string) => {
  const db = await openDB();

  return new Promise<any>((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);

    const req = store.get(id);

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
};



