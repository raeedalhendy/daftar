import nacl from "tweetnacl";
import { b64urlDecodeJson, b64urlDecodeToBytes } from "./base64url";

/**
 * ✅ حط هون PUBLIC KEY تبعك (base64url)
 * رح نعبيها بعد ما نولّد keypair بالخطوة الجاية.
 */
export const LICENSE_PUBLIC_KEY_B64URL =
  "INUB4lIAj_aHK8Xm5QveLmr92jeZ2sVgCK0qAsasi-c";
/**
 * صيغة الكود:
 * ACT-<payloadB64url>-<sigB64url>
 *
 * payload مثال:
 * { v:1, plan:"PRO", deviceId:"DVC-XXXX", iat: 1730000000 }
 */
export function verifyActivationCode(code, expectedDeviceId) {
  const raw = String(code || "").trim();
  const parts = raw.split("-");
  if (parts.length < 3) return { ok: false, reason: "format" };

  const prefix = parts[0];
  if (prefix !== "ACT") return { ok: false, reason: "prefix" };

  const payloadB64 = parts[1];
  const sigB64 = parts.slice(2).join("-"); // احتياط إذا فيه -

  let payload;
  try {
    payload = b64urlDecodeJson(payloadB64);
  } catch {
    return { ok: false, reason: "payload" };
  }

  const deviceId = String(payload?.deviceId || "");
  const plan = String(payload?.plan || "").toUpperCase();

  if (!deviceId || !plan) return { ok: false, reason: "payload_fields" };
  if (expectedDeviceId && deviceId !== expectedDeviceId) {
    return { ok: false, reason: "device_mismatch" };
  }

  // ✅ public key bytes
  if (!LICENSE_PUBLIC_KEY_B64URL || LICENSE_PUBLIC_KEY_B64URL.includes("PUT_PUBLIC_KEY_HERE")) {
    return { ok: false, reason: "missing_public_key" };
  }

  const publicKey = b64urlDecodeToBytes(LICENSE_PUBLIC_KEY_B64URL);
  const sig = b64urlDecodeToBytes(sigB64);

  // ✅ التحقق: signed message = payloadB64 bytes (مو json) لسهولة التطابق
  const msg = new TextEncoder().encode(payloadB64);

  const ok = nacl.sign.detached.verify(msg, sig, publicKey);
  if (!ok) return { ok: false, reason: "bad_signature" };

  // ✅ خطط مسموحة
  if (!["BASIC", "PRO", "CLOUD"].includes(plan)) return { ok: false, reason: "plan" };

  return { ok: true, plan, deviceId, payload };
}
