/*
 * 115 网盘 Cookie 获取（Quantumult X 专用）
 * ==========================================
 * 功能：
 *   1. 打开 115 生活 APP（或在 Safari 打开 115.com 并已登录）时，自动从请求头里抓取登录 Cookie；
 *   2. 抓到的 Cookie 自动存进 QX 本地存储，并弹通知，通知正文就是 Cookie 本身，长按通知即可复制；
 *   3. 同一个文件还能当“查看脚本”用：手动运行一次，就把已保存的 Cookie 再弹出来看/复制。
 *
 * QX 配置（三处，缺一不可）：
 *
 * [rewrite_local]
 * ^https?:\/\/[^\/]*\.115\.com url script-request-header 115_cookie.js
 *
 * [mitm]
 * hostname = *.115.com
 * （hostname 是追加：把 *.115.com 加到你原有 hostname 列表末尾，不要整行覆盖你原来的）
 *
 * [task_local]（可选，只是为了随时手动查看已存的 Cookie）
 * 1 0 * * * 115_cookie.js, tag=查看115Cookie, enabled=true
 * （task 的 cron 随便设一个即可，重点是能在 QX「构造 HTTP 请求」里手动点运行）
 *
 * 前提：
 *   - QX 的 MitM 证书已生成、安装并信任，总开关和 MitM 开关打开；
 *   - 115 生活 APP 里是已登录状态。
 *
 * 说明：
 *   - 脚本只认带 UID + SEID 的完整登录 Cookie，未登录的匿名 Cookie 不抓；
 *   - 默认只在 Cookie 发生变化时才弹通知（APP 一打开有几十个请求，每次都弹会刷屏）。
 *     想每次抓到都弹，把下面 NOTIFY_EVERY_TIME 改成 true；
 *   - 保存的键：115_cookie（核心四件套 UID/CID/SEID/KID，alist、115cli 等工具直接能用）、
 *     115_cookie_full（请求头里的完整 Cookie 原文）。
 */

// ===== 可调开关 =====
const NOTIFY_EVERY_TIME = false; // true = 每次抓到都弹通知；false = 只在 Cookie 变化时弹
const PREF_KEY_CORE = "115_cookie"; // 核心 Cookie（UID/CID/SEID/KID）
const PREF_KEY_FULL = "115_cookie_full"; // 完整 Cookie 原文

const isRequest = typeof $request !== "undefined";

if (isRequest) {
  captureCookie();
} else {
  showCookie();
}

// ===== 抓取模式（rewrite script-request-header 触发） =====
function captureCookie() {
  try {
    const headers = $request.headers || {};
    const rawCookie = getHeader(headers, "Cookie") || getHeader(headers, "cookie") || "";

    // 没带 Cookie、或不是登录态（缺 UID / SEID），直接放行不打扰
    if (!rawCookie || rawCookie.indexOf("UID=") === -1 || rawCookie.indexOf("SEID=") === -1) {
      return $done({});
    }

    const core = pickCoreCookie(rawCookie);
    if (!core) return $done({});

    const oldCore = $prefs.valueForKey(PREF_KEY_CORE);
    const changed = oldCore !== core;

    if (changed) {
      $prefs.setValueForKey(core, PREF_KEY_CORE);
      $prefs.setValueForKey(rawCookie, PREF_KEY_FULL);
    }

    if (changed || NOTIFY_EVERY_TIME) {
      const uidMatch = rawCookie.match(/UID=([^;]+)/);
      const account = uidMatch ? uidMatch[1].split("_")[0] : "";
      const title = changed ? "115 Cookie 获取成功 ✅" : "115 Cookie（未变化）";
      const subtitle = account ? "账号 UID：" + account : "";
      // 通知正文只放 Cookie 本身，长按通知展开后可直接全选复制
      $notify(title, subtitle, core);
      console.log("115 Cookie 已" + (changed ? "更新" : "抓取") + "：\n" + core);
    }
  } catch (e) {
    console.log("115 Cookie 抓取出错：" + e);
  }
  $done({});
}

// ===== 查看模式（task 手动运行触发） =====
function showCookie() {
  const core = $prefs.valueForKey(PREF_KEY_CORE);
  if (core) {
    $notify("已保存的 115 Cookie", "长按通知可复制核心 Cookie", core);
    console.log("已保存的 115 Cookie（核心）：\n" + core);
    const full = $prefs.valueForKey(PREF_KEY_FULL);
    if (full) console.log("已保存的 115 Cookie（完整）：\n" + full);
  } else {
    $notify("还没有 115 Cookie", "", "先确认 QX 的重写和 MitM 已开，再打开 115 生活 APP 逛一下，抓到后会弹通知。");
  }
  $done();
}

// ===== 工具函数 =====
// 从完整 Cookie 里挑出核心四件套，按固定顺序拼好；缺 UID/SEID 视为无效
function pickCoreCookie(raw) {
  const keys = ["UID", "CID", "SEID", "KID"];
  const parts = [];
  for (const k of keys) {
    const m = raw.match(new RegExp("(?:^|;\\s*)" + k + "=([^;]*)"));
    if (m && m[1]) parts.push(k + "=" + m[1]);
  }
  if (parts.length < 2) return null; // 至少要有 UID + SEID
  return parts.join("; ");
}

// 大小写不敏感地取请求头
function getHeader(headers, name) {
  const lower = name.toLowerCase();
  for (const k in headers) {
    if (k.toLowerCase() === lower) return headers[k];
  }
  return undefined;
}
