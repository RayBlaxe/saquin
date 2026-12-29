// bios.md is the single source for bio text: the previews draw it and verify.js measures it.
const fs = require('node:fs')
const path = require('node:path')

const SOURCE = path.join(__dirname, '..', 'bios.md')

/** Every ```text block with its "## platform", "### field" and "(maks N)" limit. */
function blocks(file = SOURCE) {
  const found = []
  let platform = ''
  let field = ''
  let limit = null
  let body = null
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (body !== null) {
      if (line === '```') {
        found.push({ platform, field, limit, text: body.join('\n') })
        body = null
      } else body.push(line)
    } else if (line.startsWith('## ')) platform = line.slice(3).trim()
    else if (line.startsWith('### ')) {
      field = line.slice(4).trim()
      const match = field.match(/\(maks (\d+)\)/)
      limit = match ? Number(match[1]) : null
    } else if (line === '```text') body = []
  }
  return found
}

function block(platform, field) {
  const match = blocks().find((b) => b.platform === platform && b.field.startsWith(field))
  if (!match) throw new Error(`bios.md has no "${field}" block under "${platform}"`)
  return match.text
}

module.exports = { blocks, block }
