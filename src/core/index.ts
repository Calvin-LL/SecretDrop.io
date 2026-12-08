import type { DecryptionKey, EncryptionKey, KeyPair } from "./types";
import { V1_VERSION_CODE } from "./v1/constants";
import { V2_VERSION_CODE } from "./v2/constants";
import { generateV2KeyPair, V2DecryptionKey, V2EncryptionKey } from "./v2/keys";
import { readKeyVersion } from "./version";

export type { DecryptionKey, EncryptionKey, KeyPair } from "./types";
export { VersionMismatchError } from "./version";

/** The format new key pairs use. Keys of an older version still work. */
export const LATEST_VERSION = V2_VERSION_CODE;

export function generateKeyPair(): KeyPair {
  return generateV2KeyPair();
}

// v1 is loaded on demand, so only people who still have a v1 link download it.

export async function parseEncryptionKey(key: string): Promise<EncryptionKey> {
  switch (readKeyVersion(key)) {
    case V1_VERSION_CODE:
      return new (await import("./v1/keys")).V1EncryptionKey(key);
    case V2_VERSION_CODE:
      return V2EncryptionKey.parse(key);
    default:
      throw new Error("Unknown version code in key");
  }
}

export async function parseDecryptionKey(key: string): Promise<DecryptionKey> {
  switch (readKeyVersion(key)) {
    case V1_VERSION_CODE:
      return new (await import("./v1/keys")).V1DecryptionKey(key);
    case V2_VERSION_CODE:
      return V2DecryptionKey.parse(key);
    default:
      throw new Error("Unknown version code in key");
  }
}
