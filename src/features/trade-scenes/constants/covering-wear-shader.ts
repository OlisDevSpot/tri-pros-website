import type { CoveringCourseKind } from '@/features/trade-scenes/types'

import { COVERING_DIRT, TILE_MARKS } from '@/features/trade-scenes/constants/covering-wear'
import { SLOPE_LENGTH } from '@/features/trade-scenes/constants/home-geometry'

// Bumped with any change to the chunks below: three keeps a compiled program by this key for the page's life, so a hot reload
// would otherwise go on drawing the old text.
export const COVERING_WEAR_PROGRAM_KEY = 'covering-wear-2'

// Every course shares one program, so the course reaches the shader as this number in a uniform, never as GLSL text.
export const COVERING_SHAPE = { pan: 0, cap: 1, shingle: 2, shake: 3 } as const satisfies Record<CoveringCourseKind, number>

const float = (value: number) => value.toFixed(5)

function waves(along: string, mark: string, rows: readonly (readonly [number, number, number])[]) {
  return rows.map(([frequency, amplitude, phase]) => `${float(amplitude)} * sin( ${along} * ${float(frequency)} + ${mark} * ${float(phase)} )`).join(' + ')
}

export const COVERING_WEAR_VERTEX_DECLARATIONS = /* glsl */ `
attribute vec3 pieceMark;
varying vec3 vCoveringLocal;
varying vec2 vCoveringSlope;
varying vec3 vCoveringMark;
`

export const COVERING_WEAR_VERTEX = /* glsl */ `
#include <begin_vertex>
vCoveringLocal = position;
vCoveringMark = pieceMark;
#ifdef USE_INSTANCING
  vCoveringSlope = ( instanceMatrix * vec4( position, 1.0 ) ).xz;
#else
  vCoveringSlope = position.xz;
#endif
`

export const COVERING_WEAR_FRAGMENT_DECLARATIONS = /* glsl */ `
uniform float uDirt;
uniform vec3 uDirtColor;
uniform int uShape;
uniform vec3 uPiece;
uniform sampler2D uGrit;
varying vec3 vCoveringLocal;
varying vec2 vCoveringSlope;
varying vec3 vCoveringMark;
`

// In the piece's own frame: local -x is its eave end, its exposed part runs `uPiece.y` up from there, and `uPiece.z` is half
// its width (a pan's channel at z = 0). A block of its own, so its names never meet the chunks around it, and every
// derivative is taken before the discard and outside any branch, where WebGL leaves them undefined.
export const COVERING_WEAR_FRAGMENT = /* glsl */ `
#include <color_fragment>
{
  float coveringUp = vCoveringLocal.x + uPiece.x * 0.5;
  float coveringAcross = clamp( vCoveringLocal.z / uPiece.z, -1.0, 1.0 );
  float coveringEaveEnd = 1.0 - clamp( coveringUp / uPiece.y, 0.0, 1.0 );

  float coveringShape;
  if ( uShape == ${COVERING_SHAPE.pan} ) {
    float coveringChannel = 1.0 - smoothstep( 0.0, 1.0, abs( coveringAcross ) );
    coveringShape = mix( ${float(COVERING_DIRT.panRim)}, 1.0, coveringChannel ) * mix( ${float(COVERING_DIRT.panTop)}, 1.0, coveringEaveEnd );
  }
  else if ( uShape == ${COVERING_SHAPE.cap} ) {
    coveringShape = ${float(COVERING_DIRT.capTrace)} * smoothstep( 0.0, 1.0, coveringAcross );
  }
  else {
    float coveringSlopeUp = clamp( vCoveringSlope.x / ${float(SLOPE_LENGTH)}, 0.0, 1.0 );
    coveringShape = mix( ${float(COVERING_DIRT.courseTop)}, 1.0, smoothstep( ${float(COVERING_DIRT.courseEaveStart)}, 1.0, coveringEaveEnd ) ) * mix( 1.0, ${float(COVERING_DIRT.slopeTop)}, coveringSlopeUp );
  }

  float coveringFine = texture2D( uGrit, vCoveringSlope / ${float(COVERING_DIRT.gritFine)} ).r;
  float coveringCoarse = texture2D( uGrit, vCoveringSlope / ${float(COVERING_DIRT.gritCoarse)} + 0.37 ).r;
  float coveringGrain = clamp( 1.0 + ( coveringFine - 0.5 ) * ${float(COVERING_DIRT.gritContrast.fine)} + ( coveringCoarse - 0.5 ) * ${float(COVERING_DIRT.gritContrast.coarse)}, 0.0, 2.0 );
  float coveringCover = min( uDirt * coveringShape * vCoveringMark.x * coveringGrain, ${float(COVERING_DIRT.maxCover)} );
  vec3 coveringTan = uDirtColor * ( ${float(COVERING_DIRT.grainTone[0])} + ${float(COVERING_DIRT.grainTone[1])} * coveringCoarse );
  diffuseColor.rgb = mix( diffuseColor.rgb, coveringTan, coveringCover );

  float coveringCrackAt = uPiece.y * mix( ${float(TILE_MARKS.crackAt[0])}, ${float(TILE_MARKS.crackAt[1])}, vCoveringMark.y );
  float coveringWander = ${float(TILE_MARKS.crackWander)} * ( ${waves('coveringAcross', 'vCoveringMark.y', TILE_MARKS.crackWaves)} );
  float coveringLinePosition = coveringUp - coveringWander;
  float coveringPixel = max( fwidth( coveringLinePosition ), 1e-5 );
  float coveringHalf = max( ${float(TILE_MARKS.crackHalfWidth)}, coveringPixel * 0.5 );
  float coveringLine = 1.0 - smoothstep( coveringHalf, coveringHalf + coveringPixel, abs( coveringLinePosition - coveringCrackAt ) );
  diffuseColor.rgb *= 1.0 - ${float(TILE_MARKS.crackDarkness)} * coveringLine * step( 1e-4, vCoveringMark.y );

  float coveringSide = vCoveringMark.z > 0.5 ? 1.0 : -1.0;
  float coveringFromSide = ( 1.0 - coveringSide * coveringAcross ) * 0.5;
  float coveringIn = coveringUp / uPiece.y;
  float coveringReach = mix( ${float(TILE_MARKS.breakReach[0])}, ${float(TILE_MARKS.breakReach[1])}, fract( vCoveringMark.z * 2.0 ) );
  float coveringAlong = coveringIn - coveringFromSide;
  float coveringJag = ${float(TILE_MARKS.breakJag)} * ( ${waves('coveringAlong', 'vCoveringMark.z', TILE_MARKS.breakWaves)} );
  if ( vCoveringMark.z > 0.0 && coveringIn + coveringFromSide < coveringReach + coveringJag ) {
    discard;
  }
}
`
