"use client";
import { useRef } from "react";
import { useState } from "react";
// import {
//   decryptMessage,
//   encryptMessage,
//   exportPublicKey,
//   generateRSAKeyPair,
//   importPublicKey,
// } from "../../../lib/crypto";
import { useEffect } from "react";

import { getKey, savekey } from "../../../lib/db/crypto";

import {
  decryptMessage,
  deriveConversationKey,
  encryptMessage,
  exportPublicKey,
  generateECDHKeyPair,
  importPublicKey,
} from "../../../lib/crypto2";
function page() {
  const [msg, setMsg] = useState<string>();
  const inputref = useRef("");
  const [key, setKey] = useState<{
    user1: CryptoKeyPair;
    user2: CryptoKeyPair;
  }>();

  useEffect(() => {
    const generate = async () => {
      const user1 = await generateECDHKeyPair();
      const user2 = await generateECDHKeyPair();
      setKey({ user1, user2 });
      console.log("Keys generated:", { user1, user2 });
    };

    generate();
  }, []); // runs once on page load

  const handle = async () => {
    if (!key) return alert("key not");
    console.log(inputref.current.value);

    const user1PublicKey = await exportPublicKey(key.user1.publicKey);
    const user2PublicKey = await exportPublicKey(key.user2.publicKey);

    const saveuser1PublicKey = await savekey("user1", user1PublicKey);
    const saveuser2PublicKey = await savekey("user2", user2PublicKey);

    const getuser1PublicKey = await getKey("user1");
    const getuser2PublicKey = await getKey("user2");
    
    console.log(getuser1PublicKey, getuser2PublicKey);

    const importuser1PublicKey = await importPublicKey(getuser1PublicKey.pk);
    const importuser2PublicKey = await importPublicKey(getuser2PublicKey.pk);

    const sharedKeyA = await deriveConversationKey(
      key.user1.privateKey,
      importuser2PublicKey,
    );

    const sharedKeyB = await deriveConversationKey(
      key.user2.privateKey,
      importuser1PublicKey,
    );

    const payload = await encryptMessage(inputref.current.value, sharedKeyA);

    console.log("payloadpayloadpayload", payload);

    const decrypt = await decryptMessage(
      payload.encryptedData,
      payload.iv,
      sharedKeyB,
    );

    console.log("decryptdecryptdecryptdecrypt", decrypt);
    setMsg(decrypt);
    inputref.current.value = "";
  };
  return (
    <div>
      <input type="text" className="border border-amber-50" ref={inputref} />
      <button onClick={handle}>send</button>

      <div className="text-white text-xl">{msg}</div>
    </div>
  );
}

export default page;
