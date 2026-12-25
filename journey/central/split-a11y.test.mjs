// Keyboard and ARIA contract for the Central Square split divider.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

const dir = dirname(fileURLToPath(import.meta.url))
const html = readFileSync(join(dir, 'index.html'), 'utf8')
const view = readFileSync(join(dir, 'view.mjs'), 'utf8')

test('split slider is a labelled range with matching min, max and value text', () => {
  assert.match(html, /<input id=slide type=range min=18 max=82 value=50 /)
  assert.match(html, /aria-label="Portion showing 1916"/)
  assert.match(html, /aria-valuemin=18/)
  assert.match(html, /aria-valuemax=82/)
  assert.match(html, /aria-valuenow=50/)
  assert.match(html, /aria-valuetext="50% 1916, 50% now"/)
  assert.match(html, /<label for=slide>1916 ↔ Now<\/label>/)
  assert.match(html, /#divide:focus-within label\{outline:3px solid gold\}/)
})

test('moving the slider updates the cut, aria-valuenow and aria-valuetext', () => {
  assert.match(view, /el\('slide'\)\.setAttribute\('aria-valuenow',v\)/)
  assert.match(view, /el\('slide'\)\.setAttribute\('aria-valuetext',splitValueText\(v\)\)/)
  assert.match(view, /el\('slide'\)\.onkeydown=e=>e\.stopPropagation\(\)/)
})
