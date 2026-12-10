<template>
  <q-page class="school-page q-pa-md q-pa-md-lg">
    <section class="hero glass q-pa-lg q-mb-lg">
      <div class="row items-center q-col-gutter-md">
        <div class="col-12 col-md">
          <div class="text-caption text-weight-bold text-secondary">{{ $t('school.progress', { n: learnedN, total: DRILLS.length, c: profile.learnedCombos.length, ct: COMBOS.length }) }}</div>
          <h1 class="font-display title q-my-xs">{{ $t('school.title') }}</h1>
          <div class="text-muted sub">{{ $t('school.sub') }}</div>
        </div>
        <div class="col-12 col-md-auto">
          <div class="progress-ring" :style="{ '--p': (learnedN / DRILLS.length) * 100 }">
            <div class="font-display">{{ learnedN }}/{{ DRILLS.length }}</div>
          </div>
        </div>
      </div>
      <div class="book-note row items-start no-wrap q-mt-md">
        <q-icon name="menu_book" size="20px" class="q-mr-sm text-accent" />
        <div><b>{{ $t('school.book') }}.</b> {{ $t('school.bookSub') }}</div>
      </div>
    </section>

    <!-- пъзели от собствените грешки -->
    <router-link to="/school/mistakes" class="mist-card glass row items-center no-wrap no-decoration" data-mist-card>
      <div class="cf-dialog__icon" style="--dlg-accent: #ff8a5b"><q-icon name="psychology" size="24px" /></div>
      <div class="q-ml-md col">
        <div class="text-weight-bold">{{ $t('mist.title') }}</div>
        <div class="text-caption text-muted">{{ $t('mist.cardSub') }}</div>
      </div>
      <q-btn round unelevated icon="arrow_forward" class="cf-btn btn-glow" />
    </router-link>

    <template v-for="g in DRILL_GROUPS" :key="g">
    <div class="group-title row items-center q-mt-lg q-mb-md">
      <q-icon :name="GROUP_ICON[g]" size="20px" class="q-mr-sm" />
      <span class="font-display">{{ $t('school.groups.' + g) }}</span>
      <span class="text-caption text-muted q-ml-sm">{{ groupDone(g) }}/{{ byGroup(g).length }}</span>
    </div>
    <div class="lessons">
      <router-link
        v-for="d in byGroup(g)"
        :key="d.id"
        :to="'/school/' + d.id"
        class="lesson glass no-decoration"
        :class="{ learned: profile.isDrillDone(d.id) }"
        :style="{ '--lc': comboOfDrill(d).color }"
        :data-drill="d.id"
      >
        <div class="row items-center no-wrap">
          <div class="num font-display">{{ DRILLS.indexOf(d) + 1 }}</div>
          <div class="cf-dialog__icon q-ml-sm" :style="{ '--dlg-accent': comboOfDrill(d).color }"><q-icon :name="comboOfDrill(d).icon" size="22px" /></div>
          <div class="q-ml-md col min-w-0">
            <div class="text-caption text-muted">{{ $t('drill.' + d.id + '.motif') }}</div>
            <div class="text-weight-bold lesson-title">{{ $t('drill.' + d.id + '.title') }}</div>
          </div>
          <StarRow :n="profile.state.combos?.[d.id]?.stars || 0" />
        </div>

        <div class="combo q-mt-md">
          <div class="row items-center no-wrap">
            <span class="combo-name font-display">{{ comboOfDrill(d).name }}</span>
            <q-space />
            <span class="bonus">{{ $t('school.bonus', { n: comboOfDrill(d).bonus }) }}</span>
          </div>
          <div class="chain row items-center q-mt-xs">
            <template v-for="(act, k) in comboOfDrill(d).chain" :key="k">
              <span class="link">{{ ACTIONS[act].name }}</span>
              <q-icon v-if="k < comboOfDrill(d).chain.length - 1" name="chevron_right" size="14px" class="text-muted" />
            </template>
          </div>
          <div class="text-caption q-mt-sm trigger"><b>{{ $t('school.trigger') }}:</b> {{ $t('combo.' + d.id) }}</div>
        </div>

        <div class="row items-center q-mt-md">
          <span v-if="profile.isDrillDone(d.id)" class="state ok"><q-icon name="check_circle" /> {{ $t('school.learned') }}</span>
          <span v-else-if="profile.isComboLearned(comboOfDrill(d).id)" class="state ok">{{ $t('school.comboKnown') }}</span>
          <span v-else class="state">{{ $t('school.notLearned') }}</span>
          <q-space />
          <q-btn v-if="profile.isDrillDone(d.id)" flat round dense icon="slow_motion_video" class="q-mr-xs" :data-drill-replay="d.id" @click.prevent.stop="router.push('/school/' + d.id + '?replay=1')">
            <q-tooltip>{{ $t('school.replay') }}</q-tooltip>
          </q-btn>
          <q-btn unelevated no-caps dense class="cf-btn go" :class="profile.isDrillDone(d.id) ? 'cf-btn--ghost' : 'btn-glow'" :icon-right="profile.isDrillDone(d.id) ? 'replay' : 'arrow_forward'" :label="profile.isDrillDone(d.id) ? $t('school.again') : $t('school.start')" />
        </div>
      </router-link>
    </div>
    </template>
  </q-page>
</template>

<script setup>
/** Школа на комбинациите: всички уроци + книгата с комботата */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import StarRow from '@/components/StarRow.vue'
import { useProfileStore } from '@/stores/profile'
import { DRILLS, DRILL_GROUPS, COMBOS, comboOfDrill } from '@/engine/combos'
import { ACTIONS } from '@/engine/combat'

defineOptions({ name: 'SchoolPage' })
const profile = useProfileStore()
const router = useRouter()
const GROUP_ICON = { open: 'flag', tactic: 'bolt', end: 'flag_circle' }
const byGroup = (g) => DRILLS.filter((d) => d.group === g)
const groupDone = (g) => byGroup(g).filter((d) => profile.isDrillDone(d.id)).length
const learnedN = computed(() => profile.drillsDone)
</script>

<style scoped lang="scss">
.title {
  font-size: clamp(1.6rem, 3.4vw, 2.4rem);
  line-height: 1.1;
}
.sub {
  max-width: 720px;
}
.min-w-0 {
  min-width: 0;
}
.progress-ring {
  width: 92px;
  height: 92px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 1.3rem;
  font-weight: 800;
  background:
    radial-gradient(circle, #1b1a40 58%, transparent 59%),
    conic-gradient(#4fe3c1 calc(var(--p) * 1%), rgba(255, 255, 255, 0.08) 0);
}
.book-note {
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  line-height: 1.45;
}
.mist-card {
  padding: 14px 16px;
  border-radius: 18px;
  color: inherit;
  text-decoration: none;
}
.group-title {
  font-size: 1.15rem;
  font-weight: 800;
}
.lessons {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 330px), 1fr));
  gap: 16px;
}
.lesson {
  display: flex;
  flex-direction: column;
  text-decoration: none;
  padding: 16px;
  border-radius: 20px;
  color: inherit;
  transition:
    transform 0.2s,
    box-shadow 0.2s;
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--lc) 45%, transparent);
  }
}
.lesson-title {
  line-height: 1.25;
}
.combo {
  flex: 1;
}
.num {
  width: 28px;
  text-align: center;
  font-size: 1.1rem;
  font-weight: 800;
  color: var(--cf-muted);
}
.combo {
  padding: 12px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--lc) 7%, rgba(255, 255, 255, 0.02));
  border: 1px solid color-mix(in srgb, var(--lc) 22%, transparent);
}
.lesson:not(.learned) .combo {
  filter: saturate(0.4);
}
.combo-name {
  font-weight: 800;
  color: var(--lc);
}
.bonus {
  font-size: 0.72rem;
  font-weight: 800;
  color: #ffd36e;
}
.chain {
  flex-wrap: wrap;
  gap: 4px 2px;
  .link {
    white-space: nowrap;
    padding: 2px 8px;
    border-radius: 99px;
    font-size: 0.7rem;
    font-weight: 700;
    background: rgba(255, 255, 255, 0.06);
  }
}
.trigger {
  line-height: 1.4;
  color: var(--cf-muted);
}
.state {
  font-size: 0.8rem;
  color: var(--cf-muted);
  &.ok {
    color: #4fe3c1;
    font-weight: 700;
  }
}
</style>
