// test/session.test.mjs — 离线验证会话落盘、权限、历史与固定发送目标（不联网、不扫码）
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

let pass = 0;
let fail = 0;
async function check(label, fn) {
  try {
    await fn();
    pass += 1;
    console.log("PASS " + label);
  } catch (err) {
    fail += 1;
    console.log("FAIL " + label + " :: " + ((err && err.message) || err));
  }
}

const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), "wfh-session-"));
process.env.WECHAT_FILEHELPER_DIR = dataRoot;

const session = await import("../lib/session.js");
const history = await import("../lib/history.js");
const { createClient } = await import("../lib/filehelper.js");

const J = (obj) =>
  new Response(JSON.stringify(obj), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const fetchCalls = [];
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  fetchCalls.push({ url: u, init });
  if (u.includes("/webwxuploadmedia")) return J({ BaseResponse: { Ret: 0 }, MediaId: "@cdn_test" });
  if (u.includes("/webwxsendappmsg")) return J({ BaseResponse: { Ret: 0 }, MsgID: "msg-1", LocalID: "loc-1" });
  if (u.includes("/webwxsendmsg")) return J({ BaseResponse: { Ret: 0 }, MsgID: "txt-1", LocalID: "loc-2" });
  return J({ BaseResponse: { Ret: 0 } });
};

await check("dataDir 使用 WECHAT_FILEHELPER_DIR 且目录权限 0700", () => {
  const dir = session.dataDir();
  assert.equal(dir, dataRoot);
  if (process.platform !== "win32") assert.equal(fs.statSync(dir).mode & 0o777, 0o700);
});

await check("saveSession / loadSession 往返并写入 0600", () => {
  const s = session.emptySession();
  s.skey = "@k";
  s.wxsid = "sid";
  s.wxuin = "123";
  s.passTicket = "PT";
  s.userName = "@me";
  s.nickName = "me";
  session.saveSession(s);
  const loaded = session.loadSession();
  assert.equal(session.isLoggedIn(loaded), true);
  assert.equal(loaded.skey, "@k");
  assert.equal(loaded.userName, "@me");
  if (process.platform !== "win32") {
    assert.equal(fs.statSync(session.sessionFile()).mode & 0o777, 0o600);
  }
});

await check("recordHistory / readHistory 读写", () => {
  history.recordHistory({ action: "send_file", ok: true, fileName: "a.txt", size: 10, elapsedMs: 5 });
  const list = history.readHistory();
  assert.equal(list.length, 1);
  assert.equal(list[0].fileName, "a.txt");
});

await check("client.sendFile 发往 filehelper 并记录历史", async () => {
  const file = path.join(dataRoot, "report.txt");
  fs.writeFileSync(file, "hello world");
  const client = createClient();
  const out = await client.sendFile(file);
  assert.equal(out.ok, true);
  assert.equal(out.state, "sent");
  assert.equal(out.fileName, "report.txt");
  assert.equal(out.mediaId, "@cdn_test");
  assert.equal(out.msgId, "msg-1");

  const sendCall = fetchCalls.find((c) => c.url.includes("/webwxsendappmsg"));
  assert.ok(sendCall);
  const body = JSON.parse(sendCall.init.body);
  assert.equal(body.Msg.ToUserName, "filehelper");
  assert.equal(body.Msg.Type, 6);
  assert.equal(body.Msg.FromUserName, "@me");

  const recent = history.readHistory()[0];
  assert.equal(recent.ok, true);
  assert.equal(recent.fileName, "report.txt");
  assert.equal(recent.msgId, "msg-1");
});

await check("client.sendText 发往 filehelper", async () => {
  fetchCalls.length = 0;
  const client = createClient();
  const out = await client.sendText("你好");
  assert.equal(out.ok, true);
  assert.equal(out.chars, 2);
  const call = fetchCalls.find((c) => c.url.includes("/webwxsendmsg"));
  assert.ok(call);
  const body = JSON.parse(call.init.body);
  assert.equal(body.Msg.ToUserName, "filehelper");
  assert.equal(body.Msg.Content, "你好");
});

await check("logout 清除 session 与 pending", () => {
  fs.writeFileSync(path.join(dataRoot, "pending.json"), "{}", { mode: 0o600 });
  const client = createClient();
  const out = client.logout();
  assert.equal(out.state, "logged_out");
  assert.equal(fs.existsSync(session.sessionFile()), false);
  assert.equal(fs.existsSync(path.join(dataRoot, "pending.json")), false);
});

await check("未登录时 sendFile 抛出 NOT_LOGGED_IN", async () => {
  const client = createClient();
  await assert.rejects(
    () => client.sendFile(path.join(dataRoot, "report.txt")),
    (err) => err && err.code === "NOT_LOGGED_IN"
  );
});

fs.rmSync(dataRoot, { recursive: true, force: true });

console.log("");
console.log(pass + " 过 / " + fail + " 不过");
if (fail > 0) process.exitCode = 1;
