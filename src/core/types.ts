import type { DownloadableFile } from "./DownloadableFile";
import type { DownloadableText } from "./DownloadableText";

/** The public key carried by an encryption link. */
export interface EncryptionKey {
  readonly version: number;
  encryptText(message: string): Promise<DownloadableText>;
  encryptFile(buffer: ArrayBuffer, name: string): Promise<DownloadableFile>;
  /**
   * Roughly how long the string from `encryptText` will be for a message of
   * this length. Only used to size the loading animation.
   */
  estimateEncryptedTextLength(messageLength: number): number;
  toString(): string;
}

/** The private key carried by a decryption link. */
export interface DecryptionKey {
  readonly version: number;
  decryptText(encryptedMessage: string): Promise<DownloadableText>;
  decryptFile(buffer: ArrayBuffer, name: string): Promise<DownloadableFile>;
  /**
   * Roughly how long the string from `decryptText` will be for an encrypted
   * message of this length. Only used to size the loading animation.
   */
  estimateDecryptedTextLength(encryptedMessageLength: number): number;
  toString(): string;
}

export interface KeyPair {
  readonly encryptionKey: EncryptionKey;
  readonly decryptionKey: DecryptionKey;
}
