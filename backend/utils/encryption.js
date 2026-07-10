// ============================================================
// utils/encryption.js — AES-256-GCM message encryption
// ============================================================
const crypto = require("crypto");

const ALGORITHM = "aes-256-gcm";

// Derive a 32-byte key from the env variable using SHA-256
const getKey = () => {
  const secret =
    process.env.ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    "fallback_dev_key_change_in_prod!!";
  return crypto.createHash("sha256").update(secret).digest(); // always 32 bytes
};

/**
 * encrypt(plainText) → "iv:authTag:ciphertext"  (all hex-encoded)
 * Empty / falsy strings are returned unchanged.
 */
const encrypt = (plainText) => {
  if (!plainText) return plainText;
  const key  = getKey();
  const iv   = crypto.randomBytes(12); // 96-bit IV recommended for GCM
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag(); // 16-byte authentication tag
  return [iv.toString("hex"), authTag.toString("hex"), encrypted.toString("hex")].join(":");
};

/**
 * decrypt("iv:authTag:ciphertext") → plain text
 * Falls back to returning the input as-is for:
 *  - legacy plain-text messages already in the DB
 *  - empty strings
 *  - any value that doesn't match the expected format
 */
const decrypt = (cipherText) => {
  if (!cipherText) return cipherText;
  // Our format always has exactly two colons
  const parts = cipherText.split(":");
  if (parts.length !== 3) return cipherText; // legacy plain text
  try {
    const [ivHex, authTagHex, encHex] = parts;
    const key      = getKey();
    const iv       = Buffer.from(ivHex, "hex");
    const authTag  = Buffer.from(authTagHex, "hex");
    const encBuf   = Buffer.from(encHex, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encBuf), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return ""; // Tampered or wrong key — return empty rather than crash
  }
};

module.exports = { encrypt, decrypt };
