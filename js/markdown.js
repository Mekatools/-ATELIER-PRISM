function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInline(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out;
}

export function renderMarkdown(raw) {
  if (!raw) return '';

  const normalized = String(raw).replace(/\r\n/g, '\n');
  const segments = normalized.split(/(```[\s\S]*?(?:```|$))/g);
  const htmlParts = [];

  for (const segment of segments) {
    if (!segment) continue;

    if (segment.startsWith('```')) {
      const cleaned = segment.replace(/^```[a-zA-Z0-9_-]*\n?/, '').replace(/```$/, '');
      htmlParts.push(`<pre><code>${escapeHtml(cleaned.trimEnd())}</code></pre>`);
      continue;
    }

    const lines = segment.split('\n');
    let listType = null;
    let paragraphBuffer = [];

    const flushParagraph = () => {
      if (paragraphBuffer.length) {
        htmlParts.push(`<p>${paragraphBuffer.map(formatInline).join('<br />')}</p>`);
        paragraphBuffer = [];
      }
    };

    const closeList = () => {
      if (listType) {
        htmlParts.push(listType === 'ol' ? '</ol>' : '</ul>');
        listType = null;
      }
    };

    for (const line of lines) {
      const trimmed = line.trim();

      if (!trimmed) {
        flushParagraph();
        closeList();
        continue;
      }

      const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        flushParagraph();
        closeList();
        const level = headingMatch[1].length + 1;
        htmlParts.push(`<h${level}>${formatInline(headingMatch[2])}</h${level}>`);
        continue;
      }

      const ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
      if (ulMatch) {
        flushParagraph();
        if (listType !== 'ul') {
          closeList();
          listType = 'ul';
          htmlParts.push('<ul>');
        }
        htmlParts.push(`<li>${formatInline(ulMatch[1])}</li>`);
        continue;
      }

      const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        flushParagraph();
        if (listType !== 'ol') {
          closeList();
          listType = 'ol';
          htmlParts.push('<ol>');
        }
        htmlParts.push(`<li>${formatInline(olMatch[1])}</li>`);
        continue;
      }

      closeList();
      paragraphBuffer.push(trimmed);
    }

    flushParagraph();
    closeList();
  }

  return htmlParts.join('');
}

export function extractArtifact(rawText) {
  const text = String(rawText || '');

  // Look for a fenced HTML code block first
  const htmlBlockMatch = text.match(/```html\s*([\s\S]*?)```/i);
  let html = htmlBlockMatch ? htmlBlockMatch[1].trim() : '';

  // Or detect a standalone HTML document even without fences
  if (!html) {
    const docMatch = text.match(/(<!DOCTYPE html[\s\S]*?<\/html>)/i);
    if (docMatch) html = docMatch[1].trim();
  }

  // Or assemble separate html / css / js fenced blocks if returned separately
  if (!html) {
    const genericBlock = text.match(/```\s*(<!DOCTYPE html[\s\S]*?<\/html>)\s*```/i);
    if (genericBlock) html = genericBlock[1].trim();
  }

  if (!html) {
    return {
      hasArtifact: false,
      html: '',
      title: '',
      chatText: text
    };
  }

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : 'Live Interactive Build';

  // Keep the chat explanation clean by collapsing the huge HTML wall out of the chat bubble
  let chatText = text
    .replace(/```html[\s\S]*?```/i, '')
    .replace(/<!DOCTYPE html[\s\S]*?<\/html>/i, '')
    .trim();

  if (!chatText) {
    chatText = `Built **${title}** and mounted it onto your live canvas.`;
  }

  return {
    hasArtifact: true,
    html,
    title,
    chatText
  };
}
