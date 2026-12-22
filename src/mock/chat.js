import { recommend } from './ai'

// 助农 AI 问答引擎：基于平台真实农产 / 产区数据做意图识别与回复生成
// 不依赖任何外部大模型接口，全部在本地（MSW）内完成

const SCENE_KW = [
  { scene: '节日送礼', kws: ['送礼', '礼品', '送客户', '走亲', '年货', '过节', '节日', '拜年', '礼盒', '送领导', '送长辈'] },
  { scene: '企业福利', kws: ['公司', '单位', '福利', '团购', '员工', '集采', '企业', '工会', '发福利'] },
  { scene: '健康轻食', kws: ['健康', '轻食', '减脂', '养生', '低糖', '健身', '减肥', '老人吃', '孩子吃'] },
  { scene: '尝鲜打卡', kws: ['尝鲜', '打卡', '网红', '当季', '新奇', '尝尝'] },
  { scene: '家庭日常', kws: ['日常', '家里', '自己吃', '家常', '平时吃', '全家', '居家'] }
]

const BUY_RE = /(买|推荐|选|挑|配|吃|预算|送礼|福利|帮我|有什么|来一|安排|加购)/
const ORIGIN_RE = /(哪里|哪儿|产地|产区|哪个县|介绍|怎么样|如何|是哪)/

const money = n => (Math.round((Number(n) || 0) * 100) / 100).toFixed(2)

function parseBudget (text) {
  // 支持「10万」「10 万元」这类口语表达
  let m = text.match(/(\d+(?:\.\d+)?)\s*万/)
  if (m) return Math.round(Number(m[1]) * 10000)
  m = text.match(/(\d{2,6})\s*(元|块|块钱)/)
  if (m) return Number(m[1])
  m = text.match(/预算\s*(\d{2,6})/)
  if (m) return Number(m[1])
  return 0
}

function parsePeople (text) {
  const m = text.match(/(\d{1,2})\s*(人|口)/)
  return m ? m[1] : ''
}

function detectScene (text) {
  for (const s of SCENE_KW) {
    if (s.kws.some(k => text.includes(k))) return s.scene
  }
  return ''
}

function matchRegion (text, regions) {
  for (const r of regions) {
    const short = String(r.name || '').replace(/[县市]$/, '')
    if (short && text.includes(short)) return r
  }
  return null
}

function fallback () {
  return {
    text: '我是红乡智推的助农 AI 助手，可以帮你选品、介绍产区、讲解帮扶与溯源方式。你可以这样问我：',
    suggestions: ['帮我配一单200元的送礼农产', '洛川苹果产自哪里', '怎么参与果树认养', '农产品怎么溯源']
  }
}

function recommendReply (products, opts) {
  const budget = opts.budget || 200
  const scene = opts.scene || '家庭日常'
  const people = opts.people || '2'
  let items = products
  if (opts.region) {
    const filtered = products.filter(p => p.region_id === opts.region.id)
    if (filtered.length) items = filtered
  }
  const result = recommend(items, { budget, scene, taste: '', people, help: 1 })
  if (!result.items || !result.items.length) {
    return {
      text: '预算 ¥' + budget + ' 下我暂时没组出合适的组合，试试把预算提到 200 元以上，或换个场景我再帮你看看。',
      suggestions: ['预算300元送礼', '家庭日常推荐']
    }
  }
  const farmers = result.items.reduce((s, i) => s + (i.farmers || 0), 0)
  const units = result.items.reduce((s, i) => s + (i.num || 1), 0)
  const regionText = opts.region ? opts.region.name : '各帮扶产区'
  const text = '按「' + scene + '」场景、预算 ¥' + budget + '，我从' + regionText + '为你挑了 ' +
    result.items.length + ' 款农产（共 ' + units + ' 件），合计 ¥' + money(result.total) + '，预计带动 ' + farmers +
    ' 户农户增收。同等条件下我优先选了滞销急售和地理标志产品，点下方卡片就能直接加购。'
  return {
    text,
    products: result.items,
    total: result.total,
    suggestions: ['换个场景再配一单', '这些产自哪里', '怎么参与认养']
  }
}

function regionReply (r) {
  return {
    text: r.name + '（' + r.city + '）主产' + r.main + '。' + (r.intro || '') +
      '\n当地带动农户 ' + r.households + ' 户，助农指数 ' + r.help_index + '，由「' + r.coop + '」统一对接，产地直发。',
    regions: [r],
    suggestions: ['推荐' + r.main + '相关产品', '还有哪些帮扶产区', '怎么参与预售']
  }
}

export function answer (message, data) {
  const text = String(message || '').trim()
  const products = (data && data.products) || []
  const regions = (data && data.regions) || []
  if (!text) return fallback()

  // 溯源
  if (/(溯源|追溯|正宗|放心|假货|质量|安全|检测报告|一物一码)/.test(text)) {
    return {
      text: '平台农产都支持「一物一码」溯源：每个包装上有专属溯源码，扫码即可查看采摘、质检、分选、发货全过程节点，以及产区与合作社信息。你可以在商品卡片或订单里点「溯源」随时查验，确保买到的是真产地好货。',
      suggestions: ['推荐有溯源的地理标志产品', '产地直发怎么参与']
    }
  }

  // 帮扶方式
  if (/(认养|预售|滞销|帮扶|帮助农户|怎么帮|助农方式|公益)/.test(text)) {
    return {
      text: '平台有三种参与方式：\n① 产地直发——直接下单，每笔订单标注让利金额，直结合作社或农户；\n② 果树认养——提前锁定一棵果树或一片果园的收益，把收益前置到种植端；\n③ 先卖后采预售——按约定规格预付定金，成熟后冷链直发。\n你也可以上报滞销信息，平台会在 48 小时内对接采购商。',
      suggestions: ['帮我配一单产地直发', '看看滞销急售的产品', '怎么认养果树']
    }
  }

  // 平台介绍
  if (/(红乡|你们是|平台.{0,4}(什么|介绍)|做什么的|介绍.{0,4}平台)/.test(text)) {
    return {
      text: '「红乡智推」是一个红色乡村助农 AI 智能推介平台。我们以县域为单位建立助农数字底座，用「助农一张图」把产区、滞销预警、带动农户显性化，再用 AI 帮你选品、规划帮销路线，最后通过产地直发、果树认养、先卖后采预售和一物一码溯源，把「买什么、去哪买、怎么帮」一次讲清楚，让助农从一次性购买变成可持续的产业协作。',
      suggestions: ['帮我配一单', '看看帮扶产区', '怎么参与认养']
    }
  }

  const region = matchRegion(text, regions)
  const askOrigin = ORIGIN_RE.test(text)
  const buyIntent = BUY_RE.test(text)

  // 具体产区
  if (region && (askOrigin || !buyIntent)) {
    return regionReply(region)
  }

  // 产区总览（"这些产自哪里""还有哪些帮扶产区"）
  if (askOrigin && !buyIntent && regions.length) {
    const top = regions.slice().sort((a, b) => b.help_index - a.help_index).slice(0, 3)
    return {
      text: '平台目前覆盖 ' + regions.length + ' 个帮扶产区，按助农紧迫度，推荐你重点关注这几个：',
      regions: top,
      suggestions: ['介绍' + top[0].name, '帮我配一单产地直发']
    }
  }

  // 选品推荐
  const budget = parseBudget(text)
  const scene = detectScene(text)
  if (buyIntent || budget || scene) {
    return recommendReply(products, { budget, scene, people: parsePeople(text), region })
  }

  return fallback()
}
