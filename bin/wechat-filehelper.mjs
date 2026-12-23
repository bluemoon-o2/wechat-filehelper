#!/usr/bin/env node
// bin/wechat-filehelper.mjs — 把本地文件/文字发到自己的微信「文件传输助手」
// 仅限本人账号、仅限自己的文件传输助手。使用前请阅读 DISCLAIMER.md。
import { createClient } from "../lib/filehelper.js";
import { readHistory, formatBytesShort } from "../lib/history.js";
import { loginQrContent, renderQrAnsi } from "../lib/qr.js";

const VERSION = "0.1.0";

const HELP = `wechat-filehelper ${VERSION} — 把本地文件/文字发到自己的微信「文件传输助手」

仅限本人账号、仅发送到自己的文件传输助手。使用前请阅读 DISCLAIMER.md。

用法:
  wechat-filehelper login                      在终端打印登录二维码（首次使用）
  wechat-filehelper wait [秒]                  等待扫码确认（默认 300 秒）
  wechat-filehelper status                     查看登录状态
  wechat-filehelper send <文件路径>            发送文件（单文件 ≤100MB）
  wechat-filehelper text <文字...>             发送文字
  wechat-filehelper list [--limit N]           查看文件传输助手中的最近文件
  wechat-filehelper pull <msgId> [--dest DIR]  下载文件到本地
  wechat-filehelper candidates [--minutes N]   列出最近修改过的候选文件
  wechat-filehelper history [--limit N]        查看发送历史
  wechat-filehelper logout                     清除本地登录凭证

通用选项:
  --json     输出 JSON（Agent 调用建议使用）
  --help     显示帮助
  --version  显示版本

环境变量:
  WECHAT_FILEHELPER_DIR  自定义本地数据目录（默认 ~/.wechat-filehelper）

本地运行（无需全局安装）:
  ./wechat-filehelper --help 或 node bin/wechat-filehelper.mjs --help
`;

const STATE_LABELS = {
  waiting_scan: "等待扫码",
  scanned_wait_confirm: "已扫码，请在手机上确认",
  online: "已登录",
  expired: "二维码已过期",
  rejected: "账号可能不支持网页版登录",
  no_pending: "没有待扫码的登录",
  timeout: "等待超时",
};

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--") {
      positional.push(...argv.slice(i + 1));
      break;
    }
    if (arg === "-h") {
      flags.help = true;
    } else if (arg === "-v") {
      flags.version = true;
    } else if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      if (eq !== -1) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else if (arg === "--json" || arg === "--help" || arg === "--version") {
        flags[arg.slice(2)] = true;
      } else {
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith("--")) {
          flags[arg.slice(2)] = next;
          i += 1;
        } else {
          flags[arg.slice(2)] = true;
        }
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

function numFlag(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

const { positional, flags } = parseArgs(process.argv.slice(2));
const jsonMode = Boolean(flags.json);
const [command = "help", ...args] = positional;
const client = createClient();

function emit(payload, human) {
  if (jsonMode) {
    console.log(JSON.stringify(payload, null, 2));
  } else if (typeof human === "function") {
    console.log(human(payload));
  } else if (human != null) {
    console.log(human);
  } else {
    console.log(JSON.stringify(payload, null, 2));
  }
}

function fail(err) {
  const message = client.friendlyError(err);
  const payload = { ok: false, error: message, code: (err && err.code) || "ERROR" };
  if (jsonMode) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.error("错误：" + message);
  }
  process.exitCode = 1;
}

async function runWait(seconds) {
  const started = Date.now();
  let last = "";
  let lastBeat = Date.now();
  let final = null;
  while (Date.now() - started < seconds * 1000) {
    const out = await client.checkLogin({ waitSec: 20 });
    if (out.state === "online") {
      final = { ok: true, state: "online", nickName: out.nickName || "", userName: out.userName || "" };
      break;
    }
    if (out.state === "expired" || out.state === "rejected" || out.state === "no_pending") {
      final = { ok: false, state: out.state, hint: out.hint || "" };
      break;
    }
    if (!jsonMode) {
      const stamp = new Date().toISOString().slice(11, 19);
      if (out.state !== last) {
        console.log("[" + stamp + "] " + (STATE_LABELS[out.state] || out.state) + (out.hint ? " - " + out.hint : ""));
        last = out.state;
        lastBeat = Date.now();
      } else if (Date.now() - lastBeat > 60000) {
        console.log("[" + stamp + "] 仍在等扫码…（已等待 " + Math.round((Date.now() - started) / 1000) + "s）");
        lastBeat = Date.now();
      }
    }
  }
  if (!final) {
    final = { ok: false, state: "timeout", hint: "等待超时；若二维码已过期，请重新运行 login" };
  }
  emit(final, (o) => {
    if (o.ok) return "登录成功：" + (o.nickName || o.userName || "已登录");
    return "未登录：" + (o.hint || STATE_LABELS[o.state] || o.state);
  });
  if (!final.ok) process.exitCode = 1;
}

try {
  if (flags.help || command === "help") {
    console.log(HELP);
  } else if (flags.version || command === "version") {
    emit({ ok: true, version: VERSION }, VERSION);
  } else if (command === "login") {
    const out = await client.login();
    const qrContent = loginQrContent(out.uuid);
    let qrAnsi = "";
    try {
      qrAnsi = renderQrAnsi(qrContent);
    } catch (err) {
      // 二维码渲染失败不应阻断登录（仍可打开 qrPath 图片）
      qrAnsi = "";
    }
    const payload = {
      ok: true,
      state: out.state,
      qrPath: out.qrPath,
      expiresInSec: out.expiresInSec,
    };
    if (qrAnsi) payload.qrAnsi = qrAnsi;
    emit(
      payload,
      (o) =>
        (o.qrAnsi ? o.qrAnsi + "\n\n" : "") +
        "请用本人微信扫码并在手机上确认；确认后运行: wechat-filehelper wait 300\n" +
        "二维码有效期约 " + Math.round(o.expiresInSec / 60) + " 分钟。\n" +
        "（若终端二维码无法扫描，可打开图片: " + o.qrPath + "）"
    );
  } else if (command === "wait") {
    const seconds = numFlag(args[0], 300);
    await runWait(seconds);
  } else if (command === "status") {
    const out = client.status();
    emit({ ok: true, ...out }, (o) => {
      const lines = ["登录状态: " + (o.loggedIn ? "已登录" : "未登录")];
      if (o.nickName) lines.push("昵称: " + o.nickName);
      if (o.savedAt) lines.push("保存时间: " + o.savedAt);
      lines.push("数据目录: " + o.dataDir);
      if (!o.loggedIn) lines.push("提示: 运行 wechat-filehelper login 扫码登录");
      return lines.join("\n");
    });
  } else if (command === "send") {
    const file = args[0];
    if (!file) {
      const err = new Error("用法: wechat-filehelper send <文件路径>");
      err.code = "USAGE";
      throw err;
    }
    const out = await client.sendFile(file);
    emit(
      { ok: true, ...out },
      (o) =>
        "已发送: " + o.fileName + "（" + formatBytesShort(o.size) + "，" + o.chunks + " 片，" +
        (o.elapsedMs / 1000).toFixed(1) + "s）"
    );
  } else if (command === "text") {
    const text = args.join(" ");
    if (!text.trim()) {
      const err = new Error("用法: wechat-filehelper text <文字...>");
      err.code = "USAGE";
      throw err;
    }
    const out = await client.sendText(text);
    emit({ ok: true, ...out }, (o) => "已发送文字（" + o.chars + " 字）");
  } else if (command === "list") {
    const limit = numFlag(flags.limit, 10);
    const out = await client.list({ limit });
    emit({ ok: true, ...out }, (o) => {
      if (!o.files.length) return "文件传输助手里没有找到文件。";
      return o.files
        .map((f, i) =>
          (i + 1) + ". " + f.fileName + "（" + formatBytesShort(f.fileSize) + "） msgId=" + f.msgId
        )
        .join("\n");
    });
  } else if (command === "pull") {
    const msgId = args[0] || flags["msg-id"] || "";
    const options = {
      msgId,
      destDir: flags.dest || "",
      mediaId: flags["media-id"] || "",
      fileName: flags["file-name"] || "",
      sender: flags.sender || "",
    };
    if (!options.msgId && !options.mediaId) {
      const err = new Error("用法: wechat-filehelper pull <msgId> [--dest DIR]（先运行 list 获取 msgId）");
      err.code = "USAGE";
      throw err;
    }
    const out = await client.pull(options);
    emit(
      { ok: true, ...out },
      (o) => "已保存: " + o.path + "（" + formatBytesShort(o.bytes) + "）"
    );
  } else if (command === "candidates") {
    const minutes = numFlag(flags.minutes, 30);
    const limit = numFlag(flags.limit, 10);
    const files = await client.recentCandidates({ minutes, limit });
    emit({ ok: true, count: files.length, candidates: files }, (o) => {
      if (!o.candidates.length) return "最近 " + minutes + " 分钟内没有找到修改过的文件。";
      return o.candidates
        .map((f, i) => (i + 1) + ". " + f.path + "（" + formatBytesShort(f.size) + "，" + f.mtime + "）")
        .join("\n");
    });
  } else if (command === "history") {
    const limit = numFlag(flags.limit, 20);
    const items = readHistory().slice(0, limit);
    emit({ ok: true, count: items.length, history: items }, (o) => {
      if (!o.history.length) return "还没有发送记录。";
      return o.history
        .map((h) => {
          const status = h.ok ? "成功" : "失败";
          const detail = h.ok
            ? formatBytesShort(h.size) + (h.chunks ? "，" + h.chunks + " 片" : "") + "，" + (h.elapsedMs / 1000).toFixed(1) + "s"
            : h.error || "未知错误";
          return h.at + "  " + status + "  " + h.fileName + "  " + detail;
        })
        .join("\n");
    });
  } else if (command === "logout") {
    const out = client.logout();
    emit(out, () => "已清除本地登录凭证。");
  } else {
    const err = new Error("未知命令: " + command + "（运行 wechat-filehelper --help 查看用法）");
    err.code = "USAGE";
    throw err;
  }
} catch (err) {
  fail(err);
}
