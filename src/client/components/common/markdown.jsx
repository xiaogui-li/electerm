/**
 * Render untrusted markdown text (e.g. a release changelog) as real markdown.
 *
 * react-markdown + remark-gfm turn headings, lists, links, code and GFM tables
 * into elements instead of showing the raw `#` / `-` / `[]()` source. Links go
 * through MarkdownLink so a click opens the system browser rather than
 * navigating this window (which still owns the preload bridge).
 *
 * @author xiaogui
 * @since 2026-12-07 15:37:26
 */

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import MarkdownLink from './markdown-link'

export default ({ text = '' }) => (
  <div className='markdown-wrap'>
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{ a: MarkdownLink }}
    >{text}
    </ReactMarkdown>
  </div>
)
