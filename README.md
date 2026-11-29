# qx-scripts

自用的 Quantumult X 脚本仓库。

## 115 网盘 Cookie 获取

打开 115 生活 APP 时自动抓取登录 Cookie，弹通知显示（长按通知可复制），同时存入 QX 本地存储。

**在 QX 里使用**：「重写 → 引用」添加下面这个链接即可，规则和 MitM 主机名都包含在内，不用再单独改配置：

```
https://raw.githubusercontent.com/DoubleDeerBicycle/qx-scripts/main/115_cookie.conf
```

**随时查看已保存的 Cookie**（可选）：在 `[task_local]` 加一行，之后在 QX「构造 HTTP 请求」里手动运行即可调出：

```
1 0 * * * https://raw.githubusercontent.com/DoubleDeerBicycle/qx-scripts/main/115_cookie.js, tag=查看115Cookie, enabled=true
```

说明：

- 只抓带 UID + SEID 的完整登录 Cookie，匿名 Cookie 不抓；
- 默认只在 Cookie 变化时弹通知，想每次都弹，把 `115_cookie.js` 开头的 `NOTIFY_EVERY_TIME` 改为 `true`；
- 保存的键：`115_cookie`（核心四件套 UID/CID/SEID/KID，alist、115cli 等工具可直接用）、`115_cookie_full`（完整原文）。
