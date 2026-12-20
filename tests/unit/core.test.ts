import { webcrypto } from "node:crypto";
import LZUTF8 from "lzutf8";
import { expect, it } from "vitest";
import {
  generateKeyPair,
  LATEST_VERSION,
  parseDecryptionKey,
  parseEncryptionKey,
  VersionMismatchError,
} from "@/core";
import vectors from "./fixtures/vectors.json";

// v1 reads the Web Crypto API from `window`
globalThis.window = {
  // @ts-expect-error @types/node's webcrypto definition is not exactly the same as window.crypto
  crypto: webcrypto,
};

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  return new Uint8Array(Buffer.from(base64, "base64")).buffer;
}

it("should generate key pairs of the latest version", () => {
  const { encryptionKey, decryptionKey } = generateKeyPair();

  expect(LATEST_VERSION).toBe(3);
  expect(encryptionKey.version).toBe(LATEST_VERSION);
  expect(decryptionKey.version).toBe(LATEST_VERSION);
});

it.each([
  { version: 1, keys: vectors.v1 },
  { version: 2, keys: vectors.v2 },
  { version: 3, keys: vectors.v3 },
])("should parse v$version keys", async ({ version, keys }) => {
  const encryptionKey = await parseEncryptionKey(keys.encryptionKey);
  const decryptionKey = await parseDecryptionKey(keys.decryptionKey);

  expect(encryptionKey.version).toBe(version);
  expect(decryptionKey.version).toBe(version);
  expect(encryptionKey.toString()).toBe(keys.encryptionKey);
  expect(decryptionKey.toString()).toBe(keys.decryptionKey);
});

it.each([
  { version: 1, keys: vectors.v1 },
  { version: 2, keys: vectors.v2 },
  { version: 3, keys: vectors.v3 },
])(
  "should encrypt then decrypt with parsed v$version keys",
  async ({ version, keys }) => {
    const encryptionKey = await parseEncryptionKey(keys.encryptionKey);
    const decryptionKey = await parseDecryptionKey(keys.decryptionKey);

    const message = vectors.message.repeat(20);
    let predicted: number | undefined;
    const encryptedText = await encryptionKey.encryptText(message, (length) => {
      predicted = length;
    });
    let payloadLength: number | undefined;
    const decryptedText = await decryptionKey.decryptText(
      encryptedText.content,
      (bytes) => {
        payloadLength = bytes;
      },
    );
    const encryptedFile = await encryptionKey.encryptFile(
      new TextEncoder().encode(vectors.message).buffer,
      "hello.txt",
    );
    const decryptedFile = await decryptionKey.decryptFile(
      encryptedFile.buffer,
      encryptedFile.name,
    );

    expect(encryptedText.content.startsWith(`${version}.`)).toBe(true);
    expect(predicted).toBe(encryptedText.content.length);
    expect(payloadLength).toBe(
      version === 2
        ? Buffer.byteLength(message)
        : LZUTF8.compress(message).byteLength,
    );
    expect(decryptedText.content).toBe(message);
    expect(encryptedFile.name).toBe("encrypted-hello.txt");
    expect(decryptedFile.name).toBe("hello.txt");
    expect(Buffer.from(decryptedFile.buffer).toString()).toBe(vectors.message);
  },
  60000,
);

// These were encrypted before v2 existed and must decrypt forever.
it("should still decrypt the frozen v1 message and file", async () => {
  const decryptionKey = await parseDecryptionKey(vectors.v1.decryptionKey);

  const decryptedText = await decryptionKey.decryptText(
    vectors.v1.encryptedText,
  );
  const decryptedFile = await decryptionKey.decryptFile(
    base64ToArrayBuffer(vectors.v1.encryptedFileBase64),
    "encrypted-hello.txt",
  );

  expect(decryptedText.content).toBe(vectors.message);
  expect(decryptedFile.name).toBe("hello.txt");
  expect(Buffer.from(decryptedFile.buffer).toString()).toBe(vectors.message);
}, 60000);

it.each([
  { keyVersion: 1, dataVersion: 2 },
  { keyVersion: 1, dataVersion: 3 },
  { keyVersion: 2, dataVersion: 1 },
  { keyVersion: 2, dataVersion: 3 },
  { keyVersion: 3, dataVersion: 1 },
  { keyVersion: 3, dataVersion: 2 },
])(
  "should say when a v$keyVersion key is given v$dataVersion data",
  async ({ keyVersion, dataVersion }) => {
    const examples = [vectors.v1, vectors.v2, vectors.v3];
    const decryptionKey = await parseDecryptionKey(
      examples[keyVersion - 1].decryptionKey,
    );
    const data = examples[dataVersion - 1];

    const textError = await decryptionKey
      .decryptText(data.encryptedText)
      .catch((error: unknown) => error);
    const fileError = await decryptionKey
      .decryptFile(base64ToArrayBuffer(data.encryptedFileBase64), "a.txt")
      .catch((error: unknown) => error);

    for (const error of [textError, fileError]) {
      expect(error).toBeInstanceOf(VersionMismatchError);
      expect((error as VersionMismatchError).keyVersion).toBe(keyVersion);
      expect((error as VersionMismatchError).dataVersion).toBe(dataVersion);
    }
  },
);

it("should reject text without a version", async () => {
  const decryptionKey = await parseDecryptionKey(vectors.v2.decryptionKey);

  await expect(decryptionKey.decryptText("not encrypted")).rejects.toThrow(
    "No version code in text",
  );
});

it("should reject keys of an unknown version", async () => {
  // "BA" decodes to a first byte of 4
  const unknownVersionKey = "BA" + vectors.v2.decryptionKey.substring(2);

  await expect(parseEncryptionKey(unknownVersionKey)).rejects.toThrow(
    "Unknown version code in key",
  );
  await expect(parseDecryptionKey(unknownVersionKey)).rejects.toThrow(
    "Unknown version code in key",
  );
});
