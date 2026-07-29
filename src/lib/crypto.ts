import crypto from "crypto";

/**
 * Criptografia a nível de coluna para dados sensíveis (CNPJ, telefone).
 * AES-256-GCM: cifra + autenticação, IV aleatório por valor.
 * A chave nunca fica no banco nem no client — só em env var na Vercel.
 *
 * Formato armazenado (Buffer): [iv(12)][authTag(16)][ciphertext]
 */

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function getKey(): Buffer {
  const key = process.env.COLUMN_ENCRYPTION_KEY;
  if (!key || key.length !== 64) {
    throw new Error(
      "COLUMN_ENCRYPTION_KEY ausente ou inválida (esperado hex de 32 bytes / 64 chars)"
    );
  }
  return Buffer.from(key, "hex");
}

export function encryptField(plaintext: string): Buffer {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]);
}

export function decryptField(data: Buffer): string {
  const iv = data.subarray(0, IV_LENGTH);
  const authTag = data.subarray(IV_LENGTH, IV_LENGTH + 16);
  const ciphertext = data.subarray(IV_LENGTH + 16);
  const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

/** Hash de refresh tokens (nunca armazenar o token em claro) */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
