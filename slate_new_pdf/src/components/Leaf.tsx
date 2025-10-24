import type { RenderLeafProps } from 'slate-react'

const Leaf = ({ attributes, children, leaf }: RenderLeafProps) => {
  let styledChildren = children

  if (leaf.bold) {
    styledChildren = <strong>{styledChildren}</strong>
  }

  if (leaf.italic) {
    styledChildren = <em>{styledChildren}</em>
  }

  if (leaf.underline) {
    styledChildren = <u>{styledChildren}</u>
  }

  if (leaf.strikethrough) {
    styledChildren = <s>{styledChildren}</s>
  }

  if (leaf.code) {
    styledChildren = <code>{styledChildren}</code>
  }

  const style: React.CSSProperties = {}
  
  if (leaf.color) {
    style.color = leaf.color
  }

  if (leaf.backgroundColor) {
    style.backgroundColor = leaf.backgroundColor
  }

  if (leaf.fontSize) {
    style.fontSize = leaf.fontSize
  }

  if (leaf.fontFamily) {
    style.fontFamily = leaf.fontFamily
  }

  return (
    <span {...attributes} style={style}>
      {styledChildren}
    </span>
  )
}

export default Leaf
