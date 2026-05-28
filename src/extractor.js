import TurndownService from 'turndown'

const PROXIES = [
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
]

const BLOG_SELECTORS = {
  csdn: {
    domains: ['csdn.net', 'csdn.com'],
    content: [
      '#content_views',
      'article.baidu_pl',
      'div.article_content',
      '#article_content',
    ],
    title: [
      'h1.title-article',
      'h1.article-title',
      '#articleContentId',
      'h1',
    ],
  },
  cnblogs: {
    domains: ['cnblogs.com'],
    content: [
      '#cnblogs_post_body',
      'div#cnblogs_post_body',
      'div.postBody',
    ],
    title: [
      '#cb_post_title_url',
      'a.postTitle2',
      'h1.postTitle',
      'h1',
    ],
  },
  jianshu: {
    domains: ['jianshu.com'],
    content: [
      'article._2rhmJa',
      'article',
      'section.article',
      'div.show-content-free',
    ],
    title: ['h1._1RuRku', 'h1.title', 'h1'],
  },
  zhihu: {
    domains: ['zhihu.com', 'zhuanlan.zhihu.com'],
    content: [
      '.Post-RichTextContainer',
      '.RichContent-inner',
      '.RichText',
    ],
    title: [
      'h1.Post-Title',
      'h1.QuestionHeader-title',
      '.QuestionHeader-title',
      'h1',
    ],
  },
  juejin: {
    domains: ['juejin.cn'],
    content: [
      'article.article',
      '.markdown-body',
      '.article-content',
      'div.markdown-body',
    ],
    title: [
      'h1.article-title',
      '.article-title',
      'h1',
    ],
  },
  segmentfault: {
    domains: ['segmentfault.com'],
    content: [
      '.article-content',
      'article.article',
      '.article.fmt',
    ],
    title: ['h1.h2', 'h1'],
  },
  weixin: {
    domains: ['mp.weixin.qq.com'],
    content: [
      '#js_content',
      '.rich_media_content',
    ],
    title: [
      '#activity-name',
      '.rich_media_title',
      'h2.rich_media_title',
    ],
  },
}

function buildTurndown() {
  const td = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    emDelimiter: '*',
    bulletListMarker: '-',
    strongDelimiter: '**',
    hr: '---',
  })

  // Preserve code blocks properly
  td.addRule('codeBlock', {
    filter: (node) => node.nodeName === 'PRE' || (node.nodeName === 'DIV' && node.querySelector('pre')),
    replacement: (content, node) => {
      const pre = node.nodeName === 'PRE' ? node : node.querySelector('pre')
      const code = pre?.querySelector('code')
      const text = code?.textContent || pre?.textContent || content
      const lang = code?.className?.match(/language-(\w+)/)?.[1] || ''
      return `\n\n\`\`\`${lang}\n${text.trim()}\n\`\`\`\n\n`
    },
  })

  // Inline code
  td.addRule('inlineCode', {
    filter: (node) => node.nodeName === 'CODE' && !node.closest('pre'),
    replacement: (content) => `\`${content}\``,
  })

  // Images - preserve as HTML with both base64 and original URL
  td.addRule('image', {
    filter: 'img',
    replacement: (content, node) => {
      const src = node.getAttribute('src') || ''
      const alt = node.getAttribute('alt') || ''
      // Use HTML img tag so base64 images survive markdown conversion
      return `\n\n<img src="${src}" alt="${alt}" />\n\n`
    },
  })

  // Tables - preserve HTML tables
  td.keep(['table', 'thead', 'tbody', 'tr', 'th', 'td'])

  td.addRule('table', {
    filter: 'table',
    replacement: (content, node) => `\n\n${node.outerHTML}\n\n`,
  })

  // Links - preserve
  td.addRule('link', {
    filter: (node) => node.nodeName === 'A' && node.getAttribute('href'),
    replacement: (content, node) => {
      const href = node.getAttribute('href')
      return `[${content}](${href})`
    },
  })

  // Blockquotes
  td.addRule('blockquote', {
    filter: 'blockquote',
    replacement: (content) => {
      return '\n\n' + content.trim().split('\n').map(l => `> ${l}`).join('\n') + '\n\n'
    },
  })

  // Horizontal rules
  td.addRule('hr', {
    filter: 'hr',
    replacement: () => '\n\n---\n\n',
  })

  return td
}

const turndown = buildTurndown()

async function fetchViaProxy(url) {
  for (const proxyFn of PROXIES) {
    try {
      const res = await fetch(proxyFn(url), { signal: AbortSignal.timeout(15000) })
      if (res.ok) return await res.text()
    } catch (e) { continue }
  }
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) })
    if (res.ok) return await res.text()
  } catch (e) {}
  throw new Error('无法连接到目标网站，请检查网址或尝试其他代理')
}

async function fetchImageAsBase64(imgUrl) {
  for (const proxyFn of PROXIES) {
    try {
      const res = await fetch(proxyFn(imgUrl), { signal: AbortSignal.timeout(8000) })
      if (res.ok) {
        const blob = await res.blob()
        if (blob.size > 100) {
          return new Promise((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.onerror = () => resolve(null)
            reader.readAsDataURL(blob)
          })
        }
      }
    } catch (e) { continue }
  }
  return null
}

function resolveUrl(src, baseUrl) {
  if (!src) return ''
  if (src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://')) return src
  if (src.startsWith('//')) return 'https:' + src
  try { return new URL(src, baseUrl).href }
  catch { return src }
}

async function processImages(container, baseUrl) {
  const imgs = container.querySelectorAll('img')
  let downloaded = 0
  for (const img of imgs) {
    const src = img.getAttribute('src') || img.getAttribute('data-src') || img.getAttribute('data-original-src') || img.getAttribute('data-original') || ''
    const resolved = resolveUrl(src, baseUrl)
    if (!resolved || resolved.startsWith('data:')) continue

    const b64 = await fetchImageAsBase64(resolved)
    if (b64) {
      img.setAttribute('src', b64)
      downloaded++
    } else {
      // Keep original URL - image will still display if user has network access
      img.setAttribute('src', resolved)
    }
    // Clean attributes that interfere
    img.removeAttribute('srcset')
    img.removeAttribute('data-src')
    img.removeAttribute('data-original-src')
    img.removeAttribute('data-original')
  }
  return downloaded
}

function detectBlogType(url) {
  try {
    const host = new URL(url).hostname.toLowerCase()
    for (const [name, cfg] of Object.entries(BLOG_SELECTORS)) {
      for (const domain of cfg.domains) {
        if (host.includes(domain)) return name
      }
    }
  } catch {}
  return 'generic'
}

function extractBySelector(doc, selectors) {
  for (const sel of selectors.content) {
    const el = doc.querySelector(sel)
    if (el && el.textContent.trim().length > 150) {
      let title = ''
      for (const tSel of selectors.title) {
        const tEl = doc.querySelector(tSel)
        if (tEl) {
          const t = (tEl.textContent || tEl.innerText || '').trim()
          if (t.length > 2 && t.length < 300) { title = t; break }
        }
      }
      return { content: el, title }
    }
  }
  return null
}

function extractByReadability(doc) {
  try {
    const reader = new Readability(doc.cloneNode(true))
    const article = reader.parse()
    if (article?.content && article.textContent.trim().length > 150) {
      const div = doc.createElement('div')
      div.innerHTML = article.content
      return { content: div, title: article.title }
    }
  } catch {}
  return null
}

function extractGeneric(doc) {
  const selectors = [
    'article', 'main', '[role="main"]',
    '.post-content', '.article-content', '.entry-content',
    '.markdown-body', '.content', '.post', '.article', '.blog-content',
  ]
  let best = null, bestLen = 0
  for (const sel of selectors) {
    for (const el of doc.querySelectorAll(sel)) {
      const len = (el.textContent || '').trim().length
      if (len > bestLen && len > 200) { best = el; bestLen = len }
    }
  }
  return best
}

function findTitle(doc) {
  for (const h1 of doc.querySelectorAll('h1')) {
    const t = (h1.textContent || '').trim()
    if (t.length > 3 && t.length < 200) return t
  }
  const t = (doc.title || '').replace(/\s*[-|–—]\s*.+$/, '').trim()
  return t || '未命名文章'
}

function cleanElement(el) {
  const clone = el.cloneNode(true)
  const removals = 'script, style, iframe, noscript, svg, nav, .copyright, .recommend, .ad, .hide-article-box, .article-info-box, .related, .comment, .sidebar, .reward, .toolbar, .hide, [style*="display:none"], [style*="display: none"], .article-bar-bottom, .more-toolbox, .blog-tags, .praise, .readall_box'
  clone.querySelectorAll(removals).forEach(n => n.remove())
  return clone
}

export async function extractBlog(url, options = {}) {
  const html = await fetchViaProxy(url)
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const blogType = options.blogType || detectBlogType(url)
  const selectors = BLOG_SELECTORS[blogType] || null

  let content, title

  // Method 1: blog-specific CSS selectors
  if (selectors) {
    const result = extractBySelector(doc, selectors)
    if (result) { content = result.content; title = result.title }
  }

  // Method 2: readability-lxml style extraction
  if (!content) {
    const result = extractByReadability(doc)
    if (result) { content = result.content; title = result.title }
  }

  // Method 3: find largest content block
  if (!content) {
    content = extractGeneric(doc)
  }

  if (!content) {
    throw new Error('无法提取文章内容。该页面可能不是博客文章，或需要 JavaScript 渲染')
  }

  if (!title) title = findTitle(doc)

  content = cleanElement(content)

  // Download images
  let imgCount = 0
  if (options.downloadImages !== false) {
    imgCount = await processImages(content, url)
  }

  // Convert
  const markdown = turndown.turndown(content.innerHTML)
  const text = content.textContent || ''

  return {
    title,
    content_md: markdown,
    summary: text.replace(/\s+/g, ' ').trim().slice(0, 300),
    blogType,
    imagesDownloaded: imgCount,
  }
}
