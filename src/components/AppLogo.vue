<template>
  <div class="app-logo row items-center no-wrap" :class="{ big }">
    <svg class="mark" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lg-cf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#b3a8ff" />
          <stop offset="1" stop-color="#4fe3c1" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="#1d1e45" />
      <path d="M20 50h24l-2-6H22zM24 42h16l-1-12 5-6-4-8h-6l-2 4-3-4h-5l3 6-4 6 3 4z" fill="url(#lg-cf)" />
      <circle cx="47" cy="15" r="5" fill="#ff8a7a" />
      <path d="M43 22l8-4" stroke="#ff8a7a" stroke-width="3" stroke-linecap="round" />
    </svg>
    <div v-if="!compact" class="font-display word">
      <span class="gradient-text">CHESS</span>
      <span class="fighter">FIGHTER</span>
    </div>
  </div>
</template>

<script setup>
defineProps({ big: Boolean, compact: Boolean })
</script>

<style scoped lang="scss">
.app-logo {
  gap: 10px;
  user-select: none;
}
.mark {
  width: 36px;
  height: 36px;
  filter: drop-shadow(0 6px 14px rgba(139, 124, 255, 0.45));
}
.word {
  font-weight: 800;
  font-size: 1.02rem;
  line-height: 1;
  letter-spacing: 0.04em;
  .fighter {
    color: #ffb3a7;
    margin-left: 4px;
  }
}
.big {
  gap: 16px;
  .mark {
    width: 64px;
    height: 64px;
  }
  .word {
    font-size: clamp(1.25rem, 6vw, 2rem);
  }
}
@media (max-width: 420px) {
  .big {
    gap: 10px;
    .mark {
      width: 48px;
      height: 48px;
    }
  }
}
</style>
