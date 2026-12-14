# 家庭游戏屋 · family-game-hub

一台设备、打开就能玩的全家小游戏合集。纯前端静态站点，无后端、无账号，成绩只存本机浏览器。

- 线上地址：<https://37p2l2z1rzqnqu1blvd.traesite.cn>
- 项目根目录：`e:\www\game-h5`
- 当前游戏数：**12 款**

---

## 一、技术栈

| 项 | 选型 |
|-|-|
| 框架 | Vue 3（`<script setup>` + TypeScript） |
| 构建 | Vite 5 |
| 样式 | Tailwind CSS 3（自定义色板：`cream` / `ink` / `brand` 橙系 / `teal` 青系） |
| 路由 | vue-router 4，**hash 模式**（`createWebHashHistory`），`base: './'` |
| 音效 | Web Audio 实时合成，无音频文件 |
| 存储 | localStorage（每台设备一份） |

---

## 二、目录结构

```
src/
├─ App.vue                 # 页面切换动画
├─ main.ts                 # 入口
├─ router.ts               # 全部路由（懒加载各游戏）
├─ style.css               # Tailwind 层 + .panel/.btn-*/.chip + 公共动画
├─ components/
│  ├─ BackBar.vue          # 游戏页顶部返回栏（含音效开关）
│  └─ SoundToggle.vue      # 🔊/🔇 开关
├─ composables/
│  └─ useSound.ts          # 合成音效 + 震动（全局静音状态）
├─ data/
│  ├─ games.ts             # 大厅卡片元数据（名称/简介/标签/主题色）
│  ├─ words.ts             # 谁是卧底词库（8 主题 126 组）
│  ├─ drawWords.ts         # 你画我猜题库（6 类 84 词）
│  └─ idioms.ts            # 成语接龙词库（403 条四字成语）
├─ views/
│  └─ Lobby.vue            # 大厅（手机 2 列 / 平板 3 列 / 桌面 4 列）
└─ games/
   ├─ Undercover.vue  谁是卧底
   ├─ NumberBomb.vue  数字炸弹
   ├─ DrawGuess.vue   你画我猜
   ├─ TicTacToe.vue   井字棋
   ├─ WhackAMole.vue  打地鼠
   ├─ MemoryCards.vue 记忆翻牌
   ├─ Snake.vue       贪吃蛇
   ├─ Game2048.vue    2048
   ├─ Match3.vue      消消乐
   ├─ Tetris.vue      俄罗斯方块
   ├─ Gomoku.vue      五子棋
   └─ IdiomChain.vue  成语接龙
```

---

## 三、已完成阶段

### 阶段 1 · 项目与首批游戏
- Vite + Vue3 + TS + Tailwind 脚手架，暖色系（橙 `#FF8A3D` + 青 `#22B39F`）视觉
- 大厅卡片式入口、返回栏、统一 `.panel` / `.btn-*` 组件类
- 六款游戏：谁是卧底、数字炸弹、打地鼠、记忆翻牌、贪吃蛇、2048

### 阶段 2 · 首页与卧底改版
- 大厅改为卡片网格：手机 2 列、平板 3 列、桌面 4 列
- 谁是卧底支持最少 3 人开局，卧底人数随人数自适应
- 词库扩充为 8 个主题、共 126 组词语

### 阶段 3 · 音效与震动
- `useSound.ts`：8 种合成音色（tap / tick / score / match / wrong / boom / win / lose），爆炸用噪声 + 低频下坠
- 全站静音开关（大厅右上角 + 每个游戏顶栏），状态存 `family-game-hub:muted`，同时控制手机震动
- 六款游戏全部接入关键节点；打地鼠破纪录、翻牌配对、贪吃蛇撞墙、2048 合成、数字炸弹爆炸、卧底揭晓均有反馈

### 阶段 4 · 新增两款聚会游戏
- **井字棋**：双人 / 人机（AI 会抢胜、堵截、抢中心与四角），连胜比分存档
- **你画我猜**：传手机看题 → Canvas 手写作画（6 色 3 档笔刷、撤销、清空）→ 全场猜 → 每轮 60 秒 → 总排名
- 题库 `drawWords.ts`（6 类 84 词），大厅扩为 8 款

### 阶段 5 · 新增三款经典（**已通过浏览器实测，尚未部署**）
- **消消乐**（`/match3`）：8×8 六种水果、限 30 步、连锁倍率计分、无解自动洗牌
- **俄罗斯方块**（`/tetris`）：10×20 棋盘、7 种方块带旋转踢墙、消行计分、每 10 行升级加速、下一块预览、键盘 + 触屏 + 虚拟按键
- **五子棋**（`/gomoku`）：15×15、双人 / 人机（攻防评分 AI）、悔棋、胜负战绩存档
- 三款均已写入 `router.ts` 与 `data/games.ts`，`npm run build` 通过，390×844 实机尺寸实测通过

### 阶段 6 · 成语接龙（**已通过浏览器实测，尚未部署**）
- **成语接龙**（`/idiom-chain`）：60 秒限时、四选一接龙、尾字必须接首字
  - 词库 `data/idioms.ts`：403 条四字成语，构建时按首字建索引
  - 出题/答案都按「还能接几步」的深度筛选（答案要求深度 ≥ 4），避免两三句就断链
  - 计分：10 分起，连击每级 +2（上限 40）；接对 +2 秒，接错 -3 秒并清空连击
  - 提示按钮划掉一个干扰项，扣 5 分；最后 5 秒有滴答提示音
  - 顺便修掉一个问题：接不下去时以前会静默换词，现在会提示"这条链接完了，换一条"并重置链

---

## 四、待完成任务

> 按既定顺序推进；编号沿用原始排期（12 石头剪刀布、13 真心话大冒险、15 飞行棋本轮跳过）。

| 顺序 | 游戏 | 路由建议 | 标签 | 核心要点 |
|:-:|-|-|-|-|
| 7 | 24 点 | `/24-game` | 益智 | 点选两张牌 + 运算符合成，分数运算求解器、提示给出解法 |
| 8 | 数独 | `/sudoku` | 益智 | 回溯生成完整盘面 + 挖空三档难度、候选标记、提示填一格 |
| 9 | 打砖块 | `/breakout` | 反应 | Canvas 挡板 + 球 + 砖块阵列，多关、道具 |
| 10 | 扫雷 | `/minesweeper` | 益智 | 三档尺寸、空白扩散、插旗、计时 |
| 11 | 接水果 | `/fruit-catch` | 反应 | 篮子左右移动接水果、炸弹扣命、60 秒 |
| 12 | 拼图 | `/jigsaw` | 休闲 | emoji 渲染成图后切成 3×3 / 4×4，交换拼合、计时计步 |
| 13 | 记忆序列 | `/simon` | 反应/记忆 | 四色灯 + 音高递增序列，逐轮复现 |
| 14 | 你比我猜 | `/charades` | 聚会 | 复用 `drawWords.ts`，60 秒限时、猜对/跳过、分队计分 |
| 15 | PWA 可安装 + 离线 | — | — | `vite-plugin-pwa`、manifest（名称 家庭游戏屋、主题色 `#FFF8EE`、standalone）、`autoUpdate`、图标 192/512、`apple-touch-icon` |
| 16 | 家庭档案 + 排行榜 | — | — | `useProfile.ts` 管理成员（名字 + emoji）与各游戏最佳成绩，大厅成员切换 + 本周冠军；统一现有 4 个最高分 key |

已完成：第 6 项**成语接龙**（`/idiom-chain`）。

本轮暂缓：石头剪刀布、真心话大冒险、飞行棋（难度高，留作后续大版本）。

每新增一款游戏时需同步：
1. `src/games/Xxx.vue`
2. `src/router.ts` 加懒加载路由
3. `src/data/games.ts` 加卡片元数据（名称/简介/emoji/标签/人数/主题渐变）
4. 关键节点接入 `playSound()` / `vibrate()`
5. 最高分统一用 `family-game-hub:<game>-best`

---

## 五、本地开发

```powershell
cd e:\www\game-h5
npm install            # 安装依赖；沙箱内需追加 --cache "C:\Users\EDY\.npm"
npm run dev -- --port 5173 --host 127.0.0.1
```

- 开发地址：`http://127.0.0.1:5173/`
- hash 路由，直接访问 `http://127.0.0.1:5173/#/tetris` 即可调试单款游戏

## 六、构建

```powershell
npm run build      # = vue-tsc --noEmit && vite build，输出到 dist/
npm run preview -- --port 4173 --host 127.0.0.1   # 本地验证生产构建
```

构建必须 **0 error**；`vue-tsc` 会同时检查模板中的类型。

## 七、上线前验证（无头 Chrome + CDP）

无浏览器自动化工具时，用本机 Chrome 的调试端口跑脚本：

```powershell
# 1) 启动无头 Chrome（需要关闭沙箱执行）
$dir = Join-Path ([System.IO.Path]::GetTempPath()) ("gh5-chrome-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $dir | Out-Null
Start-Process chrome -ArgumentList "--headless=new","--remote-debugging-port=9222","--remote-allow-origins=*","--user-data-dir=$dir","--no-first-run","--disable-gpu","about:blank"

# 2) 运行 node 脚本（用全局 WebSocket 连 CDP：Runtime.evaluate / Page.captureScreenshot / Emulation.setDeviceMetricsOverride）
node C:\Users\EDY\AppData\Local\Temp\<脚本>.cjs

# 3) 收尾，务必结束进程
Get-Process chrome -ErrorAction SilentlyContinue | Stop-Process -Force
```

验证清单（每轮至少覆盖）：
- 大厅卡片数量正确、手机端仍为 2 列
- 新游戏能进入、能开局、能计分、能结束重开
- 目标数据写入 localStorage（`family-game-hub:*`）
- 过程中无 JS 异常（`Runtime.exceptionThrown` 为空）
- 390×844 移动端截图确认无换行错乱、无按钮溢出

---

## 八、发布流程（Trae 部署 CLI）

站点信息：

| 项 | 值 |
|-|-|
| site-id | `37p2l2z1rzqnqu1blvd` |
| 访问地址 | `https://37p2l2z1rzqnqu1blvd.traesite.cn` |
| 可见性 | public |
| 应用标签 | `167`（娱乐媒体）、`189`（游戏） |
| CLI | `C:\Users\EDY\.trae-cn\plugins\trae-remote-official\deployment\0.0.43\skills\deployment\bin\win32-x64\trae-deploy.exe` |

> 站点 ID 属于"历史记忆"，复用前先用 `sites get` 校验一次。

### 1. 确认没有正在进行的部署

```powershell
cmd.exe /d /s /c ""<CLI>" deployments list --site-id 37p2l2z1rzqnqu1blvd"
```

有 `status` 未终结的部署时不要再次 `create`。

### 2. 准备临时发布目录（不要把 node_modules / 源码打进去）

```powershell
$sourceDir = Join-Path ([System.IO.Path]::GetTempPath()) ("trae-deploy-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path (Join-Path $sourceDir 'public') -Force | Out-Null
Copy-Item -Path 'E:\www\game-h5\dist\*' -Destination (Join-Path $sourceDir 'public') -Recurse -Force
Set-Content -Path (Join-Path $sourceDir 'execution-config.json') -Value '{}' -Encoding UTF8
Write-Output $sourceDir
```

要求：`public/index.html` 非空；文件数 ≤ 99、总体积 ≤ 50 MiB（超出需改用大静态产物适配脚本）。

### 3. 创建部署

```powershell
cmd.exe /d /s /c ""<CLI>" deployments create --site-id 37p2l2z1rzqnqu1blvd `
  --title "本次改动标题" `
  --description "来源 e:\www\game-h5；本次改动说明。" `
  --type static-web `
  --source-dir <上一步的 $sourceDir> `
  --execution-config <$sourceDir>\execution-config.json `
  --app-tags 167,189"
```

命令内部依次：校验产物 → 上传 → 创建部署。返回体里的 `deployment_id`（形如 `dep_xxx`）后面要用。

> PowerShell 传中文参数偶发乱码导致解析失败，去掉全角括号重试一般即可。

### 4. 等待终态

```powershell
cmd.exe /d /s /c ""<CLI>" deployments wait --deployment-id dep_xxx --timeout-seconds 300"
```

`status: 9` + `progress_percent: 100` + `failure: null` 才算成功；失败要看 `tasks` 里哪个阶段出错。

### 5. 展示部署卡片（**必须**）

部署成功后调用一次 `show_deployment_card`（MCP 工具 `mcp_plugin_deployment_deployment_show_deployment_card`），
参数包含 `site_id`、`name`（家庭游戏屋）、`url`、`visibility`（public）、`version`（递增整数）。
未调用卡片不得直接给出最终回复。

### 6. 清理临时目录

```powershell
$ErrorActionPreference = 'Stop'
$victim = "<上一步的 $sourceDir>"
if ([string]::IsNullOrWhiteSpace($victim)) { throw 'Empty deletion target' }
$victim = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($victim)
$victim = [System.IO.Path]::GetFullPath($victim)
if ($victim -eq [System.IO.Path]::GetPathRoot($victim)) { throw 'Root deletion target' }
Remove-Item -LiteralPath $victim -Recurse -Force
```

---

## 九、开发约定

- **配色**：只用暖橙 + 青绿体系，不使用紫色；渐变卡片色写在 `data/games.ts` 的 `theme`
- **组件类**：页面优先复用 `style.css` 里的 `.panel`、`.btn-primary`、`.btn-teal`、`.btn-ghost`、`.chip`、`.animate-pop`
- **最高分键名**：`family-game-hub:<game>-best`，如 `family-game-hub:tetris-best`
- **音效**：统一走 `playSound(name)` / `vibrate(pattern)`，不要自行创建 AudioContext
- **沙箱限制**：npm 安装必须带 `--cache "C:\Users\EDY\.npm"`；需要操作本机进程/端口的命令需关闭沙箱执行
- **依赖**：不新增非必要依赖；新增前先确认体积与离线可用性

## 十、已知问题

- `favicon.ico` 404（未提供站点图标，PWA 阶段一并处理）
- 部分游戏页在窄屏下 15×15 / 16×16 棋盘点击热区偏小，可考虑加"放大"模式
- 各游戏最高分仍是设备级（未按成员区分），待家庭档案阶段统一

---

## 十一、当前进度快照

- 已完成：**12 款游戏**（前 8 款已上线；消消乐、俄罗斯方块、五子棋、成语接龙已实测通过，等待部署）
- 构建：`npm run build` 0 error；390×844 实测覆盖大厅 12 卡、2 列布局、各游戏开局/计分/结束/重开、localStorage 写入、无 JS 异常
- 部署状态：本地环境缺少 Trae 运行时上下文（`TRAE_PROJECT_ID`），`trae-deploy` CLI 无法在当前会话执行，需要在 Trae 里用「一键部署」发布 `dist/`
- 下一步：24 点 → 数独 → 打砖块
