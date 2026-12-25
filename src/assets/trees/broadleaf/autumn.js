// Autumn colours of the Japanese maple, shared by the crowns (materials.js) and the fallen leaves below them (world/terrain/surface.js).
import { CODE } from '../../../world/layout/mapleway.js';

/** Linear albedo of seasonal Japanese crowns: golden ginkgo, crimson momiji, pastel sakura cherry blossom, and deep wine maple. */
export const FALL_GLSL = /* glsl */`
vec3 fallColour(float h){
  vec3 gold=vec3(.48,.29,.036), orange=vec3(.40,.12,.022), crimson=vec3(.31,.026,.016), sakura=vec3(.62,.24,.36), wine=vec3(.14,.014,.020);
  vec3 c=mix(gold,orange,saturate(h*4.));
  c=mix(c,crimson,saturate(h*4.-1.));
  c=mix(c,sakura,saturate(h*4.-2.));
  return mix(c,wine,saturate(h*4.-3.));
}`;

/** Trees whose seed carries the code of layout/mapleway.js stand in full colour. The outer leaves of a crown are a little ahead of the shaded ones. */
export const FALL_CROWN = /* glsl */`${FALL_GLSL}
bool inFullColour(float seed){ return uAutumn.x>.001&&fract(seed*${CODE.full.toFixed(1)})>${CODE.above}; }
vec3 fallCrown(vec3 c,float tint,float seed){ return mix(c,fallColour(saturate(fract(seed*${CODE.hue.toFixed(1)})+(.5-tint)*.26))*(luma(c)*9.0),.96); }
// Light that has gone through a sakura pink, red, or golden leaf glows brightly.
vec3 leafGlow(vec3 glow,float seed){ float h=fract(seed*${CODE.hue.toFixed(1)}); return inFullColour(seed)?(h>.46&&h<.82?vec3(1.85,1.12,1.42):vec3(1.68,1.22,.62)):glow; }`;
