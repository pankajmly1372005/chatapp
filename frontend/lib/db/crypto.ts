const DB_NAME = "crypto";
const STORE = "key";
const STORE1 = "conversationKeys";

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

export const savekey = async (id: string, pk: JsonWebKey) => {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);

    store.put({ id, pk });

    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
};

export const getKey = async (id: string) => {
  const db = await openDB();

  return new Promise<any>((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const req = store.get(id);
    if (!req) return console.log("not get");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
};

////////////////////////////////////////////////////////////////////////////////////

// export const savekey = async (id: string, pk: CryptoKey) => {
//   const db = await openDB();

//   return new Promise((resolve, reject) => {
//     const tx = db.transaction(STORE, "readwrite");
//     const store = tx.objectStore(STORE);

//     store.put({ id, pk });

//     tx.oncomplete = () => resolve(true);
//     tx.onerror = () => reject(tx.error);
//   });
// };

// export const getKey = async (id: string) => {
//   const db = await openDB();

//   return new Promise<any>((resolve) => {
//     const tx = db.transaction(STORE, "readonly");
//     const store = tx.objectStore(STORE);
//     const req = store.get(id);
//     if (!req) return console.log("not get");
//     req.onsuccess = () => resolve(req.result);
//     req.onerror = () => resolve(null);
//   });
// };

// await db.put("keys", keyPair.privateKey, "private");
// await db.put("keys", keyPair.publicKey, "public");

// const privateKey = await db.get("keys", "private");
// const publicKey = await db.get("keys", "public");
