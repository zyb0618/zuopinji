<div align="center">

<img src="./og-card.jpg" alt="赵艺博 · 胶片档案 — Yibo Zhao Film Archive" width="100%" />

# 赵艺博 · 胶片档案
### Yibo Zhao® — Film Archive Portfolio

**广告设计 · 数字影像 · 动态图形 · AIGC 创作**
*Advertising Design · Digital Film · Motion Design · AIGC & Vibe Coding*

<p>
  <a href="https://zyb0618.github.io/zuopinji/">
    <img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-111111?style=for-the-badge&logo=githubpages&logoColor=F6C90E" alt="GitHub Pages" />
  </a>
  <a href="https://yibozhao.ok.kimi.link/">
    <img src="https://img.shields.io/badge/Mirror-yibozhao.ok.kimi.link-D9381E?style=for-the-badge" alt="Mirror Site" />
  </a>
  <img src="https://img.shields.io/badge/Three.js-3D_Interactive-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Zero_Dependencies-Vanilla_Web-333333?style=for-the-badge&logo=html5&logoColor=E34F26" alt="Vanilla Web" />
</p>

> 「在这个数字化时代，我依然钟情于带有温度的事物——**用项目验证想法，用作品说话。**」
> *Developed in the darkroom · EST. 35mm*

</div>

---

## 01 · 项目简介 / Overview

本仓库为 **赵艺博（Yibo Zhao / 南京传媒学院南传 · 澳门科技大学澳科大）** 的个人交互式作品集与在线简历网站源码。整体采用**柯达胶片与暗房显影（Film Archive & Darkroom）**美学语言，系统呈现个人简历、广告创意、数字影像短片、AIGC 创作、纪实摄影及竞赛荣誉。

- **GitHub 个人主页**：https://github.com/zyb0618
- **在线作品集（GitHub Pages）**：https://zyb0618.github.io/zuopinji/
- **赵艺博个人简历页**：https://zyb0618.github.io/zuopinji/resume.html
- **备用镜像站点**：https://yibozhao.ok.kimi.link/
- **个人手记**：https://zyb0618.github.io/zuopinji/journal.html
- **荣誉全记录页**：https://zyb0618.github.io/zuopinji/awards.html

---

## 02 · 设计与交互亮点 / Highlights

| 模块 / Module | 核心体验 / Features |
| :--- | :--- |
| **3D 8mm 胶片放映机** | 基于 `Three.js` + `GLTFLoader` 加载 8mm 放映机模型，支持**拖拽旋转、点击开关放映、双击或点击 `✳` 触发柯达时刻彩蛋** |
| **胶片视觉与动效系统** | 胶片齿孔走马灯、黄色跑马灯横幅、磁吸交互按钮、自定义双层光标、滚动进度条与悬停作品预览浮窗 |
| **交互式技能档案** | 点击技能标签即时展开对应实战案例与数据背书（Copywriting / Content Planning / AIGC Creation 等 8 项能力） |
| **荣誉墙与高清灯箱** | 首页展示 6 项高光奖项，独立 `awards.html` 收录 **38 项**荣誉与专业证书，支持全屏灯箱与 `ESC` 快捷关闭 |
| **零构建依赖部署** | 原生 HTML5 / CSS3 / ES Modules + `importmap`，自带零依赖 Node.js 本地预览服务，直接通过 GitHub Pages 静态托管 |

---

## 03 · 精选作品 / Selected Works

| 编号 | 作品名称 / Title | 担任角色 / Role | 年份 | 作品简介与成果 / Highlights | 链接 |
| :---: | :--- | :--- | :---: | :--- | :---: |
| `01` | **光影叙事** *Narrative of Light* | 编剧 / 灯光设计 | 2025 | 取景甘肃兰州的文艺电影短片；全网播放 **50 万+**，获新片场金雀奖校园精英大赛最佳编剧、摄影二等奖，松下 GOV 最佳编剧/最佳影片 | [观看 ↗](https://www.xinpianchang.com/a13389649?from=webShare&channel=copyLink) |
| `02` | **显影时间** *Developing Time* | 选题 / 文案 / 剪辑 | 2026 | 国际在线实习云南乡村振兴特色产业纪实项目；全平台播放 **100 万+**，被 **20+ 家主流媒体**转载 | [阅读 ↗](https://city.cri.cn/2026-03-18/d1fddc13-b792-4d52-6606-48f137d5430f.html) |
| `03` | **帧间记忆** *Memory Between Frames* | 导演 / AIGC | 2026 | 聚焦非遗皮影戏的数字化科普短片；融合国风虚拟场景与传统皮影，从全国 **7726 件**作品中脱颖而出并入展 **WAIC** | [观看 ↗](https://www.xinpianchang.com/a13672812) |
| `04` | **城市显影** *Urban Development* | 摄影 / 纪实 | 2022 — | 500px 签约创作者；城市人文、街巷纪实与自然风光原创实拍系列 | [浏览 ↗](https://500px.com.cn/yibozhao) |

> 📰 **专题报道**：南京传媒学院新闻传播学院公众号《南传新发现》——[「以热爱为笔，让创意落地」↗](https://mp.weixin.qq.com/s/EKhKLv-CSVaajQyErDbIbQ)（40+ 项竞赛奖项、专业第三、WAIC 展区入展）

---

## 04 · 技术栈与目录结构 / Tech Stack & Structure

- **前端核心**：HTML5 · CSS3（Custom Properties & Responsive Layout）· Vanilla JavaScript（ES Modules）
- **3D 渲染**：Three.js (`vendor/three.module.js`) · `GLTFLoader` · 8mm 放映机 PBR 贴图模型
- **字体排版**：`Fraunces` · `Noto Serif SC` · `IBM Plex Mono`
- **本地服务**：Node.js 原生 `http` 零依赖静态服务器（`dev-server.js`）

```text
zuopinji/
├── index.html                      # 作品集主页面（Hero 3D / 档案 / 作品 / 荣誉 / 联络）
├── awards.html                     # 荣誉墙全记录页面（38 项竞赛证书 + 灯箱预览）
├── site.css                        # 胶片档案视觉样式与响应式布局
├── site.js                         # 交互逻辑（光标、磁吸按钮、作品预览、技能卡片、灯箱）
├── hero3d.js                       # Three.js 8mm 胶片放映机 3D 场景与彩蛋交互
├── models/
│   └── filmstrip_projector_8mm/    # 8mm 放映机 GLTF 模型与 PBR 材质贴图
├── vendor/                         # 本地托管的 Three.js 模块与 Loaders
├── awards/                         # 38 项竞赛获奖证书高清扫描图
├── project1~4.webp                 # 精选作品预览图（WebP 优化）
├── og-card.jpg                     # Open Graph / 社交媒体分享卡片
├── dev-server.js                   # 零依赖本地开发服务器
└── package.json                    # 项目元信息与 dev 脚本
```

---

## 05 · 本地运行 / Local Development

无需安装任何第三方 `npm` 依赖，确保本机已安装 Node.js 即可启动：

```bash
# 1. 克隆仓库
git clone https://github.com/zyb0618/zuopinji.git
cd zuopinji

# 2. 启动本地开发服务器（默认端口 7100）
npm run dev

# 可选：自定义端口
npm run dev -- --port 8080
```

启动后在浏览器访问 `http://localhost:7100/` 即可预览完整站点（含 3D 模型加载）。

---

## 06 · 联络方式 / Contact

<p>
  <a href="https://zyb0618.github.io/zuopinji/"><img src="https://img.shields.io/badge/Portfolio-胶片档案-111111?style=flat-square" alt="Portfolio" /></a>
  <a href="https://www.xinpianchang.com/u15523439?from=share&channel=Link&type=URL&xpcApp=xpc"><img src="https://img.shields.io/badge/新片场-个人主页-E63946?style=flat-square" alt="新片场" /></a>
  <a href="https://500px.com.cn/yibozhao"><img src="https://img.shields.io/badge/500px-签约创作者-0099E5?style=flat-square" alt="500px" /></a>
  <a href="https://v.douyin.com/SYMMhgSlU_U/"><img src="https://img.shields.io/badge/抖音-拆营销-000000?style=flat-square&logo=tiktok&logoColor=white" alt="抖音" /></a>
  <a href="mailto:Yibo_Zhao0618@outlook.com"><img src="https://img.shields.io/badge/Email-Yibo__Zhao0618@outlook.com-F6C90E?style=flat-square&logo=maildotru&logoColor=black" alt="Email: Yibo_Zhao0618@outlook.com" /></a>
</p>

<div align="center">
  <sub>© 2026 Yibo Zhao · All rights reserved · Developed in the darkroom</sub>
</div>
