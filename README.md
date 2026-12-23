<p align="center">
  <img src="assets/banner.svg" alt="wechat-filehelper — 把电脑上的文件，一句话发到自己的微信「文件传输助手」" width="100%">
</p>

<p align="center">
  <a href="https://github.com/bluemoon-o2/wechat-filehelper/stargazers"><img src="https://img.shields.io/github/stars/bluemoon-o2/wechat-filehelper?style=flat-square&logo=github&label=Stars" alt="GitHub Stars"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-3b82f6?style=flat-square" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A520-339933?style=flat-square" alt="Node.js >= 20">
  <img src="https://img.shields.io/badge/Dependencies-0-10b981?style=flat-square" alt="0 dependencies">
  <a href="SKILL.md"><img src="https://img.shields.io/badge/Agent%20Skills-compatible-7c3aed?style=flat-square" alt="Agent Skills compatible"></a>
  <a href="https://github.com/bluemoon-o2/wechat-filehelper/actions/workflows/test.yml"><img src="https://github.com/bluemoon-o2/wechat-filehelper/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
</p>

<p align="center">
  <b>把电脑上的文件，一句话发到你自己微信的「文件传输助手」。</b>
</p>

<p align="center">
  <a href="#快速开始">快速开始</a> ·
  <a href="#它能做什么">能做什么</a> ·
  <a href="#工作原理">工作原理</a> ·
  <a href="#安全与隐私">安全与隐私</a> ·
  <a href="#cli">CLI</a> ·
  <a href="DISCLAIMER.md">免责声明</a>
</p>

> [!WARNING]
> **非官方项目，与腾讯/微信无任何关联。** 本项目仅限**个人合法自用**：使用本人账号、只发送到自己的「文件传输助手」。禁止群发、向他人发送、营销骚扰或任何违法侵权用途；禁止绕过微信的频率/权限/安全机制。
>
> 使用非官方自动化可能违反《微信软件许可及服务协议》，存在限流、强制下线、功能限制甚至账号封禁风险。登录凭证仅保存在本机，请勿泄露。使用即表示你已阅读并同意 [DISCLAIMER.md](DISCLAIMER.md)（含无担保与责任限制条款）；**不同意请勿使用**。本项目不构成法律意见。

## 快速开始

**方式一：一行命令安装 Skill（推荐）**

```bash
npx skills add bluemoon-o2/wechat-filehelper
```

通过 [skills CLI](https://github.com/vercel-labs/skills) 安装，支持 OpenCode、Claude Code、Codex、Cursor 等 Agent。安装到用户级（所有项目可用）加 `-g`：

```bash
npx skills add bluemoon-o2/wechat-filehelper -g
```

**方式二：克隆后注册软链（不依赖 npx）**

```bash
git clone https://github.com/bluemoon-o2/wechat-filehelper.git
cd wechat-filehelper

./scripts/install.sh              # 只创建 skill 软链
./scripts/install.sh --uninstall  # 干净移除
```

`install.sh` **不会写入 `~/.local/bin`**、不修改 `PATH`、不安装全局 npm 包；只把仓库软链到 `~/.agents/skills/wechat-filehelper` 和 `~/.config/opencode/skills/wechat-filehelper`。也可以用 `WECHAT_FILEHELPER_SKILL_DIR` 指定位置，或在客户端里直接添加本仓库。

**装好后**，在 Agent 里直接说：

```text
把 README.md 发我微信
```

首次使用时，Agent 会**直接在终端打印二维码**，用**本人微信**扫码确认即可，不用找图片文件；扫码只需一次，之后登录状态通常可用约 1 天，过期时 Agent 会提醒你重新扫。

> **为什么是一句话？** 文件选择、登录检查、分片限速和错误恢复都由 Skill 自动处理——你不需要记任何命令。

## 它能做什么

| 你对 Agent 说 | 会发生什么 |
| --- | --- |
| 「把这个发我微信」 | 自动从最近修改的文件里找候选，发到你的文件传输助手 |
| 「把 `/path/report.pdf` 发我微信」 | 检查登录 → 512KB 分片上传 → 文件出现在手机 |
| 「给文件传输助手发句话」 | 发送纯文字消息 |
| 「把手机发到文件传输助手的文件下载下来」 | 列出文件并下载到指定目录 |

### 它不做什么

| 限制 | 说明 |
| --- | --- |
| **只发给自己** | 收件人在代码中固定为 `filehelper`，没有改目标的选项；不支持群聊、好友、朋友圈 |
| **单文件 ≤ 25MB** | 微信网页版实测上限；空文件或超限文件直接报错，不会传一半卡住。更大的文件可压缩或按页/分卷拆分 |
| **不绕过限制** | 账号若被微信关闭网页版权限，扫码后会提示不支持，无法登录 |
| **不是官方 API** | 微信接口或风控策略随时可能变化，失效时请更新或停用 |
| **不适合高频/生产** | 按 512KB 分片、片间停顿 1.2 秒；面向个人偶发传输，不是群发工具 |

## 工作原理

<p align="center">
  <img src="assets/flow.svg" alt="工作流程：一句话触发 → 加载 Skill → 本地 CLI 纯 HTTP → 文件传输助手" width="100%">
</p>

- **纯 HTTP，无浏览器**：扫码拿到登录凭证后，后续全部走网页版 HTTP 接口，不拉起无头浏览器、不模拟点击。
- **512KB 分片 + 限速**：每片之间暂停 1.2 秒，避免触发「操作过于频繁」。
- **一次扫码**：登录凭证保存在本机 `~/.wechat-filehelper/`，一般约 1 天有效。
- **只连微信域名**：没有遥测，不访问任何第三方服务。

<details>
<summary><b>展开：底层协议细节</b></summary>

```text
登录  jslogin 获取 uuid → 终端打印二维码 → 扫码确认 → webwxnewloginpage 换票 → webwxinit
发送  webwxuploadmedia（512KB 分片）→ MediaId → webwxsendappmsg（Type=6，目标固定 filehelper）
接收  webwxsync 同步消息 → 筛选 MsgType=49 的附件 → webwxgetmedia 下载
```

</details>

## 安全与隐私

- **凭证只在本机**：`session.json`、`pending.json` 位于 `~/.wechat-filehelper/`（目录 `0700`，文件 `0600`），不会上传给作者或第三方。
- **不泄露凭证**：Skill 明确禁止读取或打印登录凭证；二维码直接打印在终端，由你本人扫码确认；回退图片仅保留在本机。
- **边界写进代码**：发送文件与文字都强制 `ToUserName=filehelper`，传入其他目标也会被忽略。
- **随时清除**：`./wechat-filehelper logout` 删除本地登录凭证；`rm -rf ~/.wechat-filehelper` 清理全部本地数据。
- **漏洞报告**：见 [SECURITY.md](SECURITY.md)，请勿在公开 issue 中粘贴凭证或个人信息。

<details>
<summary><b>本地会保存哪些文件？</b></summary>

| 文件 | 用途 |
| --- | --- |
| `session.json` | 登录凭证（cookie、`skey`、`passTicket`、`deviceId` 等），权限 `0600` |
| `pending.json` | 待扫码登录状态，权限 `0600` |
| `qr.jpg` | 二维码回退图片（终端无法显示 ANSI 时可用），扫码确认后即失效 |
| `history.json` | 发送历史（文件路径、大小、耗时、错误） |
| `recent.json` | 最近从文件传输助手同步到的文件元数据 |
| `last-error.json` | 最近一次登录失败诊断（不含 cookie 值） |
| `downloads/` | 通过 `pull` 下载到本地的文件 |

</details>

## CLI

CLI 是给 Skill 调用的底层实现，日常**不需要手动敲命令**。调试时在仓库目录运行：

```bash
./wechat-filehelper --help        # 或跨平台：node bin/wechat-filehelper.mjs
./wechat-filehelper login         # 终端直接打印二维码
./wechat-filehelper wait 300      # 等待扫码确认
./wechat-filehelper send ./report.pdf
./wechat-filehelper text "报告已发到文件传输助手"
./wechat-filehelper list
./wechat-filehelper pull <msgId> --dest ./downloads
./wechat-filehelper status
./wechat-filehelper history
./wechat-filehelper logout
```

| 命令 | 作用 |
| --- | --- |
| `login` | 在终端直接打印登录二维码（约 5 分钟有效；非 TTY/`NO_COLOR` 自动回退纯文本，`--json` 返回 `qr`，图片回退到 `qrPath`） |
| `wait [秒]` | 等待扫码确认，默认最长 300 秒 |
| `send <文件>` | 发送文件到自己的文件传输助手 |
| `text <文字...>` | 发送文字 |
| `list [--limit N]` | 同步并列出文件传输助手中的最近文件 |
| `pull <msgId> [--dest DIR]` | 下载指定文件到本地 |
| `candidates [--minutes N]` | 列出最近修改的候选文件，供 Agent 选文件 |
| `status` / `history` / `logout` | 查看状态 / 发送历史 / 清除本地凭证 |

所有命令都支持 `--json` 输出；本地数据目录可通过环境变量 `WECHAT_FILEHELPER_DIR` 修改（默认 `~/.wechat-filehelper`）。

## 测试

```bash
npm test
```

- **32 项离线 mock 测试**，不联网、不需要微信账号
- 覆盖协议字段、512KB 分片上传、Cookie、固定收件人、会话文件权限、历史记录、终端二维码结构与可扫描性
- GitHub Actions 在 Node.js 20 / 24 上运行

## 项目结构

```text
wechat-filehelper/
├── SKILL.md                  # Agent Skill 入口
├── wechat-filehelper         # 本地启动脚本（供 Skill 调用）
├── bin/wechat-filehelper.mjs # CLI 实现
├── lib/                      # webwx 协议 / 会话 / 历史 / 终端二维码
├── vendor/uqr/               # vendored QR 编码器（MIT）
├── scripts/install.sh        # 只创建/移除 skill 软链
├── test/                     # 离线 mock 测试
├── assets/                   # README 图形
├── DISCLAIMER.md             # 免责与合规声明
├── SECURITY.md               # 安全与漏洞报告
├── THIRD_PARTY_NOTICES.md    # 上游许可与版权声明
└── LICENSE
```

## 免责声明与合规

完整条款见 **[DISCLAIMER.md](DISCLAIMER.md)**。核心要点：

1. 本项目为非官方开源工具，与腾讯/微信及其关联方无任何关系，未获其认可或授权。
2. 仅限个人合法自用（本人账号 → 本人「文件传输助手」）。禁止群发、营销、骚扰、诈骗、侵权、违法用途；禁止绕过平台限制或安全机制。
3. 使用前请自行确认符合《微信软件许可及服务协议》、腾讯平台规则及你所在地区的法律法规（包括但不限于网络安全、数据安全、个人信息保护、著作权等法律）。
4. 使用非官方自动化存在限流、登出、功能限制、账号封禁等风险，由用户自行承担；作者与贡献者不承担任何责任，亦不提供任何明示或默示担保。
5. 「微信」「WeChat」等商标归腾讯所有；本项目仅为描述性使用，不代表任何关联或背书。

## 致谢

- 协议实现参考并改编自 [qinyuan1017/dsh-wechat-filehelper](https://github.com/qinyuan1017/dsh-wechat-filehelper)（MIT），版权与许可声明保留在 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 及源码注释中。
- 终端二维码由 [unjs/uqr](https://github.com/unjs/uqr)（MIT）渲染，已 vendored 到 `vendor/uqr/`，无需安装 npm 依赖。

## License

[MIT](LICENSE) © 2026 bluemoon-o2
