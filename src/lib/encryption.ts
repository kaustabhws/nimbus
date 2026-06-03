import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";

/**
 * Authenticated symmetric encryption for secrets at rest (the per-user NVIDIA
 * NIM API key). Uses AES-256-GCM with a random IV per record. The serialized
 * form is `ivB64:authTagB64:cipherB64`.
 */
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96-bit nonce, recommended for GCM

function getKey(): Buffer {
  return Buffer.from(env.ENCRYPTION_KEY, "base64");
}

export function encrypt(plaintext: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

export function decrypt(serialized: string): string {
  const [ivB64, tagB64, dataB64] = serialized.split(":");
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Malformed ciphertext");
  }
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    getKey(),
    Buffer.from(ivB64, "base64"),
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/** Mask a secret for safe display, e.g. "nvapi-••••••••cdef". */
export function maskSecret(secret: string): string {
  if (secret.length <= 8) return "••••••••";
  return `${secret.slice(0, 6)}${"•".repeat(8)}${secret.slice(-4)}`;
}
