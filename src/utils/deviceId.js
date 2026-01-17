import * as SecureStore from "expo-secure-store";
import * as Application from "expo-application";
import * as Crypto from "expo-crypto";

/**
 * DVC-XXXX ثابت (يتخزن SecureStore)
 * - لو SecureStore انمسح: ينولد واحد جديد
 */
export async function getStableDeviceId() {
  const KEY = "stable_device_id_v1";

  // 1) جرّب من SecureStore
  const existing = await SecureStore.getItemAsync(KEY);
  if (existing) return existing;

  // 2) حاول تاخذ Android ID / Installation ID (إذا متاح)
  let base =
    Application.androidId ||
    Application.getInstallationIdAsync?.() ||
    null;

  if (typeof base?.then === "function") {
    base = await base;
  }

  const seed = `${base || "no-base"}-${Date.now()}-${Crypto.randomUUID()}`;

  // 3) اعمل hash قصير لطيف
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    seed
  );

  const short = String(digest).slice(0, 12).toUpperCase();
  const id = `DVC-${short}`;

  await SecureStore.setItemAsync(KEY, id);
  return id;
}
