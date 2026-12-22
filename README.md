# 红乡智推 · 红色乡村助农 AI 智能推介平台

"红乡智推"以县域为单元建立助农数字底座，把帮扶产区的产业画像、滞销预警、合作社与农户信息结构化，用 AI 帮销把"买什么、去哪买、怎么帮"讲清楚，再以产地直发、果树认养、先卖后采的预售与一物一码溯源把交易闭环跑通，让助农从一次性购买变成可持续的产业协作。

## 团队信息
### 参赛团队

- 团队名称：**破界者**
- 所属院校：**西安汽车职业大学 · 人工智能学院**

### 学生成员（3 名）

| 序号 | 姓名 | 学号 | 分工 | 主要负责 |
| --- | --- | --- | --- | --- |
| 1 | 赵旗 | 2442201022 | 产品与前端架构 | 整体交互方案、组件拆分、MVP 实现 |
| 2 | 张超 | 2442201163 | 地图与 AI 模块 | SVG 地图引擎、AI 选品与帮销算法 |
| 3 | 张佳蓉 | 2442201087 | 工程与后端 | Mock 服务端、MSW 接口模拟、构建与部署 |

### 指导教师（2 名）

| 序号 | 姓名 | 职称 | 单位 | 指导方向 |
| --- | --- | --- | --- | --- |
| 1 | 赵吉 | 工程师 | 西安汽车职业大学 | 技术架构与工程规范 |
| 2 | 梁思颖 | 工程师 | 西安汽车职业大学 | 产品方案与业务链路 |

### 联系方式

- 学校：西安汽车职业大学
- 学院：人工智能学院
- 代码仓库地址：https://github.com/wisdom1004/hongxiang-vue
- 项目部署公网地址：https://hxzt-web.pages.dev/

## 项目简介

帮扶县的优质农产品普遍丰产却不丰收：产区分散、渠道单一、信息不对称，果贱伤农与滞销烂果同时存在；消费者想买真产地好货，却缺少可信的产地与过程信息。红乡智推解决的就是这两端的痛点——用一张"助农地图"把产区数据拉到桌面，让滞销风险可被看见、可被调度；用 AI 降低采购方、帮扶单位的决策与对接成本；用认养与预售把收益前置到种植端；用溯源档案建立产地信任，让好货卖出好价。

### 平台功能概览

| 角色 | 核心能力 |
| --- | --- |
| 消费者 / 帮扶单位 | 助农一张图、AI 选品与帮销路线、产地直发下单、果树认养、预售预订、扫码溯源、我的订单与收藏 |
| 合作社 / 农户端 | 维护产区与农产信息、发起滞销急售与预售、查看认养与订单、回传采摘与质检节点形成溯源档案 |
| 运营管理端 | 产区与商品审核、滞销预警看板、认养与预售订单管理、平台数据统计 |

### 助农价值链路

```
看见 → 决策 → 成交 → 信任
```

① 助农一张图把产区、品类、带动农户与滞销预警显性化
② AI 按预算与场景给出选品清单，按天数排出帮销路线
③ 产地直发、认养锁收益、预售先卖后采，三种模式匹配不同品类
④ 一物一码溯源记录采摘、质检、分选、发货全过程

---

## 技术架构

### 整体结构

```
表现层    src/views + src/components   Bootstrap 5.3 + 项目主题样式，SVG 地图指令式绘制
   ↓
状态层    src/stores                  Pinia 2 · 7 个 Store（购物车/用户/收藏/地址/UI/目录/地图）
   ↓
接口层    src/api                     Axios 统一封装，拦截器剥离响应壳、集中 toast 报错
   ↓
模拟服务端  src/mock                   22 个 REST 接口 · MSW Service Worker 拦截 · 真实 HTTP 状态码
   ↓
数据持久层  src/mock/db.js + localStorage  种子数据（29 产区 / 28 农产 / 12 合作社）+ 运行期数据回写
```

### 技术栈

| 分类 | 选型 |
| --- | --- |
| 前端框架 | Vue 3.5 + Composition API（`<script setup>`） |
| 路由 | Vue Router 4 · `createWebHistory` · 7 路由 + 历史地址重定向 |
| 状态管理 | Pinia 2 · 7 个 Store |
| HTTP | Axios 1.7 · 统一拦截器 · `postSafe` 保留 `{ ok, data }` |
| 接口模拟 | **MSW 2**（Mock Service Worker）· 请求在浏览器 Network 面板可见，标记为 `from service worker` |
| 地图引擎 | 自研 SVG 等距圆柱投影（中纬余弦校正），圆点大小映射带动农户，红色脉冲标记急售产区 |
| AI 模块 | 选品按预算/场景/口味/人数加权打分 + 贪心装箱；帮销按城市聚类 + 每日 ≤ 2 产区排线 |
| UI | Bootstrap 5.3.0 + bootstrap-icons 1.10.5 + 项目主题样式 |
| 工程 | vue-cli 5（webpack 5）+ Babel · 路由级代码分割 · 纯静态产物 |

### 目录结构

```
hongxiang-vue/
├── public/                      静态资源（index.html / favicon / images / mockServiceWorker.js / _redirects）
├── src/
│   ├── api/                     Axios 实例与 22 个接口方法
│   ├── components/              通用与页面级组件
│   │   ├── cart/                购物车：表格 / 结算 / 二维码支付 / 支付成功
│   │   ├── common/              ToastHost / TraceModal / ProductImage / ProductCard
│   │   ├── layout/              AppTopbar / AppHeader / AppFooter / GovBackTop
│   │   ├── map/                 MapCanvas / MapSidebar / MapDetail / MapSection
│   │   ├── home/                HomeHero / StatBoard / FeaturedProducts / BusinessModes
│   │   ├── agri/                AgriHero / AiAdvisor / ShopSection / AdoptSection / PresaleSection / TraceSection
│   │   └── plan/ · demand/      AI 帮销路线 / 滞销上报
│   ├── composables/             useBsModal / useTrace / useGeo / 地图几何 & 着色函数
│   ├── mock/                    MSW handlers + 伪服务端 db.js / ai.js / 持久化
│   ├── stores/                  ui · cart · user · favorites · address · catalog · map
│   ├── styles/                  theme.css / agri-pro.css / pages/*.css
│   ├── utils/                   format / img / nav / icons
│   ├── data/geo-data.js         县域矢量坐标（ESM 动态 import）
│   ├── router/index.js          7 路由 + 守卫 + 锚点滚动
│   ├── main.js                  Mock 启动 → 应用挂载
│   └── App.vue
├── .env.development / .env.production
├── babel.config.js
├── vue.config.js
├── jsconfig.json
└── package.json
```

### 接口清单（22 个）

| 模块 | 接口 | 说明 |
| --- | --- | --- |
| 认证 | `POST /api/auth/login` | 密码与短信验证码共用，成功返回 token |
| 公共 | `GET /api/stats` · `GET /api/categories` | 平台看板指标、农产类目 |
| 产区 | `GET /api/regions` · `GET /api/regions/:id` | 产区列表（支持省份/急售过滤）与档案 |
| 农产 | `GET /api/products` · `GET /api/products/:id` · `GET /api/coops` | 商城筛选分页、单品详情、合作社名录 |
| AI | `GET /api/ai/recommend` · `GET /api/ai/help-plan` | 预算选品组合、帮销路线规划 |
| 交易 | `GET/POST /api/orders` · `POST /api/adoptions/:id/adopt` · `POST /api/presales/:id/order` | 商城订单、果树认养、霜降预售 |
| 口碑 | `GET/POST /api/reviews` · `GET/POST /api/demands` | 农产评价、滞销上报 |
| 溯源 | `GET /api/trace` · `GET /api/trace/:code` | 随机取一个演示溯源码、按码查档案 |

> 以上接口由 Mock Service Worker 在浏览器内拦截并返回，**Network 面板可见完整请求**（标记为 `from service worker`），无需启动后端服务。控制台执行 `__resetMock()` 可清空本地订单与需求、恢复到初始种子数据。

---

## 安装与运行

### 环境要求

- Node.js **18+**（已验证 22）
- npm **10+**
- 现代浏览器（Chrome / Edge / Safari）

### 快速开始

```bash
# 1. 进入项目目录
cd hongxiang-vue

# 2. 安装依赖
npm install

# 3. 启动开发服务器
npm run serve
# 打开浏览器访问 公网地址 https://hxzt.pages.dev/
```

### 生产构建

```bash
npm run build
# 产物在 dist/
```

### 部署

`dist/` 可直接部署，也可由 GitHub Actions 自动发布到腾讯云服务器，见下方 CI/CD 流水线。

### CI/CD 自动化发布

本地 `git push` → GitHub Actions 自动构建 → 通过 SSH + rsync 同步到腾讯云轻量服务器 → nginx 提供访问，形成开发到生产的自动化链路。

```
本地提交推送 ──► GitHub Actions（npm ci → npm run build）
                        │ rsync over SSH
                        ▼
             腾讯云 Ubuntu + nginx（/var/www/hongxiang）
```

#### 1. 服务器初始化（仅需一次）

```bash
# 服务器上执行：安装 nginx/rsync，创建目录并启用站点配置
sudo bash deploy/server-init.sh
# 在腾讯云控制台防火墙放行 80 端口后访问 http://154.8.138.160/
```

#### 2. 配置 GitHub Secrets

在仓库 `Settings → Secrets and variables → Actions` 新增：

| Secret 名称 | 说明 |
| --- | --- |
| `SERVER_HOST` | 服务器公网 IP |
| `SERVER_USER` | 登录用户名，Ubuntu 镜像默认 `ubuntu` |
| `SSH_PRIVATE_KEY` | 本地生成的私钥全文（与服务器 `~/.ssh/authorized_keys` 配对） |

#### 3. 流水线定义

`.github/workflows/deploy.yml`，push 到 `main` / `master` 即触发：安装依赖 → 构建 → SSH 配置 → rsync 增量同步 → 健康检查。

### 演示账号

| 场景 | 账号 | 密码 / 验证码 |
| --- | --- | --- |
| 密码登录 | `18866669999` | `123456` |
| 短信验证码登录 | `18866669999` | `178562` |

### 常用命令

```bash
npm run serve          # 开发（http://localhost:8080）
npm run build          # 生产构建 → dist/
__resetMock()          # 控制台执行：清空本地订单、恢复种子数据
```

---

## 版本与许可

- 当前版本：**v2.0 · 助农版**
- 最后更新：2026-10-29
