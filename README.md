# blog-extractor

**多平台博客文章提取工具 · 一键抓取网页正文转 Markdown**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![JavaScript](https://img.shields.io/badge/Language-JavaScript-F7DF1E.svg)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Vite](https://img.shields.io/badge/Build-Vite-646CFF.svg)](https://vitejs.dev/)
[![Tailwind](https://img.shields.io/badge/Style-Tailwind-06B6D4.svg)](https://tailwindcss.com/)
[![中文](https://img.shields.io/badge/文档-中文-FF6B6B.svg)](README.md)

从 CSDN、博客园（cnblogs）等主流技术博客平台提取文章正文，**自动去除广告、导航、侧栏等噪声**，转换成干净的 Markdown 文本，方便收藏、备份或迁移。

## 功能特性

- **多平台支持**：内置 CSDN、博客园等平台的正文与标题选择器，持续扩展中
- **内容净化**：只保留正文与标题，自动剥离导航、侧栏、推荐位等干扰元素
- **多级代理池**：内置 allorigins、corsproxy、codetabs 等多个 CORS 代理，自动切换，提高抓取成功率
- **本地运行**：纯前端实现，Vite + Tailwind 构建，开箱即用

## 快速开始

```bash
# 安装依赖
npm install

# 本地开发
npm run dev

# 生产构建
npm run build
```

构建后打开页面，粘贴博客文章链接，即可一键提取为 Markdown。

## 技术栈

| 模块 | 技术 |
|---|---|
| 构建 | Vite |
| 样式 | Tailwind CSS |
| 解析 | Turndown（HTML → Markdown） |
| 代理 | allorigins / corsproxy / codetabs |

## 设计说明

提取质量取决于选择器与目标页面结构的匹配度。仓库内置了各平台最常用的正文容器选择器，并预留了扩展入口——遇到新平台或改版页面时，在 `src/extractor.js` 中补充对应选择器即可。

## 许可

MIT © louise-ZQF
