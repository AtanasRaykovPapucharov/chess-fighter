/** Реактивно състояние на звука (споделено между хедъра и страницата Настройки) */
import { reactive } from 'vue'
import { sfx } from './sfx'

export const soundState = reactive({ muted: sfx.muted, music: sfx.musicOn, voice: sfx.voiceOn, vol: sfx.volumes })

export function setSound(k, v, { inBattle = false } = {}) {
  soundState[k] = v
  sfx.unlock()
  if (k === 'muted') sfx.setMuted(v)
  if (k === 'music') {
    sfx.setMusic(v)
    if (v && inBattle) sfx.startMusic()
  }
  if (k === 'voice') sfx.setVoice(v)
  if (!soundState.muted) sfx.ui()
}

export function setVolume(k, v) {
  soundState.vol[k] = v
  sfx.unlock()
  sfx.setVolume(k, v)
}
