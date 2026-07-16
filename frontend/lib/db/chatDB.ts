const DB_NAME = "chat-db";
const STORE = "messages";

export const openChatDB = () => {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);

    req.onupgradeneeded = (e: any) => {
      const db = e.target.result;

      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, {
          keyPath: "_id",
        });

        store.createIndex("chatId", "chatId", { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

export const saveMessagesToDB = async (messages: any[]) => {
  console.log(messages)
  const db = await openChatDB();

  const tx = db.transaction(STORE, "readwrite");
  const store = tx.objectStore(STORE);

  messages.forEach((msg) => {
    store.put(msg);
  });
};

export const getMessagesFromDB = async (chatId: string) => {
  const db = await openChatDB();

  return new Promise<any[]>((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const index = store.index("chatId");

    const req = index.getAll(chatId);

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve([]);
  });
};
