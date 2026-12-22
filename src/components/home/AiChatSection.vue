<template>
  <div class="ai-assistant">
    <!-- 悬浮对话面板 -->
    <transition name="ai-pop">
      <section v-if="open" class="ai-panel" :style="panelStyle" role="dialog" aria-label="小乡 AI 助农助手">
        <header class="ai-panel__head">
          <img class="ai-panel__avatar" src="/images/xiaoxiang.png" alt="小乡">
          <div class="ai-panel__title">
            <strong>小乡<em>AI 助农助手</em></strong>
            <span class="ai-panel__status"><i class="dot"></i>在线，随时为你解答</span>
          </div>
          <button class="ai-panel__act" type="button" title="清空对话" @click="reset">
            <i class="bi bi-arrow-counterclockwise"></i>
          </button>
          <button class="ai-panel__act" type="button" title="收起" @click="closeChat">
            <i class="bi bi-x-lg"></i>
          </button>
        </header>

        <div ref="bodyRef" class="chat__body">
          <div
            v-for="(msg, idx) in messages"
            :key="idx"
            class="msg"
            :class="msg.role === 'user' ? 'msg--user' : 'msg--ai'"
          >
            <span class="msg__avatar">
              <i :class="msg.role === 'user' ? 'bi bi-person' : 'bi bi-stars'"></i>
            </span>
            <div class="msg__main">
              <div class="msg__bubble">
                <span>{{ msg.text }}</span><i v-if="typing && idx === messages.length - 1 && msg.role === 'ai'" class="cursor"></i>
              </div>

              <!-- 推荐商品卡片 -->
              <div v-if="msg.products && msg.products.length" class="cards">
                <div v-for="p in msg.products" :key="p.id" class="card">
                  <div class="card__img"><ProductImage :src="p.img" :alt="p.name" :cat="p.cat" /></div>
                  <div class="card__info">
                    <h6>{{ p.name }}</h6>
                    <div class="card__meta">
                      <span class="price">¥{{ money(p.price) }}<em>/{{ p.unit }}</em><em v-if="p.num > 1" class="qty">×{{ p.num }}</em></span>
                      <span v-if="p.region" class="region">{{ p.region }}</span>
                    </div>
                    <div v-if="p.reasons && p.reasons.length" class="card__why">· {{ p.reasons[0] }}</div>
                  </div>
                  <button class="card__add" type="button" @click="add(p)"><i class="bi bi-cart-plus"></i>加购</button>
                </div>
                <div class="cards__foot">
                  <span v-if="msg.total">合计 <b>¥{{ money(msg.total) }}</b></span>
                  <button type="button" @click="addAll(msg)"><i class="bi bi-cart-check"></i>全部加入购物车</button>
                </div>
              </div>

              <!-- 产区卡片 -->
              <div v-if="msg.regions && msg.regions.length" class="regions">
                <div v-for="r in msg.regions" :key="r.id" class="region-card">
                  <div class="region-card__top">
                    <strong>{{ r.name }}</strong><span>{{ r.city }} · 主产{{ r.main }}</span>
                  </div>
                  <div class="region-card__metrics">
                    <span><b>{{ r.households }}</b>带动农户</span>
                    <span><b>{{ r.help_index }}</b>助农指数</span>
                  </div>
                  <div class="region-card__coop">{{ r.coop }}</div>
                </div>
              </div>

              <!-- 快捷追问 -->
              <div
                v-if="msg.role === 'ai' && msg.suggestions && msg.suggestions.length && idx === lastAiIdx && !busy"
                class="msg__sugs"
              >
                <button v-for="(s, i) in msg.suggestions" :key="i" type="button" @click="send(s)">{{ s }}</button>
              </div>
            </div>
          </div>

          <div v-if="loading" class="msg msg--ai">
            <span class="msg__avatar"><i class="bi bi-stars"></i></span>
            <div class="msg__main">
              <div class="msg__bubble msg__bubble--typing"><span class="tdot"></span><span class="tdot"></span><span class="tdot"></span></div>
            </div>
          </div>
        </div>

        <div v-if="!user.isLoggedIn" class="ai-panel__login">
          <i class="bi bi-lock"></i>
          <span>登录后可向小乡提问、把推荐农产加入购物车</span>
          <button type="button" @click="goLogin">去登录</button>
        </div>

        <div class="chat__input">
          <input
            ref="inputRef"
            v-model="draft"
            type="text"
            placeholder="问问小乡：200 元送礼怎么配？"
            @keyup.enter="send()"
          />
          <button type="button" :disabled="busy || !draft.trim()" @click="send()">
            <i class="bi bi-send-fill"></i><span>发送</span>
          </button>
        </div>
        <p class="ai-panel__note">内容由 AI 生成，产地与价格请以商品页为准</p>
      </section>
    </transition>

    <!-- 悬浮头像按钮 -->
    <button
      v-if="!open"
      class="ai-fab"
      :class="{ 'is-dragging': dragging }"
      type="button"
      :style="fabStyle"
      aria-label="打开小乡 AI 助农助手，可拖动移动"
      title="拖动可移动 · 点击问小乡"
      @pointerdown="onFabPointerDown"
      @click="onFabClick"
    >
      <span class="ai-fab__pulse"></span>
      <img src="/images/xiaoxiang.png" alt="小乡" draggable="false">
      <span class="ai-fab__dot"></span>
      <span class="ai-fab__hint">问小乡 · AI 助农</span>
    </button>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import ProductImage from '@/components/common/ProductImage.vue'
import { aiChat } from '@/api'
import { useCartStore } from '@/stores/cart'
import { useUiStore } from '@/stores/ui'
import { useUserStore } from '@/stores/user'
import { ensureLogin } from '@/utils/auth'
import { money } from '@/utils/format'

const cart = useCartStore()
const ui = useUiStore()
const user = useUserStore()
const router = useRouter()

const WELCOME = {
  text: '你好，我是小乡，红乡智推的助农 AI 助手。可以帮你按预算和场景选品、介绍产区、讲解认养/预售/溯源，直接点下方问题或输入你想问的。',
  suggestions: ['帮我配一单200元的送礼农产', '洛川苹果产自哪里', '怎么参与果树认养', '农产品怎么溯源']
}

const open = ref(false)
const messages = ref([])
const draft = ref('')
const loading = ref(false)
const typing = ref(false)
const bodyRef = ref(null)
const inputRef = ref(null)

// 悬浮头像的位置与拖动状态
const pos = ref({ x: 0, y: 0 })
const posReady = ref(false)
const viewport = ref({ w: 0, h: 0 })
const dragging = ref(false)
let suppressClick = false

const busy = computed(() => loading.value || typing.value)
const lastAiIdx = computed(() => {
  for (let i = messages.value.length - 1; i >= 0; i--) {
    if (messages.value[i].role === 'ai') return i
  }
  return -1
})

function scrollToBottom () {
  nextTick(() => {
    const el = bodyRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function openChat () {
  open.value = true
  nextTick(() => {
    if (inputRef.value) inputRef.value.focus()
    scrollToBottom()
  })
}

function closeChat () {
  open.value = false
}

function onKeydown (e) {
  if (e.key === 'Escape' && open.value) closeChat()
}

/* ---------- 悬浮头像拖动 ---------- */
function fabSize () {
  return viewport.value.w <= 576 ? 58 : 64
}

function clampPosition (p) {
  const size = fabSize()
  p.x = Math.min(Math.max(8, p.x), viewport.value.w - 8 - size)
  p.y = Math.min(Math.max(8, p.y), viewport.value.h - 8 - size)
}

function initPosition () {
  viewport.value = { w: window.innerWidth, h: window.innerHeight }
  const size = fabSize()
  let saved = null
  try { saved = JSON.parse(localStorage.getItem('xiaoxiang-pos') || 'null') } catch (e) { saved = null }
  const x = saved && Number.isFinite(saved.x) ? saved.x : viewport.value.w - 26 - size
  const y = saved && Number.isFinite(saved.y) ? saved.y : viewport.value.h - 26 - size
  pos.value = { x, y }
  clampPosition(pos.value)
  posReady.value = true
}

function onResize () {
  viewport.value = { w: window.innerWidth, h: window.innerHeight }
  clampPosition(pos.value)
}

const fabStyle = computed(() => {
  if (!posReady.value) return {}
  return { left: pos.value.x + 'px', top: pos.value.y + 'px', right: 'auto', bottom: 'auto' }
})

// 聊天面板跟随头像位置弹出，并限制在视口内
const panelStyle = computed(() => {
  if (!posReady.value || viewport.value.w <= 576) return {}
  const w = 384
  const h = Math.min(600, viewport.value.h - 132)
  let left = pos.value.x + fabSize() - w
  left = Math.min(Math.max(10, left), viewport.value.w - w - 10)
  let top = pos.value.y - h - 12
  top = Math.min(Math.max(12, top), viewport.value.h - h - 12)
  return { left: left + 'px', top: top + 'px', right: 'auto', bottom: 'auto' }
})

function onFabPointerDown (e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  const startX = e.clientX
  const startY = e.clientY
  const originX = pos.value.x
  const originY = pos.value.y
  let moved = false

  function onMove (ev) {
    const dx = ev.clientX - startX
    const dy = ev.clientY - startY
    if (!moved && Math.hypot(dx, dy) > 4) {
      moved = true
      dragging.value = true
    }
    if (moved) {
      pos.value = { x: originX + dx, y: originY + dy }
      clampPosition(pos.value)
    }
  }

  function onUp () {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
    dragging.value = false
    suppressClick = moved
    if (moved) {
      try { localStorage.setItem('xiaoxiang-pos', JSON.stringify(pos.value)) } catch (e) { /* 忽略存储失败 */ }
    }
  }

  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
}

function onFabClick () {
  // 拖动结束时浏览器仍会触发 click，这里拦截一次，避免误开面板
  if (suppressClick) {
    suppressClick = false
    return
  }
  openChat()
}

onMounted(() => {
  initPosition()
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
})

function reset () {
  messages.value = [{ role: 'ai', text: WELCOME.text, products: [], regions: [], suggestions: WELCOME.suggestions.slice() }]
  draft.value = ''
  scrollToBottom()
}
reset()

async function send (preset) {
  const text = String(preset !== undefined && preset !== null ? preset : draft.value).trim()
  if (!text || busy.value) return
  // 未登录不允许提问，直接引导登录并回跳当前页
  if (!ensureLogin('向小乡提问')) return
  messages.value.forEach(m => { if (m.role === 'ai') m.suggestions = [] })
  messages.value.push({ role: 'user', text })
  draft.value = ''
  loading.value = true
  scrollToBottom()
  try {
    const res = await aiChat({ message: text })
    loading.value = false
    await playReply(res || {})
  } catch (e) {
    loading.value = false
    messages.value.push({ role: 'ai', text: '抱歉，我这边暂时没响应，请稍后再试一次。', products: [], regions: [], suggestions: [] })
    scrollToBottom()
  }
}

function playReply (res) {
  return new Promise(resolve => {
    messages.value.push({ role: 'ai', text: '', products: [], regions: [], suggestions: [], total: res.total || 0 })
    const msg = messages.value[messages.value.length - 1]
    const full = res.text || ''
    if (!full) {
      finish(msg, res)
      resolve()
      return
    }
    typing.value = true
    let i = 0
    const timer = setInterval(() => {
      i += 2
      msg.text = full.slice(0, i)
      scrollToBottom()
      if (i >= full.length) {
        clearInterval(timer)
        finish(msg, res)
        resolve()
      }
    }, 28)
  })
}

function finish (msg, res) {
  msg.products = res.products || []
  msg.regions = res.regions || []
  msg.suggestions = res.suggestions || []
  msg.total = res.total || 0
  typing.value = false
  scrollToBottom()
}

function add (p) {
  if (!ensureLogin('加入购物车')) return
  cart.add(p, p.num || 1)
  ui.show('已加入购物车：' + p.name, 'bi-cart-check-fill')
}

function addAll (msg) {
  if (!msg.products || !msg.products.length) return
  if (!ensureLogin('加入购物车')) return
  let units = 0
  msg.products.forEach(p => {
    units += p.num || 1
    cart.add(p, p.num || 1)
  })
  ui.show('已加入 ' + msg.products.length + ' 款 / 共 ' + units + ' 件农产，合计 ¥' + money(msg.total), 'bi-cart-check-fill')
}

function goLogin () {
  router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
}
</script>

<style scoped>
/* ---------- 悬浮头像按钮 ---------- */
.ai-fab {
  position: fixed;
  right: 26px;
  bottom: 26px;
  width: 64px;
  height: 64px;
  padding: 0;
  border: 3px solid #fff;
  border-radius: 50%;
  background: linear-gradient(145deg, #fff, #f4ead9);
  box-shadow: 0 14px 32px rgba(90, 30, 10, .28);
  cursor: grab;
  touch-action: none;
  user-select: none;
  z-index: 2000;
  transition: transform .2s, box-shadow .2s;
}
.ai-fab:hover { transform: translateY(-3px); box-shadow: 0 18px 38px rgba(90, 30, 10, .34); }
.ai-fab.is-dragging,
.ai-fab.is-dragging:hover { cursor: grabbing; transform: none; transition: none; box-shadow: 0 14px 32px rgba(90, 30, 10, .28); }
.ai-fab.is-dragging .ai-fab__hint { opacity: 0; }
.ai-fab img { display: block; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
.ai-fab__dot {
  position: absolute; right: 2px; bottom: 4px;
  width: 12px; height: 12px; border-radius: 50%;
  background: #2fa36b; border: 2px solid #fff;
}
.ai-fab__pulse {
  position: absolute; inset: -3px; border-radius: 50%;
  border: 2px solid rgba(163, 18, 42, .35);
  animation: ai-pulse 2.4s ease-out infinite;
  pointer-events: none;
}
@keyframes ai-pulse {
  0% { transform: scale(1); opacity: .65; }
  70%, 100% { transform: scale(1.28); opacity: 0; }
}
.ai-fab__hint {
  position: absolute; right: 76px; top: 50%;
  transform: translateY(-50%) translateX(6px);
  padding: 7px 13px;
  border-radius: 999px;
  background: linear-gradient(135deg, #9b2210, #6b0b02);
  color: #fff4e4;
  font-size: 12px; white-space: nowrap;
  box-shadow: 0 8px 20px rgba(90, 30, 10, .26);
  opacity: 0; pointer-events: none;
  transition: opacity .2s, transform .2s;
}
.ai-fab:hover .ai-fab__hint,
.ai-fab:focus-visible .ai-fab__hint { opacity: 1; transform: translateY(-50%) translateX(0); }

/* ---------- 悬浮对话面板 ---------- */
.ai-panel {
  position: fixed;
  right: 26px;
  bottom: 102px;
  width: 384px;
  height: 600px;
  max-height: calc(100vh - 132px);
  display: flex;
  flex-direction: column;
  background: #fbfaf7;
  border: 1px solid rgba(140, 16, 7, .14);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 26px 70px rgba(80, 20, 10, .3);
  z-index: 2000;
  transform-origin: bottom right;
}
.ai-panel__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 13px 14px;
  background:
    radial-gradient(320px 120px at 0 0, rgba(255, 216, 155, .22), transparent 70%),
    linear-gradient(135deg, #9b2210, #6b0b02);
  color: #fff4e4;
}
.ai-panel__avatar {
  flex: none;
  width: 38px; height: 38px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid rgba(255, 255, 255, .78);
  background: #fff;
}
.ai-panel__title { flex: 1; min-width: 0; }
.ai-panel__title strong { display: block; font-size: 15px; color: #fff; letter-spacing: .5px; }
.ai-panel__title em {
  margin-left: 6px;
  font-style: normal;
  font-size: 11px;
  font-weight: 400;
  color: rgba(255, 244, 228, .72);
}
.ai-panel__status {
  display: flex; align-items: center; gap: 5px;
  margin-top: 2px;
  font-size: 11.5px;
  color: rgba(255, 244, 228, .72);
}
.ai-panel__status .dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: #63d69a;
  box-shadow: 0 0 0 3px rgba(99, 214, 154, .18);
}
.ai-panel__act {
  flex: none;
  width: 30px; height: 30px;
  display: flex; align-items: center; justify-content: center;
  border: 0; border-radius: 8px;
  background: rgba(255, 255, 255, .12);
  color: #fff4e4; font-size: 13px;
  cursor: pointer;
  transition: background .18s;
}
.ai-panel__act:hover { background: rgba(255, 255, 255, .24); }

/* ---------- 消息区 ---------- */
.chat__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 14px;
  background:
    radial-gradient(rgba(160, 130, 90, .05) 1px, transparent 1px),
    #fbfaf7;
  background-size: 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.msg { display: flex; gap: 9px; max-width: 100%; }
.msg--ai { align-self: flex-start; }
.msg--user { align-self: flex-end; flex-direction: row-reverse; }
.msg__avatar {
  flex: 0 0 28px; width: 28px; height: 28px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff;
}
.msg--ai .msg__avatar { background: linear-gradient(135deg, var(--gov-red-light, #a3122a), var(--gov-red-deep, #6b0b02)); }
.msg--user .msg__avatar { background: #c9a064; }
.msg__main { min-width: 0; }
.msg__bubble {
  padding: 9px 12px; border-radius: 12px; font-size: 13.5px; line-height: 1.7;
  white-space: pre-line; word-break: break-word;
}
.msg--ai .msg__bubble { background: #fff; border: 1px solid var(--gov-line, #e3e0d8); border-top-left-radius: 3px; color: #2b2b2b; }
.msg--user .msg__bubble { background: var(--gov-red, #8c1007); color: #fff8ee; border-top-right-radius: 3px; }
.msg__bubble .cursor { display: inline-block; width: 2px; height: 14px; background: var(--gov-red-light, #a3122a); margin-left: 2px; vertical-align: -2px; animation: blink .8s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }

.msg__bubble--typing { display: flex; gap: 5px; align-items: center; }
.tdot { width: 7px; height: 7px; border-radius: 50%; background: #cbb9a6; animation: bounce 1.2s infinite; }
.tdot:nth-child(2) { animation-delay: .2s; }
.tdot:nth-child(3) { animation-delay: .4s; }
@keyframes bounce { 0%, 60%, 100% { transform: translateY(0); opacity: .5; } 30% { transform: translateY(-5px); opacity: 1; } }

/* ---------- 商品 / 产区卡片 ---------- */
.cards { margin-top: 8px; display: flex; flex-direction: column; gap: 8px; width: 100%; }
.card {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 9px;
  background: #fff; border: 1px solid var(--gov-line, #e3e0d8); border-radius: 10px; padding: 8px;
}
.card:hover { transform: none; box-shadow: none; border-color: var(--gov-line, #e3e0d8); }
.card__img { flex: 0 0 46px; width: 46px; height: 46px; border-radius: 7px; overflow: hidden; background: #f3ede4; }
.card__img img { display: block; width: 100%; height: 100%; object-fit: cover; }
.card__info { flex: 1; min-width: 0; }
.card__info h6 { margin: 0 0 2px; font-size: 13px; line-height: 1.35; }
.card__meta { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.card__meta .price { color: var(--gov-red-light, #a3122a); font-weight: 700; font-size: 13.5px; }
.card__meta .price em { font-style: normal; font-size: 10.5px; color: #8a8177; font-weight: 400; }
.card__meta .price em.qty { color: #7a1006; font-weight: 800; font-size: 11.5px; margin-left: 4px; }
.card__meta .region { font-size: 11px; color: #8a8177; }
.card__why { font-size: 11px; color: #a3122a; opacity: .8; margin-top: 2px; }
.card__add {
  flex: 0 0 auto; border: 1px solid var(--gov-red-light, #a3122a); color: var(--gov-red-light, #a3122a);
  background: #fff; border-radius: 16px; padding: 4px 9px; font-size: 11.5px; cursor: pointer; white-space: nowrap;
}
.card__add:hover { background: var(--gov-red-light, #a3122a); color: #fff; }
.cards__foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 2px 2px 0; font-size: 12px; color: #6b5d4f; }
.cards__foot b { color: var(--gov-red-light, #a3122a); }
.cards__foot button { border: none; background: var(--gov-red, #8c1007); color: #fff8ee; border-radius: 16px; padding: 5px 12px; font-size: 11.5px; cursor: pointer; white-space: nowrap; }
.cards__foot button:hover { background: var(--gov-red-deep, #6b0b02); }

.regions { margin-top: 8px; display: flex; flex-direction: column; gap: 8px; width: 100%; }
.region-card { background: #fff; border: 1px solid var(--gov-line, #e3e0d8); border-left: 3px solid var(--gov-gold, #c9a064); border-radius: 8px; padding: 10px 12px; }
.region-card__top { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.region-card__top strong { font-size: 13.5px; color: var(--gov-red-deep, #6b0b02); }
.region-card__top span { font-size: 11px; color: #8a8177; }
.region-card__metrics { display: flex; gap: 18px; margin: 6px 0 4px; }
.region-card__metrics span { font-size: 11px; color: #8a8177; }
.region-card__metrics b { font-size: 16px; color: var(--gov-red-light, #a3122a); margin-right: 3px; }
.region-card__coop { font-size: 11px; color: #6b5d4f; }

.msg__sugs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.msg__sugs button {
  border: 1px solid var(--gov-gold, #c9a064); background: #fff; color: #6b5d4f;
  font-size: 11.5px; padding: 5px 10px; border-radius: 16px; cursor: pointer;
}
.msg__sugs button:hover { background: #fdf3e3; color: var(--gov-red, #8c1007); }

/* ---------- 未登录提示 ---------- */
.ai-panel__login {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  padding: 9px 12px;
  border-top: 1px solid var(--gov-line, #e3e0d8);
  background: #fdf4e6;
  font-size: 11.5px;
  color: #8a6a3c;
}
.ai-panel__login i { font-size: 12px; }
.ai-panel__login span { flex: 1; min-width: 0; }
.ai-panel__login button {
  flex: none;
  border: 1px solid var(--gov-red-light, #a3122a);
  background: #fff;
  color: var(--gov-red-light, #a3122a);
  border-radius: 14px;
  padding: 3px 11px;
  font-size: 11.5px;
  cursor: pointer;
}
.ai-panel__login button:hover { background: var(--gov-red-light, #a3122a); color: #fff; }

/* ---------- 输入区 ---------- */
.chat__input {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid var(--gov-line, #e3e0d8);
  background: #fff;
}
.chat__input input {
  flex: 1; min-width: 0;
  height: 40px;
  border: 1px solid var(--gov-line, #e3e0d8); border-radius: 20px;
  padding: 0 14px; font-size: 13px; outline: none; background: #fbfaf7;
}
.chat__input input:focus { border-color: var(--gov-red-light, #a3122a); background: #fff; }
.chat__input button {
  flex: none;
  height: 40px;
  border: none; background: var(--gov-red, #8c1007); color: #fff8ee;
  border-radius: 20px; padding: 0 14px; font-size: 13px; cursor: pointer;
  display: flex; align-items: center; gap: 5px;
}
.chat__input button:disabled { opacity: .5; cursor: not-allowed; }
.chat__input button:not(:disabled):hover { background: var(--gov-red-deep, #6b0b02); }

.ai-panel__note {
  margin: 0;
  padding: 0 12px 9px;
  background: #fff;
  font-size: 10.5px;
  line-height: 1.6;
  color: #a79c8e;
  text-align: center;
}

/* ---------- 动效与响应式 ---------- */
.ai-pop-enter-active,
.ai-pop-leave-active { transition: opacity .2s ease, transform .2s ease; }
.ai-pop-enter-from,
.ai-pop-leave-to { opacity: 0; transform: translateY(16px) scale(.96); }

@media (max-width: 576px) {
  .ai-fab { right: 16px; bottom: 16px; width: 58px; height: 58px; }
  .ai-fab__hint { display: none; }
  .ai-panel {
    left: 10px; right: 10px; bottom: 86px;
    width: auto;
    height: calc(100vh - 108px);
    max-height: none;
    border-radius: 14px;
  }
  .chat__body { padding: 14px 12px; }
}

@media (prefers-reduced-motion: reduce) {
  .ai-fab__pulse { animation: none; }
  .ai-pop-enter-active,
  .ai-pop-leave-active { transition: none; }
}
</style>