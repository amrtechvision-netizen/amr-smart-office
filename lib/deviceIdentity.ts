"use client";

const DB_NAME = "amr-smart-office-device";
const STORE_NAME = "keys";
const KEY_NAME = "employee-device-key";

function openDeviceDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getStoredKey(): Promise<CryptoKeyPair | null> {
  const db = await openDeviceDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(KEY_NAME);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

async function saveKey(keyPair: CryptoKeyPair): Promise<void> {
  const db = await openDeviceDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).put(keyPair, KEY_NAME);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function getOrCreateDeviceIdentity() {
  let keyPair = await getStoredKey();

  if (!keyPair) {
    keyPair = await crypto.subtle.generateKey(
      {
        name: "ECDSA",
        namedCurve: "P-256",
      },
      false,
      ["sign", "verify"]
    );

    await saveKey(keyPair);
  }

  const publicKey = await crypto.subtle.exportKey(
    "jwk",
    keyPair.publicKey
  );

  return {
    publicKey,
    sign: async (message: string) => {
      const signature = await crypto.subtle.sign(
        {
          name: "ECDSA",
          hash: "SHA-256",
        },
        keyPair.privateKey,
        new TextEncoder().encode(message)
      );

      return Array.from(new Uint8Array(signature))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
    },
  };
}