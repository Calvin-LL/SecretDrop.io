import { uint8ToBuffer } from "../helpers";

export const V1_VERSION_CODE: number = 1;
export const V1_VERSION_CODE_STRING = V1_VERSION_CODE.toString();
export const V1_VERSION_CODE_BUFFER = uint8ToBuffer(V1_VERSION_CODE);

// One-time public key, PBKDF2 salt, IV and AES-GCM tag, in bytes.
export const V1_SEAL_OVERHEAD = 32 + 16 + 12 + 16;
