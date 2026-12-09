<script setup>
/**
 * Сградите на картата (SVG <g>, рисувани с прости форми).
 * Началото (0,0) е долу в средата; сградата се издига нагоре (отрицателно y).
 */
defineProps({ type: { type: String, required: true } })
</script>

<template>
  <!-- ===================== Улично игрище ===================== -->
  <g v-if="type === 'street'">
    <path d="M-72 4 L72 4 L62 -14 L-62 -14 Z" fill="#3b3a58" />
    <path d="M-50 -2 L50 -2 M0 -2 L0 -12 M-44 -12 L44 -12" stroke="#e9e6ff" stroke-width="1.4" opacity="0.6" fill="none" />
    <!-- стена с графити -->
    <rect x="-64" y="-66" width="62" height="52" rx="3" fill="#5c4f86" />
    <path d="M-60 -30 q8 -16 18 -6 t18 -4 t14 8 L-6 -18 L-60 -18 Z" fill="#ff7a59" opacity="0.9" />
    <path d="M-58 -48 q10 -10 20 0 t20 -2" stroke="#4fe3c1" stroke-width="5" fill="none" stroke-linecap="round" />
    <text x="-33" y="-52" text-anchor="middle" font-size="13" font-weight="900" fill="#ffd36e" font-family="Unbounded, sans-serif" transform="rotate(-8 -33 -52)">CF</text>
    <!-- мрежеста ограда -->
    <g stroke="#b9b6d8" stroke-width="1" opacity="0.55">
      <path d="M-4 -14 L-4 -58 M22 -14 L22 -58 M-4 -58 L22 -58" stroke-width="2" />
      <path d="M-4 -50 L4 -58 M-4 -40 L14 -58 M-4 -30 L22 -56 M-4 -20 L22 -46 M2 -14 L22 -36 M12 -14 L22 -26 M-4 -48 L6 -58 M-4 -26 L18 -58 M-4 -16 L22 -52" />
    </g>
    <!-- баскетболен кош -->
    <rect x="40" y="-98" width="5" height="84" rx="2" fill="#c7cbe0" />
    <rect x="26" y="-112" width="34" height="22" rx="2" fill="#f4f2ff" stroke="#8b8fb5" stroke-width="1.5" />
    <rect x="37" y="-106" width="12" height="9" fill="none" stroke="#ff7a59" stroke-width="1.6" />
    <ellipse cx="43" cy="-89" rx="9" ry="2.5" fill="none" stroke="#ff7a3a" stroke-width="2.2" />
    <path d="M35 -89 L38 -78 M43 -89 L43 -77 M51 -89 L48 -78 M38 -78 L48 -78" stroke="#fff" stroke-width="0.9" opacity="0.8" />
    <circle cx="58" cy="-20" r="6" fill="#ff8a3a" />
    <path d="M52 -20 h12 M58 -26 v12" stroke="#7a3410" stroke-width="0.8" />
  </g>

  <!-- ===================== Боксова зала ===================== -->
  <g v-else-if="type === 'boxing'">
    <path d="M-66 4 L66 4 L58 -6 L-58 -6 Z" fill="#3b3a58" />
    <rect x="-56" y="-92" width="112" height="88" rx="3" fill="#8f3f35" />
    <g stroke="#6e2c25" stroke-width="1" opacity="0.7">
      <path d="M-56 -80 H56 M-56 -68 H56 M-56 -56 H56 M-56 -44 H56 M-56 -32 H56 M-56 -20 H56" />
      <path d="M-40 -92 V-80 M-10 -92 V-80 M20 -92 V-80 M45 -92 V-80 M-25 -80 V-68 M5 -80 V-68 M35 -80 V-68 M-40 -68 V-56 M-10 -68 V-56 M20 -68 V-56 M45 -68 V-56" />
    </g>
    <rect x="-62" y="-100" width="124" height="10" rx="2" fill="#5a2620" />
    <!-- табела -->
    <rect x="-36" y="-124" width="72" height="26" rx="5" fill="#1d2a6b" stroke="#4f8bff" stroke-width="2" />
    <text x="0" y="-105" text-anchor="middle" font-size="17" font-weight="900" fill="#cfe0ff" font-family="Unbounded, sans-serif" letter-spacing="2">BOX</text>
    <!-- ръкавици -->
    <path d="M-30 -98 v10 M30 -98 v10" stroke="#e9e6ff" stroke-width="1" />
    <ellipse cx="-30" cy="-82" rx="7" ry="8" fill="#e8344a" />
    <ellipse cx="30" cy="-82" rx="7" ry="8" fill="#e8344a" />
    <!-- прозорци и врата -->
    <rect x="-46" y="-58" width="24" height="20" rx="3" fill="#ffd98a" />
    <rect x="22" y="-58" width="24" height="20" rx="3" fill="#ffd98a" />
    <path d="M-34 -58 v20 M34 -58 v20" stroke="#8f3f35" stroke-width="2" />
    <rect x="-12" y="-36" width="24" height="32" rx="3" fill="#2a1a28" />
    <circle cx="7" cy="-20" r="1.6" fill="#ffd36e" />
  </g>

  <!-- ===================== Муай тай лагер ===================== -->
  <g v-else-if="type === 'muaythai'">
    <path d="M-70 4 L70 4 L60 -4 L-60 -4 Z" fill="#2f5a4a" />
    <!-- колове -->
    <g fill="#5a3a22">
      <rect x="-40" y="-28" width="5" height="26" />
      <rect x="-14" y="-28" width="5" height="26" />
      <rect x="10" y="-28" width="5" height="26" />
      <rect x="34" y="-28" width="5" height="26" />
    </g>
    <path d="M18 -4 L30 -28 M24 -4 L36 -28" stroke="#7a5230" stroke-width="2" />
    <rect x="-50" y="-32" width="100" height="6" rx="1" fill="#7a5230" />
    <rect x="-42" y="-62" width="84" height="30" fill="#a36a3c" />
    <path d="M-42 -54 H42 M-42 -46 H42 M-42 -38 H42" stroke="#8a5530" stroke-width="1" />
    <rect x="-10" y="-56" width="20" height="24" rx="2" fill="#3a2214" />
    <!-- тайландски покрив на две нива -->
    <path d="M-58 -60 L0 -100 L58 -60 L46 -60 L0 -90 L-46 -60 Z" fill="#c2412d" />
    <path d="M-50 -60 L0 -94 L50 -60 Z" fill="#d9543b" />
    <path d="M-34 -84 L0 -122 L34 -84 L24 -84 L0 -110 L-24 -84 Z" fill="#c2412d" />
    <path d="M-28 -84 L0 -116 L28 -84 Z" fill="#e8b23a" />
    <path d="M-58 -60 q-8 -2 -8 -12 M58 -60 q8 -2 8 -12 M-34 -84 q-7 -2 -6 -11 M34 -84 q7 -2 6 -11 M0 -122 l0 -10" stroke="#ffcf4a" stroke-width="2.4" fill="none" stroke-linecap="round" />
    <!-- палма -->
    <path d="M62 2 Q58 -40 70 -78" stroke="#7a5230" stroke-width="5" fill="none" stroke-linecap="round" />
    <path d="M70 -78 q-22 -6 -34 6 q16 -14 34 -6 Z M70 -78 q20 -10 34 2 q-16 -10 -34 -2 Z M70 -78 q-8 -20 -26 -24 q20 2 26 24 Z M70 -78 q10 -20 28 -18 q-18 0 -28 18 Z" fill="#3fbf7f" stroke="#2f9a63" stroke-width="2" />
  </g>

  <!-- ===================== Таекуондо доджанг (ханок) ===================== -->
  <g v-else-if="type === 'dojang'">
    <path d="M-72 4 L72 4 L64 -8 L-64 -8 Z" fill="#545070" />
    <rect x="-60" y="-14" width="120" height="8" fill="#6c6890" />
    <rect x="-50" y="-62" width="100" height="48" fill="#f1ede4" />
    <g fill="#6b4226">
      <rect x="-50" y="-62" width="5" height="48" />
      <rect x="-18" y="-62" width="5" height="48" />
      <rect x="13" y="-62" width="5" height="48" />
      <rect x="45" y="-62" width="5" height="48" />
    </g>
    <path d="M-45 -40 h27 M18 -40 h27" stroke="#c9b9a0" stroke-width="1" />
    <!-- таегук -->
    <circle cx="0" cy="-40" r="11" fill="#2a5bd7" />
    <path d="M-11 -40 a11 11 0 0 1 22 0 a5.5 5.5 0 0 1 -11 0 a5.5 5.5 0 0 0 -11 0 Z" fill="#e33a4e" />
    <!-- извит покрив -->
    <path d="M-82 -58 Q-56 -62 -40 -66 L40 -66 Q56 -62 82 -58 Q60 -70 52 -84 L-52 -84 Q-60 -70 -82 -58 Z" fill="#2f3552" />
    <path d="M-52 -84 Q0 -92 52 -84" stroke="#4a5378" stroke-width="5" fill="none" />
    <path d="M-62 -70 Q0 -76 62 -70" stroke="#454d70" stroke-width="2" fill="none" />
    <path d="M-82 -58 q-4 -4 -2 -9 M82 -58 q4 -4 2 -9" stroke="#2f3552" stroke-width="4" stroke-linecap="round" fill="none" />
    <!-- знаме -->
    <path d="M66 -10 V-104" stroke="#cfcbe8" stroke-width="2" />
    <path d="M66 -104 h24 l-6 8 l6 8 h-24 Z" fill="#9b7bff" />
  </g>

  <!-- ===================== Карате доджо + тория ===================== -->
  <g v-else-if="type === 'dojo'">
    <path d="M-74 4 L74 4 L64 -6 L-64 -6 Z" fill="#4a4566" />
    <rect x="-24" y="-60" width="84" height="54" fill="#d9c49a" />
    <g fill="#5a3a22">
      <rect x="-24" y="-60" width="4" height="54" />
      <rect x="18" y="-60" width="4" height="54" />
      <rect x="56" y="-60" width="4" height="54" />
    </g>
    <path d="M-20 -40 h38 M22 -40 h34 M-20 -24 h38 M22 -24 h34" stroke="#a88f64" stroke-width="1" />
    <rect x="-2" y="-34" width="16" height="28" fill="#3a2a22" />
    <path d="M-38 -58 L18 -100 L74 -58 Z" fill="#33304a" />
    <path d="M-30 -58 L18 -94 L66 -58 Z" fill="#3e3a5a" />
    <path d="M-40 -58 h116" stroke="#26233a" stroke-width="4" />
    <circle cx="18" cy="-74" r="6" fill="#ff5d73" />
    <!-- тория -->
    <g fill="#e2372f">
      <rect x="-66" y="-74" width="6" height="74" />
      <rect x="-36" y="-74" width="6" height="74" />
      <rect x="-70" y="-66" width="44" height="5" />
      <path d="M-78 -80 Q-48 -74 -18 -80 L-20 -86 Q-48 -80 -76 -86 Z" />
    </g>
    <rect x="-54" y="-74" width="6" height="8" fill="#1d1a2e" />
  </g>

  <!-- ===================== Шаолински храм (пагода) ===================== -->
  <g v-else-if="type === 'shaolin'">
    <path d="M-70 4 L70 4 L60 -8 L-60 -8 Z" fill="#4c4766" />
    <path d="M-20 4 L20 4 L16 -8 L-16 -8 Z" fill="#7b759c" />
    <path d="M-16 -2 h32 M-14 -6 h28" stroke="#5e5880" stroke-width="1" />
    <rect x="-44" y="-40" width="88" height="32" fill="#b83a2e" />
    <g fill="#7d2219">
      <rect x="-40" y="-40" width="4" height="32" />
      <rect x="-14" y="-40" width="4" height="32" />
      <rect x="10" y="-40" width="4" height="32" />
      <rect x="36" y="-40" width="4" height="32" />
    </g>
    <path d="M-62 -38 Q-40 -44 -30 -50 L30 -50 Q40 -44 62 -38 L50 -50 L-50 -50 Z" fill="#e0a52a" />
    <rect x="-32" y="-70" width="64" height="20" fill="#c4432f" />
    <path d="M-50 -68 Q-30 -73 -22 -78 L22 -78 Q30 -73 50 -68 L40 -78 L-40 -78 Z" fill="#f0b934" />
    <rect x="-20" y="-96" width="40" height="18" fill="#c4432f" />
    <path d="M-36 -94 Q-20 -99 -14 -104 L14 -104 Q20 -99 36 -94 L28 -104 L-28 -104 Z" fill="#ffcf4a" />
    <path d="M0 -104 V-122" stroke="#ffcf4a" stroke-width="3" />
    <circle cx="0" cy="-124" r="3.5" fill="#ffe08a" />
    <path d="M-62 -38 q-5 -2 -4 -8 M62 -38 q5 -2 4 -8 M-50 -68 q-4 -2 -3 -7 M50 -68 q4 -2 3 -7" stroke="#ffcf4a" stroke-width="2.2" fill="none" stroke-linecap="round" />
    <circle cx="0" cy="-60" r="5" fill="#ffd36e" />
  </g>

  <!-- ===================== Небесният връх (таен бос) ===================== -->
  <g v-else-if="type === 'summit'">
    <ellipse cx="0" cy="-60" rx="62" ry="62" fill="#b98cff" opacity="0.12" />
    <path d="M-70 4 L-40 -22 L-10 -10 L20 -30 L70 4 Z" fill="#5c5480" />
    <path d="M-40 -22 L-30 -14 L-20 -18 L-10 -10 L-18 -8 Z" fill="#efeaff" opacity="0.6" />
    <path d="M-34 -26 L34 -26 L28 -34 L-28 -34 Z" fill="#cfc6f0" />
    <g fill="#f2eeff">
      <rect x="-26" y="-62" width="6" height="28" />
      <rect x="-9" y="-62" width="6" height="28" />
      <rect x="3" y="-62" width="6" height="28" />
      <rect x="20" y="-62" width="6" height="28" />
    </g>
    <path d="M-34 -62 L0 -78 L34 -62 Z" fill="#7a5cd6" />
    <!-- огромен цар -->
    <g transform="translate(0 -84)">
      <path d="M-11 0 L11 0 L8 -8 L13 -28 L-13 -28 L-8 -8 Z" fill="#ffd36e" />
      <ellipse cx="0" cy="-30" rx="15" ry="4" fill="#ffe08a" />
      <path d="M-8 -33 Q0 -46 8 -33 Z" fill="#ffd36e" />
      <path d="M0 -46 V-56 M-5 -51 H5" stroke="#ffd36e" stroke-width="3" stroke-linecap="round" />
    </g>
    <g fill="#fff" opacity="0.22">
      <ellipse cx="-50" cy="-6" rx="30" ry="7" />
      <ellipse cx="48" cy="-2" rx="26" ry="6" />
    </g>
  </g>

  <!-- ===================== Кулата на сенките (Фантома) ===================== -->
  <g v-else-if="type === 'shadow'">
    <circle cx="26" cy="-92" r="14" fill="#e9e4ff" opacity="0.85" />
    <circle cx="32" cy="-96" r="12" fill="#1b1838" />
    <ellipse cx="0" cy="-50" rx="58" ry="58" fill="#7d5cff" opacity="0.12" />
    <path d="M-22 4 L-16 -70 L16 -70 L22 4 Z" fill="#2a2450" />
    <path d="M-26 -70 L0 -98 L26 -70 Z" fill="#3b2f6b" />
    <g fill="#7d5cff">
      <rect x="-6" y="-58" width="12" height="16" rx="6" />
      <rect x="-6" y="-34" width="12" height="16" rx="6" opacity="0.7" />
    </g>
    <text x="0" y="-46" text-anchor="middle" font-size="13" font-weight="900" fill="#e9e4ff">?</text>
    <path d="M-46 4 Q-36 -10 -26 4 Z M26 4 Q36 -12 48 4 Z" fill="#221d42" />
    <g fill="#b9a8ff" opacity="0.35">
      <ellipse cx="-40" cy="-4" rx="22" ry="5" />
      <ellipse cx="40" cy="0" rx="20" ry="5" />
    </g>
  </g>

  <!-- ===================== Тайно място (??? ) ===================== -->
  <g v-else-if="type.startsWith('secret')">
    <g fill="#8f88b8" opacity="0.55">
      <ellipse cx="-24" cy="-40" rx="30" ry="20" />
      <ellipse cx="18" cy="-48" rx="34" ry="26" />
      <ellipse cx="0" cy="-26" rx="52" ry="18" />
    </g>
    <text x="0" y="-30" text-anchor="middle" font-size="44" font-weight="900" fill="#e9e6ff" font-family="Unbounded, sans-serif">?</text>
  </g>

  <!-- ===================== Нинджа крепост ===================== -->
  <g v-else-if="type === 'fortress'">
    <circle cx="44" cy="-118" r="20" fill="#f3efd8" opacity="0.85" />
    <circle cx="52" cy="-122" r="18" fill="#2a2458" opacity="0.55" />
    <!-- каменна основа -->
    <path d="M-66 4 L66 4 L50 -34 L-50 -34 Z" fill="#6c6a80" />
    <g stroke="#55536a" stroke-width="1">
      <path d="M-60 -8 H60 M-56 -18 H56 M-52 -28 H52" />
      <path d="M-30 4 V-8 M10 4 V-8 M40 4 V-8 M-45 -8 V-18 M-10 -8 V-18 M25 -8 V-18 M-25 -18 V-28 M15 -18 V-28" />
    </g>
    <!-- кула (теншу) -->
    <rect x="-38" y="-58" width="76" height="24" fill="#eceaf4" />
    <path d="M-54 -56 Q-36 -60 -30 -66 L30 -66 Q36 -60 54 -56 L42 -66 L-42 -66 Z" fill="#23202f" />
    <rect x="-27" y="-84" width="54" height="18" fill="#eceaf4" />
    <path d="M-42 -82 Q-26 -86 -20 -92 L20 -92 Q26 -86 42 -82 L32 -92 L-32 -92 Z" fill="#23202f" />
    <rect x="-16" y="-106" width="32" height="14" fill="#eceaf4" />
    <path d="M-28 -104 L0 -122 L28 -104 Z" fill="#23202f" />
    <g fill="#23202f">
      <rect x="-30" y="-52" width="7" height="9" />
      <rect x="-12" y="-52" width="7" height="9" />
      <rect x="5" y="-52" width="7" height="9" />
      <rect x="23" y="-52" width="7" height="9" />
      <rect x="-18" y="-80" width="7" height="8" />
      <rect x="11" y="-80" width="7" height="8" />
      <rect x="-4" y="-102" width="8" height="7" />
    </g>
    <path d="M-6 -122 q6 -6 12 0" stroke="#ffd36e" stroke-width="2" fill="none" />
    <!-- знамена: бяло и черно -->
    <path d="M-60 -32 V-96" stroke="#cfcbe8" stroke-width="2" />
    <path d="M-60 -96 h18 v26 l-9 -6 l-9 6 Z" fill="#f4f6ff" />
    <circle cx="-51" cy="-84" r="4" fill="#2aa8ff" />
    <path d="M60 -32 V-96" stroke="#cfcbe8" stroke-width="2" />
    <path d="M60 -96 h-18 v26 l9 -6 l9 6 Z" fill="#15141c" />
    <circle cx="51" cy="-84" r="4" fill="#d01f3c" />
  </g>
</template>
