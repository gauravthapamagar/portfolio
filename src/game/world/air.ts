// Where the sun stands, what the sky looks like from any side, and the haze between the camera and everything else.
import * as THREE from 'three'

/** Degrees round the mountain, from +x towards +z. The village gets it from the side, base camp and the summit look towards it. */
const ROUND = (152 * Math.PI) / 180
/** The sky picture is lifted this much, so its bright horizon shows above the far peaks. */
const LIFT = 6
const towards = (degreesUp: number) => { const up = (degreesUp * Math.PI) / 180; return new THREE.Vector3(Math.cos(ROUND) * Math.cos(up), Math.sin(up), Math.sin(ROUND) * Math.cos(up)) }
/** Where the light comes from. Higher than the sun in the picture, or the whole village would lie in shadow. */
export const SUN = towards(27)
/** Where the sun is seen in the picture. */
export const SUN_SEEN = towards(4.7 + LIFT)
export const vec = (v: THREE.Vector3) => `vec3(${v.toArray().map((n) => n.toFixed(4)).join(', ')})`

/** Written as the distance of the sky. Everything else is nearer. */
export const SKY_FAR = 1000

/** `heaven(d)`: the light that comes from direction `d`. The picture runs from straight up to 15 degrees below the horizon, squeezed into 8 bits as x / (1 + x). */
export const HEAVEN = /* glsl */ `
  uniform sampler2D sky;
  vec3 heaven(vec3 d) {
    float up = max(degrees(asin(clamp(d.y, -1., 1.))) - ${LIFT.toFixed(1)}, -14.5);
    vec3 c = pow(texture2D(sky, vec2(fract((atan(d.z, d.x) - ${ROUND.toFixed(4)}) / 6.28319 + .6118), 1. - (90. - up) / 105.)).rgb, vec3(2.2));
    c /= max(1. - c, .02);
    return max(mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.2), 0.); // thin mountain air: a deeper blue
  }`

// Every material's fog becomes real air: blue with distance, warm towards the sun, and thick in the valley. `<fog>` in World.tsx only switches it on.
/** `haze(air)`: the colour of the air between the camera and a point, and how much of it there is. */
export const HAZE = /* glsl */ `
  #ifndef HAZED
  #define HAZED
  vec4 haze(vec3 air) {
    float far = length(air), drop = clamp(air.y / 5., -6., 6.);
    drop = abs(drop) < .01 ? .01 : drop;
    float valley = .035 * exp(-max(cameraPosition.y + 5., 0.) / 5.) * (1. - exp(-drop)) / drop;
    float sunward = pow(max(dot(air / far, ${vec(SUN_SEEN)}), 0.), 5.);
    return vec4(mix(vec3(.47, .6, .78), vec3(1.25, .95, .68), sunward * .75), 1. - exp(-far * (.0026 + valley)));
  }
  #endif`
// Worked out per corner: air changes slowly, and per pixel it costs 1 ms a frame. `vAir`: from the camera, in world directions
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\nvarying vec3 vAir;\nvarying vec4 vMist;${HAZE}\n#endif`
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvAir = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;\nvMist = haze(vAir);\n#endif'
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vAir;\nvarying vec4 vMist;\n#endif'
THREE.ShaderChunk.fog_fragment = /* glsl */ `#ifdef USE_FOG
  { gl_FragColor.rgb = mix(gl_FragColor.rgb, vMist.rgb, vMist.a);
    #ifdef OPAQUE
      gl_FragColor.a = length(vAir); // how far away this is, for Finish.tsx. Copying the real depth costs 2 ms a frame
    #endif
  }
#endif`
