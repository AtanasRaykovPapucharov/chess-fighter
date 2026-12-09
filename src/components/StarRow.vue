<script setup>
/** До 3 звезди за противник: победа · без груба грешка · с нокаут */
defineProps({ n: { type: Number, default: 0 }, size: { type: String, default: '16px' } })
</script>

<template>
  <div class="stars" :title="$t('stars.hint')">
    <q-icon v-for="i in 3" :key="i" :name="i <= n ? 'star' : 'star_border'" :size="size" :class="{ on: i <= n }" />
  </div>
</template>

<style scoped>
.stars {
  display: inline-flex;
  gap: 1px;
  color: rgba(255, 255, 255, 0.25);
}
.on {
  color: #ffd36e;
  filter: drop-shadow(0 0 4px rgba(255, 211, 110, 0.6));
}
</style>
