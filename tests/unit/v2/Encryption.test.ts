import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { base64ToBuffer, bufferToBase64 } from "@/core/base64";
import {
  generateV2KeyPair,
  V2DecryptionKey,
  V2EncryptionKey,
} from "@/core/v2/keys";
import vectors from "../fixtures/vectors.json";

const message =
  "!#$%&()*MNOPQRSTUVWXYZ[]^_`abcdefghijklmnz{|}~☇☈☉☊☋☌☍☎☏☐☑☒☓☚☛☜☝☞☟☠☡☢☣☤☥买乱乲乳乴乵乶乷乸乹乺乻乼乽癩羅蘿螺裸邏樂洛烙珞落酪駱亂👩🏼‍🦯👩‍❤️‍👨👩‍❤️‍👩👨‍❤️‍👨👩‍❤️‍💋‍👨👩‍❤️‍💋‍👩👨‍👩‍👦👨‍❤️‍💋‍👨👨‍👩‍👧👩‍👩‍👧‍👧👩‍👦👗👮🏿‍♀️👮🏿👮🏽‍♂️";

function flipFirstBit(bytes: Uint8Array, index: number): void {
  bytes[index] ^= 1;
}

it("should encrypt then decrypt string", async () => {
  const { encryptionKey, decryptionKey } = generateV2KeyPair();

  const encryptedText = await encryptionKey.encryptText(message);
  const decryptedText = await decryptionKey.decryptText(encryptedText.content);

  expect(encryptedText.name).toBe("encrypted.txt");
  expect(encryptedText.content.startsWith("2.")).toBe(true);
  expect(decryptedText.name).toBe("decrypted.txt");
  expect(decryptedText.content).toBe(message);
});

it("should encrypt then decrypt string and reconstruct keys from strings", async () => {
  const keyPair = generateV2KeyPair();
  const encryptionKeyString = keyPair.encryptionKey.toString();
  const decryptionKeyString = keyPair.decryptionKey.toString();

  // the decryption link must stay short enough to save anywhere
  expect(decryptionKeyString.length).toBe(44);
  expect(encryptionKeyString.length).toBe(1623);

  const encryptionKey = V2EncryptionKey.parse(encryptionKeyString);
  const decryptionKey = V2DecryptionKey.parse(decryptionKeyString);

  expect(encryptionKey.toString()).toBe(encryptionKeyString);
  expect(decryptionKey.toString()).toBe(decryptionKeyString);

  const encryptedText = await encryptionKey.encryptText(message);
  const decryptedText = await decryptionKey.decryptText(encryptedText.content);

  expect(decryptedText.content).toBe(message);
});

it("should encrypt then decrypt an empty string", async () => {
  const { encryptionKey, decryptionKey } = generateV2KeyPair();

  const encryptedText = await encryptionKey.encryptText("");
  const decryptedText = await decryptionKey.decryptText(encryptedText.content);

  expect(decryptedText.content).toBe("");
});

it("should encrypt then decrypt file", async () => {
  const fileBuffer = new Uint8Array(
    fs.readFileSync(
      path.join(
        __dirname,
        "../v1/fixtures/Macaca_nigra_self-portrait_large.jpg",
      ),
    ),
  ).buffer;
  const { encryptionKey, decryptionKey } = generateV2KeyPair();

  const encryptedFile = await encryptionKey.encryptFile(fileBuffer, "a.jpg");
  const decryptedFile = await decryptionKey.decryptFile(
    encryptedFile.buffer,
    encryptedFile.name,
  );

  expect(encryptedFile.name).toBe("encrypted-a.jpg");
  expect(new Uint8Array(encryptedFile.buffer)[0]).toBe(2);
  expect(decryptedFile.name).toBe("a.jpg");
  expect(
    Buffer.from(decryptedFile.buffer).equals(Buffer.from(fileBuffer)),
  ).toBe(true);
});

it("should encrypt the same message differently every time", async () => {
  const { encryptionKey } = generateV2KeyPair();

  const first = await encryptionKey.encryptText(message);
  const second = await encryptionKey.encryptText(message);

  expect(first.content).not.toBe(second.content);
});

it("should use UTF-8 bytes to predict encrypted length before sealing", async () => {
  const { encryptionKey, decryptionKey } = generateV2KeyPair();

  for (const text of ["", "a", "ab", "abc", "a".repeat(1001), message]) {
    let predicted: number | undefined;
    const pending = encryptionKey.encryptText(text, (length) => {
      predicted = length;
    });
    expect(predicted).toBeDefined();
    const encryptedText = await pending;
    expect(predicted).toBe(encryptedText.content.length);
    let payloadLength: number | undefined;
    const decryptedText = await decryptionKey.decryptText(
      encryptedText.content,
      (bytes) => {
        payloadLength = bytes;
      },
    );
    expect(payloadLength).toBe(Buffer.byteLength(text));
    expect(decryptedText.content).toBe(text);
  }
});

it("should not decrypt with another key", async () => {
  const { encryptionKey } = generateV2KeyPair();
  const { decryptionKey: otherDecryptionKey } = generateV2KeyPair();

  const encryptedText = await encryptionKey.encryptText(message);
  const encryptedFile = await encryptionKey.encryptFile(
    new Uint8Array([1, 2, 3]).buffer,
    "a.bin",
  );

  await expect(
    otherDecryptionKey.decryptText(encryptedText.content),
  ).rejects.toThrow();
  await expect(
    otherDecryptionKey.decryptFile(encryptedFile.buffer, encryptedFile.name),
  ).rejects.toThrow();
});

it("should not decrypt anything that was tampered with", async () => {
  const { encryptionKey, decryptionKey } = generateV2KeyPair();
  const encryptedFile = await encryptionKey.encryptFile(
    new Uint8Array([1, 2, 3]).buffer,
    "a.bin",
  );
  const length = encryptedFile.buffer.byteLength;

  // one byte each in the ML-KEM ciphertext, the X25519 ciphertext, the nonce,
  // the encrypted data and the authentication tag
  for (const index of [1, 1100, 1125, length - 17, length - 1]) {
    const tampered = new Uint8Array(encryptedFile.buffer.slice(0));
    flipFirstBit(tampered, index);

    await expect(
      decryptionKey.decryptFile(tampered.buffer, encryptedFile.name),
    ).rejects.toThrow();
  }

  await expect(
    decryptionKey.decryptFile(
      encryptedFile.buffer.slice(0, length - 1),
      encryptedFile.name,
    ),
  ).rejects.toThrow();
  await expect(
    decryptionKey.decryptFile(encryptedFile.buffer.slice(0, 100), "a.bin"),
  ).rejects.toThrow();
});

it("should reject keys of the wrong length or version", () => {
  const keyPair = generateV2KeyPair();
  const encryptionKeyString = keyPair.encryptionKey.toString();
  const decryptionKeyString = keyPair.decryptionKey.toString();

  // a truncated link is the most likely way a long encryption link breaks
  expect(() => V2EncryptionKey.parse(encryptionKeyString.slice(0, -4))).toThrow(
    "Invalid key length",
  );
  expect(() => V2EncryptionKey.parse(decryptionKeyString)).toThrow(
    "Invalid key length",
  );
  expect(() => V2DecryptionKey.parse(encryptionKeyString)).toThrow(
    "Invalid key length",
  );
  expect(() => V2DecryptionKey.parse(vectors.v1.decryptionKey)).toThrow(
    "Invalid version code in key",
  );
});

it("should not encrypt to a malformed public key", async () => {
  const zeroKey = new Uint8Array(1217);
  zeroKey[0] = 2;
  const encryptionKey = V2EncryptionKey.parse(bufferToBase64(zeroKey));

  await expect(encryptionKey.encryptText(message)).rejects.toThrow();
});

// These were encrypted once and must decrypt forever: they pin the v2 format.
it("should decrypt the frozen v2 message and file", async () => {
  const decryptionKey = V2DecryptionKey.parse(vectors.v2.decryptionKey);

  const decryptedText = await decryptionKey.decryptText(
    vectors.v2.encryptedText,
  );
  const decryptedFile = await decryptionKey.decryptFile(
    new Uint8Array(Buffer.from(vectors.v2.encryptedFileBase64, "base64"))
      .buffer,
    "encrypted-hello.txt",
  );

  expect(decryptedText.content).toBe(vectors.message);
  expect(decryptedFile.name).toBe("hello.txt");
  expect(Buffer.from(decryptedFile.buffer).toString()).toBe(vectors.message);
});

it("should derive the frozen v2 encryption key layout", () => {
  const publicKey = new Uint8Array(base64ToBuffer(vectors.v2.encryptionKey));

  // [version][ML-KEM-768 encapsulation key (1184)][X25519 public key (32)]
  expect(publicKey.length).toBe(1 + 1184 + 32);
  expect(publicKey[0]).toBe(2);
});
