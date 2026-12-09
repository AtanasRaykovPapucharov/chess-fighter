<template>
  <q-page class="page lic q-pa-md q-pa-md-lg">
    <div class="row items-center q-mb-md">
      <q-btn flat round icon="arrow_back" class="q-mr-sm" @click="back" />
      <h2 class="font-display title">{{ $t('lic.title') }}<span class="gradient-text">.</span></h2>
    </div>
    <p class="text-muted lead">{{ $t('lic.lead') }}</p>

    <!-- STOCKFISH -->
    <section class="glass q-pa-lg q-mb-lg" data-stockfish-license>
      <div class="row items-center no-wrap q-mb-md">
        <div class="cf-dialog__icon sf-icon"><q-icon name="memory" size="24px" /></div>
        <div class="q-ml-md col">
          <div class="section-title">Stockfish.js {{ SF.version }}</div>
          <div class="text-muted">{{ $t('lic.sfRole') }}</div>
        </div>
        <div class="chip-soft">GPL-3.0</div>
      </div>

      <div class="kv">
        <div>{{ $t('lic.program') }}</div>
        <div>Stockfish.js {{ SF.version }} ({{ SF.flavor }}), {{ $t('lic.basedOn') }} Stockfish 19</div>
        <div>{{ $t('lic.copyright') }}</div>
        <div>© T. Romstad, M. Costalba, J. Kiiski, G. Linscott {{ $t('lic.andOthers') }} (<a :href="E + 'AUTHORS.txt'" target="_blank">AUTHORS.txt</a>); © 2026 Chess.com, LLC; Nathan Rugg</div>
        <div>{{ $t('lic.license') }}</div>
        <div>GNU General Public License v3 – <a :href="E + 'LICENSE-GPL-3.0.txt'" target="_blank">LICENSE-GPL-3.0.txt</a></div>
        <div>{{ $t('lic.source') }}</div>
        <div>
          <a :href="E + 'source/stockfish.js-19.0.1-source.zip'" download data-source-link>stockfish.js-19.0.1-source.zip</a>
          ({{ $t('lic.sourceExact') }}) ·
          <a :href="E + 'source/BUILD-INSTRUCTIONS.md'" target="_blank">BUILD-INSTRUCTIONS.md</a>
        </div>
        <div>{{ $t('lic.upstream') }}</div>
        <div>
          <a :href="SF.url" target="_blank" rel="noopener">github.com/nmrugg/stockfish.js</a> (tag v19.0.1) ·
          <a :href="SF.upstream" target="_blank" rel="noopener">github.com/official-stockfish/Stockfish</a>
        </div>
        <div>{{ $t('lic.changes') }}</div>
        <div>{{ $t('lic.noChanges') }}</div>
        <div>{{ $t('lic.net') }}</div>
        <div>
          nn-61e7af4bb97d.nnue – Chris Bao (sscg13),
          <a href="https://tests.stockfishchess.org/nns?network_name=nn-61e7af4bb97d" target="_blank" rel="noopener">tests.stockfishchess.org</a>. {{ $t('lic.odbl') }}
          <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener">ODbL</a>.
        </div>
        <div>{{ $t('lic.separation') }}</div>
        <div>{{ $t('lic.separationText') }}</div>
        <div>{{ $t('lic.notice') }}</div>
        <div><a :href="E + 'NOTICE.md'" target="_blank">NOTICE.md</a></div>
      </div>

      <div class="q-mt-md text-caption text-muted">{{ $t('lic.rights') }}</div>

      <q-expansion-item class="gpl q-mt-md" icon="gavel" :label="$t('lic.fullText')" @show="loadGpl">
        <pre class="gpl-text">{{ gpl || $t('common.loading') }}</pre>
      </q-expansion-item>
    </section>

    <!-- ДРУГИ БИБЛИОТЕКИ -->
    <section class="glass q-pa-lg">
      <div class="section-title q-mb-md">{{ $t('lic.others') }}</div>
      <div class="libs">
        <div v-for="l in LIBS" :key="l.name" class="lib">
          <div class="text-weight-bold">{{ l.name }} <span class="text-muted">{{ l.version }}</span></div>
          <div class="text-caption text-muted">{{ l.license }} · <a :href="l.url" target="_blank" rel="noopener">{{ l.url.replace('https://', '') }}</a></div>
        </div>
      </div>
    </section>
  </q-page>
</template>

<script setup>
/** Лицензи на използвания софтуер (вкл. изискванията на GPL-3.0 за Stockfish) */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { STOCKFISH_INFO as SF } from '@/engine/stockfish'

defineOptions({ name: 'LicensesPage' })
const router = useRouter()
const E = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/') + 'engine/'
const gpl = ref('')

async function loadGpl() {
  if (gpl.value) return
  try {
    gpl.value = await (await fetch(E + 'LICENSE-GPL-3.0.txt')).text()
  } catch {
    gpl.value = 'https://www.gnu.org/licenses/gpl-3.0.txt'
  }
}
function back() {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

const LIBS = [
  { name: 'Vue', version: '3.5', license: 'MIT', url: 'https://github.com/vuejs/core' },
  { name: 'Vue Router', version: '5.6', license: 'MIT', url: 'https://github.com/vuejs/router' },
  { name: 'Pinia', version: '4.1', license: 'MIT', url: 'https://github.com/vuejs/pinia' },
  { name: 'Quasar', version: '2.36', license: 'MIT', url: 'https://github.com/quasarframework/quasar' },
  { name: 'three.js', version: 'r187', license: 'MIT', url: 'https://github.com/mrdoob/three.js' },
  { name: 'chess.js', version: '1.4 + 0.10', license: 'BSD-2-Clause', url: 'https://github.com/jhlywa/chess.js' },
  { name: 'gchessboard', version: '1.4', license: 'MIT', url: 'https://github.com/mganjoo/gchessboard' },
  { name: 'Manrope, Unbounded (Fontsource)', version: '5.3', license: 'OFL-1.1', url: 'https://github.com/fontsource/font-files' },
  { name: 'Material Icons', version: '', license: 'Apache-2.0', url: 'https://github.com/google/material-design-icons' },
]
</script>

<style scoped lang="scss">
.title {
  font-size: clamp(1.8rem, 4vw, 2.6rem);
  margin: 0;
  line-height: 1.1;
}
.lead {
  max-width: 820px;
}
.sf-icon {
  --dlg-accent: #4fe3c1;
}
.kv {
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 10px 18px;
  font-size: 0.9rem;
  > div:nth-child(odd) {
    color: var(--cf-muted);
    font-weight: 700;
  }
}
a {
  color: #8fe9d4;
}
.gpl {
  border-radius: 14px;
  background: rgba(0, 0, 0, 0.18);
}
.gpl-text {
  max-height: 420px;
  overflow: auto;
  white-space: pre-wrap;
  font-size: 0.75rem;
  padding: 12px 16px;
  margin: 0;
}
.libs {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}
.lib {
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
}
@media (max-width: 700px) {
  .kv {
    grid-template-columns: 1fr;
    gap: 2px;
    > div:nth-child(even) {
      margin-bottom: 10px;
    }
  }
}
</style>
