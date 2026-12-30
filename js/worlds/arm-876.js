// 876. The arm is still in for a player who could not come. Now you can walk round the desk and knock things off it.
import { graft, toon, shader, THREE, V, block, W30, clamp } from '../world.js'
import * as room from '../scene-move.js'
import { cast } from '../figure.js'

export function build({ atlas }) {
  const old = room.build({ atlas }), w = graft(old, { ground: 0, limit: { yaw: .62, up: .75, down: -.16, near: .42, far: 1.25 }, wide: .62, lowest: .35, shadow: { at: [0, .8, .4], r: 4.6 }, reach: [20, 34], vig: .5, warm: 1, bloom: 1, enter: [.45, .12, 1.25], tone: { sunC: '#fff0cf', shadeC: '#7f8794', deepC: '#4c545f', rimC: '#cfe9ea', fogC: '#2a3a3e', fog: [30, .01, 0, .5], dots: .7 } }); w.flare = 1.5
  const red = c => toon('#c62f3c', { shine: .5 }), set = { free: true, sound: 'key', gain: .5, bounce: .42, kick: 3.6 }
  w.letters('876', { cap: .40, depth: .15, bevel: .012, at: [1.62, .0, 1.86], yaw: -.18, mat: red, ...set, mass: .6, rate: .9 })
  w.body(w.add(block(.17, .11, .30, .02, .008), toon('#2e6f78', { shine: .4 }), -.98, .055, 1.92), { ...set, name: 'eraser', mass: .3, r: .09, low: .6, rate: 1.3 }); const pen = w.add(new THREE.CylinderGeometry(.022, .022, .62, 12).rotateZ(Math.PI / 2), toon('#e2a33a', { extra: 'c = mix(c, vec3(.12), step(.24, vO.x)); c = mix(c, vec3(.78, .18, .22), step(vO.x, -.25));' }), -.28, .024, 2.02); pen.rotation.y = .22; w.body(pen, { ...set, name: 'pencil', mass: .2, r: .12, low: .18, rate: 1.7 })
  // She sits on the monitor, at one third scale, and watches the board.
  const box = new THREE.Box3().setFromObject(old.pc.group), she = cast(w, { pose: 'sit', scale: .44 }, [w.perch?.[0] ?? -2.02, box.max.y - .335, 0], .30), rest = V(.12, .6, .2); she.root.position.z = box.min.z + (box.max.z - box.min.z) * .40; w.perchBox = box
  w.floor = () => 0; w.thud = (b, s) => w.sound('key', Math.min(.45, s * .1), b.rate)
  w.extra = (t, k, dt, pointer, wind) => she.act(t, dt, rest, wind); return w
}
