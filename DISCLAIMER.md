# 免责声明与安全合规声明 / Disclaimer & Legal Notice

> 最后更新：2026-12-23  
> 本文件适用于 `wechat-filehelper` 项目（含 CLI、Agent Skill、源码、文档及任何衍生部分，以下统称“本项目”）。  
> **使用本项目前请完整阅读本声明。使用即表示你理解并同意全部条款；如不同意，请立即停止使用并删除本项目。**

## 1. 非官方项目，无任何关联

1. 本项目是独立维护的**非官方开源工具**，与腾讯控股有限公司、深圳市腾讯计算机系统有限公司、微信团队及其关联公司（合称“腾讯”）**没有任何直接或间接的隶属、合作、认可、授权或背书关系**。
2. “微信”“WeChat”“文件传输助手”等名称、商标、标识及相关权利归腾讯或其权利人所有。本项目仅在必要范围内以描述性方式提及，不暗示任何关联或背书。
3. 本项目不包含、不提供、不修改微信客户端，不提供破解、解密、绕过微信安全机制、伪造身份、抓取他人数据或侵入计算机信息系统的功能。

## 2. 使用范围限制

本项目仅供**个人合法自用与学习研究**，设计用途仅限于：

- 使用**用户本人**的微信账号，通过官方网页版登录入口由用户本人扫码确认后，向**用户本人**微信中的「文件传输助手」发送文件/文字，或从中下载文件。

**禁止**将本项目用于（包括但不限于）：

- 向他人、群聊、朋友圈、公众号或任何第三方批量发送消息或文件；
- 垃圾信息、营销推广、骚扰、诈骗、钓鱼、传播恶意软件、侵犯他人隐私或知识产权，或任何违反法律法规的内容与行为；
- 绕过微信的登录权限、频率限制、风控措施或任何安全机制；
- 未经授权操作他人账号、获取他人数据，或对微信平台实施攻击、压力测试、爬虫抓取；
- 违反《微信软件许可及服务协议》、腾讯平台规则或任何适用法律法规的其他用途。

如果腾讯或微信以任何方式限制、禁止或变更此类使用，你应当**立即停止使用**，不得尝试规避。

## 3. 合规与用户责任

1. 你应自行确认并遵守适用法律与规则，包括但不限于《中华人民共和国网络安全法》《中华人民共和国数据安全法》《中华人民共和国个人信息保护法》《中华人民共和国著作权法》《中华人民共和国刑法》中关于计算机信息系统安全的规定，以及你所在国家/地区的法律和腾讯平台规则。
2. 你通过本项目发送、接收、存储的任何文件、文字及信息，其合法性、真实性、完整性、保密性和权属均由你自行负责；你不得发送违法、侵权、涉密或未经授权的内容。
3. 若你在组织或商业环境中使用，应自行评估并承担合规义务；本项目并非为商业群发、营销或生产环境中的高频自动化而设计。

## 4. 账号与平台风险

1. 本项目基于微信「文件传输助手网页版」（`filehelper.weixin.qq.com`）的公开网页交互流程实现自动化，**并非微信官方提供的开放 API**。使用非官方自动化可能违反微信平台规则，并导致包括但不限于：操作受限、触发验证码或二次验证、强制下线、登录态失效、功能限制、账号被限制或封禁。
2. 微信可能随时调整接口、风控策略或关闭部分账号的网页版权限，本项目可能随时失效、限流或行为异常，作者不保证其持续可用。
3. **上述风险由使用者自行承担。** 如你无法接受账号风险，请勿使用本项目，改用微信官方提供的文件传输方式。

## 5. 无担保与责任限制

1. 本项目按 **“现状”（AS IS）** 提供，不附带任何明示或默示的保证，包括但不限于适销性、特定用途适用性、不侵权、无错误、不中断、数据不丢失或安全性保证。
2. 在适用法律允许的最大范围内，作者、贡献者及维护者**不对**因直接或间接使用、无法使用或依赖本项目而产生的任何损失、损害、责任、争议或费用负责，包括但不限于数据丢失、账号限制/封禁、业务中断、商誉损失、第三方索赔及律师费。
3. 本项目不提供任何法律意见或合规担保；如对使用行为是否合法或合规有疑问，请咨询专业法律人士。

## 6. 凭证与隐私安全

1. 扫码登录产生的登录凭证（`session.json`、`pending.json` 中的 cookie、`skey`、`pass_ticket` 等）以明文形式保存在本机数据目录（默认 `~/.wechat-filehelper`，目录权限 `0700`，文件权限 `0600`）。**不会**主动上传给作者或任何第三方。
2. 你应妥善保管本机账号与数据目录，**不要**将登录凭证分享给他人、提交到代码仓库、粘贴到 issue/日志或截图中。
3. 本项目的网络请求仅发往微信官方登录与文件传输助手相关域名；发送文件时文件内容会按微信网页协议上传至微信服务器，此为功能必需。
4. 使用完毕后可运行 `wechat-filehelper logout` 清除本地登录态，或直接删除数据目录。

## 7. 二次开发与转载

1. 基于本项目的修改、二次开发或衍生产品，其行为与后果由相应开发者/使用者独立承担，与原作者及贡献者无关。
2. 转载或二次分发时请保留本声明、`LICENSE` 及 `THIRD_PARTY_NOTICES.md` 中的许可与版权声明，并建议附加自己的免责声明；不得以本作者名义进行背书或误导性宣传。

## 8. 其他

1. 作者保留随时修改、更新、暂停或删除本项目的权利，无需事先通知，亦不承担任何义务。
2. 本声明不构成对任何第三方权利的放弃或限制；若本声明部分条款被认定无效，其余条款仍应继续有效。
3. 本声明以其原始中文版本为准；下方英文仅为便于理解之摘要，如与中文不一致，以中文为准。

---

## English Summary (for understanding only; the Chinese text controls)

`wechat-filehelper` is an **unofficial** open-source tool and is **not affiliated with, endorsed by, or authorized by Tencent or WeChat**. It is intended solely for personal, lawful use: sending files/text from your own computer to **your own** WeChat "File Transfer Helper" using your own account after scanning a QR code. You must not use it for spam, bulk messaging, sending to others or groups, harassment, fraud, infringement, illegal content, or bypassing any WeChat restrictions or security mechanisms. Using unofficial automation may violate WeChat's terms and may result in rate limits, forced logout, feature restrictions, or account suspension — **you use it at your own risk**. The software is provided **"AS IS"**, without warranty of any kind, and the author(s) accept no liability for any loss or damage. Login credentials are stored locally in plaintext under `~/.wechat-filehelper` (permissions `0700`/`0600`); never share or commit them. Comply with all applicable laws and WeChat platform rules; if you do not agree with this notice, do not use the project.
