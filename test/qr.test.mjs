// test/qr.test.mjs — 终端二维码渲染的离线测试（不联网、不需要扫码）
import { loginQrContent, renderQrAnsi, renderQrForOutput, renderQrText } from "../lib/qr.js";

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log("PASS " + name);
  } catch (err) {
    failed += 1;
    console.log("FAIL " + name + " — " + (err && err.message ? err.message : err));
  }
}

const ANSI_CELL = "\x1B[47m\u3000\x1B[0m";
const ANSI_DARK = "\x1B[40m\u3000\x1B[0m";
const CELL_RE = /\x1B\[(40|47)m\u3000\x1B\[0m/g;

function parseAnsi(ansi) {
  return ansi.split("\n").map((line) => {
    const cells = [...line.matchAll(CELL_RE)].map((m) => m[1] === "40");
    if (line.replace(CELL_RE, "") !== "") throw new Error("中存在非模块字符");
    return cells;
  });
}

check("loginQrContent 使用微信网页登录链接", () => {
  const content = loginQrContent("abc-123");
  if (content !== "https://login.weixin.qq.com/l/abc-123") throw new Error(content);
});

check("终端二维码为正方形且带 4 模块静区", () => {
  const grid = parseAnsi(renderQrAnsi(loginQrContent("quadratic-check")));
  const size = grid.length;
  if (size < 21) throw new Error("size=" + size);
  for (const row of grid) if (row.length !== size) throw new Error("non-square");
  for (let i = 0; i < 4; i += 1) {
    if (grid[i].some(Boolean)) throw new Error("上静区不干净");
    if (grid[size - 1 - i].some(Boolean)) throw new Error("下静区不干净");
    if (grid.some((row) => row[i])) throw new Error("左静区不干净");
    if (grid.some((row) => row[size - 1 - i])) throw new Error("右静区不干净");
  }
});

check("终端二维码包含三个定位图案", () => {
  const grid = parseAnsi(renderQrAnsi(loginQrContent("finder-check")));
  const size = grid.length;
  const positions = [
    [4, 4],
    [4, size - 11],
    [size - 11, 4],
  ];
  for (const [y, x] of positions) {
    // 7x7 定位图案：深色外框、白色内环、深色 3x3 中心
    if (!grid[y][x]) throw new Error("定位图案外框缺失");
    if (grid[y + 1][x + 1]) throw new Error("定位图案内环应留白");
    if (!grid[y + 2][x + 2]) throw new Error("定位图案中心缺失");
    if (!grid[y + 3][x + 3]) throw new Error("定位图案中心缺失");
  }
});

check("终端二维码包含时序图案", () => {
  const grid = parseAnsi(renderQrAnsi(loginQrContent("timing-check")));
  const size = grid.length;
  // 静区 4 模块后，第 6 行列时序图案自偶数模块开始为深色
  let dark = 0;
  let light = 0;
  for (let i = 12; i <= size - 13; i += 1) {
    if (grid[10][i]) dark += 1;
    else light += 1;
  }
  if (!dark || !light) throw new Error("时序图案缺失");
});

check("终端二维码只输出 ANSI 背景色模块", () => {
  const ansi = renderQrAnsi(loginQrContent("ansi-check"));
  if (!ansi.includes(ANSI_CELL) || !ansi.includes(ANSI_DARK)) throw new Error("缺少 ANSI 模块");
  if (/\x1B\[(?!4[07]m)/.test(ansi.replaceAll("\x1B[0m", ""))) throw new Error("出现意外转义");
});

check("纯文本二维码用 ██ 与空格绘制", () => {
  const text = renderQrText(loginQrContent("plain-check"));
  const grid = text.split("\n").map((line) => {
    if (line.length % 2 !== 0) throw new Error("行宽不是偶数字符");
    return Array.from({ length: line.length / 2 }, (_, i) => line.slice(i * 2, i * 2 + 2) === "██");
  });
  const size = grid.length;
  if (size < 21) throw new Error("size=" + size);
  if (grid.some((row) => row.length !== size)) throw new Error("non-square");
  for (let i = 0; i < 4; i += 1) {
    if (grid[i].some(Boolean)) throw new Error("上静区不干净");
    if (grid[size - 1 - i].some(Boolean)) throw new Error("下静区不干净");
    if (grid.some((row) => row[i])) throw new Error("左静区不干净");
    if (grid.some((row) => row[size - 1 - i])) throw new Error("右静区不干净");
  }
  if (!grid.some((row) => row.some(Boolean))) throw new Error("二维码没有深色模块");
});

check("非 TTY / NO_COLOR 时自动回退纯文本二维码", () => {
  const content = loginQrContent("fallback-check");
  const plain = renderQrForOutput(content, { isTty: false, noColor: false });
  const ansi = renderQrForOutput(content, { isTty: true, noColor: false });
  const noColor = renderQrForOutput(content, { isTty: true, noColor: true });
  if (!plain.includes("██")) throw new Error("非 TTY 未回退纯文本");
  if (!ansi.includes(ANSI_CELL)) throw new Error("TTY 未使用 ANSI");
  if (!noColor.includes("██")) throw new Error("NO_COLOR 未回退纯文本");
});

console.log("\n" + passed + " 过 / " + failed + " 不过");
process.exitCode = failed ? 1 : 0;
