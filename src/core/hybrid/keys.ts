import LZUTF8 from "lzutf8";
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
import { V3_VERSION_CODE, type HybridVersion } from "./constants";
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
// Messages: version + "." + base64(sealed UTF-8, compressed with LZUTF8 in v3)
// Files:    [version (1 byte)][sealed]

function withVersion(
  version: HybridVersion,
  bytes: Uint8Array,
): Uint8Array<ArrayBuffer> {
  const versioned = new Uint8Array(1 + bytes.length);
  versioned[0] = version;
  versioned.set(bytes, 1);

  return versioned;
}

function parseKey(
  version: HybridVersion,
  key: string,
  length: number,
): Uint8Array<ArrayBuffer> {
  const versioned = new Uint8Array(base64ToBuffer(key));
  if (versioned[0] !== version) {
    throw new Error("Invalid version code in key");
  }
  if (versioned.length !== 1 + length) {
    throw new Error("Invalid key length");
  }

  return versioned.subarray(1);
}

export class HybridEncryptionKey implements EncryptionKey {
  readonly #publicKey: Uint8Array<ArrayBuffer>;

  constructor(
    readonly version: HybridVersion,
    publicKey: Uint8Array<ArrayBuffer>,
  ) {
    this.#publicKey = publicKey;
  }

  static parse(version: HybridVersion, key: string): HybridEncryptionKey {
    return new HybridEncryptionKey(
      version,
      parseKey(version, key, PUBLIC_KEY_LENGTH),
    );
  }

  async encryptText(
    message: string,
    onLength?: (length: number) => void,
  ): Promise<DownloadableText> {
    const prefix = `${this.version}.`;
    const encoded =
      this.version === V3_VERSION_CODE
        ? LZUTF8.compress(message)
        : new TextEncoder().encode(message);
    onLength?.(
      prefix.length + base64Length(SEAL_OVERHEAD + encoded.byteLength),
    );
    const sealed = await seal(this.version, this.#publicKey, encoded);

    return new DownloadableText(
      prefix + bufferToBase64(sealed),
      "encrypted.txt",
    );
  }

  async encryptFile(
    buffer: ArrayBuffer,
    name: string,
  ): Promise<DownloadableFile> {
    const sealed = await seal(this.version, this.#publicKey, buffer);

    return new DownloadableFile(
      withVersion(this.version, sealed).buffer,
      getEncryptedFileName(name),
    );
  }

  toString(): string {
    return bufferToBase64(withVersion(this.version, this.#publicKey));
  }
}

export class HybridDecryptionKey implements DecryptionKey {
  readonly #seed: Uint8Array<ArrayBuffer>;

  constructor(
    readonly version: HybridVersion,
    seed: Uint8Array<ArrayBuffer>,
  ) {
    this.#seed = seed;
  }

  static parse(version: HybridVersion, key: string): HybridDecryptionKey {
    return new HybridDecryptionKey(
      version,
      parseKey(version, key, SEED_LENGTH),
    );
  }

  async decryptText(
    encryptedMessage: string,
    onPayloadLength?: (bytes: number) => void,
  ): Promise<DownloadableText> {
    assertSameVersion(this.version, readTextVersion(encryptedMessage));

    const prefix = `${this.version}.`;
    const sealed = new Uint8Array(
      base64ToBuffer(encryptedMessage.substring(prefix.length)),
    );
    onPayloadLength?.(Math.max(0, sealed.byteLength - SEAL_OVERHEAD));
    const decrypted = await open(this.version, this.#seed, sealed);
    // Only decompress after AES-GCM authentication has succeeded.
    const utf8 =
      this.version === V3_VERSION_CODE
        ? LZUTF8.decompress(new Uint8Array(decrypted), {
            outputEncoding: "ByteArray",
          })
        : decrypted;
    const message = new TextDecoder("utf-8", { fatal: true }).decode(utf8);

    return new DownloadableText(message, "decrypted.txt");
  }

  async decryptFile(
    buffer: ArrayBuffer,
    name: string,
  ): Promise<DownloadableFile> {
    assertSameVersion(this.version, readFileVersion(buffer));

    const decrypted = await open(
      this.version,
      this.#seed,
      new Uint8Array(buffer, 1),
    );

    return new DownloadableFile(decrypted, getDecryptedFileName(name));
  }

  toString(): string {
    return bufferToBase64(withVersion(this.version, this.#seed));
  }
}

export function generateHybridKeyPair(version: HybridVersion): KeyPair {
  const { publicKey, seed } = generateRawKeyPair();

  return {
    encryptionKey: new HybridEncryptionKey(version, publicKey),
    decryptionKey: new HybridDecryptionKey(version, seed),
  };
}
