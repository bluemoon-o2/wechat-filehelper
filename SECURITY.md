# Security Policy

## Reporting a vulnerability

Please report security issues **privately** using GitHub's [Report a vulnerability](https://github.com/bluemoon-o2/wechat-filehelper/security/advisories/new) form (Security → Advisories). Do not open a public issue for security bugs.

**Never include any of the following in a report, issue, log, or screenshot:**

- `session.json` or `pending.json` contents
- Cookies, `skey`, `pass_ticket`, `webwx_data_ticket`, login QR URLs or tokens
- Real file contents, WeChat account identifiers, or personal information

If a credential may have leaked, run `wechat-filehelper logout`, delete `~/.wechat-filehelper/`, and log out of the File Transfer Helper web session from your phone's WeChat.

## What this project stores

All local state lives under `~/.wechat-filehelper/` (or `WECHAT_FILEHELPER_DIR`):

| File | Purpose | Contents |
| --- | --- | --- |
| `session.json` | Logged-in session | cookies, `skey`, `wxsid`, `wxuin`, `passTicket`, `deviceId`, `userName`, `syncKey` |
| `pending.json` | Pending QR login | uuid, cookies, timestamps |
| `history.json` | Send history | file paths, names, sizes, errors |
| `recent.json` | Last synced file list | message IDs and file metadata |
| `last-error.json` | Last login error diagnostics | error message and cookie names (not values) |
| `qr.jpg` (etc.) | QR image for scanning | temporary login QR |
| `downloads/` | Files pulled from File Transfer Helper | downloaded file contents |

The data directory is created with mode `0700` on POSIX systems, and credential files are written with mode `0600`. Credentials are never sent anywhere except to WeChat's own endpoints as part of the login/upload protocol. The project has no telemetry and no third-party network calls.

## Clear local credentials

```bash
wechat-filehelper logout
rm -rf ~/.wechat-filehelper
```

## Scope

- In scope: credential leakage, path traversal in downloaded filenames or file writes, unintended sending to any target other than `filehelper`, command injection, supply-chain issues, local file permission problems, or code that bypasses the project's own safety boundaries.
- Out of scope: bugs that require the user's own valid WeChat credentials and only affect the user's own account (unless they expose credentials or send data to unintended recipients), and issues in WeChat's own platform/protocol that the project merely interacts with.

This project is an unofficial personal-use tool. Please do not test against other people's accounts or violate WeChat's terms while researching.
