import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Build the rigid pieces of each model once. Local +X is forward.
function model(draw) {
  const parts = []
  function add(shape, c, x, y, z, w, h, d, tilt = 0, yaw = 0, roll = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.scale(w, h, d)
    g.rotateX(roll)
    g.rotateZ(tilt)
    g.rotateY(yaw)
    g.translate(x, y, z)
    const a = new Float32Array(g.attributes.position.count * 3),
      color = new T.Color(c)
    for (let i = 0; i < a.length; i += 3) color.toArray(a, i)
    g.setAttribute('color', new T.BufferAttribute(a, 3))
    g.deleteAttribute('uv')
    g.computeVertexNormals()
    parts.push(g)
  }
  draw(
    (...args) => add(new T.BoxGeometry(), ...args),
    (...args) => add(new T.CylinderGeometry(0.46, 0.5, 1, 8), ...args),
    (...args) => add(new T.DodecahedronGeometry(0.55), ...args),
  )
  return mergeGeometries(parts)
}
const black = 0x111822,
  metal = 0x4f6477,
  rim = 0x91a6b0,
  red = 0xfb1b21,
  orange = 0xff5409
export function models() {
  return {
    player: model((b, c, s) => {
      b(black, 0, 0.82, 0, 0.48, 0.36, 0.65)
      s(orange, 0, 1.24, 0, 0.83, 1.05, 1.05, -0.12)
      b(black, -0.36, 1.24, 0, 0.38, 0.82, 0.72, -0.16)
      b(metal, -0.57, 1.29, 0, 0.095, 0.45, 0.56, -0.16)
      b(orange, -0.63, 1.36, 0, 0.07, 0.11, 0.32)
      for (const k of [-1, 1]) {
        b(black, -0.02, 1.56, k * 0.28, 0.62, 0.18, 0.14)
        s(orange, 0.15, 1.39, k * 0.51, 0.56, 0.61, 0.51)
        b(black, 0.39, 1.19, k * 0.46, 0.66, 0.27, 0.31, -0.14)
        b(orange, 0.51, 1.19, k * 0.46, 0.41, 0.31, 0.34, -0.14)
        b(black, 0.75, 1.21, k * 0.35, 0.25, 0.28, 0.28)
      }
      c(black, 0.06, 1.66, 0, 0.82, 0.21, 0.84)
      s(orange, 0.12, 1.99, 0, 0.88, 0.9, 0.91)
      c(black, 0.22, 1.96, 0, 0.88, 0.34, 0.92)
      c(orange, 0.11, 2.13, 0, 0.92, 0.26, 0.96)
      b(0xffefd6, 0.09, 2.265, 0, 0.77, 0.014, 0.14)
      b(0x91eaf3, 0.654, 1.995, 0, 0.025, 0.08, 0.37)
      b(black, 0.9, 1.37, 0.23, 1.38, 0.33, 0.31)
      b(metal, 1.04, 1.475, 0.23, 0.74, 0.16, 0.32)
      b(black, 1.64, 1.38, 0.23, 0.7, 0.16, 0.16)
      b(black, 1.93, 1.38, 0.23, 0.29, 0.24, 0.26)
      b(orange, 1.77, 1.38, 0.23, 0.07, 0.23, 0.23)
      b(black, 1.01, 1.14, 0.23, 0.22, 0.4, 0.18, -0.34)
    }),
    leg: model((b) => {
      b(black, 0, -0.37, 0, 0.35, 0.73, 0.32)
      b(0x28323a, 0.09, -0.71, 0, 0.51, 0.23, 0.36)
      b(metal, 0.16, -0.42, 0, 0.09, 0.23, 0.27)
    }),
    spider: model((b, c, s) => {
      s(black, -0.18, 0.67, 0, 1.4, 0.96, 1.12)
      s(metal, -0.34, 0.86, 0, 1.14, 0.78, 1.04)
      b(black, 0.38, 0.68, 0, 0.68, 0.68, 0.87)
      b(red, 0.734, 0.71, 0, 0.05, 0.24, 0.53)
      for (const k of [-1, 1]) {
        b(metal, 0.47, 0.94, k * 0.38, 0.71, 0.22, 0.26, -0.28)
        b(black, 0.62, 0.4, k * 0.23, 0.21, 0.43, 0.16, 0.27)
        b(red, -0.36, 1.22, k * 0.15, 0.48, 0.03, 0.08)
      }
    }),
    claw: model((b, c, s) => {
      b(black, 0, 0.07, 0.31, 0.15, 0.18, 0.87, 0, 0, -0.45)
      b(metal, 0, 0.12, 0.47, 0.23, 0.23, 0.56, 0, 0, -0.45)
      b(black, 0, -0.21, 0.83, 0.15, 1, 0.16, 0, 0, 0.35)
      b(0x364455, 0, 0.015, 0.76, 0.24, 0.53, 0.25, 0, 0, 0.35)
    }),
    drone: model((b, c, s) => {
      s(metal, 0, 0, 0, 1.57, 0.73, 1.28)
      b(black, 0.47, -0.08, 0, 0.8, 0.54, 0.69)
      b(red, 0.89, -0.07, 0, 0.06, 0.24, 0.44)
      for (const k of [-1, 1]) {
        b(black, -0.12, 0, k * 0.83, 0.42, 0.19, 1.4, 0, 0.23 * k)
        c(black, -0.12, 0.07, k * 1.08, 0.91, 0.31, 0.91)
        c(metal, -0.12, 0.21, k * 1.08, 0.83, 0.12, 0.83)
        c(black, -0.12, 0.27, k * 1.08, 0.6, 0.05, 0.6)
        b(red, -0.12, 0.298, k * 1.08, 0.34, 0.03, 0.09)
        b(black, 0.35, -0.26, k * 0.58, 1.17, 0.22, 0.2)
      }
    }),
    walker: model((b, c, s) => {
      b(black, 0, 1.17, 0, 0.57, 1, 0.72)
      s(metal, 0.04, 1.53, 0, 0.88, 0.91, 1.23)
      b(black, 0.05, 2, 0, 0.61, 0.58, 0.66)
      b(rim, 0.04, 2.26, 0, 0.65, 0.14, 0.69)
      b(red, 0.366, 2.05, 0, 0.05, 0.16, 0.57)
      for (let k of [-1, 1]) {
        b(black, 0.1, 1.31, k * 0.65, 0.38, 0.82, 0.37, 0.37)
        b(metal, 0.05, 1.67, k * 0.66, 0.59, 0.53, 0.51, 0.16)
        b(black, 0.45, 1.16, k * 0.69, 0.65, 0.49, 0.41)
        b(red, 0.75, 1.21, k * 0.7, 0.1, 0.29, 0.33)
      }
    }),
    hound: model((b, c, s) => {
      s(black, -0.04, 0.81, 0, 1.73, 0.82, 0.77)
      b(metal, 0.56, 1.09, 0, 0.73, 0.57, 0.66, 0.5)
      b(black, 0.99, 1.15, 0, 0.73, 0.5, 0.57, -0.26)
      b(red, 1.32, 1.13, 0, 0.09, 0.13, 0.55)
      b(black, -1, 1.09, 0, 0.91, 0.11, 0.12, -0.64)
      for (let k of [-1, 1]) b(black, 0.69, 1.46, k * 0.23, 0.17, 0.43, 0.13, -0.36)
    }),
    warden: model((b, c, s) => {
      for (const k of [-1, 1]) {
        b(black, 0, 0.5, k * 0.93, 2.75, 0.9, 0.68)
        for (const x of [-1, 0, 1]) b(metal, x, 0.94, k * 0.93, 0.68, 0.25, 0.76)
        b(0xeeba39, 0, 1.25, k * 0.94, 2.65, 0.38, 0.62)
        b(black, 0.86, 1.96, k * 0.7, 1.85, 0.51, 0.46)
        b(red, 1.81, 1.96, k * 0.7, 0.12, 0.28, 0.31)
      }
      c(metal, 0, 1.07, 0, 2.48, 1, 2.48)
      c(black, 0, 1.76, 0, 1.88, 0.6, 1.88)
      c(0xeeba39, 0, 2.13, 0, 1.74, 0.24, 1.74)
      s(red, 0, 2.28, 0, 1.1, 0.62, 1.1)
    }),
    mortarBot: model((b, c) => {
      c(black, 0, 0.48, 0, 1.54, 0.9, 1.54)
      c(0x9951bb, 0, 0.96, 0, 1.75, 0.32, 1.75)
      b(metal, 0.1, 1.43, 0, 1.3, 0.74, 1.13)
      b(black, 0.91, 1.48, 0, 1.41, 0.52, 0.66)
      b(red, 1.63, 1.48, 0, 0.1, 0.32, 0.42)
      for (const k of [-1, 1]) b(0xaf6bdb, -0.14, 1.85, k * 0.52, 1.2, 0.42, 0.41)
    }),
    tower: model((b, c) => {
      c(black, 0, 0.24, 0, 1.48, 0.46, 1.48)
      c(orange, 0, 0.53, 0, 1.1, 0.18, 1.1)
      c(metal, 0, 0.92, 0, 0.67, 0.7, 0.67)
      for (const k of [-1, 1]) b(black, 0, 0.49, k * 0.57, 0.36, 1.07, 0.34, 0, 0, -k * 0.57)
    }),
    ram: model((b, c) => {
      b(black, 0, 0.61, 0, 3.46, 0.66, 1.82)
      b(metal, -0.24, 1.02, 0, 2, 0.47, 1.67)
      b(black, 0.56, 1.19, 0, 0.5, 0.27, 1.54, -0.57)
      b(metal, -0.38, 1.32, 0, 1.67, 0.14, 1.63)
      b(red, -0.34, 1.43, 0, 0.27, 0.14, 1.29)
      b(red, 1.74, 0.75, 0, 0.08, 0.19, 1.78)
      b(black, 1.78, 0.42, 0, 0.58, 0.24, 2, 0.32)
      for (let k of [-1, 1])
        for (let j of [-1, 1]) {
          c(black, j * 1.06, 0.44, k * 0.87, 0.94, 0.38, 0.94, 0, 0, 1.571)
          c(metal, j * 1.06, 0.44, k * 1.07, 0.54, 0.05, 0.54, 0, 0, 1.571)
        }
    }),
  }
}
