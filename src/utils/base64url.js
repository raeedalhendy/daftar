import { Buffer } from "buffer";

export function b64urlEncode(bytes) {
  const b64 = Buffer.from(bytes).toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function b64urlDecodeToBytes(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const buf = Buffer.from(b64, "base64");
  return new Uint8Array(buf);
}

export function b64urlEncodeJson(obj) {
  const json = JSON.stringify(obj);
  return b64urlEncode(Buffer.from(json, "utf8"));
}

export function b64urlDecodeJson(str) {
  const bytes = b64urlDecodeToBytes(str);
  const json = Buffer.from(bytes).toString("utf8");
  return JSON.parse(json);
}
