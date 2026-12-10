<template>
  <q-page class="forge-page q-pa-md q-pa-md-lg">
    <h2 class="font-display title q-my-xs">{{ $t('forge.title') }}</h2>
    <div class="text-muted q-mb-lg">{{ $t('forge.sub', { max: MAX }) }}</div>

    <section v-if="!unlocked" class="glass q-pa-xl text-center" data-forge-locked>
      <q-icon name="lock" size="40px" class="text-muted" />
      <div class="q-mt-sm">{{ $t('forge.locked', { n: NEED, have: profile.learnedCombos.length }) }}</div>
      <q-btn unelevated no-caps class="cf-btn btn-glow q-mt-md" icon="school" :label="$t('school.title')" to="/school" />
    </section>

    <template v-else>
      <!-- моите комбота -->
      <section v-if="mine.length" class="mine q-mb-lg">
        <div v-for="c in mine" :key="c.id" class="glass card" :style="{ '--lc': c.color }" :data-custom="c.id">
          <div class="row items-center no-wrap">
            <div class="cf-dialog__icon" :style="{ '--dlg-accent': c.color }"><q-icon :name="c.icon" size="22px" /></div>
            <div class="q-ml-md col min-w-0">
              <div class="font-display name ellipsis">{{ c.name }}</div>
              <div class="text-caption text-muted">{{ $t('school.bonus', { n: c.bonus }) }}</div>
            </div>
            <q-toggle :model-value="c.on" color="secondary" @update:model-value="c.on = $event" />
            <q-btn flat round dense icon="edit" @click="edit(c)" />
            <q-btn flat round dense icon="delete" color="negative" @click="remove(c)" />
          </div>
          <div class="text-caption q-mt-sm">{{ describe(c) }}</div>
          <div class="chain row items-center q-mt-xs">
            <template v-for="(a, k) in c.chain" :key="k">
              <span class="link">{{ ACTIONS[a].name }}</span>
              <q-icon v-if="k < c.chain.length - 1" name="chevron_right" size="14px" class="text-muted" />
            </template>
          </div>
        </div>
      </section>

      <!-- редактор -->
      <section class="glass q-pa-lg editor" data-forge-editor>
        <div class="section-title q-mb-md">{{ draft.id ? $t('forge.edit') : $t('forge.new') }}</div>
        <div v-if="!draft.id && mine.length >= MAX" class="text-warning q-mb-md">{{ $t('forge.full', { max: MAX }) }}</div>
        <div class="row q-col-gutter-lg">
          <div class="col-12 col-md-6">
            <div class="label">{{ $t('forge.name') }}</div>
            <q-input v-model="draft.name" dense outlined maxlength="22" data-forge-name />
            <div class="label q-mt-md">{{ $t('forge.steps') }}</div>
            <div v-for="(st, i) in draft.steps" :key="i" class="step row items-center no-wrap q-mb-sm">
              <span class="num">{{ i + 1 }}</span>
              <q-select v-model="st.type" :options="stepOpts" emit-value map-options dense outlined class="col" :data-forge-step="i" />
              <q-checkbox v-if="i > 0" v-model="st.same" dense class="q-ml-sm" :label="$t('forge.same')" />
              <q-btn v-if="draft.steps.length > 2" flat round dense icon="close" @click="draft.steps.splice(i, 1)" />
            </div>
            <q-btn v-if="draft.steps.length < 3" flat dense no-caps icon="add" color="secondary" :label="$t('forge.addStep')" @click="draft.steps.push({ type: 'capture', same: false })" />
          </div>
          <div class="col-12 col-md-6">
            <div class="label">{{ $t('forge.chain') }}</div>
            <div v-for="(a, i) in draft.chain" :key="i" class="row items-center no-wrap q-mb-sm">
              <span class="num">{{ i + 1 }}</span>
              <q-select v-model="draft.chain[i]" :options="actOpts" emit-value map-options dense outlined class="col" />
            </div>
            <div class="label q-mt-md">{{ $t('forge.look') }}</div>
            <div class="row items-center q-gutter-xs">
              <button v-for="c in COLORS" :key="c" type="button" class="dot" :class="{ on: draft.color === c }" :style="{ background: c }" @click="draft.color = c" />
            </div>
            <div class="row items-center q-gutter-xs q-mt-sm">
              <q-btn v-for="ic in ICONS" :key="ic" flat round dense :icon="ic" :class="{ 'icon-on': draft.icon === ic }" @click="draft.icon = ic" />
            </div>
          </div>
        </div>
        <div class="preview q-mt-md row items-center no-wrap" :style="{ '--lc': draft.color }">
          <q-icon :name="draft.icon" size="22px" class="q-mr-sm" :style="{ color: draft.color }" />
          <div class="col">
            <div class="text-weight-bold">{{ draft.name || '…' }} · {{ $t('school.bonus', { n: bonus }) }}</div>
            <div class="text-caption text-muted">{{ describe({ pattern: pattern }) }}</div>
          </div>
        </div>
        <div class="row q-gutter-sm q-mt-md">
          <q-btn unelevated no-caps class="cf-btn btn-glow" icon="construction" :label="draft.id ? $t('forge.save') : $t('forge.create')" :disable="!valid" data-forge-create @click="save" />
          <q-btn v-if="draft.id" flat no-caps :label="$t('forge.cancel')" @click="reset" />
        </div>
        <div v-if="!valid && draft.name" class="text-caption text-warning q-mt-xs">{{ $t('forge.invalid') }}</div>
      </section>
    </template>
  </q-page>
</template>

<script setup>
/**
 * Ковачница на комбота: собствен мотив (2–3 хода) + верига от 3 удара.
 * Задейства се в битка като наученото комбо (веднъж на битка). Щетата зависи от трудността на мотива.
 */
import { reactive, computed } from 'vue'
import { useQuasar } from 'quasar'
import { useProfileStore } from '@/stores/profile'
import { ACTIONS } from '@/engine/combat'
import { uid } from '@/utils/format'
import { confirmDialog } from '@/utils/dialogs'
import { t } from '@/i18n'

defineOptions({ name: 'ForgePage' })
const $q = useQuasar()
const profile = useProfileStore()
const MAX = 3
const NEED = 3
const unlocked = computed(() => profile.learnedCombos.length >= NEED)
const mine = computed(() => profile.state.customCombos || [])

// видове стъпки: признак на хода + "тежест" (колко рядко се случва -> по-голяма щета)
const STEPS = {
  pawn: { spec: { piece: 'p' }, w: 0.3 },
  knight: { spec: { piece: 'n' }, w: 0.6 },
  bishop: { spec: { piece: 'b' }, w: 0.6 },
  rook: { spec: { piece: 'r' }, w: 0.7 },
  queen: { spec: { piece: 'q' }, w: 0.8 },
  king: { spec: { piece: 'k' }, w: 0.9 },
  develop: { spec: { develop: true }, w: 0.6 },
  center: { spec: { center: true }, w: 0.6 },
  capture: { spec: { capture: true }, w: 1 },
  check: { spec: { check: true }, w: 1.5 },
  castle: { spec: { castle: true }, w: 1.2 },
  hitsQueen: { spec: { hitsQueen: true }, w: 2 },
  seventh: { spec: { seventh: true }, w: 2 },
  fork: { spec: { fork: true }, w: 3 },
  pin: { spec: { pin: true }, w: 3 },
  promo: { spec: { promo: true }, w: 3 },
}
const ATTACKS = Object.keys(ACTIONS).filter((k) => ACTIONS[k].hits > 0)
const COLORS = ['#4fe3c1', '#7ab8ff', '#b98cff', '#ff8a7a', '#ffd36e', '#ff6b8b', '#9cff8a']
const ICONS = ['bolt', 'whatshot', 'auto_awesome', 'sports_mma', 'star', 'rocket_launch', 'water_drop', 'local_fire_department']

const stepOpts = computed(() => Object.keys(STEPS).map((k) => ({ value: k, label: t('forge.types.' + k) })))
const actOpts = computed(() => ATTACKS.map((k) => ({ value: k, label: ACTIONS[k].name })))

const blank = () => ({ id: null, name: '', steps: [{ type: 'check', same: false }, { type: 'capture', same: true }], chain: ['jab', 'hook', 'roundhouse'], color: COLORS[0], icon: ICONS[0] })
const draft = reactive(blank())
const reset = () => Object.assign(draft, blank())

const pattern = computed(() => draft.steps.map((s, i) => ({ ...STEPS[s.type].spec, ...(i > 0 && s.same ? { same: true } : {}) })))
const bonus = computed(() => Math.max(4, Math.min(10, Math.round(3 + draft.steps.reduce((n, s) => n + STEPS[s.type].w, 0)))))
// поне една стъпка, която не е "обикновен ход с фигура"
const valid = computed(() => draft.name.trim().length >= 2 && draft.steps.some((s) => STEPS[s.type].w >= 1) && (draft.id || mine.value.length < MAX))

function describe(c) {
  return (c.pattern || [])
    .map((sp) => {
      const k = Object.keys(STEPS).find((key) => JSON.stringify(STEPS[key].spec) === JSON.stringify(Object.fromEntries(Object.entries(sp).filter(([x]) => x !== 'same'))))
      return (k ? t('forge.types.' + k) : '?') + (sp.same ? ' (' + t('forge.sameShort') + ')' : '')
    })
    .join(' → ')
}
function save() {
  const c = { id: draft.id || 'c_' + uid(), name: draft.name.trim(), icon: draft.icon, color: draft.color, chain: [...draft.chain], bonus: bonus.value, pattern: pattern.value, steps: draft.steps.map((s) => ({ ...s })), on: true, custom: true }
  const list = [...mine.value.filter((x) => x.id !== c.id), c]
  profile.state.customCombos = list
  $q.notify({ type: 'positive', icon: 'construction', message: t('forge.saved', { name: c.name }) })
  reset()
}
function edit(c) {
  Object.assign(draft, { id: c.id, name: c.name, steps: (c.steps || []).map((s) => ({ ...s })), chain: [...c.chain], color: c.color, icon: c.icon })
}
function remove(c) {
  confirmDialog($q, { title: t('forge.delete'), message: c.name, icon: 'delete', tone: 'danger', okLabel: t('history.delete') }).onOk(() => {
    profile.state.customCombos = mine.value.filter((x) => x.id !== c.id)
  })
}
</script>

<style scoped lang="scss">
.title {
  font-size: clamp(1.6rem, 3.2vw, 2.3rem);
}
.min-w-0 {
  min-width: 0;
}
.label {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--cf-muted);
  margin-bottom: 8px;
}
.mine {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: 14px;
}
.card {
  padding: 14px;
  border-radius: 18px;
  border: 1px solid color-mix(in srgb, var(--lc) 30%, transparent);
  .name {
    font-weight: 800;
    color: var(--lc);
  }
}
.chain .link {
  padding: 2px 8px;
  border-radius: 99px;
  font-size: 0.7rem;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.06);
}
.num {
  width: 22px;
  font-weight: 800;
  color: var(--cf-muted);
}
.dot {
  all: unset;
  cursor: pointer;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid transparent;
  &.on {
    border-color: #fff;
  }
}
.icon-on {
  background: rgba(255, 255, 255, 0.12);
}
.preview {
  padding: 10px 14px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--lc) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--lc) 30%, transparent);
}
</style>
