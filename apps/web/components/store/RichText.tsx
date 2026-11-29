/**
 * Renders the owner-editable page text. Supports "## Heading", "- list item" and paragraphs.
 * Everything is rendered as React text nodes — no HTML is ever injected.
 */
export function RichText({ body }: { body: string }) {
  const blocks: React.ReactNode[] = []
  const lines = body.replace(/\r\n/g, '\n').split('\n')
  let para: string[] = []
  let list: string[] = []
  const flushPara = () => {
    if (para.length) blocks.push(<p key={blocks.length}>{para.join(' ')}</p>)
    para = []
  }
  const flushList = () => {
    if (list.length)
      blocks.push(
        <ul key={blocks.length}>
          {list.map((li, i) => (
            <li key={i}>{li}</li>
          ))}
        </ul>,
      )
    list = []
  }
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      flushPara()
      flushList()
    } else if (line.startsWith('## ')) {
      flushPara()
      flushList()
      blocks.push(<h2 key={blocks.length}>{line.slice(3)}</h2>)
    } else if (line.startsWith('- ')) {
      flushPara()
      list.push(line.slice(2))
    } else {
      flushList()
      para.push(line)
    }
  }
  flushPara()
  flushList()
  return <div className="prose-gh">{blocks}</div>
}
