import ConfirmDialog from '@/components/ConfirmDialog.vue'

/**
 * Потвърждение в единния стил на приложението.
 * confirmDialog($q, { title, message, icon, tone: 'danger', okLabel, cancelLabel, prompt }).onOk(fn)
 */
export function confirmDialog($q, props) {
  return $q.dialog({ component: ConfirmDialog, componentProps: props })
}
