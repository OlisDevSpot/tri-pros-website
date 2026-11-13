import type { BoxSpec, GutterRun, GutterStation, Vec3 } from '@/features/trade-scenes/types'

import { BufferGeometry, Color, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

import { ROOF_TRIM } from '@/features/trade-scenes/constants/home-details'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { stationPoint } from '@/features/trade-scenes/lib/gutter-run'
import { mergeBoxes } from '@/features/trade-scenes/ui/lib/merge-boxes'
import { tintVertices } from '@/features/trade-scenes/ui/lib/vertex-tinted-geometry'

type ProfilePoint = readonly [number, number]
type Rgb = readonly [number, number, number]

const { outline: OUTLINE, cap: CAP, front: FRONT } = ROOF_TRIM.gutter.profile
const STREAK_HALF = WEAR_LOOKS.gutter.streaks.width / 2
// Smooth across the curved front, whose facets turn by less than this, and hard at the profile's corners.
const CREASE = Math.PI / 6
// three finds a vertex's neighbours on a 1 cm grid, coarser than the profile's points, so the normals are found on a copy
// blown up until each point has a cell of its own.
const NORMAL_GRID_SCALE = 100
const BOX_RADIUS = 0.01
const ON_EDGE = 1e-9

const triangles = (polygon: readonly ProfilePoint[]) => ShapeUtils.triangulateShape(polygon.map(([out, up]) => new Vector2(out, up)), [])
const OUTLINE_FACES = triangles(OUTLINE)
const CAP_FACES = triangles(CAP)

function rgb(hex: string): Rgb {
  const { r, g, b } = new Color(hex)
  return [r, g, b]
}

// Each section stands upright across the run at its station's x, so the run's slope comes from the stations' own drop and out,
// and an end's section lies flat on its x: the two pieces at the cut meet face to face whatever the wear.
function place(face: GutterRun['face'], station: GutterStation, [out, up]: ProfilePoint): Vec3 {
  const [cos, sin] = [Math.cos(station.roll), Math.sin(station.roll)]
  const [x, y, z] = stationPoint(face, station)
  return [x, y + up * cos - out * sin, z + (face === 'front' ? 1 : -1) * (out * cos + up * sin)]
}

// A station as far past an end as its neighbour is inside it, carried on along the run's own line.
function beyond(end: GutterStation, inside: GutterStation): GutterStation {
  return { x: 2 * end.x - inside.x, drop: 2 * end.drop - inside.drop, out: 2 * end.out - inside.out, roll: 2 * end.roll - inside.roll }
}

function sweep(run: GutterRun, streaks: readonly number[], color: Rgb, streakColor: Rgb): BufferGeometry {
  const positions: number[] = []
  const colors: number[] = []
  const sectionAt = (station: GutterStation) => OUTLINE.map(point => place(run.face, station, point))
  const sections = run.stations.map(sectionAt)
  const streaked = run.stations.map(station => run.face === 'front' && streaks.some(x => Math.abs(station.x - x) <= STREAK_HALF + ON_EDGE))
  const tint = (j: number, i: number) => streaked[j] && i >= FRONT[0] && i <= FRONT[1] ? streakColor : color
  // The back run's out is mirrored into -z, which turns the section's winding over.
  const mirrored = run.face === 'back'
  const triangle = (a: Vec3, b: Vec3, c: Vec3, tints: readonly [Rgb, Rgb, Rgb]) => {
    positions.push(...a, ...b, ...c)
    tints.forEach(each => colors.push(...each))
  }
  // The sheet between two sections, each strip of the outline as two triangles facing out of the sheet.
  const between = (from: readonly Vec3[], to: readonly Vec3[], emit: (a: Vec3, b: Vec3, c: Vec3, at: readonly (readonly [number, number])[]) => void) => {
    for (let i = 0; i < OUTLINE.length; i++) {
      const k = (i + 1) % OUTLINE.length
      const [a, b, c, d] = [from[i]!, from[k]!, to[k]!, to[i]!]
      if (mirrored) {
        emit(a, b, c, [[0, i], [0, k], [1, k]])
        emit(a, c, d, [[0, i], [1, k], [1, i]])
      }
      else {
        emit(a, c, b, [[0, i], [1, k], [0, k]])
        emit(a, d, c, [[0, i], [1, i], [1, k]])
      }
    }
  }
  // A flat face across the run, turned to face `facing` along x.
  const across = (corners: readonly [Vec3, Vec3, Vec3], tints: readonly [Rgb, Rgb, Rgb], facing: number) => {
    const [a, b, c] = corners
    const normalX = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])
    if (Math.sign(normalX) === facing) {
      triangle(a, b, c, tints)
    }
    else {
      triangle(a, c, b, [tints[0], tints[2], tints[1]])
    }
  }

  for (let j = 0; j < run.stations.length - 1; j++) {
    between(sections[j]!, sections[j + 1]!, (a, b, c, at) => {
      const [ta, tb, tc] = at.map(([step, i]) => tint(j + step, i))
      triangle(a, b, c, [ta!, tb!, tc!])
    })
  }

  const last = run.stations.length - 1
  // An uncapped far end runs on into the next piece, whose start draws the one section they share: two faces there would meet inside
  // the tube and show a line at the join. The next piece's own section closes it when this one fades away.
  const ends = [{ j: 0, facing: -1, section: true, capped: run.capStart }, { j: last, facing: 1, section: run.capEnd, capped: run.capEnd }]
  for (const { j, facing, section, capped } of ends) {
    if (section) {
      for (const [a, b, c] of OUTLINE_FACES) {
        across([sections[j]![a!]!, sections[j]![b!]!, sections[j]![c!]!], [tint(j, a!), tint(j, b!), tint(j, c!)], facing)
      }
    }
    if (capped) {
      const plate = CAP.map(point => place(run.face, run.stations[j]!, point))
      for (const [a, b, c] of CAP_FACES) {
        across([plate[a!]!, plate[b!]!, plate[c!]!], [color, color, color], facing)
      }
    }
  }

  // An end's points would otherwise average the sheet on one side of them only, weighted unevenly by the strips' diagonals, so the
  // two pieces at the cut would shade apart. The normals are found with a strip carried on past each end, then the strips dropped.
  const carried: number[] = []
  const stations = run.stations
  between(sectionAt(beyond(stations[0]!, stations[1]!)), sections[0]!, (a, b, c) => carried.push(...a, ...b, ...c))
  between(sections[last]!, sectionAt(beyond(stations[last]!, stations[last - 1]!)), (a, b, c) => carried.push(...a, ...b, ...c))
  const shading = new BufferGeometry()
  shading.setAttribute('position', new Float32BufferAttribute([...positions, ...carried], 3))
  const shaded = toCreasedNormals(shading.scale(NORMAL_GRID_SCALE, NORMAL_GRID_SCALE, NORMAL_GRID_SCALE), CREASE)

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(shaded.getAttribute('normal').array.slice(0, positions.length), 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2))
  shaded.dispose()
  return geometry
}

// Every run in one mesh with the boxes hung on it. The streaks darken the front runs' outer face at the stations within a streak,
// so a streak shows only where the street sees it.
export function gutterGeometry(runs: readonly GutterRun[], boxes: readonly BoxSpec[], streaks: readonly number[], color: string, streakColor: string): BufferGeometry {
  const [base, streak] = [rgb(color), rgb(streakColor)]
  const parts = [
    ...runs.map(run => sweep(run, streaks, base, streak)),
    ...(boxes.length > 0 ? [tintVertices(mergeBoxes(boxes, BOX_RADIUS), color)] : []),
  ]
  const merged = mergeGeometries(parts)
  parts.forEach(part => part.dispose())
  if (!merged) {
    throw new Error('gutterGeometry: the runs could not be merged into one geometry')
  }
  return merged
}
