<template>
  <section id="ai-chat" class="hf-section">
    <div class="container">
      <div class="hf-eyebrow">AI · 助农问答</div>
      <h2 class="hf-title">想问什么，<span class="accent">直接问 AI</span></h2>
      <p class="hf-sub">
        像聊天一样问「买什么、去哪买、怎么帮」。AI 基于平台真实的产区与农产数据即时作答，
        推荐结果可直接加购。
      </p>

      <div class="chat mt-4">
        <div class="chat__head">
          <div class="chat__title">
            <span class="chat__logo"><i class="bi bi-stars"></i></span>
            <div>
              <strong>红乡智推 · 助农 AI 助手</strong>
              <span class="chat__status"><i class="dot"></i>在线，随时为你解答</span>
            </div>
          </div>
          <button class="chat__reset" type="button" title="清空对话" @click="reset">
            <i class="bi bi-arrow-counterclockwise"></i>清空
          </button>
        </div>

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
                      <span class="price">¥{{ money(p.price) }}<em>/{{ p.unit }}</em></span>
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

        <div class="chat__input">
          <input
            v-model="draft"
            type="text"
            placeholder="试试：帮我配一单200元的送礼农产"
            @keyup.enter="send()"
          />
          <button type="button" :disabled="busy || !draft.trim()" @click="send()">
            <i class="bi bi-send-fill"></i>发送
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import ProductImage from '@/components/common/ProductImage.vue'
import { aiChat } from '@/api'
import { useCartStore } from '@/stores/cart'
import { useUiStore } from '@/stores/ui'
import { money } from '@/utils/format'

const cart = useCartStore()
const ui = useUiStore()

const WELCOME = {
  text: '你好，我是红乡智推的助农 AI 助手。可以帮你按预算和场景选品、介绍产区、讲解认养/预售/溯源，直接点下方问题或输入你想问的。',
  suggestions: ['帮我配一单200元的送礼农产', '洛川苹果产自哪里', '怎么参与果树认养', '农产品怎么溯源']
}

const messages = ref([])
const draft = ref('')
const loading = ref(false)
const typing = ref(false)
const bodyRef = ref(null)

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

function reset () {
  messages.value = [{ role: 'ai', text: WELCOME.text, products: [], regions: [], suggestions: WELCOME.suggestions.slice() }]
  draft.value = ''
  scrollToBottom()
}
reset()

async function send (preset) {
  const text = String(preset !== undefined && preset !== null ? preset : draft.value).trim()
  if (!text || busy.value) return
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
  cart.add(p, 1)
  ui.show('已加入购物车：' + p.name, 'bi-cart-check-fill')
}

function addAll (msg) {
  if (!msg.products || !msg.products.length) return
  msg.products.forEach(p => cart.add(p, 1))
  ui.show('已加入 ' + msg.products.length + ' 件农产，合计 ¥' + money(msg.total), 'bi-cart-check-fill')
}
</script>

<style scoped>
.chat {
  background: #fff;
  border: 1px solid var(--gov-line, #e3e0d8);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 10px 34px rgba(107, 11, 2, 0.08);
}
.chat__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  background: linear-gradient(90deg, #fdf6ee, #fff);
  border-bottom: 1px solid var(--gov-line, #e3e0d8);
}
.chat__title { display: flex; align-items: center; gap: 12px; }
.chat__title strong { display: block; font-size: 15px; color: var(--gov-red-deep, #6b0b02); }
.chat__logo {
  width: 38px; height: 38px; border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, var(--gov-red-light, #a3122a), var(--gov-red-deep, #6b0b02));
  color: #fff; font-size: 18px;
}
.chat__status { display: flex; align-items: center; gap: 5px; font-size: 12px; color: #8a8177; margin-top: 2px; }
.chat__status .dot { width: 7px; height: 7px; border-radius: 50%; background: #2fa36b; }
.chat__reset {
  border: 1px solid var(--gov-line, #e3e0d8); background: #fff; color: #8a8177;
  font-size: 12px; padding: 5px 12px; border-radius: 20px; cursor: pointer;
}
.chat__reset:hover { color: var(--gov-red, #8c1007); border-color: var(--gov-red-light, #a3122a); }

.chat__body {
  height: 440px;
  overflow-y: auto;
  padding: 20px 18px;
  background: #fbfaf7;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.msg { display: flex; gap: 10px; max-width: 92%; }
.msg--ai { align-self: flex-start; }
.msg--user { align-self: flex-end; flex-direction: row-reverse; }
.msg__avatar {
  flex: 0 0 30px; width: 30px; height: 30px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: 14px; color: #fff;
}
.msg--ai .msg__avatar { background: linear-gradient(135deg, var(--gov-red-light, #a3122a), var(--gov-red-deep, #6b0b02)); }
.msg--user .msg__avatar { background: #c9a064; }
.msg__main { min-width: 0; }
.msg__bubble {
  padding: 11px 15px; border-radius: 12px; font-size: 14px; line-height: 1.75;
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

.cards { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; width: 100%; }
.card {
  display: flex; align-items: center; gap: 12px;
  background: #fff; border: 1px solid var(--gov-line, #e3e0d8); border-radius: 10px; padding: 10px;
}
.card__img { flex: 0 0 56px; width: 56px; height: 56px; border-radius: 8px; overflow: hidden; background: #f3ede4; }
.card__info { flex: 1; min-width: 0; }
.card__info h6 { margin: 0 0 3px; font-size: 14px; }
.card__meta { display: flex; align-items: baseline; gap: 10px; }
.card__meta .price { color: var(--gov-red-light, #a3122a); font-weight: 700; font-size: 15px; }
.card__meta .price em { font-style: normal; font-size: 11px; color: #8a8177; font-weight: 400; }
.card__meta .region { font-size: 12px; color: #8a8177; }
.card__why { font-size: 12px; color: #a3122a; opacity: .8; margin-top: 2px; }
.card__add {
  flex: 0 0 auto; border: 1px solid var(--gov-red-light, #a3122a); color: var(--gov-red-light, #a3122a);
  background: #fff; border-radius: 18px; padding: 5px 12px; font-size: 12px; cursor: pointer;
}
.card__add:hover { background: var(--gov-red-light, #a3122a); color: #fff; }
.cards__foot { display: flex; align-items: center; justify-content: space-between; padding: 4px 2px; font-size: 13px; color: #6b5d4f; }
.cards__foot b { color: var(--gov-red-light, #a3122a); }
.cards__foot button { border: none; background: var(--gov-red, #8c1007); color: #fff8ee; border-radius: 18px; padding: 6px 16px; font-size: 12px; cursor: pointer; }
.cards__foot button:hover { background: var(--gov-red-deep, #6b0b02); }

.regions { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; width: 100%; }
.region-card { background: #fff; border: 1px solid var(--gov-line, #e3e0d8); border-left: 3px solid var(--gov-gold, #c9a064); border-radius: 8px; padding: 12px 14px; }
.region-card__top { display: flex; align-items: baseline; gap: 10px; }
.region-card__top strong { font-size: 15px; color: var(--gov-red-deep, #6b0b02); }
.region-card__top span { font-size: 12px; color: #8a8177; }
.region-card__metrics { display: flex; gap: 22px; margin: 8px 0 6px; }
.region-card__metrics span { font-size: 12px; color: #8a8177; }
.region-card__metrics b { font-size: 18px; color: var(--gov-red-light, #a3122a); margin-right: 4px; }
.region-card__coop { font-size: 12px; color: #6b5d4f; }

.msg__sugs { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.msg__sugs button {
  border: 1px solid var(--gov-gold, #c9a064); background: #fff; color: #6b5d4f;
  font-size: 12px; padding: 6px 13px; border-radius: 18px; cursor: pointer;
}
.msg__sugs button:hover { background: #fdf3e3; color: var(--gov-red, #8c1007); }

.chat__input { display: flex; gap: 10px; padding: 14px 16px; border-top: 1px solid var(--gov-line, #e3e0d8); background: #fff; }
.chat__input input {
  flex: 1; border: 1px solid var(--gov-line, #e3e0d8); border-radius: 22px;
  padding: 11px 18px; font-size: 14px; outline: none; background: #fbfaf7;
}
.chat__input input:focus { border-color: var(--gov-red-light, #a3122a); background: #fff; }
.chat__input button {
  border: none; background: var(--gov-red, #8c1007); color: #fff8ee;
  border-radius: 22px; padding: 0 22px; font-size: 14px; cursor: pointer; display: flex; align-items: center; gap: 6px;
}
.chat__input button:disabled { opacity: .5; cursor: not-allowed; }
.chat__input button:not(:disabled):hover { background: var(--gov-red-deep, #6b0b02); }

@media (max-width: 576px) {
  .chat__body { height: 400px; }
  .msg { max-width: 100%; }
}
</style>
