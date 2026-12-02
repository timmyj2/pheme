/** Background pictures stay in this browser (IndexedDB), never in the data folder. */

import { setPaintedImage } from "./appearance.ts";

const DB = "pheme-look";
const STORE = "files";
const KEY = "background";
const MAX = 1_500_000;

function factory(): IDBFactory | null {
  try { return typeof indexedDB === "undefined" ? null : indexedDB; } catch { return null; }
}

function open(): Promise<IDBDatabase | null> {
  const idb = factory();
  if (!idb) return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = idb.open(DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function saveBackgroundBlob(blob: Blob): Promise<string | null> {
  if (blob.size > MAX || !/^image\/(png|jpeg|webp)$/.test(blob.type)) return null;
  const db = await open();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(blob, KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
  const url = URL.createObjectURL(blob);
  setPaintedImage(url);
  return url;
}

export async function clearBackground(): Promise<void> {
  const db = await open();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
  setPaintedImage(null);
}

export async function loadAndPaintBackground(): Promise<void> {
  const db = await open();
  if (!db) return;
  const blob = await new Promise<Blob | null>((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
    req.onerror = () => resolve(null);
  });
  if (blob) setPaintedImage(URL.createObjectURL(blob));
}

export async function backgroundDataUrl(): Promise<string | null> {
  const db = await open();
  if (!db) return null;
  const blob = await new Promise<Blob | null>((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
    req.onerror = () => resolve(null);
  });
  if (!blob) return null;
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return `data:${blob.type || "image/png"};base64,${btoa(bin)}`;
}

export async function saveBackgroundDataUrl(dataUrl: string): Promise<boolean> {
  const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m || dataUrl.length > MAX * 2) return false;
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = await saveBackgroundBlob(new Blob([bytes], { type: m[1] }));
  return url != null;
}
