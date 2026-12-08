import { DownloadableFile } from "../DownloadableFile";
import { getEncryptedFileName } from "../fileNames";
import { concatBuffers } from "../helpers";
import { V1_VERSION_CODE_BUFFER } from "./constants";
import { EncryptedFile } from "./EncryptedFile";
import { PrivateKey } from "./PrivateKey";
import { PublicKey } from "./PublicKey";

export class PlainFile extends DownloadableFile {
  constructor(buffer: ArrayBuffer, name: string) {
    super(buffer, name);
  }

  async encrypt(
    privateKey: PrivateKey,
    publicKey: PublicKey,
  ): Promise<EncryptedFile> {
    const encryptedBuffer = await privateKey.encryptBuffer(
      publicKey,
      this.buffer,
    );
    const encryptedBufferWithVersion = concatBuffers([
      V1_VERSION_CODE_BUFFER,
      encryptedBuffer,
    ]);
    const encryptedFileName = getEncryptedFileName(this.name);

    return new EncryptedFile(encryptedBufferWithVersion, encryptedFileName);
  }
}
