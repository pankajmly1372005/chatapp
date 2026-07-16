import { getConversationkey, saveConversationkey } from "./db/conversationKey";

export async function generateECDHKeyPair() {
  return await crypto.subtle.generateKey(
    {
      name: "ECDH",
      namedCurve: "P-256",
    },
    true,
    ["deriveKey"],
  );
}

export async function exportPublicKey(publicKey: any) {
  return await crypto.subtle.exportKey("jwk", publicKey);
}

export async function importPublicKey(jwk: JsonWebKey) {
  return await crypto.subtle.importKey(
    "jwk",
    jwk,
    {
      name: "ECDH",
      namedCurve: "P-256",
    },
    true,
    [],
  );
}

export async function deriveConversationKey(
  privateKey: CryptoKey,
  otherPublicKey: CryptoKey,
) {
  return await crypto.subtle.deriveKey(
    {
      name: "ECDH",
      public: otherPublicKey,
    },
    privateKey,
    {
      name: "AES-GCM",
      length: 256,
    },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptMessage(message: string, sharedKey: CryptoKey) {
  const encoder = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const encrypted = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
    },
    sharedKey,
    encoder.encode(message),
  );

  return {
    encryptedData: encrypted,
    iv,
  };
}

export async function decryptMessage(
  encryptedData: ArrayBuffer,
  iv: Uint8Array,
  sharedKey: CryptoKey,
) {
  const decrypted = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv,
    },
    sharedKey,
    encryptedData,
  );

  return new TextDecoder().decode(decrypted);
}

export async function runExample() {
  // USER A generates keys
  const userA = await generateECDHKeyPair();

  // USER B generates keys
  const userB = await generateECDHKeyPair();

  // export public keys (simulate sending to server)
  const pubA = await exportPublicKey(userA.publicKey);
  const pubB = await exportPublicKey(userB.publicKey);

  // import keys (simulate receiving from server)
  const importedPubA = await importPublicKey(pubA);
  const importedPubB = await importPublicKey(pubB);

  // derive shared keys
  const sharedKeyA = await deriveConversationKey(
    userA.privateKey,
    importedPubB,
  );

  const sharedKeyB = await deriveConversationKey(
    userB.privateKey,
    importedPubA,
  );

  const message = "Hello secure HashChat 🚀";

  // USER A encrypts
  const encrypted = await encryptMessage(message, sharedKeyA);

  console.log("Encrypted:", encrypted);

  // USER B decrypts
  const decrypted = await decryptMessage(
    encrypted.encryptedData,
    encrypted.iv,
    sharedKeyB,
  );

  console.log("Decrypted:", decrypted);
}

// runExample();

export const generateConversationKey = async (
  converastionId: string,
  privateKey: CryptoKey,
  publicKey: CryptoKey,
) => {
  const key = await deriveConversationKey(privateKey, publicKey);
  console.log(key);

  await saveConversationkey(converastionId, key as JsonWebKey);
  return key;
};

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// encryption for grp
