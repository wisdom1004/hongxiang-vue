import router from '@/router'
import { useUiStore } from '@/stores/ui'
import { useUserStore } from '@/stores/user'

/**
 * 登录拦截：未登录时给出提示并跳转登录页，登录成功后由 redirect 参数回到当前页
 * @param {string} action 未登录时提示的动作，如「加入购物车」
 * @returns {boolean} 已登录返回 true，调用方可直接放行
 */
export function ensureLogin (action) {
  const user = useUserStore()
  if (user.isLoggedIn) return true

  const ui = useUiStore()
  ui.show('请先登录后再' + (action || '继续操作'), 'bi-lock')

  const current = router.currentRoute.value
  if (current.name !== 'login') {
    router.push({ name: 'login', query: { redirect: current.fullPath } })
  }
  return false
}

/** 手机号校验：11 位、1 开头、第二位 3-9 */
export const PHONE_RE = /^1[3-9]\d{9}$/

export function isPhone (value) {
  return PHONE_RE.test(String(value || '').trim())
}
