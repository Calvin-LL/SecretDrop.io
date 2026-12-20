import type { DownloadableFile } from "../DownloadableFile";
import type { DownloadableText } from "../DownloadableText";
import type { DecryptionKey, EncryptionKey } from "../types";
import {
  assertSameVersion,
  readFileVersion,
  readTextVersion,
} from "../version";
import { V1_VERSION_CODE } from "./constants";
import { EncryptedFile } from "./EncryptedFile";
import { EncryptedText } from "./EncryptedText";
import { KeyPair } from "./KeyPair";
import { PlainFile } from "./PlainFile";
import { PlainText } from "./PlainText";
import { PrivateKey } from "./PrivateKey";
import { PublicKey } from "./PublicKey";

// v1 is the original format: Curve25519 ECDH, PBKDF2 and AES-256-GCM. It
// relies on elliptic curves alone, so new key pairs use v2. It stays so
// existing links and everything encrypted with them keep working.

export class V1EncryptionKey implements EncryptionKey {
  readonly version = V1_VERSION_CODE;
  readonly #publicKey: PublicKey;

  constructor(key: string) {
    this.#publicKey = new PublicKey(key);
  }

  encryptText(
    message: string,
    onLength?: (length: number) => void,
  ): Promise<DownloadableText> {
    // every message is encrypted from its own one-time key pair
    return new PlainText(message).encrypt(
      new KeyPair().privateKey,
      this.#publicKey,
      onLength,
    );
  }

  encryptFile(buffer: ArrayBuffer, name: string): Promise<DownloadableFile> {
    return new PlainFile(buffer, name).encrypt(
      new KeyPair().privateKey,
      this.#publicKey,
    );
  }

  toString(): string {
    return this.#publicKey.toString();
  }
}

export class V1DecryptionKey implements DecryptionKey {
  readonly version = V1_VERSION_CODE;
  readonly #privateKey: PrivateKey;

  constructor(key: string) {
    this.#privateKey = new PrivateKey(key);
  }

  async decryptText(
    encryptedMessage: string,
    onPayloadLength?: (bytes: number) => void,
  ): Promise<DownloadableText> {
    assertSameVersion(this.version, readTextVersion(encryptedMessage));

    return new EncryptedText(encryptedMessage).decrypt(
      this.#privateKey,
      onPayloadLength,
    );
  }

  async decryptFile(
    buffer: ArrayBuffer,
    name: string,
  ): Promise<DownloadableFile> {
    assertSameVersion(this.version, readFileVersion(buffer));

    return new EncryptedFile(buffer, name).decrypt(this.#privateKey);
  }

  toString(): string {
    return this.#privateKey.toString();
  }
}
