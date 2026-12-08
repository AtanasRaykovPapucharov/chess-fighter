<script setup>
/** Избор на арена (с "случайна") */
import { ARENAS } from '@/fighter/environments'
import { sfx } from '@/fighter/sfx'

defineProps({ modelValue: { type: String, default: 'random' } })
const emit = defineEmits(['update:modelValue'])
const OPTIONS = [{ id: 'random', icon: 'casino', css: 'linear-gradient(135deg,#8b7cff,#4fe3c1 50%,#ff8a7a)' }, ...Object.entries(ARENAS).map(([id, a]) => ({ id, ...a }))]
function pick(id) {
  emit('update:modelValue', id)
  sfx.ui()
}
</script>

<template>
  <div class="arena-picker">
    <button v-for="o in OPTIONS" :key="o.id" type="button" class="arena" :class="{ on: modelValue === o.id }" @click="pick(o.id)">
      <div class="thumb" :style="{ background: o.css }">
        <q-icon :name="o.icon" size="26px" class="ico" />
      </div>
      <div class="name">{{ $t('arenas.' + o.id) }}</div>
    </button>
  </div>
</template>

<style scoped lang="scss">
.arena-picker {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
  gap: 8px;
}
.arena {
  all: unset;
  cursor: pointer;
  padding: 5px;
  border-radius: 14px;
  border: 2px solid transparent;
  background: rgba(255, 255, 255, 0.04);
  transition: all 0.15s;
  text-align: center;
  &:hover {
    transform: translateY(-1px);
    background: rgba(255, 255, 255, 0.08);
  }
  &.on {
    border-color: var(--cf-secondary);
    background: rgba(79, 227, 193, 0.08);
  }
}
.thumb {
  aspect-ratio: 1.6;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  box-shadow: inset 0 -16px 20px -10px rgba(0, 0, 0, 0.45);
}
.ico {
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.6));
}
.name {
  margin-top: 4px;
  font-size: 0.68rem;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
