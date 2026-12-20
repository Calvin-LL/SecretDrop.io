import { ml_kem768_x25519 as xwing } from "@noble/post-quantum/hybrid.js";
import type { HybridVersion } from "./constants";

// v2 and v3 share the same hybrid post-quantum scheme.
//
// 1. X-Wing (ML-KEM-768 + X25519, draft-connolly-cfrg-xwing-kem) encapsulates a
//    fresh 32 byte shared secret to the recipient's public key.
// 2. HKDF-SHA-512 turns the shared secret into an AES-256-GCM key.
// 3. AES-256-GCM encrypts the data under a random nonce.
//
// Sealed layout: [KEM ciphertext (1120)][nonce (12)][AES-GCM ciphertext + tag]

/** An X-Wing public key: ML-KEM-768 encapsulation key (1184) + X25519 key (32). */
export const PUBLIC_KEY_LENGTH = 1216;
/** An X-Wing private key is the seed both component key pairs are derived from. */
export const SEED_LENGTH = 32;
const KEM_CIPHERTEXT_LENGTH = 1120;
const NONCE_LENGTH = 12;
const TAG_LENGTH = 16;
/** How many bytes sealing adds to the data. */
export const SEAL_OVERHEAD = KEM_CIPHERTEXT_LENGTH + NONCE_LENGTH + TAG_LENGTH;

export interface RawKeyPair {
  publicKey: Uint8Array<ArrayBuffer>;
  seed: Uint8Array<ArrayBuffer>;
}

export function generateRawKeyPair(): RawKeyPair {
  const { publicKey, secretKey } = xwing.keygen();

  return {
    publicKey: new Uint8Array(publicKey),
    seed: new Uint8Array(secretKey),
  };
}

async function deriveAesKey(
  version: HybridVersion,
  sharedSecret: Uint8Array,
  usage: "encrypt" | "decrypt",
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(sharedSecret),
    "HKDF",
    false,
    ["deriveKey"],
  );

  // Bind the key to the format. The label for existing v2 data must stay identical.
  const info = new TextEncoder().encode(
    `SecretDrop.io v${version} AES-256-GCM`,
  );
  return crypto.subtle.deriveKey(
    // The shared secret is already uniformly random, so no salt is needed.
    { name: "HKDF", hash: "SHA-512", salt: new Uint8Array(0), info },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    [usage],
  );
}

export async function seal(
  version: HybridVersion,
  publicKey: Uint8Array,
  data: BufferSource,
): Promise<Uint8Array<ArrayBuffer>> {
  const { cipherText: kemCiphertext, sharedSecret } =
    xwing.encapsulate(publicKey);
  const aesKey = await deriveAesKey(version, sharedSecret, "encrypt");
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_LENGTH));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce, tagLength: TAG_LENGTH * 8 },
      aesKey,
      data,
    ),
  );

  const sealed = new Uint8Array(
    KEM_CIPHERTEXT_LENGTH + NONCE_LENGTH + encrypted.length,
  );
  sealed.set(kemCiphertext, 0);
  sealed.set(nonce, KEM_CIPHERTEXT_LENGTH);
  sealed.set(encrypted, KEM_CIPHERTEXT_LENGTH + NONCE_LENGTH);

  return sealed;
}

export async function open(
  version: HybridVersion,
  seed: Uint8Array,
  sealed: Uint8Array<ArrayBuffer>,
): Promise<ArrayBuffer> {
  if (sealed.length < SEAL_OVERHEAD) {
    throw new Error("Encrypted data is too short");
  }

  const kemCiphertext = sealed.subarray(0, KEM_CIPHERTEXT_LENGTH);
  const nonce = sealed.subarray(
    KEM_CIPHERTEXT_LENGTH,
    KEM_CIPHERTEXT_LENGTH + NONCE_LENGTH,
  );
  const encrypted = sealed.subarray(KEM_CIPHERTEXT_LENGTH + NONCE_LENGTH);

  // A KEM ciphertext made for another key does not fail here. It yields an
  // unrelated shared secret, and the AES-GCM tag check below rejects it.
  const sharedSecret = xwing.decapsulate(kemCiphertext, seed);
  const aesKey = await deriveAesKey(version, sharedSecret, "decrypt");

  return crypto.subtle.decrypt(
    { name: "AES-GCM", iv: nonce, tagLength: TAG_LENGTH * 8 },
    aesKey,
    encrypted,
  );
}
