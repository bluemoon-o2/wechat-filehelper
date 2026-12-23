---
name: wechat-filehelper
description: Send local files or text from this machine to the user's own WeChat File Transfer Helper (微信「文件传输助手」) via filehelper.weixin.qq.com, list files in File Transfer Helper, and pull them back to local disk. Use when the user says 发我微信、发到文件传输助手、传到我手机、把报告发我微信、微信发文件给我、从文件传输助手下载/收文件, or asks to deliver a generated file to their own WeChat. Personal own-account use only; never send to other people or groups.
license: MIT
---

# 微信文件传输助手（wechat-filehelper）

把本机文件或文字发到**用户本人**微信的「文件传输助手」，也可以把手机发到文件传输助手的文件拉回本机。底层使用 `filehelper.weixin.qq.com` 网页协议，纯 HTTP，无需打开浏览器。

## 安全边界（必须遵守）

- **只操作用户本人的账号，只发送到用户自己的「文件传输助手」**。不要尝试修改收件人、发群、发他人、群发、营销或骚扰。
- 不要用于诈骗、侵权、违法内容，不要绕过微信的频率限制、权限限制或安全机制。
- 不要读取、打印或发送 `session.json`、`pending.json`、cookie、`pass_ticket` 等登录凭证；只把 `qrPath` 告知用户，由用户本人在微信里扫码确认。
- 首次登录必须由用户知情并扫码确认。若账号不支持网页版登录、二维码被拒或账号受限，停止并如实说明，不要尝试绕过。
- 本工具是非官方开源项目，与腾讯/微信无关。使用前请确保用户已知悉仓库 `DISCLAIMER.md` 的风险与责任条款；若用户不同意，不要使用。

## 前置检查

- 本 skill 自带 CLI，**所有命令都由你执行**，不要让用户手动敲命令（用户只需在手机上扫码/确认）。
- 下文用 `wechat-filehelper` 代指本 skill 目录内的本地启动方式：
  - Linux/macOS：`<本 skill 目录>/wechat-filehelper <子命令>`
  - 跨平台/Windows：`node <本 skill 目录>/bin/wechat-filehelper.mjs <子命令>`
- 默认没有安装到 `PATH`，不要假设全局存在 `wechat-filehelper` 命令；也不要建议用户安装到 `~/.local/bin`。
- 运行 `wechat-filehelper status --json` 查看 `loggedIn`。

## 首次登录 / 重新登录

1. 运行 `wechat-filehelper login`（不加 `--json`），CLI 会直接在终端打印可扫描的二维码；请用户用**本人微信**扫码并在手机上点确认。不要让用户去找二维码图片文件。
2. 如果你的运行环境无法显示 ANSI 彩色输出，CLI 会自动回退为纯文本二维码；也可以把 `login --json` 返回的 `qr` 原样输出，或回退到 `qrPath` 指向的图片。
3. 运行 `wechat-filehelper wait 300 --json` 等待。返回 `ok: true` 且 `state: "online"` 即成功。
4. 若返回 `state: "expired"` 或 `"timeout"`，可重新执行 `wechat-filehelper login` 生成新二维码（二维码约 5 分钟有效）；若返回 `state: "rejected"`，说明账号可能不支持网页版登录，停止并建议改用其他官方方式。
5. 登录状态通常维持约 1 天；遇到 1101/1102、`NOT_LOGGED_IN` 或未登录提示时，走一遍重新登录流程。

## 发文件

- 用户给了明确路径：`wechat-filehelper send /绝对/路径/file.pdf --json`。
- 用户只说「把刚才那个发我微信」但没给路径：先运行 `wechat-filehelper candidates --minutes 30 --json`，从 `candidates` 中选择最近修改、名称匹配的文件；仍不确定时再简短询问用户。
- 限制：单文件 ≤ 25MB（微信网页版实测上限）、不能是空文件。大文件按 512KB 分片并自动限速，耗时较长是正常的；超过上限请压缩或分卷。
- 成功判断：返回 JSON 中 `ok: true` / `state: "sent"`。目标固定为 `filehelper`，没有改收件人的选项。

## 发文字

```bash
wechat-filehelper text "文件已发到你的文件传输助手" --json
```

## 收文件（手机 → 电脑）

1. `wechat-filehelper list --json` 获取 `files[].msgId`。
2. `wechat-filehelper pull <msgId> --dest <目录> --json` 下载到指定目录。

## 错误处理

- **登录态失效**（提示含 `1101` / `1102` / 登录态已失效）：重新走登录流程。
- **操作过于频繁**：立即停止重试，告知用户等待 10–30 分钟后再试，不要循环调用。
- **超过 25MB / 空文件 / 文件不存在**：把具体错误告诉用户（HTTP 402 通常是文件过大），不要尝试绕过限制；可先压缩或按页/分卷拆分。
- 任何情况下都不要输出或读取登录凭证文件的内容。

## 合规提醒

这是非官方自动化工具，可能违反微信平台规则并带来限流、强制下线、功能限制或封号风险；仅建议用户用于个人自用、向自己的文件传输助手传输文件。完整条款见仓库 `DISCLAIMER.md`。
