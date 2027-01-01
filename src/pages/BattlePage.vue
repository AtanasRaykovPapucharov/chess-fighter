<template>
  <q-page ref="pageRef" class="battle-page q-pa-sm q-pa-md-md" :class="'m-' + battleMode">
    <BattleLayout v-if="a" ref="layoutRef" landscape>
      <template #arena="{ mobile, mode }">
      <!-- 3D АРЕНА -->
      <div class="arena-area" :class="{ collapsed: mode === 'phone' && arenaSmall }">
        <q-btn v-if="mode === 'phone'" round dense unelevated size="sm" :icon="arenaSmall ? 'unfold_more' : 'unfold_less'" class="arena-toggle" data-arena-toggle @click="arenaSmall = !arenaSmall" />
        <FighterArena ref="arenaRef" :player-colors="profile.state.colors" :bot-colors="bot.colors" :arena-id="a.arenaId || 'temple'" :player-style="profile.state.style || 'mixed'" :bot-style="bot.style || 'mixed'" :player-look="profile.state.look" :bot-look="bot.look" :fight="fightCfg" :danger="dangerOn">
          <BattleHud
            :left="{ name: playerName, sub: hudSub('player'), colors: profile.state.colors, fstyle: profile.state.style, look: profile.state.look, ...hud.player }"
            :right="{ name: botName, sub: hudSub('bot'), colors: bot.colors, fstyle: bot.style, look: bot.look, thinking, ...hud.bot }"
            :center="centerLabel"
            :center-sub="a.clock ? $t('battle.minMove', { m: a.minutes, n: moveNo }) : $t('battle.move', { n: moveNo })"
            :mode="modeChip"
          />
          <div v-if="backlog > 1" class="backlog chip-soft"><q-icon name="fast_forward" /> ×{{ backlog }}</div>
        </FighterArena>
      </div>

      <!-- ИНФО + ХОДОВЕ -->
      <div v-if="!mobile" class="info-area">
        <div v-if="a.friendly" class="bet glass q-pa-md q-mb-md row items-center no-wrap">
          <q-icon :name="a.training ? 'school' : 'handshake'" size="32px" color="warning" />
          <div class="q-ml-md col">
            <div class="font-display text-weight-bold">{{ a.local ? $t('local.title') : a.gauntlet ? $t('gauntlet.title') + ' · ' + (a.gauntlet.idx + 1) + '/' + a.gauntlet.total : a.training ? $t('train.title') : $t('bet.friendly') }}</div>
            <div class="text-caption text-muted">{{ a.local ? $t('local.sub') : a.gauntlet ? $econ.on ? $t('gauntlet.sub', { n: GAUNTLET_PRIZE, coin: $coin(a.coin) }) : $t('gauntlet.subOff') : a.training ? $t('train.info') : $t('bet.friendlyInfo') }}</div>
          </div>
        </div>
        <div v-else class="bet glass q-pa-md q-mb-md row items-center no-wrap">
          <CoinIcon :coin="a.coin" :size="36" />
          <div class="q-ml-md col">
            <div class="text-caption text-muted">{{ $t('battle.stake') }}</div>
            <div class="font-display text-weight-bold">{{ fmtNum(a.stake, coinMeta.decimals) }} {{ $coin(a.coin) }}</div>
          </div>
          <div class="text-right">
            <div class="text-caption text-muted">{{ $t('battle.win', { m: a.multiplier }) }}</div>
            <div class="font-display text-positive text-weight-bold">+{{ fmtNum(a.stake * a.multiplier, coinMeta.decimals) }}</div>
          </div>
        </div>
        <div class="feed-card glass q-pa-sm">
          <MoveFeed :log="a.log" :player-name="playerName" :bot-name="botName" :show-quality="fightCfg.quality" :opening="opening" />
        </div>
      </div>
      </template>
      <template #board="{ mobile, mode, ctlTo }">
      <!-- ДЪСКА -->
      <div class="board-area">
        <!-- лента над дъската: фиксирана височина, без "скачане" на дъската; на легнал телефон – под арената -->
        <Teleport defer :to="ctlTo" :disabled="mode !== 'land'">
        <div class="status-bar glass row items-center no-wrap" data-status>
          <q-btn v-if="mode === 'land'" flat round dense icon="arrow_back" class="tool" to="/" data-home>
            <q-tooltip>{{ $t('nav.arena') }}</q-tooltip>
          </q-btn>
          <span class="turn-dot" :class="statusClass" />
          <span class="status-text text-weight-bold q-ml-sm ellipsis">{{ statusText }}</span>
          <q-space />
          <TouchLockBtn kind="board" />
          <div class="tools row items-center no-wrap">
            <q-btn v-if="a.training" flat dense no-caps icon="undo" class="tool" :label="$q.screen.gt.md ? $t('train.undo') : ''" :disable="!canUndo" data-undo @click="undoMove">
              <q-tooltip>{{ $t('train.undo') }} (U)</q-tooltip>
            </q-btn>
            <q-btn flat dense no-caps icon="lightbulb" class="tool" :disable="!myTurn || !hintsLeft || hintLoading" :loading="hintLoading" data-hint @click="getHint">
              <span v-if="$q.screen.gt.md" class="q-ml-xs">{{ $t('daily.hint') }}</span>
              <q-badge floating rounded color="secondary" text-color="dark" :label="hintsLeft" />
              <q-tooltip>{{ $t('battle.hint', { n: hintsLeft }) }} (H)</q-tooltip>
            </q-btn>
            <q-btn flat round dense class="tool" :icon="a.charge?.used ? 'flash_off' : 'flash_on'" :color="a.charge?.piece && !a.charge.used ? 'warning' : a.charge?.used ? 'grey-7' : undefined" :disable="a.status !== 'playing' || ended || !!a.charge?.used" data-charge>
              <q-tooltip>{{ a.charge?.used ? $t('charge.used') : a.charge?.piece ? $t('charge.armed', { p: $t('piece.' + a.charge.piece) }) : $t('charge.title') }}</q-tooltip>
              <q-menu anchor="bottom right" self="top right" :offset="[0, 8]">
                <div class="q-pa-md" style="width: 300px">
                  <div class="text-weight-bold q-mb-xs">{{ $t('charge.title') }}</div>
                  <div class="text-caption text-muted q-mb-sm">{{ $t('charge.hint') }}</div>
                  <div class="row q-gutter-xs">
                    <q-btn v-for="p in ['p', 'n', 'b', 'r', 'q']" :key="p" v-close-popup unelevated no-caps dense class="cf-btn cf-btn--ghost" :class="{ 'btn-glow': a.charge?.piece === p }" :label="$t('piece.' + p)" :data-charge-piece="p" @click="armCharge(p)" />
                  </div>
                </div>
              </q-menu>
            </q-btn>
            <!-- всичко останало – в едно меню -->
            <!-- цял екран: битка или само дъската -->
            <q-btn v-if="fsMode" flat round dense class="tool" icon="fullscreen_exit" data-fs-exit @click="exitFullscreen">
              <q-tooltip>{{ $t('fs.exit') }} (Esc)</q-tooltip>
            </q-btn>
            <q-btn v-else flat round dense class="tool" icon="fullscreen" data-fs>
              <q-tooltip>{{ $t('fs.title') }}</q-tooltip>
              <q-menu anchor="bottom right" self="top right" :offset="[0, 8]">
                <q-list style="min-width: 220px">
                  <q-item v-close-popup clickable data-fs-battle @click="enterFullscreen('battle')">
                    <q-item-section avatar><q-icon name="fit_screen" /></q-item-section>
                    <q-item-section>{{ $t('fs.battle') }}</q-item-section>
                    <q-item-section side><span class="kbd">Z</span></q-item-section>
                  </q-item>
                  <q-item v-close-popup clickable data-fs-board @click="enterFullscreen('board')">
                    <q-item-section avatar><q-icon name="grid_on" /></q-item-section>
                    <q-item-section>{{ $t('fs.board') }}</q-item-section>
                    <q-item-section side><span class="kbd">B</span></q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
            <q-btn flat round dense class="tool" icon="more_horiz" data-more>
              <q-tooltip>{{ $t('battle.more') }}</q-tooltip>
              <q-menu anchor="bottom right" self="top right" :offset="[0, 8]">
                <q-list style="min-width: 260px" class="q-py-xs">
                  <q-item tag="label" clickable>
                    <q-item-section avatar><q-icon name="grading" /></q-item-section>
                    <q-item-section>{{ $t('fight.quality') }}</q-item-section>
                    <q-item-section side><q-toggle v-model="profile.state.fight.quality" dense color="secondary" data-quality-quick /></q-item-section>
                  </q-item>
                  <q-item v-close-popup clickable @click="flipped = !flipped">
                    <q-item-section avatar><q-icon name="swap_vert" /></q-item-section>
                    <q-item-section>{{ $t('battle.flip') }}</q-item-section>
                    <q-item-section side><span class="kbd">F</span></q-item-section>
                  </q-item>
                  <q-item v-close-popup clickable @click="fightDlg = true">
                    <q-item-section avatar><q-icon name="tune" /></q-item-section>
                    <q-item-section>{{ $t('settings.fight') }}</q-item-section>
                  </q-item>
                  <q-item v-close-popup clickable @click="designDlg = true">
                    <q-item-section avatar><q-icon name="palette" /></q-item-section>
                    <q-item-section>{{ $t('battle.design') }}</q-item-section>
                  </q-item>
                  <template v-if="!$q.platform.has.touch">
                  <q-separator spaced />
                  <q-item-label header class="q-py-xs">{{ $t('battle.keys') }}</q-item-label>
                  <q-item v-for="k in KEYS" :key="k[0]" dense class="text-caption">
                    <q-item-section avatar class="kbd-col"><span class="kbd">{{ k[0] }}</span></q-item-section>
                    <q-item-section>{{ $t('keys.' + k[1]) }}</q-item-section>
                  </q-item>
                  </template>
                </q-list>
              </q-menu>
            </q-btn>
            <q-btn flat dense no-caps icon="flag" color="negative" class="tool" :label="$q.screen.gt.sm ? $t('battle.resign') : ''" :disable="a.status !== 'playing' || ended" @click="resign" />
          </div>
        </div>
        </Teleport>

        <Teleport defer :to="ctlTo" :disabled="mode !== 'land'">
        <ChessClock
          v-if="a.clock"
          class="clock-top"
          :compact="mobile"
          :ms="clock[botColor]"
          :initial="a.clock.initial"
          :active="clockRunning && sideToMove === botColor"
          :name="botName"
          :colors="bot.colors"
          :fstyle="bot.style"
          :look="bot.look"
          :side="botColor"
          :thinking="thinking"
        />
        </Teleport>

        <div class="row no-wrap board-row">
          <EvalBar v-if="fightCfg.evalBar" class="q-mr-sm" :cp="a.evalWhite" :mate-in="a.mateIn" :flipped="orientation === 'black'" />
          <!-- "само дъската" на цял екран: дъската се мести в <body> (над всичко), компонентът остава същият -->
          <Teleport to="body" :disabled="fsMode !== 'board'">
          <div class="col board-holder" :class="{ 'my-turn': myTurn && started, premoving: premoveMode }">
            <!-- цял екран "само дъската": лента със статус, часовници и изход -->
            <div v-if="fsMode === 'board'" class="fs-bar row items-center no-wrap" data-fs-bar>
              <span class="turn-dot" :class="statusClass" />
              <span class="text-weight-bold q-ml-sm ellipsis col">{{ statusText }}</span>
              <span v-if="a.clock" class="fs-clock" :class="{ on: sideToMove !== a.playerColor }">{{ botName }} {{ fmtClockMs(clock[botColor]) }}</span>
              <span v-if="a.clock" class="fs-clock" :class="{ on: sideToMove === a.playerColor }">{{ playerName }} {{ fmtClockMs(clock[a.playerColor]) }}</span>
              <q-btn flat round dense icon="fullscreen_exit" class="q-ml-sm" @click="exitFullscreen"><q-tooltip>{{ $t('fs.exit') }} (Esc)</q-tooltip></q-btn>
            </div>
            <q-chip v-if="premove" dense removable color="info" text-color="dark" icon="schedule" class="premove-chip" @remove="premove = null">
              {{ premove.from }}→{{ premove.to }}
            </q-chip>
            <!-- свободна подредба: редуване при поставянето на фигурите от първия ред -->
            <PlacementBoard
              v-if="setupActive"
              :setup="a.setup"
              :orientation="orientation"
              :human-sides="setupHumans"
              :busy="botPlacing"
              :last-placed="lastPlaced"
              :theme="boardCfg.theme"
              :pieces="boardCfg.pieces"
              :speed="boardCfg.speed"
              :coords="boardCfg.coords"
              @place="onPlace"
            />
            <ChessBoard
              v-else
              :fen="fen"
              :orientation="orientation"
              :turn="local ? (sideToMove === 'b' ? 'black' : 'white') : orientation"
              :interactive="myTurn || premoveMode"
              :premove="premoveMode"
              :premove-squares="premove"
              :legal-moves="legalMoves"
              :last-move="a.lastMove"
              :check-square="checkSquare"
              :badge="fightCfg.quality ? badge : null"
              :hint="hint"
              :theme="boardCfg.theme"
              :pieces="boardCfg.pieces"
              :speed="boardCfg.speed"
              :coords="boardCfg.coords"
              :mate="mateInfo"
              @move="onPlayerMove"
              @premove="setPremove"
            />
          </div>
          </Teleport>
        </div>

        <Teleport defer :to="ctlTo" :disabled="mode !== 'land'">
        <ChessClock
          v-if="a.clock"
          class="clock-bottom"
          :compact="mobile"
          :ms="clock[a.playerColor]"
          :initial="a.clock.initial"
          :active="clockRunning && sideToMove === a.playerColor"
          :name="playerName"
          :colors="profile.state.colors"
          :fstyle="profile.state.style"
          :look="profile.state.look"
          :side="a.playerColor"
        />
        </Teleport>
      </div>

      <!-- ИНФО + ХОДОВЕ -->
      <div v-if="mode === 'phone'" class="info-area">
        <div v-if="a.friendly" class="bet glass q-pa-md q-mb-md row items-center no-wrap">
          <q-icon :name="a.training ? 'school' : 'handshake'" size="32px" color="warning" />
          <div class="q-ml-md col">
            <div class="font-display text-weight-bold">{{ a.local ? $t('local.title') : a.gauntlet ? $t('gauntlet.title') + ' · ' + (a.gauntlet.idx + 1) + '/' + a.gauntlet.total : a.training ? $t('train.title') : $t('bet.friendly') }}</div>
            <div class="text-caption text-muted">{{ a.local ? $t('local.sub') : a.gauntlet ? $econ.on ? $t('gauntlet.sub', { n: GAUNTLET_PRIZE, coin: $coin(a.coin) }) : $t('gauntlet.subOff') : a.training ? $t('train.info') : $t('bet.friendlyInfo') }}</div>
          </div>
        </div>
        <div v-else class="bet glass q-pa-md q-mb-md row items-center no-wrap">
          <CoinIcon :coin="a.coin" :size="36" />
          <div class="q-ml-md col">
            <div class="text-caption text-muted">{{ $t('battle.stake') }}</div>
            <div class="font-display text-weight-bold">{{ fmtNum(a.stake, coinMeta.decimals) }} {{ $coin(a.coin) }}</div>
          </div>
          <div class="text-right">
            <div class="text-caption text-muted">{{ $t('battle.win', { m: a.multiplier }) }}</div>
            <div class="font-display text-positive text-weight-bold">+{{ fmtNum(a.stake * a.multiplier, coinMeta.decimals) }}</div>
          </div>
        </div>
        <div class="feed-card glass q-pa-sm">
          <MoveFeed :log="a.log" :player-name="playerName" :bot-name="botName" :show-quality="fightCfg.quality" :opening="opening" />
        </div>
      </div>
      </template>
    </BattleLayout>

    <CfDialog v-model="fightDlg" icon="tune" :title="$t('settings.fight')" :width="440">
      <FightSettings compact />
    </CfDialog>
    <CfDialog v-model="designDlg" icon="palette" :title="$t('battle.design')" :width="440">
      <BoardSettings compact />
    </CfDialog>

    <!-- РЕЗУЛТАТ -->
    <CfDialog
      v-if="a && a.result"
      v-model="showResult"
      persistent
      no-close
      class="result-card"
      :width="590"
      :tone="a.result.result === 'win' ? 'success' : a.result.result === 'draw' ? 'warning' : 'danger'"
      :icon="a.result.result === 'win' ? 'emoji_events' : a.result.result === 'draw' ? 'handshake' : 'heart_broken'"
      :title="local ? (a.result.result === 'draw' ? $t('battle.draw') : $t('local.wins', { name: a.result.result === 'win' ? playerName : botName })) : a.result.result === 'win' ? $t('battle.victory') : a.result.result === 'draw' ? $t('battle.draw') : $t('battle.loss')"
      :subtitle="$t('reason.' + a.result.reason)"
    >
        <div v-if="a.result.unlocked" class="unlock-box q-mb-md row items-center no-wrap" :style="{ '--lc': unlockedLoc.color }">
          <BotAvatar :colors="unlockedBot.colors" :fstyle="unlockedBot.style" :look="unlockedBot.look" :size="46" />
          <div class="q-ml-md text-left col">
            <div class="text-weight-bold"><q-icon name="lock_open" /> {{ $t('battle.unlocked', { name: $t('botNames.' + unlockedBot.id) }) }}</div>
            <div class="text-caption text-muted">{{ $t('battle.unlockedPlace', { place: $t('places.' + unlockedLoc.id + '.name') }) }}</div>
          </div>
        </div>
        <div v-if="!a.training && !local && a.result.result === 'win'" class="stars-box row items-center justify-center q-mb-md" data-stars>
          <StarRow :n="profile.starsOf(a.botId)" size="26px" />
          <span v-if="a.result.starsGained" class="q-ml-sm gained">{{ $t('stars.gained', { n: a.result.starsGained }) }}</span>
        </div>
        <div v-if="a.result.achievements?.length" class="ach-box q-mb-md" data-achievements>
          <div v-for="id in a.result.achievements" :key="id" class="ach-chip" :style="{ '--ac': achMeta(id).color }">
            <q-icon :name="achMeta(id).icon" size="18px" /> {{ $t('ach.' + id + '.name') }}
          </div>
        </div>
        <div class="payout-box q-mb-md" :class="a.result.result">
          <template v-if="local">
            <div class="text-caption">{{ $t('local.title') }}</div>
            <div class="font-display text-h6">{{ playerName }} vs {{ botName }}</div>
          </template>
          <template v-else-if="a.gauntlet && a.result.gauntlet">
            <div class="text-caption">{{ $t('gauntlet.title') }} · {{ $t('gauntlet.progress', { n: a.result.gauntlet.wins, total: a.result.gauntlet.bots.length }) }}</div>
            <div class="font-display text-h6" data-gauntlet-status>
              {{ a.result.gauntlet.status === 'won' ? $econ.on ? $t('gauntlet.won', { n: a.result.gauntlet.prize, coin: $coin(a.coin) }) : $t('gauntlet.won0') : a.result.gauntlet.status === 'lost' ? $t('gauntlet.lost') : $t('gauntlet.next', { name: $t('botNames.' + a.result.gauntlet.bots[a.result.gauntlet.idx]) }) }}
            </div>
          </template>
          <template v-else-if="a.training">
            <div class="text-caption">{{ $t('train.title') }}</div>
            <div class="font-display text-h6">{{ $t('train.noCount') }}</div>
          </template>
          <template v-else-if="a.friendly">
            <div class="text-caption">{{ $t('bet.friendly') }}</div>
            <div class="font-display record-line">{{ $t('bet.record', profile.recordVs(a.botId)) }}</div>
          </template>
          <template v-else-if="a.result.result === 'win'">
            <div class="text-caption">{{ $t('battle.youWin') }}</div>
            <div class="font-display text-h5">+{{ fmtNum(a.result.payout, coinMeta.decimals) }} {{ $coin(a.coin) }}</div>
            <div v-if="$econ.crypto" class="text-caption">≈ {{ fmtUsdEur(a.result.payoutUsd) }}</div>
          </template>
          <template v-else-if="a.result.result === 'draw'">
            <div class="text-caption">{{ $t('battle.refund') }}</div>
            <div class="font-display text-h5">{{ fmtNum(a.stake, coinMeta.decimals) }} {{ $coin(a.coin) }}</div>
          </template>
          <template v-else>
            <div class="text-caption">{{ $t('battle.youLose') }}</div>
            <div class="font-display text-h5">−{{ fmtNum(a.stake, coinMeta.decimals) }} {{ $coin(a.coin) }}</div>
          </template>
        </div>
        <div class="row q-col-gutter-sm stats">
          <div class="col-4">
            <div class="font-display text-h6">{{ accuracy }}%</div>
            <div class="text-caption text-muted">{{ $t('battle.accuracy') }}</div>
          </div>
          <div class="col-4">
            <div class="font-display text-h6">{{ dealt }}</div>
            <div class="text-caption text-muted">{{ $t('battle.dealt') }}</div>
          </div>
          <div class="col-4">
            <div class="font-display text-h6">{{ Math.ceil(a.sans.length / 2) }}</div>
            <div class="text-caption text-muted">{{ $t('battle.moves') }}</div>
          </div>
        </div>
      <div v-if="!canRematch" class="text-caption text-muted q-mt-sm text-center">{{ $t('battle.noFunds', { coin: $coin(a.coin) }) }}</div>
      <template #actions>
        <q-btn class="cf-btn cf-btn--ghost" unelevated no-caps :label="a.result.unlocked ? $t('battle.toMap') : $t('battle.toArena')" :icon="a.result.unlocked ? 'map' : 'home'" @click="leave" />
        <q-btn class="cf-btn cf-btn--ghost" unelevated no-caps :label="$t('battle.replay')" icon="slow_motion_video" @click="watchReplay" />
        <q-btn class="cf-btn cf-btn--ghost" unelevated no-caps round icon="share" :aria-label="$t('share.btn')" data-share @click="shareResult">
          <q-tooltip>{{ $t('share.btn') }}</q-tooltip>
        </q-btn>
        <q-btn v-if="a.gauntlet && a.result.gauntlet?.status === 'active'" class="cf-btn btn-glow" unelevated no-caps :label="$t('gauntlet.nextBtn')" icon="skip_next" data-gauntlet-next @click="nextGauntlet" />
        <q-btn v-else-if="a.gauntlet" class="cf-btn btn-glow" unelevated no-caps :label="$t('gauntlet.again')" icon="military_tech" @click="leaveTo('/gauntlet')" />
        <q-btn v-else class="cf-btn btn-glow" unelevated no-caps :label="$t('battle.rematch')" icon="replay" :disable="!canRematch" @click="rematch" />
      </template>
    </CfDialog>
  </q-page>
</template>

<script setup>
/**
 * Битката. Шахът и боят текат паралелно:
 *  - ходът се появява на дъската веднага (без чакане на анимации)
 *  - анализът тече в отделен worker, а размените се редят в опашка и се анимират подред
 *  - ако опашката расте (бърза игра), арената ускорява анимациите
 */
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick, markRaw } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { Chess } from 'chess.js'
import FighterArena from '@/components/FighterArena.vue'
import BattleLayout from '@/components/BattleLayout.vue'
import BattleHud from '@/components/BattleHud.vue'
import ChessBoard from '@/components/ChessBoard.vue'
import PlacementBoard from '@/components/PlacementBoard.vue'
import { squareOf, botPlacement } from '@/engine/placement'
import TouchLockBtn from '@/components/TouchLockBtn.vue'
import ChessClock from '@/components/ChessClock.vue'
import BoardSettings from '@/components/BoardSettings.vue'
import EvalBar from '@/components/EvalBar.vue'
import FightSettings from '@/components/FightSettings.vue'
import CfDialog from '@/components/CfDialog.vue'
import StarRow from '@/components/StarRow.vue'
import { ACHIEVEMENTS } from '@/engine/progress'
import { setSound, soundState } from '@/fighter/soundState'
import MoveFeed from '@/components/MoveFeed.vue'
import CoinIcon from '@/components/CoinIcon.vue'
import BotAvatar from '@/components/BotAvatar.vue'
import { getBot, BOT_SOUND } from '@/engine/bots'
import { locationOf } from '@/engine/locations'
import { useBattleStore } from '@/stores/battle'
import { useProfileStore } from '@/stores/profile'
import { useWalletStore } from '@/stores/wallet'
import { useAuthStore } from '@/stores/auth'
import { useReplaysStore } from '@/stores/replays'
import { GAUNTLET_PRIZE } from '@/stores/battle'
import { engine } from '@/engine/engineClient'
import { resolveExchange, QUALITY, tagKey } from '@/engine/combat'
import { COMBOS, matchesCombo, playerFeatures, customCombos } from '@/engine/combos'
import { kingOnHill } from '@/engine/variants'
import { openingFor } from '@/engine/openings'
import { fsMode, enterFullscreen, exitFullscreen, toggleFullscreen } from '@/utils/fullscreen'
/** 1:05 за лентата на цял екран */
const fmtClockMs = (ms) => {
  const s = Math.max(0, Math.ceil((ms || 0) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
import { AURAS } from '@/engine/progress'
import { playComboChain } from '@/fighter/comboFx'
import { getMode } from '@/engine/modes'
import { DEFAULT_FIGHT } from '@/stores/profile'
import { confirmDialog } from '@/utils/dialogs'
import { t, loc } from '@/i18n'
import { styleMoveName, pickStyle } from '@/fighter/styles'
import { BOARD_THEMES } from '@/utils/themes'
import { useBattleMode } from '@/utils/battleMode'
import { fmtNum, fmtUsdEur } from '@/utils/format'
import { sfx } from '@/fighter/sfx'

defineOptions({ name: 'BattlePage' })

const $q = useQuasar()
const router = useRouter()
const battle = useBattleStore()
const profile = useProfileStore()
const wallet = useWalletStore()
const auth = useAuthStore()
const replays = useReplaysStore()

const a = computed(() => battle.active)
// името на дебюта (стандартна начална позиция)
const opening = computed(() => (a.value ? openingFor(a.value.startFen, a.value.sans) : null))
const bot = computed(() => battle.bot)
const coinMeta = computed(() => battle.coinMeta)
const playerName = computed(() => profile.state.nickname || auth.displayName)
const botName = computed(() => (a.value?.local ? a.value.local.name || t('botNames.friend') : bot.value ? t('botNames.' + bot.value.id) : ''))
/** игра на едно устройство: двамата играчи местят на една дъска */
const local = computed(() => !!a.value?.local)
const boardCfg = computed(() => profile.state.board || { theme: 'lavender', pieces: 'flat', speed: 'fast', coords: true })
const botColor = computed(() => (a.value?.playerColor === 'w' ? 'b' : 'w'))
const fightCfg = computed(() => ({ ...DEFAULT_FIGHT, ...(profile.state.fight || {}) }))
const modeId = computed(() => a.value?.mode || 'classic')
const modeChip = computed(() => {
  const m = getMode(modeId.value)
  return { name: t('modes.' + modeId.value + '.name'), icon: m.icon, color: m.color }
})
// pop-up "Шах и мат!" на дъската
const mateWinner = ref(null)
const mateInfo = computed(() => {
  const w = mateWinner.value || (a.value?.result?.reason === 'checkmate' ? a.value.result.winner : null)
  if (!w) return null
  return { title: t('board.mate'), sub: w === 'player' ? t('board.mateYou', { name: botName.value }) : t('board.mateBot', { name: botName.value }), win: w === 'player' }
})
const unlockedBot = computed(() => (a.value?.result?.unlocked ? getBot(a.value.result.unlocked) : null))
const unlockedLoc = computed(() => (unlockedBot.value ? locationOf(unlockedBot.value.id) : null))
const centerLabel = computed(() => {
  if (a.value?.status === 'playing') return 'VS'
  const r = a.value?.result
  if (!r) return 'K.O.'
  if (r.winner === 'draw') return 'DRAW'
  if (r.reason === 'resign') return 'T.K.O.'
  if (r.reason === 'timeout') return 'TIME'
  if (r.reason === 'hill') return 'HILL'
  return 'K.O.'
})
engine.setMode(fightCfg.value.engine)
watch(
  () => fightCfg.value.engine,
  (m) => engine.setMode(m),
)
const hpPct = (f) => (f.hp / (f.maxHp || 100)) * 100

const arenaRef = ref(null)
let game = markRaw(new Chess())
let alive = true
let fightChain = Promise.resolve()
let koDone = false // K.O. по точки – следващите размени отпадат

const fen = ref(game.fen())
const sideToMove = ref('w')
const checkSquare = ref(null)
const started = ref(false) // интрото е минало
const ended = ref(false)
const thinking = ref(false)
const backlog = ref(0)
const badge = ref(null)
const hint = ref(null)
const premove = ref(null)
const hintsLeft = ref(3)
const hintLoading = ref(false)
const showResult = ref(false)
const hud = reactive({ player: { hp: 100, maxHp: 100, meter: 0, guard: 0 }, bot: { hp: 100, maxHp: 100, meter: 0, guard: 0 } })
const dangerOn = computed(() => fightCfg.value.danger && !!a.value && hpPct(hud.player) <= 25 && hud.player.hp > 0 && !ended.value)
const clock = reactive({ w: 0, b: 0 })


const flipped = ref(false) // клавиш F – обръщане на дъската
const orientation = computed(() => {
  // двама играчи: дъската може да се обръща към този, който е на ход
  const toMove = a.value?.setup ? a.value.setup.turn : sideToMove.value
  const base = local.value && a.value.local.flip ? toMove : a.value?.playerColor
  return (base === 'b') !== flipped.value ? 'black' : 'white'
})
const arenaSmall = ref(false)

// ---------------------------------------------------------------- телефон: всичко в един екран
const pageRef = ref(null)
const layoutRef = ref(null)
const battleMode = useBattleMode($q, true)
function scheduleFit() {
  layoutRef.value?.refit()
}

// по време на битка на телефон: без долната навигация (повече място за дъската); легнал – и без горната лента
const footerHidden = computed(() => battleMode.value === 'phone' && !!a.value && a.value.status === 'playing' && !ended.value)
function syncChrome() {
  const h = document.documentElement.classList
  h.toggle('cf-battle-play', footerHidden.value)
}
watch(() => [battleMode.value, footerHidden.value, !!a.value], syncChrome)
watch(() => [arenaSmall.value, !!a.value?.clock, fightCfg.value.evalBar, fsMode.value, footerHidden.value], scheduleFit)

// екранът да не угасва по средата на партията (телефон)
let wakeLock = null
async function syncWake() {
  const want = !!a.value && a.value.status === 'playing' && !ended.value && document.visibilityState === 'visible'
  try {
    if (want && !wakeLock && navigator.wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen')
      wakeLock.addEventListener?.('release', () => (wakeLock = null))
    } else if (!want && wakeLock) {
      await wakeLock.release()
      wakeLock = null
    }
  } catch {
    wakeLock = null
  }
}
watch(() => [a.value?.status, ended.value], syncWake)
function onVis() {
  syncWake()
}
onMounted(() => {
  syncChrome()
  syncWake()
  document.addEventListener('visibilitychange', onVis)
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVis)
  document.documentElement.classList.remove('cf-battle-play')
  wakeLock?.release?.().catch(() => {})
  wakeLock = null
})
const fightDlg = ref(false)
const designDlg = ref(false) // на телефон арената може да се свие до тясна лента
const playing = computed(() => !!a.value && a.value.status === 'playing' && started.value && !ended.value)
const myTurn = computed(() => playing.value && !thinking.value && (local.value || sideToMove.value === a.value.playerColor))
const premoveMode = computed(() => !local.value && profile.state.prefs?.premoves !== false && playing.value && !myTurn.value && sideToMove.value !== a.value.playerColor)
const clockRunning = computed(() => playing.value && !!a.value?.clock)
const moveNo = computed(() => Math.floor((a.value?.sans.length || 0) / 2) + 1)
const statusText = computed(() => {
  if (!a.value) return ''
  if (a.value.status !== 'playing' || ended.value) return t('battle.over')
  if (setupActive.value) {
    const side = a.value.setup.turn
    const color = side === 'w' ? t('common.white') : t('common.black')
    if (local.value) return t('placement.localTurn', { name: side === a.value.playerColor ? playerName.value : botName.value, color })
    return side === a.value.playerColor ? t('placement.yourTurn', { color }) : t('placement.botTurn', { name: botName.value })
  }
  if (!started.value) return t('battle.entering')
  if (thinking.value) return t('battle.botThinking', { name: botName.value })
  if (local.value) {
    const who = sideToMove.value === a.value.playerColor ? playerName.value : botName.value
    return (checkSquare.value ? t('battle.check') + ' · ' : '') + t('local.turn', { name: who })
  }
  return checkSquare.value && myTurn.value ? t('battle.check') : t('battle.yourTurn')
})
const statusClass = computed(() => {
  if (setupActive.value && !ended.value) return local.value || a.value.setup.turn === a.value.playerColor ? 'mine' : 'wait'
  return !playing.value ? 'over' : myTurn.value ? 'mine' : 'wait'
})
const hudSub = (side) => {
  const color = side === 'player' ? a.value.playerColor : botColor.value
  return color === 'w' ? t('common.white') : t('common.black')
}

const ACC = { brilliant: 100, great: 100, best: 100, excellent: 92, good: 78, forced: 100, inaccuracy: 50, mistake: 25, blunder: 0 }
const accuracy = computed(() => {
  const mine = (a.value?.log || []).filter((e) => e.side === 'player')
  if (!mine.length) return 0
  return Math.round(mine.reduce((s, e) => s + (ACC[e.quality] ?? 70), 0) / mine.length)
})
const dealt = computed(() => (a.value?.log || []).filter((e) => e.side === 'player').reduce((s, e) => s + (e.damage || 0), 0))
const canRematch = computed(() => a.value && (a.value.friendly || !profile.canBet(a.value.botId) || (wallet.balances[a.value.coin] || 0) >= a.value.stake))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const arena = () => arenaRef.value?.arena

// подът на ринга следва темата на дъската
watch(
  () => boardCfg.value.theme,
  (t) => {
    const th = BOARD_THEMES[t]
    if (th) arena()?.setFloorColors(th.light, th.dark)
  },
)
// при опашка от размени – по-бързи анимации
watch(backlog, (n) => {
  const A = arena()
  if (A) A.timeScale = n > 1 ? Math.min(3, 1 + (n - 1) * 0.5) : 1
})
// музиката става по-напрегната при малко HP или време
watch(
  () => [hud.player.hp, hud.bot.hp, clock.w, clock.b],
  () => {
    const lowTime = a.value?.clock && clock[a.value.playerColor] < 20000
    const lowP = hpPct(hud.player) <= 25
    const lowB = hpPct(hud.bot) <= 25
    // 2 = кулминация (и двамата на ръба или малко време + малко HP), 1 = напрежение
    sfx.setIntensity((lowP && lowB) || (lowTime && (lowP || lowB)) ? 2 : lowP || lowB || lowTime ? 1 : 0)
  },
)

// ------------------------------------------------------------ chess helpers
function legalMoves(from) {
  try {
    if (!premoveMode.value) return game.moves({ square: from, verbose: true }).map((m) => ({ to: m.to, promotion: m.promotion }))
    // премув: ходове "като че ли сме на ход" в текущата позиция
    const parts = game.fen().split(' ')
    parts[1] = a.value.playerColor
    parts[3] = '-'
    const ghost = new Chess(parts.join(' '), { skipValidation: true })
    return ghost.moves({ square: from, verbose: true }).map((m) => ({ to: m.to, promotion: m.promotion }))
  } catch {
    return []
  }
}

function setPremove(pm) {
  premove.value = pm
  sfx.ui()
}

function tryPremove() {
  const pm = premove.value
  premove.value = null
  if (!pm || !myTurn.value) return
  const ok = legalMoves(pm.from).some((m) => m.to === pm.to)
  if (ok) onPlayerMove(pm)
}

function sync() {
  fen.value = game.fen()
  sideToMove.value = game.turn()
  checkSquare.value = null
  if (game.inCheck()) {
    const k = game.findPiece({ type: 'k', color: game.turn() })
    checkSquare.value = k?.[0] || null
  }
}

function moveSound(mv) {
  if (game.inCheck()) sfx.check()
  else if (mv.captured) sfx.capture()
  else sfx.move()
}

// ------------------------------------------------------------ часовник
let clockTimer = null
let lastTs = 0
let lastSave = 0
let lastTickSec = -1

function startClockLoop() {
  stopClockLoop()
  lastTs = performance.now()
  clockTimer = setInterval(() => {
    const now = performance.now()
    const dt = now - lastTs
    lastTs = now
    if (!clockRunning.value) return
    const side = sideToMove.value
    clock[side] = Math.max(0, clock[side] - dt)
    // тиктакане при малко време (само за играча)
    if (side === a.value.playerColor && clock[side] < 10000) {
      const sec = Math.ceil(clock[side] / 1000)
      if (sec !== lastTickSec) {
        lastTickSec = sec
        sfx.tick(sec <= 5)
      }
    }
    if (now - lastSave > 2000) {
      lastSave = now
      battle.saveClock({ w: clock.w, b: clock.b })
    }
    if (clock[side] <= 0) onFlag(side)
  }, 100)
}
function stopClockLoop() {
  clearInterval(clockTimer)
  clockTimer = null
}

function onFlag(side) {
  if (ended.value) return
  sfx.timeout()
  arenaRef.value?.shout('TIME OVER', { color: '#ffc857', duration: 1600 })
  // ако противникът няма материал за мат -> реми (правило на FIDE)
  const opp = side === 'w' ? 'b' : 'w'
  const pieces = game
    .board()
    .flat()
    .filter((p) => p && p.color === opp && p.type !== 'k')
  const cantMate = pieces.length === 0 || (pieces.length === 1 && ['n', 'b'].includes(pieces[0].type))
  const winner = cantMate ? 'draw' : side === a.value.playerColor ? 'bot' : 'player'
  finishGame(winner, cantMate ? 'timeout-draw' : 'timeout', { resign: !cantMate })
}

// ------------------------------------------------------------ флоу
/** възстановяване на партията + ходове, чийто бой още не е изигран (напр. след презареждане) */
function buildGame() {
  game = markRaw(new Chess(a.value.startFen))
  const pending = []
  a.value.sans.forEach((san, i) => {
    const before = game.fen()
    const mv = game.move(san)
    if (i >= a.value.log.length) pending.push({ before, mv })
  })
  sync()
  Object.assign(hud.player, a.value.fighters.player)
  Object.assign(hud.bot, a.value.fighters.bot)
  if (a.value.clock) Object.assign(clock, { w: a.value.clock.w, b: a.value.clock.b })
  return pending
}

// ------------------------------------------------------------ свободна подредба
const setupActive = computed(() => !!a.value?.setup && a.value.status === 'playing')
const setupHumans = computed(() => (local.value ? ['w', 'b'] : [a.value?.playerColor || 'w']))
const botPlacing = ref(false)
const lastPlaced = ref(null)
let setupResolve = null
function onPlace({ side, piece, file }) {
  if (!setupActive.value || ended.value) return
  if (!battle.placePiece(side, piece, file)) return
  lastPlaced.value = squareOf(side, file)
  sfx.unlock?.()
  sfx.move?.()
  if (!a.value?.setup) {
    // всичко е подредено – партията започва
    const r = setupResolve
    setupResolve = null
    r?.()
    return
  }
  maybeBotPlace()
}
async function maybeBotPlace() {
  const s = a.value?.setup
  if (!s || local.value || s.turn === a.value.playerColor || botPlacing.value || ended.value) return
  botPlacing.value = true
  await sleep(420 + Math.random() * 380)
  botPlacing.value = false
  const s2 = a.value?.setup
  if (!alive || !s2 || ended.value || s2.turn === a.value.playerColor) return
  const mv = botPlacement(s2, s2.turn)
  if (mv) onPlace({ side: s2.turn, ...mv })
}
function waitSetup() {
  return new Promise((res) => {
    setupResolve = res
    maybeBotPlace()
  })
}

async function init() {
  if (!a.value) return router.replace('/')
  ended.value = false
  started.value = false
  thinking.value = false
  backlog.value = 0
  fightChain = Promise.resolve()
  koDone = false
  mateWinner.value = null
  badge.value = null
  hint.value = null
  premove.value = null
  hintsLeft.value = 3
  lastPlaced.value = null
  botPlacing.value = false

  const inSetup = !!a.value.setup && a.value.status === 'playing'
  // часовниците и HUD-ът се показват правилно още по време на подредбата
  if (a.value.clock) Object.assign(clock, { w: a.value.clock.w, b: a.value.clock.b })
  Object.assign(hud.player, a.value.fighters.player)
  Object.assign(hud.bot, a.value.fighters.bot)
  let pending = []
  if (!inSetup) pending = buildGame()
  await nextTick()
  for (let i = 0; i < 50 && !arena(); i++) await sleep(30)
  const A = arena()
  if (!A || !alive) return
  A.setFighters({ player: profile.state.colors, bot: bot.value.colors })
  const th = BOARD_THEMES[boardCfg.value.theme]
  if (th) A.setFloorColors(th.light, th.dark)
  A.resetPositions()

  // свободна подредба: първо играчите подреждат фигурите (партията започва след това)
  if (inSetup) {
    sfx.setTheme(BOT_SOUND[a.value.botId] || {})
    sfx.startMusic()
    await waitSetup()
    if (!alive || !a.value || a.value.setup) return
    pending = buildGame()
  }

  if (a.value.status === 'finished') {
    ended.value = true
    await A.finale(a.value.result.winner, winLook())
    showResult.value = true
    return
  }
  // тема и диктор според противника
  sfx.setTheme(BOT_SOUND[a.value.botId] || {})
  sfx.setIntensity(0)
  sfx.startMusic()
  if (!a.value.introDone) {
    arenaRef.value.shout('ROUND 1', { color: '#8b7cff', sub: `${playerName.value} vs ${botName.value}`, duration: 1400 })
    sfx.announce('Round one')
    await A.intro()
    await sleep(200)
    arenaRef.value.shout('FIGHT!', { color: '#ff8a7a', duration: 900 })
    // аурата на играча (Профил → Победа) проблясва при началото на рунда
    if (!local.value && profile.state.cosmetic?.aura && profile.state.cosmetic.aura !== 'gold') A.aura(A.player, AURAS[profile.state.cosmetic.aura], 1.1)
    sfx.announce('Fight!', { pitch: 0.5, rate: 1 })
    await sleep(500)
    battle.setIntroDone()
  }
  if (!alive) return
  started.value = true
  startClockLoop()
  for (const p of pending) enqueueFight(p.mv.color === a.value.playerColor ? 'player' : 'bot', p.before, p.mv)
  if (game.isGameOver()) return checkEnd()
  if (game.turn() !== a.value.playerColor && !local.value) botTurn()
}

function onPlayerMove({ from, to, promotion }) {
  if (!myTurn.value) return
  hint.value = null
  sfx.unlock()
  const fenBefore = game.fen()
  let mv
  try {
    mv = game.move({ from, to, promotion })
  } catch {
    sync()
    return
  }
  // при двама играчи "bot" е вторият човек – боецът отдясно
  afterMove(local.value && mv.color !== a.value.playerColor ? 'bot' : 'player', fenBefore, mv)
  if (!checkEnd() && !local.value) botTurn()
}

function afterMove(side, fenBefore, mv) {
  sync()
  moveSound(mv)
  badge.value = null
  battle.pushMove({ san: mv.san, fen: game.fen(), lastMove: { from: mv.from, to: mv.to }, clock: a.value.clock ? { w: clock.w, b: clock.b } : null })
  enqueueFight(side, fenBefore, mv)
}

async function botTurn() {
  if (!playing.value || game.turn() === a.value.playerColor) return
  thinking.value = true
  const b = bot.value
  const fenBefore = game.fen()
  const t0 = performance.now()
  // управление на времето: не повече от ~1/25 от оставащото
  let timeMs = b.timeMs
  if (a.value.clock) timeMs = Math.max(120, Math.min(b.timeMs, clock[botColor.value] / 25))
  let res
  try {
    // противниците след Сенсей Куро играят със Stockfish (ограничен до тяхното ELO); до него – вграденият двигател
    const useStockfish = b.stockfish ? { elo: b.elo, movetime: Math.max(300, timeMs) } : null
    res = await engine.bestMove({ fen: fenBefore, depth: b.depth, timeMs, randomness: b.randomness, blunderRate: b.blunderRate, useStockfish })
  } catch (e) {
    console.error(e)
  }
  // малко "човешко" колебание
  const minThink = a.value.clock ? 250 : 350 + Math.random() * 350
  await sleep(Math.max(0, minThink - (performance.now() - t0)))
  thinking.value = false
  if (!alive || !playing.value || !res || game.fen() !== fenBefore) return
  const mv = game.move({ from: res.from, to: res.to, promotion: res.promotion })
  afterMove('bot', fenBefore, mv)
  if (!checkEnd() && premove.value) setTimeout(tryPremove, 40)
}

/** Анализът започва веднага (паралелно), а анимацията се реди в опашката */
function enqueueFight(side, fenBefore, mv) {
  backlog.value++
  const ply = a.value.sans.length - 1
  const analysisP = engine
    .analyze({ fen: fenBefore, from: mv.from, to: mv.to, promotion: mv.promotion, timeMs: 380, maxDepth: 4 })
    .catch((e) => {
      console.error('analysis failed – fallback', e)
      return null
    })
  fightChain = fightChain
    .then(() => runFight(side, mv, analysisP, ply))
    .catch((e) => console.error(e))
    .finally(() => backlog.value--)
  return fightChain
}

function fallbackAnalysis(mv) {
  return {
    quality: 'good',
    piece: mv.piece,
    captured: mv.captured || null,
    isCapture: !!mv.captured,
    isCheck: /\+|#/.test(mv.san),
    isMate: /#/.test(mv.san),
    isPromotion: !!mv.promotion,
    isCastle: /[kq]/.test(mv.flags),
    wpBefore: 0.5,
    wpAfter: 0.5,
    advance: 1,
    centralization: 0,
    evalWhite: null,
    mateIn: null,
    bestSan: null,
    cpLoss: 0,
  }
}

/** Вибрация на телефон: когато теб те ударят, при супер удар и при нокаут (настройка "Вибрация") */
function haptic(plan, side) {
  if (!fightCfg.value.haptics || !navigator.vibrate || !$q.platform.has.touch) return
  let ms = 0
  if (plan.reaction === 'ko') ms = 90
  else if (side === 'bot' && plan.damage > 0 && plan.reaction !== 'block') ms = Math.min(60, 14 + plan.damage * 2)
  else if (side === 'player' && plan.isSuper) ms = 30
  if (ms) setTimeout(() => navigator.vibrate?.(ms), 260)
}

/** Сърцето: анализ на хода -> бойна размяна -> анимация */
async function runFight(side, mv, analysisP, ply) {
  let analysis = (await analysisP) || fallbackAnalysis(mv)
  // "Цар на хълма": двигателят не знае правилото – царят в центъра печели, значи това е най-добрият ход (като мат)
  if (a.value?.variant === 'koth' && mv.piece === 'k' && ['d4', 'e4', 'd5', 'e5'].includes(mv.to)) {
    analysis = { ...analysis, quality: 'best', isMate: true, mateIn: null, cpLoss: 0, bestSan: null, wpAfter: 1 }
  }
  if (!alive || !a.value || koDone) return
  const other = side === 'player' ? 'bot' : 'player'
  const f = a.value.fighters
  const { plan, atk, def } = resolveExchange(analysis, f[side], f[other], modeId.value)
  // ЗАРЕДЕН УДАР: първата атака на играча с избраната фигура е с +60% щета
  const ch = a.value.charge
  if (side === 'player' && ch?.piece && !ch.used && analysis.piece === ch.piece && plan.damage > 0 && plan.reaction !== 'block') {
    const M = getMode(modeId.value)
    const extra = Math.max(3, Math.round(plan.damage * 0.6))
    const floor = M.koByHp ? 0 : 1
    const real = Math.max(0, Math.min(extra, def.hp - floor))
    def.hp -= real
    plan.damage += real
    plan.isSuper = true
    plan.charged = true
    plan.tags = [...(plan.tags || []), 'charged']
    if (def.hp <= 0 && plan.reaction !== 'ko') {
      plan.reaction = 'ko'
      plan.tags.push('ko', 'hpko')
    } else if (plan.reaction === 'hitLight') plan.reaction = 'hitHeavy'
    ch.used = true
    ch.hit = true
  }
  // КОМБО: научено в Школата, задейства се веднъж на битка, когато ходовете съвпаднат с мотива
  let comboHit = null
  const customOn = customCombos().filter((k) => k.on)
  if (side === 'player' && !local.value && plan.reaction !== 'ko' && (profile.learnedCombos.length || customOn.length)) {
    const fired = a.value.combos || []
    const feats = playerFeatures(a.value.sans.slice(0, ply + 1), a.value.playerColor, a.value.startFen)
    const c = [...COMBOS.filter((k) => profile.isComboLearned(k.id)), ...customOn].find((k) => !fired.some((f) => f.id === k.id) && matchesCombo(k, feats))
    if (c) {
      // комбото не нокаутира само по себе си – HP остава поне 1
      const real = Math.max(0, Math.min(c.bonus, def.hp - 1))
      comboHit = { combo: c, dmg: real, defHpBefore: def.hp }
      def.hp -= real
      a.value.combos = [...fired, { id: c.id, ply }]
      plan.tags = [...(plan.tags || []), 'combo']
      if (profile.grantAchievement('comboHit')) $q.notify({ icon: 'whatshot', color: 'grey-9', message: t('ach.comboHit.name') + ' · ' + t('ach.comboHit.desc') })
    }
  }
  const hpKo = plan.reaction === 'ko' && !analysis.isMate
  // име на удара според стила на бойеца (бокс, муай тай, нинджа...)
  // "неизвестен стил" (Фантома): всеки удар е от случайна школа – името и движението съвпадат
  const baseStyle = side === 'player' ? profile.state.style : bot.value.style
  const realStyle = pickStyle(baseStyle)
  if (realStyle !== baseStyle) plan.styleAs = realStyle
  const styled = styleMoveName(realStyle, plan.action)
  if (styled) plan.actionName = (plan.isSuper ? 'SUPER ' : '') + styled
  const q = QUALITY[plan.quality]
  if (a.value.sans.length - 1 === ply) badge.value = { square: mv.to, text: q.short, color: q.color }
  haptic(plan, side)

  battle.addExchange({
    evalWhite: analysis.evalWhite,
    mateIn: analysis.mateIn,
    fighters: { [side]: atk, [other]: def },
    entry: {
      side,
      color: mv.color,
      san: mv.san,
      piece: mv.piece,
      quality: plan.quality,
      action: plan.action,
      actionName: plan.actionName,
      reaction: plan.reaction,
      damage: plan.damage,
      tags: plan.tags,
      bestSan: analysis.bestSan,
      cpLoss: analysis.cpLoss,
      ev: analysis.evalWhite ?? null, // оценка след хода (за графиката в разбора)
      mate: analysis.mateIn ?? null,
      wpLoss: analysis.wpLoss ?? null,
      charged: !!plan.charged,
      combo: comboHit ? { id: comboHit.combo.id, dmg: comboHit.dmg, name: comboHit.combo.name, color: comboHit.combo.color, chain: comboHit.combo.chain } : null,
      engine: analysis.engine || 'builtin', // кой двигател е оценил хода (stockfish | builtin)
      // за повторението: пълният план на размяната + състоянието на бойците след нея
      plan: {
        action: plan.action,
        hits: plan.hits,
        range: plan.range,
        reaction: plan.reaction,
        damage: plan.damage,
        isSuper: plan.isSuper,
        crit: plan.crit,
        heal: plan.heal,
        selfDamage: plan.selfDamage,
        blocked: plan.blocked,
        quality: plan.quality,
        tags: plan.tags,
        styleAs: plan.styleAs || null,
      },
      after: {
        [side]: { hp: atk.hp, meter: atk.meter, guard: atk.guard },
        [other]: { hp: def.hp, meter: def.meter, guard: def.guard },
      },
    },
  })

  if (hpKo) {
    // нокаут по точки: ходовете след този отпадат и битката свършва
    koDone = true
    battle.truncate(ply + 1)
    finishGame(side, 'ko')
  }

  const AR = arenaRef.value
  const A = arena()
  if (!A || !AR) {
    Object.assign(hud[side], atk)
    Object.assign(hud[other], def)
    return
  }
  const showNums = fightCfg.value.numbers
  const showQ = fightCfg.value.quality
  if (showQ) AR.float(side, `${q.short} ${t('quality.' + plan.quality)}`, { color: q.color, size: 0.75, part: 'top', dy: -18 })
  // при голяма опашка тихите ходове (без удар) се пропускат, за да настигне боят шаха
  const quiet = !plan.damage && plan.reaction === 'none' && !['fortress', 'energyBlast', 'stumble'].includes(plan.action)
  if (!hpKo && ((backlog.value > 2 && quiet) || (backlog.value > 4 && plan.reaction === 'dodge'))) {
    Object.assign(hud[side], atk)
    Object.assign(hud[other], def)
    if (comboHit) AR.shout(t('school.battleShout'), { color: comboHit.combo.color, sub: comboHit.combo.name, duration: 1100 })
    await sleep(120)
    return
  }
  // HP на защитника преди комбото (комбото го сваля с отделна верига от удари)
  const defShown = comboHit ? { ...def, hp: comboHit.defHpBefore } : def
  const special = ['pawnStorm', 'knightLeap', 'bishopCyclone', 'rookCharge', 'queenStorm', 'kingSlam', 'energyBlast', 'fortress'].includes(plan.action)
  if (plan.charged) {
    AR.shout(t('charge.shout'), { color: '#ffe066', sub: plan.actionName })
    sfx.announce('Charged strike!')
  } else if (showQ && plan.quality === 'brilliant') {
    AR.shout('BRILLIANT!!', { color: q.color, sub: plan.actionName })
    sfx.announce('Brilliant!')
  } else if (plan.isSuper) {
    AR.shout('SUPER!', { color: '#ffd36e', sub: plan.actionName })
  } else if (showQ && plan.quality === 'blunder') AR.shout(t('battle.blunderShout'), { color: q.color, sub: t('battle.blunderSub'), duration: 1000 })
  else if (special && backlog.value <= 1) AR.shout(plan.actionName, { color: q.color === '#b9c9a4' ? '#8b7cff' : q.color, duration: 900, small: true })

  await A.exchange(plan, side, {
    onImpact: ({ last }) => {
      if (!alive) return
      if (!last) {
        if (showNums) AR.float(other, t('battle.hit'), { color: '#fff', size: 0.7, part: 'head' })
        return
      }
      Object.assign(hud[side], atk)
      Object.assign(hud[other], defShown)
      if (plan.reaction === 'ko') {
        AR.shout('K.O.', { color: '#ff6b81', sub: hpKo ? t('tags.hpko') : '', duration: 2200 })
        sfx.announce('K.O.!', { pitch: 0.45, rate: 0.8 })
      }
      if (!showNums) return
      if (plan.reaction === 'block') AR.float(other, t('battle.block', { n: plan.damage }), { color: '#9fe8ff', part: 'head' })
      else if (plan.reaction === 'dodge') AR.float(other, t('battle.dodge'), { color: '#d6d2ff', part: 'head' })
      else if (plan.damage) AR.float(other, `−${plan.damage}`, { color: plan.crit ? '#ffd36e' : '#ff8a9b', size: plan.damage >= 15 ? 1.6 : 1.15, part: 'head' })
      if (plan.heal) AR.float(side, `+${plan.heal} HP`, { color: '#4fe3a0', part: 'head' })
      if (plan.selfDamage) AR.float(side, `−${plan.selfDamage}`, { color: '#ff8a9b', part: 'head' })
      plan.tags
        .filter((tag) => !['ko', 'super', 'hpko'].includes(tag))
        .forEach((tag, i) => AR.float(side, t(...tagKey(tag)), { color: '#fff', size: 0.7, part: 'top', dy: -50, delay: 220 * (i + 1) }))
    },
  })
  if (comboHit && alive) {
    // бърза верига: при опашка от ходове – само шоутът, без ударите
    if (backlog.value > 2) AR.shout(t('school.battleShout'), { color: comboHit.combo.color, sub: comboHit.combo.name, duration: 1100 })
    else
      await playComboChain(A, AR, comboHit.combo, side, comboHit.dmg, {
        shout: t('school.battleShout'),
        isAlive: () => alive,
        onHit: (d) => (hud[other].hp = Math.max(def.hp, hud[other].hp - d)),
      })
  }
  Object.assign(hud[side], atk)
  Object.assign(hud[other], def)
}

function checkEnd() {
  // "Цар на хълма": цар на d4/e4/d5/e5 печели веднага
  if (a.value?.variant === 'koth') {
    const c = kingOnHill(game)
    if (c) {
      finishGame(c === a.value.playerColor ? 'player' : 'bot', 'hill')
      return true
    }
  }
  if (!game.isGameOver()) return false
  let winner = 'draw'
  let reason = 'stalemate'
  if (game.isCheckmate()) {
    winner = game.turn() === a.value.playerColor ? 'bot' : 'player'
    reason = 'checkmate'
    mateWinner.value = winner
  } else if (game.isThreefoldRepetition()) reason = 'threefold'
  else if (game.isInsufficientMaterial()) reason = 'insufficient'
  else if (game.isDrawByFiftyMoves()) reason = 'fifty'
  finishGame(winner, reason)
  return true
}

/** Край: спираме часовника, изчакваме опашката от размени и тогава финал */
async function finishGame(winner, reason, { resign = false } = {}) {
  if (ended.value) return
  ended.value = true
  thinking.value = false
  stopClockLoop()
  const res = battle.finish(winner, reason)
  battle.saveClock({ w: clock.w, b: clock.b })
  await fightChain
  saveReplay()
  if (!alive) return
  const AR = arenaRef.value
  if (reason === 'resign') {
    // предаването е технически нокаут
    AR?.shout('T.K.O.', { color: '#ff9a5b', sub: t('battle.tkoSub'), duration: 1700 })
    sfx.announce('Technical knockout!', { pitch: 0.5, rate: 0.9 })
    sfx.ko()
  }
  if (winner === 'draw') {
    AR?.shout('DRAW', { color: '#7ab8ff', sub: t('reason.' + reason), duration: 1800 })
    sfx.announce('Draw')
  }
  await arena()?.finale(winner, { resign, ...winLook() })
  if (!alive) return
  sfx.stopMusic()
  if (local.value && winner !== 'draw') {
    // двама играчи: печели човек, не "ти"
    sfx.win()
    const name = winner === 'player' ? playerName.value : botName.value
    sfx.announce(name + ' wins!')
    AR?.shout((name + ' WINS!').toUpperCase(), { color: '#4fe3c1', duration: 1600 })
  } else if (res?.result === 'win') {
    sfx.win()
    sfx.announce('You win!')
    AR?.shout('YOU WIN!', { color: '#4fe3c1', duration: 1600 })
  } else if (res?.result === 'loss') {
    sfx.lose()
    sfx.announce('You lose')
    AR?.shout('YOU LOSE', { color: '#ff6b81', duration: 1600 })
  }
  await sleep(1300)
  if (alive) showResult.value = true
}

function saveReplay() {
  const A = a.value
  if (!A || !A.result) return
  replays.save({
    id: A.id,
    date: Date.now(),
    botId: A.botId,
    botStyle: bot.value.style,
    botColors: bot.value.colors,
    playerName: playerName.value,
    playerColors: { ...profile.state.colors },
    playerStyle: profile.state.style || 'mixed',
    playerLook: { ...(profile.state.look || {}) },
    arenaId: A.arenaId,
    mode: A.mode || 'classic',
    kind: A.local ? 'local' : A.training ? 'training' : A.gauntlet ? 'gauntlet' : A.friendly ? 'friendly' : 'bet',
    botName: A.local ? A.local.name : null,
    variant: A.variant || 'standard',
    coin: A.coin,
    stake: A.friendly ? 0 : A.stake,
    playerColor: A.playerColor,
    minutes: A.minutes,
    startFen: A.startFen,
    sans: A.sans,
    log: A.log,
    result: A.result,
  })
}

/** Сподели резултата (телефон: системното меню; иначе – копиране в клипборда) */
async function shareResult() {
  const A = a.value
  if (!A?.result) return
  const key = A.local ? 'share.local' : A.result.result === 'win' ? 'share.win' : A.result.result === 'draw' ? 'share.draw' : 'share.loss'
  const text = t(key, {
    bot: botName.value,
    me: playerName.value,
    n: Math.ceil(A.sans.length / 2),
    acc: accuracy.value,
    opening: opening.value ? ' · ' + loc(opening.value) : '',
  })
  const url = location.origin + location.pathname
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Chess Fighter', text, url })
      return
    }
    await navigator.clipboard.writeText(text + ' ' + url)
    $q.notify({ message: t('share.copied'), icon: 'content_copy', color: 'positive' })
  } catch (e) {
    if (e?.name !== 'AbortError') $q.notify({ message: t('share.failed'), color: 'negative' })
  }
}

function watchReplay() {
  const id = a.value.id
  if (!replays.has(id)) saveReplay()
  showResult.value = false
  battle.dismiss()
  router.push(`/replay/${id}`)
}

// ---------------------------------------------------------------- тренировка: връщане на ход
const undoing = ref(false)
const canUndo = computed(() => !!a.value?.training && playing.value && a.value.sans.length > 0 && !undoing.value)
async function undoMove() {
  if (!canUndo.value) return
  undoing.value = true
  try {
    await fightChain // изчакваме анимациите, за да е подреден дневникът
    if (!alive || !playing.value) return
    // ако ботът вече е отговорил -> връщаме и неговия ход
    const n = game.turn() === a.value.playerColor ? Math.min(2, a.value.sans.length) : 1
    for (let i = 0; i < n; i++) game.undo()
    battle.undo(n)
    if (a.value.combos) a.value.combos = a.value.combos.filter((c) => c.ply < a.value.sans.length)
    hint.value = null
    badge.value = null
    premove.value = null
    Object.assign(hud.player, a.value.fighters.player)
    Object.assign(hud.bot, a.value.fighters.bot)
    const h = game.history({ verbose: true })
    const lm = h[h.length - 1]
    a.value.lastMove = lm ? { from: lm.from, to: lm.to } : null
    a.value.fen = game.fen()
    sync()
    sfx.whoosh(0.4)
    if (game.turn() !== a.value.playerColor) botTurn()
  } finally {
    undoing.value = false
  }
}

// ---------------------------------------------------------------- зареден удар
function armCharge(p) {
  battle.armCharge(p)
  sfx.power()
  $q.notify({ icon: 'flash_on', color: 'warning', textColor: 'dark', message: t('charge.armed', { p: t('piece.' + p) }) })
}
const achMeta = (id) => ACHIEVEMENTS.find((x) => x.id === id) || { icon: 'star', color: '#ffd36e' }

// ---------------------------------------------------------------- клавиши
const KEYS = [
  ['Z', 'fsBattle'],
  ['B', 'fsBoard'],
  ['H', 'hint'],
  ['F', 'flip'],
  ['M', 'mute'],
  ['Q', 'quality'],
  ['U', 'undo'],
]
function onKey(e) {
  if (e.target?.closest?.('input, textarea, [contenteditable="true"]') || e.ctrlKey || e.metaKey || e.altKey) return
  const k = e.key.toLowerCase()
  if (k === 'h') getHint()
  else if (k === 'f') flipped.value = !flipped.value
  else if (k === 'm') setSound('muted', !soundState.muted)
  else if (k === 'q') profile.state.fight.quality = !fightCfg.value.quality
  else if (k === 'u') undoMove()
  else if (k === 'z') toggleFullscreen('battle')
  else if (k === 'b') toggleFullscreen('board')
  else return
  e.preventDefault()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  if (fsMode.value) exitFullscreen() // при излизане от битката – обратно към нормален изглед
})

function resign() {
  // настройка: предаване без потвърждение
  if (profile.state.prefs?.confirmResign === false) return finishGame('bot', 'resign', { resign: true })
  confirmDialog($q, {
    title: t('battle.resignTitle'),
    message: t('battle.resignText'),
    icon: 'flag',
    tone: 'danger',
    cancelLabel: t('battle.resignNo'),
    okLabel: t('battle.resignYes'),
  }).onOk(() => finishGame('bot', 'resign', { resign: true }))
}

async function getHint() {
  if (!myTurn.value || !hintsLeft.value) return
  hintLoading.value = true
  try {
    const fenNow = game.fen()
    const r = await engine.bestMove({ fen: fenNow, depth: 4, timeMs: 600, useStockfish: { movetime: 700 } })
    if (game.fen() === fenNow) {
      hint.value = { from: r.from, to: r.to }
      hintsLeft.value--
    }
  } finally {
    hintLoading.value = false
  }
}

function leave() {
  const toMap = !!a.value?.result?.unlocked
  showResult.value = false
  battle.dismiss()
  router.push(toMap ? '/map' : '/')
}

/** избраната победна поза и аура (при двама играчи – стандартните) */
function winLook() {
  const c = profile.state.cosmetic || {}
  if (local.value) return {}
  const pose = c.pose && profile.isLookUnlocked('pose', c.pose) ? c.pose : 'victory'
  const aura = c.aura && profile.isLookUnlocked('aura', c.aura) ? AURAS[c.aura] : AURAS.gold
  return { pose, aura }
}

/** серия: следващият противник */
async function nextGauntlet() {
  saveReplay()
  showResult.value = false
  battle.dismiss()
  try {
    battle.startGauntletBattle(profile.state.prefs?.color || 'random')
    await init()
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message })
    router.push('/gauntlet')
  }
}
function leaveTo(path) {
  showResult.value = false
  battle.dismiss()
  router.push(path)
}

async function rematch() {
  const { botId, coin, stake, playerColor, minutes, mode, place, variant } = a.value
  if (a.value.local) {
    // двама играчи: реванш със сменени цветове
    const l = { ...a.value.local }
    showResult.value = false
    battle.dismiss()
    battle.start({ botId: 'friend', coin, stake: 0, minutes, mode, variant, local: l, color: playerColor === 'w' ? 'b' : 'w' })
    return init()
  }
  // ако балансът вече е +3 -> реваншът е приятелски
  const training = !!a.value.training
  const friendly = training || !!a.value.friendly || !profile.canBet(botId)
  showResult.value = false
  battle.dismiss()
  try {
    battle.start({ botId, coin, stake: friendly ? 0 : stake, friendly, training, place, minutes, mode, variant, color: playerColor === 'w' ? 'b' : 'w' }) // сменяме цветовете
    if (!friendly) sfx.coin()
    await init()
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message })
    router.push('/')
  }
}

onMounted(() => {
  alive = true
  init()
})
onBeforeUnmount(() => {
  alive = false
  stopClockLoop()
  if (a.value?.clock && a.value.status === 'playing') battle.saveClock({ w: clock.w, b: clock.b })
  sfx.stopMusic()
  sfx.setTheme({}) // дикторът извън битката – стандартният
})
</script>

<style scoped lang="scss">
.unlock-box {
  padding: 10px 14px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--lc) 14%, rgba(255, 255, 255, 0.03));
  border: 1px solid color-mix(in srgb, var(--lc) 50%, transparent);
  animation: unlockIn 0.6s cubic-bezier(0.2, 1.4, 0.4, 1) 0.2s both;
}
@keyframes unlockIn {
  from {
    opacity: 0;
    transform: scale(0.85);
  }
}
.battle-page {
  max-width: 1520px;
  margin: 0 auto;
}
.arena-area {
  position: relative;
  aspect-ratio: 16 / 9;
  min-height: 260px;
  flex-shrink: 0;
  transition: min-height 0.3s ease;
}
.arena-toggle {
  position: absolute;
  right: 6px;
  bottom: 6px;
  min-width: 34px;
  min-height: 34px;
  z-index: 20;
  background: rgba(16, 14, 40, 0.75);
  color: #fff;
}
.stars-box .gained {
  font-weight: 800;
  color: #ffd36e;
}
.ach-box {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}
.ach-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 12px;
  border-radius: 99px;
  font-size: 0.78rem;
  font-weight: 800;
  color: var(--ac);
  background: color-mix(in srgb, var(--ac) 14%, rgba(255, 255, 255, 0.03));
  border: 1px solid color-mix(in srgb, var(--ac) 45%, transparent);
  animation: achIn 0.5s cubic-bezier(0.2, 1.5, 0.4, 1) both;
}
@keyframes achIn {
  from {
    opacity: 0;
    transform: scale(0.7);
  }
}
.info-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.feed-card {
  flex: 1;
  min-height: 220px;
  max-height: 360px;
}
.backlog {
  position: absolute;
  right: 14px;
  bottom: 14px;
  z-index: 3;
  background: rgba(10, 8, 30, 0.6);
}
.status-bar {
  height: 48px;
  padding: 0 6px 0 14px;
  border-radius: 16px;
  overflow: hidden;
}
.status-text {
  min-width: 0;
  white-space: nowrap;
}
.tools {
  flex-shrink: 0;
  gap: 2px;
  .tool {
    min-height: 36px;
  }
}
.kbd-col {
  min-width: 36px;
}
.kbd {
  display: inline-grid;
  place-items: center;
  min-width: 22px;
  height: 22px;
  padding: 0 5px;
  border-radius: 6px;
  font-weight: 800;
  font-size: 0.72rem;
  background: rgba(255, 255, 255, 0.08);
  box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.35);
}
/* чий е ходът – светеща рамка (без промяна на размерите) */
.board-holder {
  position: relative;
  border-radius: 14px;
  transition: box-shadow 0.3s ease;
}
.board-holder.my-turn {
  box-shadow:
    0 0 0 2px rgba(79, 227, 193, 0.55),
    0 0 26px -6px rgba(79, 227, 193, 0.6);
}
.board-holder.premoving {
  box-shadow: 0 0 0 2px rgba(122, 184, 255, 0.45);
}
.fs-bar {
  width: min(calc(100vh - 80px), 96vw);
  height: 44px;
  padding: 0 6px 0 14px;
  border-radius: 14px;
  background: var(--cf-card-strong);
  border: 1px solid var(--cf-border);
  gap: 8px;
  .fs-clock {
    flex-shrink: 0;
    font-weight: 800;
    font-size: 0.8rem;
    padding: 3px 10px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.06);
    color: var(--cf-muted);
    &.on {
      color: #10112a;
      background: #4fe3c1;
    }
  }
}
.premove-chip {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 40;
  margin: 0;
}
.turn-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
  &.mine {
    background: #4fe3c1;
    box-shadow: 0 0 10px #4fe3c1;
    animation: pulse-soft 1.2s infinite;
  }
  &.wait {
    background: #ffc857;
  }
  &.over {
    background: #888;
  }
}
.board-row {
  align-items: stretch;
}
.stats {
  text-align: center;
  padding: 10px 0 0;
}
.record-line {
  font-size: clamp(1rem, 4.2vw, 1.25rem);
  font-weight: 700;
  line-height: 1.3;
}
.payout-box {
  text-align: center;
  padding: 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.05);
  &.win {
    background: rgba(79, 227, 160, 0.12);
    color: #a6f5c6;
  }
  &.loss {
    background: rgba(255, 107, 129, 0.1);
    color: #ffb3bf;
  }
}
/* часовниците: отстъп от дъската */
.clock-top {
  margin-bottom: 8px;
}
.clock-bottom {
  margin-top: 8px;
}
.status-bar {
  margin-bottom: 8px;
}
/* ---------------------------------------------------------------- изправен телефон */
.battle-page.m-phone {
  padding: 6px 6px 8px;
  overscroll-behavior-y: contain;
  .arena-area {
    aspect-ratio: auto;
    height: var(--cf-arena-h, 220px);
    min-height: 0;
    transition: height 0.25s ease;
  }
  .status-bar {
    height: 42px;
    margin-bottom: 6px;
    padding: 0 2px 0 10px;
    border-radius: 14px;
  }
  .clock-top {
    margin-bottom: 6px;
  }
  .clock-bottom {
    margin-top: 6px;
  }
  .info-area {
    margin-top: 6px;
  }
}
/* ---------------------------------------------------------------- легнал телефон */
.battle-page.m-land {
  padding: 6px;
  overscroll-behavior: none;
  .arena-area {
    aspect-ratio: auto;
    flex: 1 1 0;
    height: auto;
    min-height: 0;
  }
  .status-bar {
    height: 40px;
    margin: 0;
    padding: 0 2px 0 4px;
    border-radius: 14px;
  }
  .clock-top,
  .clock-bottom {
    margin: 0;
  }
}
.m-phone .tool,
.m-land .tool {
  min-width: 38px;
  min-height: 38px;
}
/* броячът на подсказките – вътре в лентата (иначе се реже отгоре) */
.m-phone .status-bar,
.m-land .status-bar {
  :deep(.q-badge--floating) {
    top: 1px;
    right: -1px;
    font-size: 0.6rem;
    padding: 1px 4px;
    min-height: 0;
  }
}
</style>
