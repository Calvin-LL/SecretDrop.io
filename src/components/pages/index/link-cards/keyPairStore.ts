import { generateKeyPair } from "@/core";

const keyPair = import.meta.env.SSR ? undefined : generateKeyPair();

export const publicKeyString = keyPair?.encryptionKey.toString() ?? "";
export const privateKeyString = keyPair?.decryptionKey.toString() ?? "";
