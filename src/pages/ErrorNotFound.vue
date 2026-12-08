<template>
  <div class="fullscreen flex flex-center text-center q-pa-md">
    <div>
      <div class="font-display big gradient-text">404</div>
      <div class="text-h6 q-mb-lg">{{ $t('notFound.text') }}</div>
      <q-btn class="soft-btn btn-glow" unelevated no-caps to="/" :label="$t('notFound.back')" />
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'ErrorNotFound' })
</script>

<style scoped>
.big {
  font-size: 28vh;
  font-weight: 800;
  line-height: 1;
}
</style>
