<script setup lang="ts">
defineProps<{
  type: "encrypt" | "decrypt";
}>();
</script>

<template>
  <aside class="legacy-key-warning" role="note">
    <span class="icon material-icons-round" aria-hidden="true">warning</span>
    <div>
      <h3>This is an older {{ type }}ion link</h3>
      <p v-if="type === 'encrypt'">
        It still works, but given reports from late 2026, what you encrypt with
        it may not be safe. Ask the person who gave you this link to generate a
        new one.
      </p>
      <p v-else>
        It still works, but given reports from late 2026, what was encrypted for
        it may not be safe.
        <a href="/" target="_blank" rel="noopener">Generate a new key pair</a>
        and share the new encryption link. Keep this link to decrypt what you
        already received.
      </p>
    </div>
  </aside>
</template>

<style lang="scss" scoped>
.legacy-key-warning {
  color: var(--color-ink);

  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 12px;

  margin-left: 8px;
  margin-right: 8px;
  margin-bottom: 16px;
  padding: 12px;

  border-radius: 16px;
  background-color: var(--color-caution-surface);

  & > .icon {
    flex-shrink: 0;

    color: var(--color-caution);
  }

  h3 {
    font-size: 1rem;
    font-weight: 500;
    margin-top: 2px;
    margin-bottom: 4px;
  }

  p {
    font-size: 0.9rem;
  }

  a {
    color: var(--color-link);
  }
}
</style>
