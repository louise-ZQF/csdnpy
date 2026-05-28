import html2pdf from 'html2pdf.js'
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType } from 'docx'

export function exportMarkdown(title, content_md) {
  const blob = new Blob([content_md], { type: 'text/markdown;charset=utf-8' })
  downloadBlob(blob, `${sanitize(title)}.md`)
}

export async function exportPDFFromElement(title, element) {
  const clone = element.cloneNode(true)
  const wrapper = document.createElement('div')
  wrapper.appendChild(clone)
  wrapper.style.cssText = `
    padding: 40px;
    max-width: 800px;
    margin: 0 auto;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif;
    font-size: 15px;
    line-height: 1.8;
    color: #1d1d1f;
    background: #ffffff;
  `
  // Style adjustments for PDF
  wrapper.querySelectorAll('pre').forEach(el => {
    el.style.cssText = 'background:#f5f5f7;padding:16px;border-radius:12px;overflow-x:auto;font-size:13px;line-height:1.6;margin:16px 0;'
  })
  wrapper.querySelectorAll('code').forEach(el => {
    if (!el.closest('pre')) {
      el.style.cssText = 'background:#f5f5f7;padding:2px 6px;border-radius:4px;font-size:13px;color:#d63384;'
    }
  })
  wrapper.querySelectorAll('img').forEach(el => {
    el.style.cssText = 'max-width:100%;border-radius:8px;margin:16px 0;'
  })
  wrapper.querySelectorAll('h1,h2,h3').forEach(el => {
    el.style.color = '#1d1d1f'
  })
  wrapper.querySelectorAll('blockquote').forEach(el => {
    el.style.cssText = 'border-left:3px solid #0071e3;padding-left:16px;margin:16px 0;color:#86868b;font-style:italic;'
  })

  const opt = {
    margin: [15, 20, 15, 20],
    filename: `${sanitize(title)}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, letterRendering: true },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
  }

  await html2pdf().set(opt).from(wrapper).save()
}

export async function exportWord(title, content_md) {
  const lines = content_md.split('\n')
  const children = [new Paragraph({ text: title, heading: HeadingLevel.TITLE, spacing: { after: 400 }, alignment: 'center' })]

  let inCodeBlock = false
  let codeLines = []
  let inList = false
  let listItems = []

  function flushList() {
    if (listItems.length > 0) {
      for (const item of listItems) {
        children.push(new Paragraph({ text: item, bullet: { level: 0 }, spacing: { after: 60 } }))
      }
      listItems = []
    }
    inList = false
  }

  for (const line of lines) {
    // Code blocks
    if (line.startsWith('```')) {
      flushList()
      if (inCodeBlock) {
        children.push(new Paragraph({
          children: [new TextRun({ text: codeLines.join('\n'), font: 'Courier New', size: 18 })],
          spacing: { after: 120 },
          shading: { type: 'solid', color: 'F5F5F7' },
        }))
        codeLines = []
      }
      inCodeBlock = !inCodeBlock
      continue
    }
    if (inCodeBlock) {
      codeLines.push(line)
      continue
    }

    // Headings
    if (line.startsWith('### ')) {
      flushList()
      children.push(new Paragraph({ text: line.slice(4), heading: HeadingLevel.HEADING_3, spacing: { before: 200, after: 80 } }))
      continue
    }
    if (line.startsWith('## ')) {
      flushList()
      children.push(new Paragraph({ text: line.slice(3), heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 120 } }))
      continue
    }
    if (line.startsWith('# ')) {
      flushList()
      children.push(new Paragraph({ text: line.slice(2), heading: HeadingLevel.HEADING_1, spacing: { before: 200, after: 160 } }))
      continue
    }

    // Horizontal rule
    if (line.match(/^[-*_]{3,}$/)) {
      flushList()
      children.push(new Paragraph({ text: '', spacing: { before: 120, after: 120 }, border: { bottom: { style: 'single', size: 1, color: 'D2D2D7' } } }))
      continue
    }

    // Blockquote
    if (line.startsWith('> ')) {
      flushList()
      children.push(new Paragraph({
        children: [new TextRun({ text: line.slice(2), italics: true, color: '86868B' })],
        spacing: { after: 80 },
        indent: { left: 360 },
        border: { left: { style: 'single', size: 12, color: '0071E3' } },
      }))
      continue
    }

    // Unordered list
    if (line.match(/^[-*+]\s/)) {
      inList = true
      listItems.push(line.replace(/^[-*+]\s+/, ''))
      continue
    }
    // Ordered list
    if (line.match(/^\d+\.\s/)) {
      inList = true
      listItems.push(line.replace(/^\d+\.\s+/, ''))
      continue
    }

    flushList()

    // Empty line
    if (!line.trim()) {
      children.push(new Paragraph({ text: '', spacing: { after: 80 } }))
      continue
    }

    // Regular paragraph with bold and italic support
    const runs = parseInlineFormatting(line)
    children.push(new Paragraph({ children: runs, spacing: { after: 80 } }))
  }

  flushList()

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: { top: 720, right: 720, bottom: 720, left: 720 },
        },
      },
      children,
    }],
  })

  const blob = await Packer.toBlob(doc)
  downloadBlob(blob, `${sanitize(title)}.docx`)
}

function parseInlineFormatting(text) {
  const runs = []
  const boldItalicRe = /\*\*\*(.+?)\*\*\*/g
  const boldRe = /\*\*(.+?)\*\*/g
  const italicRe = /\*(.+?)\*/g
  const codeRe = /`([^`]+)`/g
  const linkRe = /\[([^\]]+)\]\(([^)]+)\)/g
  const imageRe = /!\[([^\]]*)\]\(([^)]+)\)/g
  const htmlImgRe = /<img[^>]*src="([^"]*)"[^>]*\/?>/gi

  // Clean up markdown formatting for plain text
  let cleaned = text
  cleaned = cleaned.replace(boldItalicRe, '$1')
  cleaned = cleaned.replace(boldRe, '$1')
  cleaned = cleaned.replace(italicRe, '$1')
  cleaned = cleaned.replace(codeRe, '$1')
  cleaned = cleaned.replace(linkRe, '$1')
  cleaned = cleaned.replace(imageRe, '[图片]')
  cleaned = cleaned.replace(htmlImgRe, '[图片]')

  if (cleaned.trim()) {
    runs.push(new TextRun({ text: cleaned, size: 22 }))
  }
  return runs
}

function sanitize(filename) {
  return filename.replace(/[/\\?%*:|"<>]/g, '-').slice(0, 100)
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
