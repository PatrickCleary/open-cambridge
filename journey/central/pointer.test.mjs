// OC202 pointer and split-gesture tests for controller.mjs and split.mjs. Node only, no DOM.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createViewController} from './controller.mjs'
import {drawSplit, splitPixelRatio, splitValueText} from './split.mjs'

const options = {segment: {a: {east: -4, north: -16.5}, b: {east: 6, north: -16.5}}, startT: .4, era: 'then', dragDegPerPx: .1}

// A canvas stand-in: an EventTarget with pointer capture bookkeeping and an owner document.
function fakeCanvas() {
  const doc = new EventTarget()
  doc.visibilityState = 'visible'
  const c = new EventTarget()
  c.style = {}
  c.ownerDocument = doc
  c.captured = new Set()
  c.setPointerCapture = (id) => c.captured.add(id)
  c.hasPointerCapture = (id) => c.captured.has(id)
  c.releasePointerCapture = (id) => c.captured.delete(id)
  c.getBoundingClientRect = () => ({height: 600})
  return c
}
function fire(target, type, props = {}) {
  const e = new Event(type)
  Object.assign(e, {pointerType: 'touch', button: 0, ...props})
  target.dispatchEvent(e)
}
const down = (c, id, x, y, extra) => fire(c, 'pointerdown', {pointerId: id, clientX: x, clientY: y, ...extra})
const move = (c, id, x, y) => fire(c, 'pointermove', {pointerId: id, clientX: x, clientY: y})
const up = (c, id, type = 'pointerup') => fire(c, type, {pointerId: id})
const setup = () => {
  const c = fakeCanvas(), keys = new EventTarget()
  const ctrl = createViewController(options)
  ctrl.attach(c, keys)
  return {c, keys, ctrl}
}

test('one-finger drag turns the view by the full finger travel', () => {
  const {c, ctrl} = setup()
  down(c, 1, 100, 300); move(c, 1, 150, 300)
  assert.ok(Math.abs(ctrl.getPose().heading - 355) < 1e-9) // 50 px * 0.1 deg/px, dragging right turns left
})

test('two-finger vertical drag walks along the segment, then clamps at its ends', () => {
  const {c, ctrl} = setup()
  down(c, 1, 100, 300); down(c, 2, 200, 300)
  const t0 = ctrl.getPose().t
  move(c, 1, 100, 200); move(c, 2, 200, 200)   // midpoint up 100 px: forward 1 m at heading 0
  assert.equal(ctrl.getPose().t, t0)            // segment runs east-west, so north motion is dropped
  ctrl.setPose({heading: 90})
  move(c, 1, 100, -9800); move(c, 2, 200, -9800) // far beyond the 10 m segment
  assert.equal(ctrl.getPose().t, 1)
  assert.equal(ctrl.getPose().east, 6)
  move(c, 1, 100, 99800); move(c, 2, 200, 99800)
  assert.equal(ctrl.getPose().t, 0)
  assert.equal(ctrl.getPose().east, -4)
})

test('pitch from dragging stays within the pitch limit', () => {
  const {c, ctrl} = setup()
  down(c, 1, 100, 0); move(c, 1, 100, 5000)
  assert.equal(ctrl.getPose().pitch, 85)
  move(c, 1, 100, -10000)
  assert.equal(ctrl.getPose().pitch, -85)
})

test('lost pointer capture ends the pointer, so the next one-finger drag looks instead of walking', () => {
  const {c, ctrl} = setup()
  down(c, 1, 100, 300); down(c, 2, 200, 300)
  up(c, 1, 'lostpointercapture')                // no pointerup ever arrives for finger 1
  up(c, 2)
  down(c, 3, 100, 300); move(c, 3, 150, 300)
  assert.ok(Math.abs(ctrl.getPose().heading - 355) < 1e-9)
})

test('cancelling one of two fingers does not jump the view', () => {
  const {c, ctrl} = setup()
  down(c, 1, 100, 300); down(c, 2, 300, 300)
  up(c, 2, 'pointercancel')
  const before = ctrl.getPose().heading
  move(c, 1, 101, 300)                          // 1 px from finger 1's own last position
  assert.ok(Math.abs(((before - ctrl.getPose().heading) + 360) % 360 - .1) < 1e-9)
})

test('pointercancel releases capture; ending an unknown pointer is ignored', () => {
  const {c, ctrl} = setup()
  down(c, 1, 100, 300)
  assert.ok(c.captured.has(1))
  up(c, 1, 'pointercancel')
  assert.equal(c.captured.has(1), false)
  const before = ctrl.getPose()
  up(c, 99); move(c, 1, 500, 500)
  assert.deepEqual(ctrl.getPose(), before)
})

test('hiding the page mid-gesture forgets the fingers', () => {
  const {c, ctrl} = setup()
  down(c, 1, 100, 300); down(c, 2, 200, 300)
  c.ownerDocument.visibilityState = 'hidden'
  c.ownerDocument.dispatchEvent(new Event('visibilitychange'))
  assert.equal(c.captured.size, 0)
  c.ownerDocument.visibilityState = 'visible'
  down(c, 3, 100, 300); move(c, 3, 150, 300)
  assert.ok(Math.abs(ctrl.getPose().heading - 355) < 1e-9)
})

test('right and middle mouse buttons do not start a drag', () => {
  const {c, ctrl} = setup()
  const before = ctrl.getPose()
  for (const button of [1, 2]) {
    down(c, 7, 100, 300, {pointerType: 'mouse', button}); move(c, 7, 300, 300)
  }
  assert.deepEqual(ctrl.getPose(), before)
  down(c, 7, 100, 300, {pointerType: 'mouse', button: 0}); move(c, 7, 110, 300)
  assert.ok(Math.abs(ctrl.getPose().heading - 359) < 1e-9)
})

test('detach removes the cancel listeners and releases capture', () => {
  const {c, ctrl} = setup()
  down(c, 1, 100, 300)
  ctrl.detach()
  assert.equal(c.captured.size, 0)
  const before = ctrl.getPose()
  down(c, 2, 100, 300); move(c, 2, 400, 300)
  assert.deepEqual(ctrl.getPose(), before)
})

// split.mjs bounds with a recording renderer stand-in.
function fakeRenderer(width = 1000, pr = 2) {
  const calls = []
  const v4 = {x: 0, y: 0, z: width / pr, w: 400}
  return {
    calls, shadowMap: {enabled: true, autoUpdate: false, needsUpdate: false},
    getScissorTest: () => false, setScissorTest: (b) => calls.push(['scissorTest', b]),
    getViewport: (t) => t.copy(v4), setViewport: (...a) => calls.push(['viewport', ...a]),
    getScissor: (t) => t.copy(v4), setScissor: (...a) => calls.push(['scissor', ...a]),
    getPixelRatio: () => pr, getDrawingBufferSize: (t) => t.set(width, 800),
    render: (scene) => calls.push(['render', scene.drawn()])
  }
}
function worldsAndScene() {
  const then = {visible: true, userData: {}}, now = {visible: false, userData: {}}
  const scene = {fog: 'f', background: 'b', drawn: () => (then.visible ? 'then' : '') + (now.visible ? 'now' : '')}
  return {worlds: {then, now}, scene}
}

test('split draws 1916 left of the cut and now right of it, on one pixel column', () => {
  const r = fakeRenderer(), {worlds, scene} = worldsAndScene()
  assert.equal(drawSplit(r, scene, {}, worlds, .5), true)
  const renders = r.calls.filter(c => c[0] === 'render').map(c => c[1])
  assert.deepEqual(renders, ['then', 'now'])
  const sc = r.calls.filter(c => c[0] === 'scissor')
  assert.deepEqual(sc[0].slice(1), [0, 0, 250, 400])   // 500 buffer px / pixel ratio 2
  assert.deepEqual(sc[1].slice(1), [250, 0, 250, 400])
  assert.equal(worlds.then.visible, true); assert.equal(worlds.now.visible, false) // restored
})

test('split ratio is clamped; 0, 1 and missing values draw one era full frame', () => {
  for (const [ratio, drawn, split] of [[0, 'now', false], [1, 'then', false], [-3, 'now', false], [7, 'then', false], [NaN, null, true], [undefined, null, true]]) {
    const r = fakeRenderer(), {worlds, scene} = worldsAndScene()
    assert.equal(drawSplit(r, scene, {}, worlds, ratio), split, String(ratio))
    const renders = r.calls.filter(c => c[0] === 'render').map(c => c[1])
    if (split) assert.deepEqual(renders, ['then', 'now'], String(ratio))
    else assert.deepEqual(renders, [drawn], String(ratio))
  }
})

test('slider bounds 18 and 82 percent still produce a two-part split', () => {
  for (const pct of [18, 82]) {
    const r = fakeRenderer(), {worlds, scene} = worldsAndScene()
    assert.equal(drawSplit(r, scene, {}, worlds, pct / 100), true)
    const sc = r.calls.filter(c => c[0] === 'scissor').slice(0, 2).map(c => c[3])
    assert.equal(sc[0] + sc[1], 500)
  }
})

test('split restores renderer state when rendering throws', () => {
  const r = fakeRenderer(), {worlds, scene} = worldsAndScene()
  r.render = () => { throw new Error('lost context') }
  assert.throws(() => drawSplit(r, scene, {}, worlds, .5))
  assert.equal(scene.fog, 'f'); assert.equal(worlds.then.visible, true); assert.equal(worlds.now.visible, false)
  assert.deepEqual(r.calls.at(-3), ['scissorTest', false])
})

test('narrow screens cap the split pixel ratio at 1; wide screens keep the 1.65 cap', () => {
  assert.equal(splitPixelRatio(3, 390, true), 1)
  assert.equal(splitPixelRatio(3, 699, true), 1)
  assert.equal(splitPixelRatio(3, 700, true), 1.65)
  assert.equal(splitPixelRatio(3, 390, false), 1.65)
  assert.equal(splitPixelRatio(undefined, 390, true), 1)
  assert.equal(splitPixelRatio(.75, 390, true), .75)
})

test('split value text names both eras and the 1916 share', () => {
  assert.equal(splitValueText(50), '50% 1916, 50% now')
  assert.equal(splitValueText(18), '18% 1916, 82% now')
  assert.equal(splitValueText('82'), '82% 1916, 18% now')
  assert.equal(splitValueText(NaN), '50% 1916, 50% now')
})
