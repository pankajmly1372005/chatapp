import { exportPublicKey, generateECDHKeyPair } from "./crypto2";
import { savekey } from "./db/crypto";

export async function generateRSAKeyPair() {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt"],
  );

  return keyPair;
}

export async function generateAESKey() {
  return await crypto.subtle.generateKey(
    {
      name: "AES-GCM",
      length: 256,
    },
    true,
    ["encrypt", "decrypt"],
  );
}

export async function encryptMessage(message: string, rsaPublicKey: CryptoKey) {
  // Generate AES key
  const aesKey = await generateAESKey();

  // Convert message to buffer
  const encoder = new TextEncoder();
  const data = encoder.encode(message);

  // Create IV
  const iv = crypto.getRandomValues(new Uint8Array(12));

  // Encrypt message with AES
  const encryptedData = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
    },
    aesKey,
    data,
  );

  // Export AES key
  const rawAESKey = await crypto.subtle.exportKey("raw", aesKey);

  // Encrypt AES key with RSA
  const encryptedAESKey = await crypto.subtle.encrypt(
    {
      name: "RSA-OAEP",
    },
    rsaPublicKey,
    rawAESKey,
  );

  return {
    encryptedData,
    encryptedAESKey,
    iv,
  };
}

export async function decryptMessage(
  encryptedData: ArrayBuffer,
  encryptedAESKey: ArrayBuffer,
  iv: Uint8Array,
  rsaPrivateKey: CryptoKey,
) {
  // Decrypt AES key using RSA
  const rawAESKey = await crypto.subtle.decrypt(
    {
      name: "RSA-OAEP",
    },
    rsaPrivateKey,
    encryptedAESKey,
  );

  // Import AES key
  const aesKey = await crypto.subtle.importKey(
    "raw",
    rawAESKey,
    {
      name: "AES-GCM",
    },
    false,
    ["decrypt"],
  );

  // Decrypt message
  const decryptedData = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv,
    },
    aesKey,
    encryptedData,
  );

  const decoder = new TextDecoder();
  return decoder.decode(decryptedData);
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// export async function exportPublicKey(publicKey: CryptoKey): Promise<string> {
//   // Export to SPKI (ArrayBuffer)
//   const spki = await crypto.subtle.exportKey("spki", publicKey);

//   // Convert to Base64
//   const base64 = arrayBufferToBase64(spki);
//   const formatted = base64.match(/.{1,64}/g)?.join("\n");
//   // Format as PEM
//   return `-----BEGIN PUBLIC KEY-----\n${formatted}\n-----END PUBLIC KEY-----`;
// }

export async function importPublicKey(pem: string): Promise<CryptoKey> {
  const base64 = pem
    .replace(/-----BEGIN PUBLIC KEY-----/g, "")
    .replace(/-----END PUBLIC KEY-----/g, "")
    .replace(/\s+/g, "");

  const binary = base64ToArrayBuffer(base64);

  return crypto.subtle.importKey(
    "spki",
    binary,
    {
      name: "RSA-OAEP",
      hash: "SHA-256",
    },
    true,
    ["encrypt"],
  );
}

// async function testPublicKeyExportImport() {
//   const { publicKey } = await generateRSAKeyPair();

//   // Export
//   const pem = await exportPublicKey(publicKey);
//   console.log("PEM:\n", pem);

//   // Import
//   const importedKey = await importPublicKey(pem);

//   console.log("Imported key:", importedKey);
// }

// testPublicKeyExportImport()

// export async function runExample() {
//   const { publicKey, privateKey } = await generateRSAKeyPair();

//   const message = "Hello secure world!";
//   const expk = await exportPublicKey(publicKey);
//   const impk = await importPublicKey(expk);
//   const encrypted = await encryptMessage(message, impk);

//   const decrypted = await decryptMessage(
//     encrypted.encryptedData,
//     encrypted.encryptedAESKey,
//     encrypted.iv,
//     privateKey,
//   );

//   console.log("Original:", message);
//   console.log("Decrypted:", decrypted);
// }

// runExample();

export async function generateKey({ id }: { id: string }) {
  // const { publicKey, privateKey } = await generateRSAKeyPair();
  const { publicKey, privateKey } = await generateECDHKeyPair();
  console.log("publicKeypublicKeypublicKey", publicKey);
  // const expk = await exportPublicKey(publicKey);
  const expk = await exportPublicKey(publicKey);
  console.log("expkexpkexpkexpk", expk);

  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/key`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        publicKey: expk,
      }),
    });
    const result = await res.json();
    console.log("resultresultresult : ", result);
    if (result.message === "key stored") {
      savekey(id, privateKey);
      return true;
    }
    return false;
  } catch (e) {
    console.log(e);
    return e;
  }
}

export async function getPublicKey(id: string) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/key?userId=${id}`,
      {
        method: "GET",
        credentials: "include",
      },
    );
    const result = await res.json();
    console.log(result, "resultresultresultresultresultresult");

    return;
  } catch (e) {
    console.log(e);
    return e;
  }
}
