import { V2_VERSION_CODE, V3_VERSION_CODE } from "./hybrid/constants";
import {
  generateHybridKeyPair,
  HybridDecryptionKey,
  HybridEncryptionKey,
} from "./hybrid/keys";
import type { DecryptionKey, EncryptionKey, KeyPair } from "./types";
import { V1_VERSION_CODE } from "./v1/constants";
import { readKeyVersion } from "./version";

export type { DecryptionKey, EncryptionKey, KeyPair } from "./types";
export { V1_VERSION_CODE };
export { VersionMismatchError } from "./version";

/** The format new key pairs use. Keys of an older version still work. */
export const LATEST_VERSION = V3_VERSION_CODE;

export function generateKeyPair(): KeyPair {
  return generateHybridKeyPair(LATEST_VERSION);
}

// v1 is loaded on demand, so only people who still have a v1 link download it.

export async function parseEncryptionKey(key: string): Promise<EncryptionKey> {
  const version = readKeyVersion(key);
  switch (version) {
    case V1_VERSION_CODE:
      return new (await import("./v1/keys")).V1EncryptionKey(key);
    case V2_VERSION_CODE:
    case V3_VERSION_CODE:
      return HybridEncryptionKey.parse(version, key);
    default:
      throw new Error("Unknown version code in key");
  }
}

export async function parseDecryptionKey(key: string): Promise<DecryptionKey> {
  const version = readKeyVersion(key);
  switch (version) {
    case V1_VERSION_CODE:
      return new (await import("./v1/keys")).V1DecryptionKey(key);
    case V2_VERSION_CODE:
    case V3_VERSION_CODE:
      return HybridDecryptionKey.parse(version, key);
    default:
      throw new Error("Unknown version code in key");
  }
}
