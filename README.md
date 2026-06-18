# Gift List · 心愿清单小程序

一个基于微信小程序的「心愿清单 + 好友互查 + 随机抽签」应用。
用户可以维护自己的心愿商品库，与好友互相绑定后查看彼此清单，并通过筛选条件随机抽取礼物建议，解决「不知道送什么」的难题。

---

## ✨ 核心功能

### 1. 心愿清单管理
- 多种方式添加商品（用户自行填写，**不做链接自动解析**）：
  - 📷 **图片**：直接拍照 / 从相册上传
  - 🔗 **链接**：保存淘宝、京东、拼多多等商品链接，详情页可一键复制，去对应 App 粘贴打开
  - 📝 **文字**：标题 + 描述
- 商品字段：标题、价格、分类、备注、图片、外链、心愿等级（想要 / 很想要 / 必入）
- 支持编辑、删除、置顶、标记为「已购入」
- 默认可见性：**仅好友可见**

### 2. 好友关系绑定
- 通过分享小程序卡片 / 邀请码 / 扫码三种方式发起绑定
- 需对方确认后建立双向关系
- 可查看好友列表，可解除绑定
- 隐私控制：每件商品可设置「公开 / 仅好友可见 / 私密」

### 3. 心愿浏览与抽签
- 切换查看：自己的清单 / 任一好友的清单
- 多维筛选：
  - 💰 价格区间（如 0–100 / 100–500 / 500–1000 / 1000+）
  - 🏷️ 分类（数码、美妆、服饰、书籍、零食、家居…自定义）
  - ⭐ 心愿等级
- 🎲 **随机抽签**：在筛选结果中随机抽取 1 件（MVP 仅支持 1 件，可勾选「**排除已抽过的**」）
- 抽签历史记录（便于复盘"我抽到过什么"，也是排除依据）

### 4. 其他
- 节日提醒（生日、纪念日提示去看 TA 的清单）
- 数据导出（清单可分享为图片）

---

## 🧱 技术架构

### 前端（微信小程序）
| 项目 | 选型 | 说明 |
|---|---|---|
| 框架 | 原生小程序（JS） | MVP 阶段无需引入构建工具，新手友好 |
| 样式 | 原生 WXSS | 自带的 rpx 单位适配各种屏幕 |
| 状态 | 全局 globalData + 页面 setData | 等复杂度上来再考虑引入 MobX |
| 工具 | 自建 utils（云函数封装、格式化、常量） | 极简依赖 |

> 第一版**不引入 TypeScript / pnpm / 任何构建工具**，让你先把流程跑通。后续再升级。
> 如果后续要扩 H5/Android/iOS，再考虑切到 **Taro** 或 **uni-app**。

### 后端（微信云开发 CloudBase）
| 模块 | 方案 |
|---|---|
| 鉴权 | 小程序登录 → `cloud.getWXContext()` 获取 openid |
| 数据库 | 云开发 NoSQL（基于 MongoDB） |
| 文件存储 | 云存储（图片直传 CDN） |
| 业务逻辑 | 云函数（Node.js） |
| 链接解析 | 云函数 + 第三方解析 API 或自建爬虫 |

**为什么选云开发？**
- ✅ 免运维、免备案、免域名配置，与小程序天然集成
- ✅ 免费额度足够 MVP 使用
- ✅ 后期可平滑迁移到自建（Node.js + MongoDB + COS）

> 备选方案：自建 `Node.js (NestJS) + MongoDB + 腾讯云 COS + CVM`，适合用户量起来后迁移。

### 部署与协作
- 版本管理：Git（main / dev / feature-* 分支）
- 包管理：pnpm
- 代码规范：ESLint + Prettier + Husky
- 小程序 CI：[miniprogram-ci](https://developers.weixin.qq.com/miniprogram/dev/devtools/ci.html) 做自动上传体验版

---

## 🗂️ 数据模型设计

### `users` 集合
```js
{
  _id: ObjectId,
  openid: String,        // 微信 openid，唯一索引
  unionid: String,       // 可选
  nickname: String,
  avatar: String,
  inviteCode: String,    // 6 位邀请码，唯一
  createdAt: Date,
  updatedAt: Date
}
```

### `wishes` 集合（心愿商品）
```js
{
  _id: ObjectId,
  ownerId: ObjectId,     // 所属用户
  title: String,
  price: Number,         // 单位：分
  category: String,      // 分类
  level: Number,         // 1-3 心愿等级
  visibility: String,    // 'public' | 'friends' | 'private'
  images: [String],      // 云存储 fileID 数组
  sourceUrl: String,     // 商品外链
  description: String,   // 文字描述
  status: String,        // 'wanted' | 'purchased' | 'archived'
  isPinned: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### `relations` 集合（好友关系）
```js
{
  _id: ObjectId,
  userA: ObjectId,
  userB: ObjectId,       // 始终保证 userA < userB，避免重复
  status: String,        // 'pending' | 'accepted' | 'rejected'
  initiator: ObjectId,   // 发起方
  createdAt: Date,
  acceptedAt: Date
}
```

### `draws` 集合（抽签记录）
```js
{
  _id: ObjectId,
  drawerId: ObjectId,    // 抽签人
  targetId: ObjectId,    // 被抽对象（自己或好友）
  filters: Object,       // 当时的筛选条件快照
  resultWishIds: [ObjectId],
  createdAt: Date
}
```

---

## 📁 工程目录规划

```
gift_list/
├── miniprogram/                # 小程序源码
│   ├── app.ts
│   ├── app.json
│   ├── app.wxss
│   ├── pages/
│   │   ├── index/              # 首页（我的清单）
│   │   ├── wish-edit/          # 新增/编辑商品
│   │   ├── friends/            # 好友列表
│   │   ├── friend-wishes/      # 查看好友清单
│   │   ├── draw/               # 抽签页
│   │   ├── draw-history/       # 抽签记录
│   │   ├── profile/            # 个人中心
│   │   └── bind/               # 接受绑定请求
│   ├── components/             # 公共组件
│   │   ├── wish-card/
│   │   ├── filter-bar/
│   │   └── draw-animation/
│   ├── stores/                 # MobX stores
│   ├── services/               # 云函数调用封装
│   ├── utils/
│   └── types/                  # TypeScript 类型定义
├── cloudfunctions/             # 云函数
│   ├── login/                  # 登录 / 注册
│   ├── wish/                   # 心愿 CRUD
│   ├── relation/               # 关系管理
│   ├── draw/                   # 抽签逻辑
│   └── parseLink/              # 商品链接解析
├── docs/
│   └── ROADMAP.md              # 详细技术路线 & 排期
├── project.config.json
├── tsconfig.json
├── package.json
└── README.md
```

---

## 🚀 快速开始

> **新手必读**：详细的零基础启动步骤见 [docs/GETTING_STARTED.md](./docs/GETTING_STARTED.md)

### 简要流程
```
1. 注册微信小程序账号 → 拿到 AppID
2. 下载微信开发者工具 → 导入本项目
3. 在开发者工具中开通云开发 → 拿到环境 ID
4. 修改 miniprogram/app.js 里的 cloudEnvId
5. 在云开发控制台创建 4 个数据库集合：users / wishes / relations / draws
6. 右键 cloudfunctions/ 下每个目录 → 「上传并部署」
7. 编译运行
```

---

## 🗓️ 开发路线图

详见 [docs/ROADMAP.md](./docs/ROADMAP.md)

**MVP（v0.1）目标**：完成「登录 → 添加心愿 → 绑定好友 → 浏览 → 抽签」主流程闭环。

| 阶段 | 周期 | 关键产出 |
|---|---|---|
| P0 准备期 | 0.5 周 | 工程脚手架、云开发环境、UI 规范 |
| P1 心愿清单 | 1.5 周 | 个人 CRUD、图片上传、分类管理 |
| P2 关系绑定 | 1 周 | 邀请码、分享卡片、双向确认 |
| P3 抽签与浏览 | 1 周 | 好友清单查看、筛选、抽签动画 |
| P4 打磨上线 | 0.5 周 | 体验优化、隐私协议、提审 |

---

## 📄 License

MIT
