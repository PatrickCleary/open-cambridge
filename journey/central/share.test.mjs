// OC216 tests for share.mjs and its use with the real view controller. Node only, no DOM.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shareLink, withoutPose, deliverLink, announce, MESSAGES} from './share.mjs'
import {createViewController, parseShareURL} from './controller.mjs'

const options = {segment: {a: {east: -4, north: -16.5}, b: {east: 6, north: -16.5}}, startT: .4, era: 'then'}
const base = 'https://example.org/journey/central/'

test('share link carries the split only while comparing, and round-trips the pose', () => {
  const c = createViewController(options)
  c.setPose({east: 4, north: -16.5, heading: 235, pitch: 10})
  const on = new URL(shareLink(base + '?split=30', {comparing: true, split: '64', toShareURL: c.toShareURL}))
  assert.equal(on.searchParams.get('split'), '64')
  const off = new URL(shareLink(base + '?split=30', {comparing: false, split: '64', toShareURL: c.toShareURL}))
  assert.equal(off.searchParams.has('split'), false)
  const d = createViewController(options)
  assert.ok(d.applyShareURL(off.href))
  assert.deepEqual(d.getPose(), c.getPose())
})

test('split bounds 18 and 82 pass through unchanged in the link', () => {
  const c = createViewController(options)
  for (const v of ['18', '82']) {
    const u = new URL(shareLink(base, {comparing: true, split: v, toShareURL: c.toShareURL}))
    assert.equal(u.searchParams.get('split'), v)
  }
})

test('after reset the address no longer restores the shared pose on reload', () => {
  const c = createViewController(options)
  c.setPose({east: 5, heading: 120, pitch: -20})
  const shared = c.toShareURL(base + '?split=50#other=1')
  c.reset()
  const after = withoutPose(shared)
  assert.equal(parseShareURL(after), null)
  const u = new URL(after)
  assert.equal(u.searchParams.get('split'), '50')     // split stays
  assert.equal(u.hash, '#other=1')                   // unrelated hash params stay
  const reloaded = createViewController(options)
  assert.equal(reloaded.applyShareURL(after), false)
  assert.deepEqual(reloaded.getPose(), c.getPose())  // a reload lands on the reset pose
})

test('withoutPose leaves no dangling # and is a no-op without a pose', () => {
  assert.equal(withoutPose(base + '#oc=1.00,-16.50,0.0,0.0,now'), base)
  assert.equal(withoutPose(base + '?split=40'), base + '?split=40')
})

test('touch devices use the share sheet; closing it is not an error and copies nothing', async () => {
  const calls = []
  const nav = {share: async (d) => calls.push(['share', d.url]), clipboard: {writeText: async (u) => calls.push(['copy', u])}}
  assert.equal(await deliverLink('u1', {nav, coarse: true, title: 't'}), 'shared')
  const abort = Object.assign(new Error('closed'), {name: 'AbortError'})
  nav.share = async () => { throw abort }
  assert.equal(await deliverLink('u2', {nav, coarse: true, title: 't'}), 'cancelled')
  assert.deepEqual(calls, [['share', 'u1']])
})

test('share failures fall back to the clipboard, then to manual copy', async () => {
  const copied = []
  const denied = Object.assign(new Error('no'), {name: 'NotAllowedError'})
  const nav = {share: async () => { throw denied }, clipboard: {writeText: async (u) => copied.push(u)}}
  assert.equal(await deliverLink('u3', {nav, coarse: true, title: 't'}), 'copied')
  assert.deepEqual(copied, ['u3'])
  nav.clipboard.writeText = async () => { throw denied }
  assert.equal(await deliverLink('u4', {nav, coarse: true, title: 't'}), 'manual')
  assert.equal(await deliverLink('u5', {nav: {}, coarse: false, title: 't'}), 'manual')
  assert.equal(await deliverLink('u6', {nav: undefined, title: 't'}), 'manual')
})

test('fine pointers skip the share sheet and copy directly', async () => {
  let shared = false
  const nav = {share: async () => { shared = true }, clipboard: {writeText: async () => {}}}
  assert.equal(await deliverLink('u7', {nav, coarse: false, title: 't'}), 'copied')
  assert.equal(shared, false)
})

test('announce clears then writes, so a repeated message is spoken again; empty text stays silent', () => {
  const region = {textContent: 'Link copied'}
  const queue = []
  announce(region, MESSAGES.copied, (f) => queue.push(f))
  assert.equal(region.textContent, '')
  queue.shift()()
  assert.equal(region.textContent, 'Link copied')
  announce(region, MESSAGES.cancelled, (f) => queue.push(f))
  assert.equal(region.textContent, '')
  assert.equal(queue.length, 0)
  announce(null, 'x')                                 // missing region is ignored
})

test('every outcome has a message', () => {
  for (const k of ['shared', 'cancelled', 'copied', 'manual', 'reset']) assert.equal(typeof MESSAGES[k], 'string')
})

test('the page keeps a Share button wired to the link helpers', () => {
  const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')
  assert.match(read('./index.html'), /<button id=share>Share<\/button>/)
  assert.match(read('./view.mjs'), /el\('share'\)\.onclick/)
})
