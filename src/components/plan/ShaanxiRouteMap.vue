<template>
  <svg
    class="sx-route"
    :viewBox="`0 0 ${SHAANXI_GEO.width} ${SHAANXI_GEO.height}`"
    preserveAspectRatio="xMidYMid meet"
    role="img"
    aria-label="陕西省域帮销采购路线示意"
  >
    <defs>
      <linearGradient id="sxFill" x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0%" stop-color="#b8462c" />
        <stop offset="55%" stop-color="#9a2412" />
        <stop offset="100%" stop-color="#7a1006" />
      </linearGradient>
    </defs>

    <!-- 地市区域：深红底 + 白色分界，与助农一张图保持一致 -->
    <g>
      <path
        v-for="c in SHAANXI_GEO.cities"
        :key="c.name"
        :d="c.d"
        fill="url(#sxFill)"
        stroke="#fffaf2"
        stroke-width="4"
        stroke-linejoin="round"
      />
    </g>

    <!-- 地市名称 -->
    <g class="sx-label">
      <text v-for="c in SHAANXI_GEO.cities" :key="'n' + c.name" :x="c.cx" :y="c.cy">
        {{ shortName(c.name) }}
      </text>
    </g>

    <!-- 帮销路线：按天串起待对接产区 -->
    <g v-if="stops.length > 1">
      <polyline
        :points="linePoints"
        fill="none"
        stroke="#f2c76b"
        stroke-width="7"
        stroke-dasharray="16 12"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
    </g>

    <!-- 每天的落点 -->
    <g v-for="(s, i) in dayStops" :key="'d' + i">
      <circle :cx="s.x" :cy="s.y" r="26" fill="#fff8ee" stroke="#7a1006" stroke-width="5" />
      <text class="sx-day" :x="s.x" :y="s.y + 10">{{ s.day }}</text>
    </g>
  </svg>
</template>

<script setup>
import { computed } from 'vue'
import { SHAANXI_GEO, project } from '@/data/shaanxi-geo'

const props = defineProps({
  plan: { type: Object, default: null }
})

// 所有待对接产区按行程顺序连成一条线
const stops = computed(() => {
  const days = (props.plan && props.plan.plan) || []
  const out = []
  days.forEach(d => {
    ;(d.regions || []).forEach(r => {
      if (Number.isFinite(Number(r.lng)) && Number.isFinite(Number(r.lat))) {
        out.push({ ...project(r.lng, r.lat), day: d.day, name: r.name })
      }
    })
  })
  return out
})

const linePoints = computed(() => stops.value.map(s => s.x + ',' + s.y).join(' '))

// 每天只标一个带天数的落点，避免图面过密
const dayStops = computed(() => {
  const seen = {}
  return stops.value.filter(s => {
    if (seen[s.day]) return false
    seen[s.day] = true
    return true
  })
})

function shortName (name) {
  return String(name || '').replace(/市$/, '')
}
</script>

<style scoped>
.sx-route {
  display: block;
  width: 100%;
  height: 100%;
}
.sx-label text {
  fill: rgba(255, 248, 238, .82);
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 3px;
  text-anchor: middle;
  paint-order: stroke;
  stroke: rgba(122, 16, 6, .35);
  stroke-width: 3px;
}
.sx-day {
  fill: #7a1006;
  font-size: 30px;
  font-weight: 800;
  text-anchor: middle;
}
</style>
