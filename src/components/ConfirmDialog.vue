<script setup>
/**
 * Диалог за потвърждение в единния стил (замества стандартния $q.dialog).
 * Използва се през utils/dialogs.js -> confirmDialog($q, {...}).onOk(...)
 */
import { ref } from 'vue'
import { useDialogPluginComponent } from 'quasar'

const props = defineProps({
  title: String,
  message: String,
  icon: { type: String, default: 'help' },
  tone: { type: String, default: '' },
  okLabel: String,
  cancelLabel: String,
  prompt: Boolean, // поле за въвеждане (напр. потвърждение с потребителско име)
  promptLabel: String,
})
defineEmits([...useDialogPluginComponent.emits])
const { dialogRef, onDialogHide, onDialogOK, onDialogCancel } = useDialogPluginComponent()
const text = ref('')
const ok = () => onDialogOK(props.prompt ? text.value : true)
</script>

<template>
  <q-dialog ref="dialogRef" transition-show="jump-up" transition-hide="fade" @hide="onDialogHide">
    <q-card class="cf-dialog" :class="tone && 'tone-' + tone" style="width: 440px; max-width: 94vw" data-confirm>
      <div class="cf-dialog__head">
        <div class="cf-dialog__icon"><q-icon :name="icon" size="24px" /></div>
        <div class="col">
          <div class="cf-dialog__title">{{ title }}</div>
        </div>
        <q-btn flat round dense icon="close" class="cf-dialog__close self-start" @click="onDialogCancel" />
      </div>
      <div class="cf-dialog__body">
        <div class="text-body2" style="line-height: 1.55">{{ message }}</div>
        <q-input v-if="prompt" v-model="text" outlined dense autofocus class="q-mt-md" :label="promptLabel" @keyup.enter="ok" />
      </div>
      <div class="cf-dialog__foot">
        <q-btn unelevated no-caps class="cf-btn cf-btn--ghost" :label="cancelLabel" @click="onDialogCancel" />
        <q-btn unelevated no-caps class="cf-btn" :class="tone === 'danger' ? 'cf-btn--danger' : 'btn-glow'" :label="okLabel" data-ok @click="ok" />
      </div>
    </q-card>
  </q-dialog>
</template>
