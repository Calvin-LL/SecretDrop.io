import { base64Length, base64ToBuffer, bufferToBase64 } from "../base64";
import { DownloadableFile } from "../DownloadableFile";
import { DownloadableText } from "../DownloadableText";
import { getDecryptedFileName, getEncryptedFileName } from "../fileNames";
import type { DecryptionKey, EncryptionKey, KeyPair } from "../types";
import {
  assertSameVersion,
  readFileVersion,
  readTextVersion,
} from "../version";
import { V2_VERSION_CODE } from "./constants";
import {
  generateRawKeyPair,
  open,
  PUBLIC_KEY_LENGTH,
  seal,
  SEAL_OVERHEAD,
  SEED_LENGTH,
} from "./crypto";

// Keys, encrypted messages and encrypted files all start with the version.
// Keys:     base64([version (1 byte)][key])
// Messages: "2." + base64(sealed)
// Files:    [version (1 byte)][sealed]

const TEXT_PREFIX = `${V2_VERSION_CODE}.`;

function withVersion(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const versioned = new Uint8Array(1 + bytes.length);
  versioned[0] = V2_VERSION_CODE;
  versioned.set(bytes, 1);

  return versioned;
}

function parseKey(key: string, length: number): Uint8Array<ArrayBuffer> {
  const versioned = new Uint8Array(base64ToBuffer(key));
  if (versioned[0] !== V2_VERSION_CODE) {
    throw new Error("Invalid version code in key");
  }
  if (versioned.length !== 1 + length) {
    throw new Error("Invalid key length");
  }

  return versioned.subarray(1);
}

export class V2EncryptionKey implements EncryptionKey {
  readonly version = V2_VERSION_CODE;
  readonly #publicKey: Uint8Array<ArrayBuffer>;

  constructor(publicKey: Uint8Array<ArrayBuffer>) {
    this.#publicKey = publicKey;
  }

  static parse(key: string): V2EncryptionKey {
    return new V2EncryptionKey(parseKey(key, PUBLIC_KEY_LENGTH));
  }

  async encryptText(
    message: string,
    onLength?: (length: number) => void,
  ): Promise<DownloadableText> {
    const encoded = new TextEncoder().encode(message);
    onLength?.(
      TEXT_PREFIX.length + base64Length(SEAL_OVERHEAD + encoded.byteLength),
    );
    const sealed = await seal(this.#publicKey, encoded);

    return new DownloadableText(
      TEXT_PREFIX + bufferToBase64(sealed),
      "encrypted.txt",
    );
  }

  async encryptFile(
    buffer: ArrayBuffer,
    name: string,
  ): Promise<DownloadableFile> {
    const sealed = await seal(this.#publicKey, buffer);

    return new DownloadableFile(
      withVersion(sealed).buffer,
      getEncryptedFileName(name),
    );
  }

  toString(): string {
    return bufferToBase64(withVersion(this.#publicKey));
  }
}

export class V2DecryptionKey implements DecryptionKey {
  readonly version = V2_VERSION_CODE;
  readonly #seed: Uint8Array<ArrayBuffer>;

  constructor(seed: Uint8Array<ArrayBuffer>) {
    this.#seed = seed;
  }

  static parse(key: string): V2DecryptionKey {
    return new V2DecryptionKey(parseKey(key, SEED_LENGTH));
  }

  async decryptText(
    encryptedMessage: string,
    onPayloadLength?: (bytes: number) => void,
  ): Promise<DownloadableText> {
    assertSameVersion(this.version, readTextVersion(encryptedMessage));

    const sealed = new Uint8Array(
      base64ToBuffer(encryptedMessage.substring(TEXT_PREFIX.length)),
    );
    onPayloadLength?.(Math.max(0, sealed.byteLength - SEAL_OVERHEAD));
    const decrypted = await open(this.#seed, sealed);
    const message = new TextDecoder("utf-8", { fatal: true }).decode(decrypted);

    return new DownloadableText(message, "decrypted.txt");
  }

  async decryptFile(
    buffer: ArrayBuffer,
    name: string,
  ): Promise<DownloadableFile> {
    assertSameVersion(this.version, readFileVersion(buffer));

    const decrypted = await open(this.#seed, new Uint8Array(buffer, 1));

    return new DownloadableFile(decrypted, getDecryptedFileName(name));
  }

  toString(): string {
    return bufferToBase64(withVersion(this.#seed));
  }
}

export function generateV2KeyPair(): KeyPair {
  const { publicKey, seed } = generateRawKeyPair();

  return {
    encryptionKey: new V2EncryptionKey(publicKey),
    decryptionKey: new V2DecryptionKey(seed),
  };
}
