import LZUTF8 from "lzutf8";
import { base64Length, bufferToBase64 } from "../base64";
import { DownloadableText } from "../DownloadableText";
import { V1_SEAL_OVERHEAD, V1_VERSION_CODE_STRING } from "./constants";
import { EncryptedText } from "./EncryptedText";
import { PrivateKey } from "./PrivateKey";
import { PublicKey } from "./PublicKey";

export class PlainText extends DownloadableText {
  constructor(content: string) {
    super(content, "decrypted.txt");
  }

  async encrypt(
    privateKey: PrivateKey,
    publicKey: PublicKey,
    onLength?: (length: number) => void,
  ): Promise<EncryptedText> {
    const prefix = V1_VERSION_CODE_STRING + ".";
    const compressedStringBuffer = LZUTF8.compress(this.content);
    onLength?.(
      prefix.length +
        base64Length(V1_SEAL_OVERHEAD + compressedStringBuffer.byteLength),
    );
    const encryptedBuffer = await privateKey.encryptBuffer(
      publicKey,
      compressedStringBuffer,
    );
    const encryptedString = bufferToBase64(encryptedBuffer);
    const encryptedWithVersion = prefix + encryptedString;

    return new EncryptedText(encryptedWithVersion);
  }

  toString(): string {
    return this.content;
  }
}
