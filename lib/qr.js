// lib/qr.js — 把登录二维码直接渲染到终端。
// QR 编解码由 vendored 的 uqr（MIT）完成，见 vendor/uqr/ 与 THIRD_PARTY_NOTICES.md。
import { renderANSI, renderSVG } from "../vendor/uqr/index.mjs";

export const LOGIN_QR_PREFIX = "https://login.weixin.qq.com/l/";

/** 网页版登录二维码的内容（手机扫码后访问该 URL） */
export function loginQrContent(uuid) {
  return LOGIN_QR_PREFIX + String(uuid || "");
}

/**
 * ANSI 终端二维码：白底黑块，四周留 4 模块静区。
 * 每个模块用一个全角空格 + 背景色表示，可直接在终端扫码。
 */
export function renderQrAnsi(content) {
  return renderANSI(content, { ecc: "M", border: 4 });
}

/** SVG 形式（用于测试/调试） */
export function renderQrSvg(content) {
  return renderSVG(content, { ecc: "M", border: 4 });
}
