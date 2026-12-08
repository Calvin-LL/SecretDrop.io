import { base64ToBuffer } from "./base64";
import { bufferToUint8 } from "./helpers";

// Every key, encrypted message and encrypted file starts with the version of
// the format it uses, so each one can be matched to the code that reads it.

/** Thrown when something was encrypted for a key of another format version. */
export class VersionMismatchError extends Error {
  name = "VersionMismatchError";

  constructor(
    readonly keyVersion: number,
    readonly dataVersion: number,
  ) {
    super(
      `Encrypted with format version ${dataVersion}, but the key uses version ${keyVersion}`,
    );
  }
}

/** Reads the version of a key string from an encryption or decryption link. */
export function readKeyVersion(key: string): number {
  return bufferToUint8(base64ToBuffer(key, 1));
}

/** Reads the version of an encrypted message, the digits before its ".". */
export function readTextVersion(encryptedMessage: string): number {
  const version = /^(\d+)\./.exec(encryptedMessage)?.[1];
  if (version === undefined) {
    throw new Error("No version code in text");
  }

  return Number(version);
}

/** Reads the version of an encrypted file, its first byte. */
export function readFileVersion(buffer: ArrayBuffer): number {
  return bufferToUint8(buffer);
}

export function assertSameVersion(
  keyVersion: number,
  dataVersion: number,
): void {
  if (keyVersion !== dataVersion) {
    throw new VersionMismatchError(keyVersion, dataVersion);
  }
}
