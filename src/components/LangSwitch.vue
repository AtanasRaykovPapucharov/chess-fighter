<template>
  <div class="lang-switch" role="group" :aria-label="$t('common.lang')">
    <button v-for="l in ['bg', 'en']" :key="l" type="button" :class="{ on: locale === l }" @click="setLocale(l)">
      {{ l === 'bg' ? 'БГ' : 'EN' }}
    </button>
  </div>
</template>

<script setup>
import { locale, setLocale } from '@/i18n'
</script>

<style scoped lang="scss">
.lang-switch {
  display: inline-flex;
  padding: 3px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--cf-border);
  button {
    all: unset;
    cursor: pointer;
    padding: 3px 9px;
    border-radius: 9px;
    font-weight: 800;
    font-size: 0.72rem;
    color: var(--cf-muted);
    transition: all 0.15s;
    &.on {
      background: rgba(139, 124, 255, 0.35);
      color: #fff;
    }
  }
}
</style>
