<script setup>
/**
 * Единна "обвивка" за всички диалози: заглавие с икона, бутон за затваряне,
 * съдържание и долен панел с бутони. Стиловете са в css/app.scss (.cf-dialog*).
 */
defineOptions({ inheritAttrs: false })
const model = defineModel({ type: Boolean, default: false })
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  icon: { type: String, default: '' },
  tone: { type: String, default: '' }, // '' | success | danger | warning
  accent: { type: String, default: '' }, // свой цвят на акцента
  width: { type: [Number, String], default: 520 },
  persistent: Boolean,
  noClose: Boolean,
  maximizeXs: Boolean,
  bodyClass: { type: String, default: '' },
})
const emit = defineEmits(['hide'])
</script>

<template>
  <q-dialog v-model="model" :persistent="persistent" :maximized="maximizeXs && $q.screen.xs" transition-show="jump-up" transition-hide="fade" @hide="emit('hide')">
    <q-card
      v-bind="$attrs"
      class="cf-dialog"
      :class="tone && 'tone-' + tone"
      :style="[{ width: typeof width === 'number' ? width + 'px' : width, maxWidth: '96vw' }, accent ? { '--dlg-accent': accent } : null]"
    >
      <div v-if="title || $slots.head || icon" class="cf-dialog__head">
        <slot name="icon">
          <div v-if="icon" class="cf-dialog__icon"><q-icon :name="icon" size="24px" /></div>
        </slot>
        <div class="col" style="min-width: 0">
          <slot name="head">
            <div class="cf-dialog__title">{{ title }}</div>
            <div v-if="subtitle" class="cf-dialog__sub">{{ subtitle }}</div>
          </slot>
        </div>
        <q-btn v-if="!noClose" v-close-popup flat round dense icon="close" class="cf-dialog__close self-start" />
      </div>
      <div class="cf-dialog__body" :class="bodyClass"><slot /></div>
      <div v-if="$slots.actions" class="cf-dialog__foot"><slot name="actions" /></div>
    </q-card>
  </q-dialog>
</template>
