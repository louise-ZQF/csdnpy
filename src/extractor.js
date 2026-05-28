import TurndownService from 'turndown'
import { Readability } from '@mozilla/readability'

const PROXIES = [
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
]

// CSS selectors per blog type - targets exact article content area
const BLOG_SELECTORS = {
  csdn: {
    domains: ['csdn.net', 'csdn.com'],
    content: ['#content_views', 'article.baidu_pl', '#article_content', 'div.article_content'],
    title: ['h1.title-article', 'h1.article-title', '#articleContentId + h1', 'h1'],
  },
  cnblogs: {
    domains: ['cnblogs.com'],
    content: ['#cnblogs_post_body', 'div.cnblogs_post_body', 'div.postBody', '#post_detail'],
    title: ['#cb_post_title_url', 'h1.postTitle', 'h2.postTitle', 'h1'],
  },
  jianshu: {
    domains: ['jianshu.com'],
    content: ['article._2rhmJa', 'section.article-content', 'div.show-content-free', 'div.article'],
    title: ['h1._1RuRku', 'h1.article-title', 'h1'],
  },
  zhihu: {
    domains: ['zhihu.com'],
    content: ['.Post-RichTextContainer', '.RichContent-inner', '.RichText'],
    title: ['h1.Post-Title', 'h1.QuestionHeader-title', '.QuestionHeader-title'],
  },
  juejin: {
    domains: ['juejin.cn'],
    content: ['article.article', '.markdown-body', '.article-content'],
    title: ['h1.article-title', '.article-title', 'h1'],
  },
  segmentfault: {
    domains: ['segmentfault.com'],
    content: ['article.article-content', '.article-content', '.article'],
    title: ['h1.h2', 'h1'],
  },
  weixin: {
    domains: ['mp.weixin.qq.com'],
    content: ['#js_content', '.rich_media_content'],
    title: ['#activity-name', '.rich_media_title'],
  },
}

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  emDelimiter: '*',
  bulletListMarker: '-',
  strongDelimiter: '**',
})

// Improve turndown to preserve more formatting
turndown.addRule('strikethrough', {
  filter: (node) => node.nodeName === 'DEL' || node.nodeName === 'S' || node.style?.textDecoration?.includes('line-through'),
  replacement: (content) => `~~${content}~~`,
})

turndown.addRule('highlight', {
  filter: (node) => node.nodeName === 'MARK',
  replacement: (content) => `==${content}==`,
})

// Keep table formatting
turndown.keep(['table', 'thead', 'tbody', 'tr', 'th', 'td'])

async function fetchViaProxy(url) {
  for (const proxyFn of PROXIES) {
    try {
      const proxyUrl = proxyFn(url)
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(15000) })
      if (res.ok) return await res.text()
    } catch (e) { continue }
  }

  // Direct fetch as last resort
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) })
    if (res.ok) return await res.text()
  } catch (e) {}

  throw new Error('所有代理和直连均失败，请检查网址是否正确')
}

async function fetchImageAsBase64(imgUrl) {
  for (const proxyFn of PROXIES) {
    try {
      const proxyUrl = proxyFn(imgUrl)
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(10000) })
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
  if (src.startsWith('data:')) return src
  if (src.startsWith('//')) return 'https:' + src
  if (src.startsWith('/') || !src.startsWith('http')) {
    try {
      return new URL(src, baseUrl).href
    } catch { return src }
  }
  return src
}

async function processImages(container, baseUrl) {
  const imgs = container.querySelectorAll('img')
  let downloaded = 0
  for (const img of imgs) {
    const src = img.getAttribute('src') || img.getAttribute('data-src') || img.getAttribute('data-original-src') || ''
    const resolved = resolveUrl(src, baseUrl)
    if (!resolved || resolved.startsWith('data:')) continue
    const b64 = await fetchImageAsBase64(resolved)
    if (b64) {
      img.setAttribute('src', b64)
      img.removeAttribute('srcset')
      img.removeAttribute('data-src')
      img.removeAttribute('data-original-src')
      downloaded++
    }
  }
  return downloaded
}

function detectBlogType(url) {
  const host = new URL(url).hostname.toLowerCase()
  for (const [name, cfg] of Object.entries(BLOG_SELECTORS)) {
    for (const domain of cfg.domains) {
      if (host.includes(domain)) return name
    }
  }
  return 'generic'
}

function extractBySelector(doc, selectors) {
  // Try content selectors
  for (const sel of selectors.content) {
    const el = doc.querySelector(sel)
    if (el && el.textContent.trim().length > 200) {
      // Try title selectors
      let title = ''
      for (const tSel of selectors.title) {
        const tEl = doc.querySelector(tSel)
        if (tEl) {
          title = tEl.textContent.trim()
          if (title.length > 2) break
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
    if (article && article.content && article.textContent.trim().length > 200) {
      const div = doc.createElement('div')
      div.innerHTML = article.content
      return { content: div, title: article.title }
    }
  } catch (e) {}
  return null
}

function extractGeneric(doc) {
  // Find the largest content container
  const candidates = [
    'article',
    'main',
    '[role="main"]',
    '.post-content', '.article-content', '.entry-content',
    '.markdown-body', '.content',
    '.post', '.article', '.blog-content',
  ]
  let best = null
  let bestLen = 0
  for (const sel of candidates) {
    const els = doc.querySelectorAll(sel)
    for (const el of els) {
      const len = el.textContent.trim().length
      if (len > bestLen && len > 300) {
        best = el
        bestLen = len
      }
    }
  }
  return best
}

function findTitle(doc) {
  const h1s = doc.querySelectorAll('h1')
  for (const h1 of h1s) {
    const t = h1.textContent.trim()
    if (t.length > 3 && t.length < 200) return t
  }
  return doc.title?.replace(/\s*[-|–—]\s*.+$/, '').trim() || '未命名文章'
}

function cleanElement(el) {
  const clone = el.cloneNode(true)
  // Remove scripts, styles, nav, etc.
  clone.querySelectorAll('script, style, iframe, noscript, svg, nav, .copyright, .recommend, .ad, .hide-article-box, .article-info-box, .related, .comment, .sidebar').forEach(n => n.remove())
  // Remove hidden elements
  clone.querySelectorAll('[style*="display:none"], [style*="display: none"]').forEach(n => n.remove())
  return clone
}

export async function extractBlog(url, options = {}) {
  const html = await fetchViaProxy(url)
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const blogType = options.blogType || detectBlogType(url)
  const selectors = BLOG_SELECTORS[blogType] || null

  let content, title

  // Method 1: Specific blog type selectors
  if (selectors) {
    const result = extractBySelector(doc, selectors)
    if (result) {
      content = result.content
      title = result.title
    }
  }

  // Method 2: Readability
  if (!content) {
    const result = extractByReadability(doc)
    if (result) {
      content = result.content
      title = result.title
    }
  }

  // Method 3: Generic
  if (!content) {
    content = extractGeneric(doc)
  }

  if (!content) {
    throw new Error('无法提取文章正文，该页面可能不是博客文章或需要JavaScript渲染')
  }

  if (!title) {
    title = findTitle(doc)
  }

  // Clean up
  content = cleanElement(content)

  // Download images (optional, can be slow)
  let imgCount = 0
  if (options.downloadImages !== false) {
    imgCount = await processImages(content, url)
  }

  // Convert to Markdown
  const markdown = turndown.turndown(content.innerHTML)
  const text = content.textContent

  return {
    title: title || '未命名文章',
    content_md: markdown,
    summary: text.replace(/\s+/g, ' ').trim().slice(0, 300),
    blogType,
    imagesDownloaded: imgCount,
  }
}
