import type { DownloadableFile } from "./DownloadableFile";
import type { DownloadableText } from "./DownloadableText";

/** The public key carried by an encryption link. */
export interface EncryptionKey {
  readonly version: number;
  /** Reports the exact encoded result length before encryption starts. */
  encryptText(
    message: string,
    onLength?: (length: number) => void,
  ): Promise<DownloadableText>;
  encryptFile(buffer: ArrayBuffer, name: string): Promise<DownloadableFile>;
  toString(): string;
}

/** The private key carried by a decryption link. */
export interface DecryptionKey {
  readonly version: number;
  /**
   * Reports payload bytes for the loading animation. The final string length
   * is only known after decryption, any decompression and UTF-8 decoding.
   */
  decryptText(
    encryptedMessage: string,
    onPayloadLength?: (bytes: number) => void,
  ): Promise<DownloadableText>;
  decryptFile(buffer: ArrayBuffer, name: string): Promise<DownloadableFile>;
  toString(): string;
}

export interface KeyPair {
  readonly encryptionKey: EncryptionKey;
  readonly decryptionKey: DecryptionKey;
}
