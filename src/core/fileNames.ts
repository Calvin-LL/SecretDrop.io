const ENCRYPTED_PREFIX = "encrypted-";

export function getEncryptedFileName(name: string): string {
  return name ? `${ENCRYPTED_PREFIX}${name}` : "encrypted";
}

export function getDecryptedFileName(name: string): string {
  return name ? name.replace(ENCRYPTED_PREFIX, "") : "decrypted";
}
