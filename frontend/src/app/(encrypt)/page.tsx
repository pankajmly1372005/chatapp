"use client";
import { useRef } from "react";
import { useState } from "react";
import {
  decryptMessage,
  encryptMessage,
  exportPublicKey,
  generateRSAKeyPair,
  importPublicKey,
} from "../../../lib/crypto";
import { useEffect } from "react";
import { getKey, savekey } from "../../../lib/db/crypto";
function page() {
  const [msg, setMsg] = useState<string>();
  const inputref = useRef("");
  const [key, setKey] = useState<CryptoKeyPair>();

  useEffect(() => {
    const generate = async () => {
      const keyPair = await generateRSAKeyPair();
      setKey(keyPair);
      console.log("Keys generated:", keyPair);
    };

    generate();
  }, []); // runs once on page load

  const handle = async () => {
    if (!key) return alert("key not");
    console.log(inputref.current.value);

    const expk = await exportPublicKey(key.publicKey);
    const impk = await importPublicKey(expk);
    const davekey = await savekey("1", key.privateKey);
    console.log("davekeydavekeydavekeydavekey :", davekey);
    const privatekeyfromIDB = await getKey("1");
    console.log(privatekeyfromIDB);
    const payload = await encryptMessage(inputref.current.value, impk);
    // const payload = await encryptMessage(inputref.current.value, impk);
    console.log("payloadpayloadpayload", payload);
    const decrypt = await decryptMessage(
      payload.encryptedData,
      payload.encryptedAESKey,
      payload.iv,
      // key.privateKey,
      privatekeyfromIDB.pk,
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
