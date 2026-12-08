<template>
  <div class="fullscreen flex flex-center text-center q-pa-md">
    <div>
      <div class="font-display big gradient-text">404</div>
      <div class="text-h6 q-mb-lg">Тази фигура е извън дъската.</div>
      <q-btn class="soft-btn btn-glow" unelevated no-caps to="/" label="Обратно в арената" />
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
