# wechat-filehelper

把本机文件或文字发到**你自己微信**的「文件传输助手」，也可以把手机发过去的文件拉回电脑。  
零依赖 Node.js CLI + Agent Skill，走 `filehelper.weixin.qq.com` 网页协议，纯 HTTP，不需要打开浏览器。

> [!WARNING]
> **非官方项目，与腾讯/微信无任何关联。**
>
> - 本项目仅面向**个人自用**：只能操作**本人账号**、只发送到**本人**的「文件传输助手」。禁止群发、向他人发送、营销骚扰、违法侵权用途，禁止绕过微信的频率/权限/安全机制。
> - 使用非官方自动化**可能违反《微信软件许可及服务协议》**并带来限流、强制下线、功能限制甚至账号封禁等风险，接口也可能随时变更失效。
> - 登录凭证保存在本机（`~/.wechat-filehelper`），请勿泄露、勿提交到仓库。
> - 使用即表示你已阅读并同意 [DISCLAIMER.md](DISCLAIMER.md)（含无担保与责任限制条款）。**不同意请勿使用。** 本项目不构成法律意见。

## 功能

- **发文件**：`send ./report.pdf`
- **发文字**：`text "文件已发，请查收"`
- **收文件**：`list` + `pull <msgId>`
- **Agent Skill**：附带 [SKILL.md](SKILL.md)，可让 OpenCode / 其他支持 Agent Skills 的客户端在你说「把这个发我微信」时自动调用仓库内 CLI，无需全局安装
- 零第三方依赖，Node.js >= 20；API 层见 [lib/](lib/)

## 它不做什么

- 只发给**自己的「文件传输助手」**，不能改收件人，不支持群聊、好友、朋友圈。
- 单文件上限 **100MB**，空文件会被拒绝。
- 大文件会慢：每片 512KB，片间暂停 1.2 秒，避免触发「操作过于频繁」。
- 有些账号被微信关闭了网页版权限，扫码后会提示不支持，无法登录。
- 登录状态一般维持约 1 天，过期后需要重新扫码。
- 不是官方能力，不建议用于生产环境、高频调用、商业群发或任何违规用途。

## 获取与注册（无全局安装）

要求：Node.js >= 20，无需 `npm install`。**不会写入 `~/.local/bin`、不修改 `PATH`、不安装全局 npm 包**。

```bash
git clone https://github.com/bluemoon-o2/wechat-filehelper.git
cd wechat-filehelper

# 可选：仅把本仓库软链为 Agent Skill
./scripts/install.sh
# 默认软链位置：
#   ~/.agents/skills/wechat-filehelper -> 本仓库
#   ~/.config/opencode/skills/wechat-filehelper -> 本仓库

# 卸载：只删除指向本仓库的软链，不残留
./scripts/install.sh --uninstall
```

- 客户端支持「添加仓库/目录」时也可以不运行脚本，直接把本仓库作为 skill 目录即可（`SKILL.md` 在仓库根目录）。
- 自定义 skill 软链位置：`WECHAT_FILEHELPER_SKILL_DIR=/path/to/wechat-filehelper ./scripts/install.sh`
- `--uninstall` 只会删除明确指向本仓库的软链；普通文件/目录不会动。若曾用旧版脚本在 `~/.local/bin/wechat-filehelper` 建过指向本仓库的软链，也会一并清理。
- 本仓库的 CLI 是给 Agent/Skill 调用的，普通用户不需要手动运行，也无需加入 `PATH`。

## 使用

### Agent 使用（推荐）

注册好 skill 后无需手动敲命令，直接对 Agent 说：

- 「把 `./report.pdf` 发我微信」
- 「把刚才那个报告发到文件传输助手」
- 「把文件传输助手里的文件下载下来」

Agent 会按 [SKILL.md](SKILL.md) 调起仓库内 CLI；首次登录时只需你用**本人微信**扫码并在手机上确认。

### 手动调试 CLI（可选）

CLI 是 skill 的底层实现，日常不需要手动执行；调试时在仓库目录运行：

```bash
# 1. 首次登录：生成二维码图片，用本人微信扫码并在手机上确认
./wechat-filehelper login
# 输出：二维码已保存: /home/you/.wechat-filehelper/qr.jpg

# 2. 等待扫码确认（默认最长 300 秒）
./wechat-filehelper wait 300

# 3. 发送文件 / 文字
./wechat-filehelper send ./report.pdf
./wechat-filehelper text "报告已发到文件传输助手"

# 4. 查看状态 / 收文件 / 历史 / 退出
./wechat-filehelper status
./wechat-filehelper list
./wechat-filehelper pull <msgId> --dest ./downloads
./wechat-filehelper history
./wechat-filehelper logout
```

也可以跨平台用 `node bin/wechat-filehelper.mjs <命令>`（Windows 用这种）。

所有命令都支持 `--json`，返回统一 JSON，适合 Agent 或脚本调用：

```bash
./wechat-filehelper send ./report.pdf --json
```

常用环境变量：

| 变量 | 说明 |
| --- | --- |
| `WECHAT_FILEHELPER_DIR` | 本地数据目录，默认 `~/.wechat-filehelper` |

## 作为 Agent Skill 使用

- 仓库根目录就是 skill 目录（`SKILL.md` + `wechat-filehelper` + `bin/` + `lib/`）。
- `./scripts/install.sh` 只创建 skill 软链，供 OpenCode 等客户端发现；不会改动 `~/.local/bin` 或 `PATH`；`--uninstall` 可干净移除。
- 直接对 Agent 说「把刚才那个报表发我微信」「发到文件传输助手」即可；Agent 会按 `SKILL.md` 指引检查登录、引导扫码、选择文件并发送。
- 也可以把本仓库复制到客户端对应的 skills 目录，或在客户端中直接添加本仓库。

## 工作方式

```
扫码（一次性） → 获取登录凭证 → webwxinit → 512KB 分片上传 → 发送 Type=6 附件消息
```

- 登录：`login.weixin.qq.com/jslogin` 获取 uuid → 下载二维码 → 长轮询扫码状态 → 用 `redirect_uri` 换取 `skey / wxsid / wxuin / pass_ticket`
- 发送：`webwxuploadmedia` 分片上传得到 `MediaId` → `webwxsendappmsg` 发送到 `filehelper`
- 接收：`webwxsync` 同步消息，筛选 `MsgType=49` 的附件 → `webwxgetmedia` 下载
- 没有无头浏览器、没有模拟点击；除微信官方相关域名外不访问任何第三方服务，无遥测

## 安全与隐私

- 本地数据都在 `~/.wechat-filehelper/`（目录权限 `0700`）：
  - `session.json`（登录凭证，权限 `0600`）、`pending.json`（待扫码状态，权限 `0600`）
  - `history.json`、`recent.json`、`last-error.json`、`qr.jpg`、`downloads/`
- 凭证仅保存在本机，不会上传给作者或第三方；**不要提交、分享或截图 `session.json`**。
- `./wechat-filehelper logout` 会删除本地 `session.json` 和 `pending.json`；如需彻底清理可删除整个 `~/.wechat-filehelper/`。
- 漏洞或安全问题请按 [SECURITY.md](SECURITY.md) 私下报告，不要在公开 issue 里贴凭证或真实个人信息。

## 测试

```bash
npm test
```

全部为离线 mock 测试（不联网、不需要微信账号）：验证协议字段、分片上传、Cookie 处理、固定目标 `filehelper`、会话落盘与错误路径。

## 免责声明与合规

完整条款见 **[DISCLAIMER.md](DISCLAIMER.md)**，要点：

1. 本项目为非官方开源工具，与腾讯/微信及其关联方无任何关系，未获其认可或授权。
2. 仅限个人合法自用（本人账号 → 本人「文件传输助手」）。禁止群发、营销、骚扰、诈骗、侵权、违法用途；禁止绕过平台限制或安全机制。
3. 使用前请自行确认符合《微信软件许可及服务协议》、腾讯平台规则及你所在地区的法律法规（包括但不限于网络安全、数据安全、个人信息保护、著作权等法律）。
4. 使用非官方自动化存在限流、登出、功能限制、账号封禁等风险，由用户自行承担；作者与贡献者不承担任何责任，亦不提供任何明示或默示担保。
5. 「微信」「WeChat」等商标归腾讯所有；本项目仅为描述性使用，不代表任何关联或背书。

## 致谢

- 协议实现参考并改编自 [qinyuan1017/dsh-wechat-filehelper](https://github.com/qinyuan1017/dsh-wechat-filehelper)（MIT），其版权与许可声明保留在 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 及源码注释中。

## License

[MIT](LICENSE) © 2026 bluemoon-o2
