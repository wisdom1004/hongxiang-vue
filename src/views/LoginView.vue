<template>
  <main class="login-wrap">
    <div class="container">
      <div class="row g-0 login-shell">
        <div class="col-lg-5 login-intro">
          <div class="hf-eyebrow">产地直发 · 一物一码</div>
          <h1>让每一份山货<br><span>都卖得出去</span></h1>
          <p>登录后可查看认养与预售订单、收藏的农产、常用收货信息；合作社与运营人员可进入后台查看滞销预警与订单。</p>
          <ul class="login-points">
            <li><i class="bi bi-check2-circle"></i>认养果树，锁定果农一年的管护收益</li>
            <li><i class="bi bi-check2-circle"></i>预售尾款随行就市，先卖后采不压货</li>
            <li><i class="bi bi-check2-circle"></i>扫码溯源，看到采摘、质检、发货全过程</li>
          </ul>
          <div class="login-stats">
            <div><b>29</b><span>帮扶产区</span></div>
            <div><b>9</b><span>覆盖省份</span></div>
            <div><b>2.9<em>万</em></b><span>带动农户</span></div>
          </div>
        </div>

        <div class="col-lg-7 login-form-side">
          <div class="login-card">
            <div class="login-badge"><i class="bi bi-robot"></i></div>
            <h2>登录红乡智推</h2>
            <p class="login-card__sub">
              <template>首次使用短信验证码登录后将自动创建账号</template>
            </p>

            <div class="login-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                :aria-selected="mode === 'password'"
                :class="{ 'is-active': mode === 'password' }"
                @click="switchMode('password')"
              >密码登录</button>
              <button
                type="button"
                role="tab"
                :aria-selected="mode === 'code'"
                :class="{ 'is-active': mode === 'code' }"
                @click="switchMode('code')"
              >验证码登录</button>
            </div>

            <form @submit.prevent="submit" novalidate>
              <div class="mb-3">
                <label class="form-label" for="username">账号</label>
                <div class="field" :class="{ 'is-error': errors.account }">
                  <i class="bi bi-phone"></i>
                  <input id="username" ref="accountInput" v-model="account" type="text" class="form-control" placeholder="请输入 11 位手机号" maxlength="11" inputmode="numeric" autocomplete="username" @input="errors.account = ''">
                </div>
                <div v-if="errors.account" class="field-error">{{ errors.account }}</div>
              </div>

              <div v-if="mode === 'password'" class="mb-3">
                <label class="form-label" for="password">密码</label>
                <div class="field" :class="{ 'is-error': errors.password }">
                  <i class="bi bi-lock"></i>
                  <input id="password" v-model="password" :type="showPwd ? 'text' : 'password'" class="form-control" placeholder="请输入密码" autocomplete="current-password" @input="errors.password = ''">
                  <button type="button" class="field-eye" :aria-label="showPwd ? '隐藏密码' : '显示密码'" @click="showPwd = !showPwd">
                    <i :class="showPwd ? 'bi bi-eye-slash' : 'bi bi-eye'"></i>
                  </button>
                </div>
                <div v-if="errors.password" class="field-error">{{ errors.password }}</div>
              </div>
              <div v-else class="mb-3">
                <label class="form-label" for="code">短信验证码</label>
                <div class="field-group">
                  <div class="field" :class="{ 'is-error': errors.code }">
                    <i class="bi bi-shield-check"></i>
                    <input id="code" v-model="code" type="text" inputmode="numeric" maxlength="6" class="form-control" placeholder="请输入 6 位验证码" autocomplete="one-time-code" @input="errors.code = ''">
                  </div>
                  <button class="btn login-code-btn" type="button" :disabled="countdown > 0" @click="sendCode">
                    {{ countdown > 0 ? countdown + 's 后重发' : '获取验证码' }}
                  </button>
                </div>
                <div v-if="errors.code" class="field-error">{{ errors.code }}</div>
              </div>

              <div class="d-flex justify-content-between align-items-center mb-3">
                <div class="form-check">
                  <input id="remember" class="form-check-input" type="checkbox" checked>
                  <label class="form-check-label" for="remember">记住我</label>
                </div>
              </div>

              <button type="submit" class="btn theme-red w-100" :disabled="loading">
                <span v-if="loading" class="hf-spinner"></span>
                {{ loading ? '登录中…' : '登录 / 免费注册' }}
              </button>
            </form>

            <div class="login-demo">
              <div class="login-demo__title">
                <i class="bi bi-info-circle"></i>演示账号
                <button type="button" class="login-demo__fill" @click="fillDemo">一键填入</button>
              </div>
              <div class="login-demo__row"><span>手机号</span><b>18866669999</b></div>
              <div class="login-demo__row"><span>密码</span><b>123456</b></div>
              <div class="login-demo__row"><span>验证码</span><b>178562</b></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import '@/styles/pages/login.css'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useUiStore } from '@/stores/ui'
import { isPhone } from '@/utils/auth'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const ui = useUiStore()

const account = ref('')
const password = ref('')
const code = ref('')
const mode = ref('password')
const loading = ref(false)
const countdown = ref(0)
const showPwd = ref(false)
const errors = reactive({ account: '', password: '', code: '' })
const accountInput = ref(null)
let timer = null

onMounted(() => {
  if (accountInput.value) accountInput.value.focus()
})

// 一键填入演示账号，方便评审快速体验
function fillDemo () {
  account.value = '18866669999'
  password.value = '123456'
  code.value = '178562'
  errors.account = ''
  errors.password = ''
  errors.code = ''
  ui.show('已填入演示账号', 'bi-check-circle')
}

const target = computed(() => {
  const raw = route.query.redirect || route.query.next
  const url = String(raw || '')
  if (!url || /^(https?:)?\/\//i.test(url) || url.includes('..') || !url.startsWith('/')) return '/user'
  return url
})

function switchMode (next) {
  mode.value = next
  if (next === 'password') code.value = ''
  else password.value = ''
}

// 模拟发送短信验证码：仅前端倒计时，不请求后端
function sendCode () {
  if (countdown.value > 0) return
  const acc = String(account.value || '').trim()
  if (!acc) {
    errors.account = '请输入手机号'
    ui.show('请先输入手机号', 'bi-exclamation-circle')
    return
  }
  if (!isPhone(acc)) {
    errors.account = '请输入 11 位有效手机号'
    ui.show('请输入 11 位有效手机号', 'bi-exclamation-circle')
    return
  }
  countdown.value = 60
  timer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) {
      clearInterval(timer)
      timer = null
    }
  }, 1000)
  ui.show('验证码已发送', 'bi-chat-dots-fill')
}

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})

async function submit () {
  if (loading.value) return
  const acc = String(account.value || '').trim()
  errors.account = !acc ? '请输入手机号' : (isPhone(acc) ? '' : '请输入 11 位有效手机号')
  if (mode.value === 'password') {
    errors.password = password.value ? '' : '请输入密码'
    errors.code = ''
  } else {
    errors.code = /^\d{6}$/.test(String(code.value || '')) ? '' : '请输入 6 位数字验证码'
    errors.password = ''
  }
  if (errors.account || errors.password || errors.code) return

  loading.value = true
  const res = await user.login({
    account: acc,
    password: password.value,
    code: code.value,
    mode: mode.value
  })
  loading.value = false
  if (!res.ok) {
    ui.show(res.message, 'bi-exclamation-circle')
    return
  }
  ui.show('登录成功，正在进入…', 'bi-check-circle-fill')
  setTimeout(() => router.replace(target.value), 420)
}
</script>

<style scoped>
.login-tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  margin: 20px 0 22px;
  background: #f6efe3;
  border: 1px solid #eee0c9;
  border-radius: 10px;
}
.login-tabs button {
  flex: 1;
  height: 38px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  padding: 0 4px;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: .5px;
  color: #8a8177;
  transition: color .18s, background .18s, box-shadow .18s;
}
.login-tabs button:hover { color: #7a1006; }
.login-tabs button.is-active {
  color: #fff;
  background: linear-gradient(180deg, #9b2210, #7a1006);
  box-shadow: 0 6px 14px rgba(122, 16, 6, .22);
}
.login-tabs button.is-active:hover { color: #fff; }

/* 获取验证码按钮，与输入框同高 */
.login-code-btn {
  flex: 0 0 112px;
  height: 46px;
  padding: 0 8px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.2;
  color: #7a1006;
  background: #fdfaf5;
  border: 1px solid #d8cfc2;
  border-radius: 8px;
  white-space: nowrap;
}
.login-code-btn:hover:not(:disabled) {
  color: #fff;
  background: #c0392b;
  border-color: #c0392b;
}
.login-code-btn:disabled {
  color: #a09a91;
  background: #f3f0ea;
  border-color: #e2dbd0;
}
</style>
