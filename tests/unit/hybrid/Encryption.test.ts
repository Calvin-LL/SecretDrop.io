import fs from "node:fs";
import path from "node:path";
import LZUTF8 from "lzutf8";
import { describe, expect, it } from "vitest";
import { base64ToBuffer, bufferToBase64 } from "@/core/base64";
import {
  generateHybridKeyPair,
  HybridDecryptionKey,
  HybridEncryptionKey,
} from "@/core/hybrid/keys";
import vectors from "../fixtures/vectors.json";

const message =
  "!#$%&()*MNOPQRSTUVWXYZ[]^_`abcdefghijklmnz{|}~☇☈☉☊☋☌☍☎☏☐☑☒☓☚☛☜☝☞☟☠☡☢☣☤☥买乱乲乳乴乵乶乷乸乹乺乻乼乽癩羅蘿螺裸邏樂洛烙珞落酪駱亂👩🏼‍🦯👩‍❤️‍👨👩‍❤️‍👩👨‍❤️‍👨👩‍❤️‍💋‍👨👩‍❤️‍💋‍👩👨‍👩‍👦👨‍❤️‍💋‍👨👨‍👩‍👧👩‍👩‍👧‍👧👩‍👦👗👮🏿‍♀️👮🏿👮🏽‍♂️";

function flipFirstBit(bytes: Uint8Array, index: number): void {
  bytes[index] ^= 1;
}

describe.each([2, 3] as const)("v%i", (version) => {
  it("should encrypt then decrypt string", async () => {
    const { encryptionKey, decryptionKey } = generateHybridKeyPair(version);

    const encryptedText = await encryptionKey.encryptText(message);
    const decryptedText = await decryptionKey.decryptText(
      encryptedText.content,
    );

    expect(encryptedText.name).toBe("encrypted.txt");
    expect(encryptedText.content.startsWith(`${version}.`)).toBe(true);
    expect(decryptedText.name).toBe("decrypted.txt");
    expect(decryptedText.content).toBe(message);
  });

  it("should encrypt then decrypt string and reconstruct keys from strings", async () => {
    const keyPair = generateHybridKeyPair(version);
    const encryptionKeyString = keyPair.encryptionKey.toString();
    const decryptionKeyString = keyPair.decryptionKey.toString();

    // the decryption link must stay short enough to save anywhere
    expect(decryptionKeyString.length).toBe(44);
    expect(encryptionKeyString.length).toBe(1623);

    const encryptionKey = HybridEncryptionKey.parse(
      version,
      encryptionKeyString,
    );
    const decryptionKey = HybridDecryptionKey.parse(
      version,
      decryptionKeyString,
    );

    expect(encryptionKey.toString()).toBe(encryptionKeyString);
    expect(decryptionKey.toString()).toBe(decryptionKeyString);

    const encryptedText = await encryptionKey.encryptText(message);
    const decryptedText = await decryptionKey.decryptText(
      encryptedText.content,
    );

    expect(decryptedText.content).toBe(message);
  });

  it("should encrypt then decrypt an empty string", async () => {
    const { encryptionKey, decryptionKey } = generateHybridKeyPair(version);

    const encryptedText = await encryptionKey.encryptText("");
    const decryptedText = await decryptionKey.decryptText(
      encryptedText.content,
    );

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
    const { encryptionKey, decryptionKey } = generateHybridKeyPair(version);

    const encryptedFile = await encryptionKey.encryptFile(fileBuffer, "a.jpg");
    const decryptedFile = await decryptionKey.decryptFile(
      encryptedFile.buffer,
      encryptedFile.name,
    );

    expect(encryptedFile.name).toBe("encrypted-a.jpg");
    expect(new Uint8Array(encryptedFile.buffer)[0]).toBe(version);
    expect(decryptedFile.name).toBe("a.jpg");
    expect(
      Buffer.from(decryptedFile.buffer).equals(Buffer.from(fileBuffer)),
    ).toBe(true);
  });

  it("should encrypt the same message differently every time", async () => {
    const { encryptionKey } = generateHybridKeyPair(version);

    const first = await encryptionKey.encryptText(message);
    const second = await encryptionKey.encryptText(message);

    expect(first.content).not.toBe(second.content);
  });

  it("should predict encrypted length from the payload before sealing", async () => {
    const { encryptionKey, decryptionKey } = generateHybridKeyPair(version);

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
      expect(payloadLength).toBe(
        version === 3
          ? LZUTF8.compress(text).byteLength
          : Buffer.byteLength(text),
      );
      expect(decryptedText.content).toBe(text);
    }
  });

  it("should not decrypt with another key", async () => {
    const { encryptionKey } = generateHybridKeyPair(version);
    const { decryptionKey: otherDecryptionKey } =
      generateHybridKeyPair(version);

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
    const { encryptionKey, decryptionKey } = generateHybridKeyPair(version);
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
    const keyPair = generateHybridKeyPair(version);
    const encryptionKeyString = keyPair.encryptionKey.toString();
    const decryptionKeyString = keyPair.decryptionKey.toString();

    // a truncated link is the most likely way a long encryption link breaks
    expect(() =>
      HybridEncryptionKey.parse(version, encryptionKeyString.slice(0, -4)),
    ).toThrow("Invalid key length");
    expect(() =>
      HybridEncryptionKey.parse(version, decryptionKeyString),
    ).toThrow("Invalid key length");
    expect(() =>
      HybridDecryptionKey.parse(version, encryptionKeyString),
    ).toThrow("Invalid key length");
    expect(() =>
      HybridDecryptionKey.parse(version, vectors.v1.decryptionKey),
    ).toThrow("Invalid version code in key");
  });

  it("should not encrypt to a malformed public key", async () => {
    const zeroKey = new Uint8Array(1217);
    zeroKey[0] = version;
    const encryptionKey = HybridEncryptionKey.parse(
      version,
      bufferToBase64(zeroKey),
    );

    await expect(encryptionKey.encryptText(message)).rejects.toThrow();
  });

  // Frozen examples pin the on-wire formats, including compressed text in v3.
  const example = version === 2 ? vectors.v2 : vectors.v3;
  it("should decrypt the frozen message and file", async () => {
    const decryptionKey = HybridDecryptionKey.parse(
      version,
      example.decryptionKey,
    );

    const decryptedText = await decryptionKey.decryptText(
      example.encryptedText,
    );
    const decryptedFile = await decryptionKey.decryptFile(
      new Uint8Array(Buffer.from(example.encryptedFileBase64, "base64")).buffer,
      "encrypted-hello.txt",
    );

    expect(decryptedText.content).toBe(
      version === 2 ? vectors.message : vectors.v3.message,
    );
    expect(decryptedFile.name).toBe("hello.txt");
    expect(Buffer.from(decryptedFile.buffer).toString()).toBe(vectors.message);
  });

  it("should derive the frozen encryption key layout", () => {
    const publicKey = new Uint8Array(base64ToBuffer(example.encryptionKey));

    // [version][ML-KEM-768 encapsulation key (1184)][X25519 public key (32)]
    expect(publicKey.length).toBe(1 + 1184 + 32);
    expect(publicKey[0]).toBe(version);
  });

  it("rejects a changed authentication tag on a message", async () => {
    const decryptionKey = HybridDecryptionKey.parse(
      version,
      example.decryptionKey,
    );
    const sealed = new Uint8Array(
      base64ToBuffer(example.encryptedText.slice(2)),
    );
    flipFirstBit(sealed, sealed.length - 1);
    await expect(
      decryptionKey.decryptText(`${version}.${bufferToBase64(sealed)}`),
    ).rejects.toThrow();
  });
});

it("compresses repeated text in v3 and leaves files at their original byte length before sealing", async () => {
  const message = "SecretDrop.io ".repeat(100);
  const v2 = generateHybridKeyPair(2);
  const v3 = generateHybridKeyPair(3);
  const original = await v2.encryptionKey.encryptText(message);
  const compressed = await v3.encryptionKey.encryptText(message);
  expect(compressed.content.length).toBeLessThan(original.content.length);
  expect((await v3.decryptionKey.decryptText(compressed.content)).content).toBe(
    message,
  );

  const file = new TextEncoder().encode(message).buffer;
  const v2File = await v2.encryptionKey.encryptFile(file, "text.txt");
  const v3File = await v3.encryptionKey.encryptFile(file, "text.txt");
  expect(v3File.buffer.byteLength).toBe(v2File.buffer.byteLength);
  expect(
    (await v3.decryptionKey.decryptFile(v3File.buffer, v3File.name)).buffer,
  ).toEqual(file);
});

it("keeps the v2 and v3 key derivation labels separate", async () => {
  const seed = new Uint8Array(base64ToBuffer(vectors.v2.decryptionKey));
  seed[0] = 3;
  const key = HybridDecryptionKey.parse(3, bufferToBase64(seed));
  const file = new Uint8Array(
    Buffer.from(vectors.v2.encryptedFileBase64, "base64"),
  );
  file[0] = 3;
  await expect(key.decryptFile(file.buffer, "test.bin")).rejects.toThrow();
});
