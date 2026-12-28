import * as T from 'three'
export { T }
export const { sin, cos, abs, pow, sqrt, max, min, exp, atan2, PI } = Math
export const TAU = PI * 2,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, x) => a + (b - a) * x
export const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const vec = (...x) => new T.Vector3(...x)
export const col = (x) => new T.Color(x)
export const lerp = (a, b, t) => col(a).lerp(col(b), clamp(t))
export function random(seed) {
  let n = 3311
  for (const ch of String(seed)) n = Math.imul(n ^ ch.charCodeAt(0), 1664525)
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
const seq = random(53),
  rn = Float32Array.from({ length: 65536 }, () => seq())
const at = (x, y, mask) => rn[((x & mask) << 8) + (y & mask)]
export function noise(x, y, mask = 255) {
  let a = Math.floor(x),
    b = Math.floor(y),
    f = smooth(x - a),
    g = smooth(y - b)
  return mix(
    mix(at(a, b, mask), at(a + 1, b, mask), f),
    mix(at(a, b + 1, mask), at(a + 1, b + 1, mask), f),
    g,
  )
}
export function fb(x, y) {
  return (
    noise(x, y) * 0.52 +
    noise(x * 2.07 - 16, y * 2.07) * 0.26 +
    noise(x * 4.3, y * 4.3) * 0.14 +
    noise(x * 9, y * 9) * 0.08
  )
}
let texBytes
function texture() {
  if (!texBytes) {
    const data = (texBytes = new Uint8Array(256 * 256 * 4))
    for (let i = 0; i < 256 * 256; i++) {
      let f = 0,
        x = i % 256,
        y = i >> 8
      for (let n = 4; n <= 128; n *= 2) f += noise((x * n) / 256, (y * n) / 256, n - 1) * (2 / n)
      data[4 * i] = clamp(0.44 + f * 0.73 + seq() * 0.14) * 255
      data[4 * i + 1] = clamp(0.47 + f * 0.63 + seq() * 0.14) * 255
      data[4 * i + 2] = clamp(0.5 + f * 0.56 + seq() * 0.14) * 255
      data[4 * i + 3] = 255
    }
  }
  let t = new T.DataTexture(texBytes, 256, 256)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
export function grid(nx, ny, point, shade, uv = 1) {
  let g = new T.PlaneGeometry(1, 1, nx, ny),
    pos = g.attributes.position,
    colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    let u = (i % (nx + 1)) / nx,
      v = Math.floor(i / (nx + 1)) / ny
    let p = point(u, v)
    pos.setXYZ(i, ...p)
    if (shade) shade(...p, u, v).toArray(colors, 3 * i)
    if (uv !== 1) g.attributes.uv.setXY(i, u * uv, v * uv)
  }
  if (shade) g.setAttribute('color', new T.BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
export function add(parent, geometry, material, p = [0, 0, 0], scale = [1, 1, 1]) {
  if (material.transparent) material.forceSinglePass = true
  const obj = new T.Mesh(geometry, material)
  obj.position.set(...p)
  obj.scale.set(...scale)
  obj.receiveShadow = true
  obj.castShadow = !material.transparent
  parent.add(obj)
  return obj
}
export function group(parent, p = [0, 0, 0]) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(...p)
  return g
}
export function dispose(scene) {
  const things = new Set()
  scene.traverse((o) => {
    if (o.isInstancedMesh) o.dispose()
    if (o.geometry) things.add(o.geometry)
    for (const m of [o.material].flat().filter(Boolean)) {
      things.add(m)
      for (const k of ['map', 'bumpMap', 'alphaMap', 'normalMap']) if (m[k]) things.add(m[k])
    }
    if (o.shadow) o.shadow.dispose()
  })
  things.forEach((x) => x.dispose())
  scene.clear()
}
const common = `
varying vec3 wp;
uniform float time;
uniform vec3 lightDir;
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 sunColor;
uniform float day;
uniform sampler2D tex;
float grain(vec2 p){return texture2D(tex,p).r;}
`
function shader(s, frag, vert = '', extra = {}, options = {}) {
  return new T.ShaderMaterial({
    uniforms: { ...s.uniforms, ...extra },
    vertexShader:
      common +
      `
 void main(){vec3 pt=position;` +
      vert +
      `
 wp=(modelMatrix*vec4(pt,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:
      common +
      frag +
      `
 #include <colorspace_fragment>
 }`,
    ...options,
  })
}
const skyFrag = `
void main(){
 vec3 d=normalize(wp-cameraPosition);
 float h=max(d.y,0.);
 float glow=max(0.,dot(d,lightDir));
 vec3 c=mix(horizon,zenith,smoothstep(0.,.68,pow(h,.76)));
 vec2 q=d.xz/(h+.12)*.06;
 float cloud=grain(q+time*.0016)+grain(q*2.5-time*.001)*.33;
 c=mix(c,mix(horizon,vec3(1.),day*.45),smoothstep(1.01,1.24,cloud)*smoothstep(.0,.16,h)*.63);
 c+=sunColor*(pow(glow,9.)*.28+pow(glow,120.)*.71+pow(glow,690.)*.85);
 c=mix(c,vec3(1.,.97,.76),smoothstep(.99958,.99968,glow));
 c+=vec3(.76)*step(.999,fract(sin(dot(floor(d.xy*640.+d.zy*137.),vec2(15.15,37.)))*730.13))*(1.-day)*smoothstep(.06,.32,h);
 gl_FragColor=vec4(c,1.);`
export function studio(id, eco = false) {
  const scene = new T.Scene(),
    r = random(id),
    t = texture(),
    animate = [],
    batches = new Map(),
    shared = {},
    materials = new Map()
  const uniforms = {
    time: { value: 0 },
    day: { value: 1 },
    lightDir: { value: vec() },
    zenith: { value: col() },
    horizon: { value: col() },
    sunColor: { value: col() },
    tex: { value: t },
  }
  const sun = new T.DirectionalLight(0xffe8c3, 2.4),
    hemi = new T.HemisphereLight(0xeeffff, 0x879168, 1.8)
  scene.add(hemi, sun, sun.target)
  sun.castShadow = true
  sun.shadow.mapSize.set(eco ? 512 : 1024, eco ? 512 : 1024)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.2, far: 57 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00036
  sun.shadow.normalBias = 0.016
  sun.shadow.radius = 2
  const shapes = {
    ball: new T.SphereGeometry(1, eco ? 15 : 22, eco ? 12 : 16),
    rock: new T.IcosahedronGeometry(1, eco ? 1 : 2),
    clump: new T.IcosahedronGeometry(1, 0),
    box: new T.BoxGeometry(),
    pole: new T.CylinderGeometry(0.8, 1, 1, 8),
    cone: new T.ConeGeometry(1, 1, 9),
    leaf: new T.OctahedronGeometry(1, 0),
  }
  const pos = shapes.rock.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    let f = 0.8 + 0.35 * noise(x * 5 + y, z * 5)
    pos.setXYZ(i, x * f, y * f, z * f)
  }
  shapes.rock.computeVertexNormals()
  shapes.boulder = shapes.rock.clone()
  shapes.boulder.computeVertexNormals()
  function mat(c = 'white', m = 'solid') {
    if (c?.isMaterial) return c
    const code = (typeof c === 'string' ? c : c.getHexString()) + m
    if (!materials.has(code)) {
      const textured = ['canopy', 'ground', 'skin', 'stone', 'wood', 'fur'].includes(m)
      const opts = {
        color: c,
        roughness: m === 'wet' ? 0.32 : 0.89,
        side: T.DoubleSide,
        vertexColors: m === 'ground',
        ...(textured
          ? { map: t, bumpMap: t, bumpScale: m === 'ground' ? 0.16 : m === 'skin' ? 0.023 : 0.068 }
          : {}),
      }
      let mm
      if (m === 'glow') mm = new T.MeshBasicMaterial({ color: c })
      else if (eco && !['skin', 'fur', 'wet'].includes(m))
        mm = new T.MeshLambertMaterial({
          color: c,
          map: textured ? t : null,
          side: T.DoubleSide,
          vertexColors: m === 'ground',
        })
      else mm = new T.MeshStandardMaterial(opts)
      if (textured && (!eco || m === 'canopy' || m === 'stone'))
        mm.onBeforeCompile = (shader) => {
          shader.vertexShader =
            'varying vec3 vRock;\n' +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\n vRock=position;',
            )
          shader.fragmentShader =
            'varying vec3 vRock;\n' +
            shader.fragmentShader.replace(
              '#include <map_fragment>',
              '#include <map_fragment>\nvec2 pNoise=vRock.xy+vRock.zy*vec2(.71,.46); float wRock=texture2D(map,pNoise*.53).r*.72+texture2D(map,pNoise*2.31).r*.28; diffuseColor.rgb*=clamp((wRock-.78)*2.9+1.,.29,1.59);',
            )
        }
      if (m === 'canopy' || m === 'stem') {
        const patch = mm.onBeforeCompile
        mm.customProgramCacheKey = () => 'w7-' + m
        mm.onBeforeCompile = (sh, renderer) => {
          patch(sh, renderer)
          sh.uniforms.clock = uniforms.time
          sh.vertexShader =
            'uniform float clock;\n' +
            sh.vertexShader.replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
      #ifdef USE_INSTANCING
       vec3 pivot=instanceMatrix[3].xyz;
       vec3 rel=(viewMatrix*vec4(pivot,1.)).xyz;
       float mask=smoothstep(1.97,4.25,-rel.z+length(rel.xy)*.66);
       transformed *=mask;
       transformed.x+=.036*sin(clock*1.43+pivot.x*3.+pivot.z+position.y*1.5)*mask;
      #endif`,
            )
          if (m === 'canopy')
            sh.fragmentShader = sh.fragmentShader.replace(
              '#include <alphatest_fragment>',
              `#include <alphatest_fragment>
       float speckle=texture2D(map, vRock.xy*2.5 + vRock.zy*1.7).r;
       float vein=texture2D(map,vRock.yz*6.5).r;
       float rim=abs(dot(normalize(vNormal),vec3(.28,.32,.87)));
       if (speckle+vein*.44+rim*.23<1.075) discard;
       diffuseColor.rgb*=vec3(.89,1.,.82)*(.67+smoothstep(.71,.94,vein)*.76);
     `,
            )
        }
      }
      materials.set(code, mm)
    }
    return materials.get(code)
  }
  const tmp = new T.Object3D()
  function put(type, c, p, sc, rot = [0, 0, 0], material = 'solid') {
    const key = type + '-' + material
    if (!batches.has(key)) batches.set(key, { type, material, instances: [] })
    tmp.position.set(...p)
    tmp.scale.set(...sc)
    if (rot.isQuaternion) tmp.quaternion.copy(rot)
    else tmp.rotation.set(...rot)
    tmp.updateMatrix()
    batches.get(key).instances.push([tmp.matrix.clone(), col(c)])
  }
  function line(a, b, w, c, box = false, m = 'solid') {
    const A = vec(...a),
      B = vec(...b),
      v = B.clone().sub(A),
      l = v.length()
    if (l < 1e-6) return
    put(
      box ? 'box' : 'pole',
      c,
      A.lerp(B, 0.5).toArray(),
      [w, l, w],
      new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), v.normalize()),
      m,
    )
  }
  function finish() {
    for (const { instances, type, material } of batches.values()) {
      const symbol = eco && type === 'boulder' && instances.length > 550 ? shapes.clump : shapes[type]
      const mesh = new T.InstancedMesh(symbol, mat('white', material), instances.length)
      instances.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, c)
      })
      mesh.castShadow = material !== 'glow' && instances.length < 5200
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      scene.add(mesh)
    }
    batches.clear()
  }
  function surface(size, n, fn, paint, uv = 12, zc = 0) {
    if (eco) n = Math.min(n, 72)
    const g = grid(
      n,
      n,
      (u, v) => {
        const x = (u - 0.5) * size,
          z = (v - 0.5) * size + zc
        return [x, fn(x, z), z]
      },
      paint,
      uv,
    )
    return add(scene, g, mat('white', 'ground'))
  }
  function light(h) {
    const day = smooth((h - 0.04) / 0.58),
      warm = exp(-((h - 0.57) ** 2) / 0.086)
    uniforms.day.value = day
    const el = h * 0.92 - 0.355,
      az = -0.52 + 0.13 * h
    const d = uniforms.lightDir.value.set(-sin(az) * cos(el), sin(el), -cos(az) * cos(el))
    const night = col('#07152f'),
      base = lerp('#d17a73', '#62b8ed', smooth((h - 0.32) / 0.67))
    uniforms.zenith.value.copy(night).lerp(base, day)
    uniforms.horizon.value
      .copy(lerp('#233455', '#ffd395', smooth(h / 0.5)))
      .lerp(col('#d5f2f3'), smooth((h - 0.53) / 0.46))
    uniforms.sunColor.value.copy(lerp('#ff7838', '#ffe4ae', h)).multiplyScalar(day)
    scene.fog.color.copy(uniforms.horizon.value).lerp(lerp('#102444', '#95c4c7', day), 0.26)
    sun.position.copy(d).multiplyScalar(25)
    sun.position.y = max(0.85, sun.position.y)
    if (id !== 'sri-pada') {
      sun.position.x = -13
      sun.position.y = max(1, 18 * day)
      sun.position.z = 9
    }
    sun.color.copy(lerp('#fef9e7', '#ffac64', warm))
    sun.intensity = day * (id === 'sri-pada' ? 3.3 : 2.34)
    hemi.color.copy(lerp('#5b7bc6', '#f1fdff', day))
    hemi.groundColor.copy(lerp('#334268', '#a2af98', day))
    hemi.intensity = 0.54 + day * 1.22
  }
  scene.fog = new T.FogExp2(0xabcde7, 0.037)
  const s = {
    id,
    scene,
    animate,
    mat,
    put,
    line,
    surface,
    r,
    shapes,
    shared,
    uniforms,
    eco,
    finish,
    sun,
    hemi,
    light,
    frames: [],
    marks: [],
    base: [0, 1, 0, 10, 0, 0.16],
  }
  const sky = add(
    scene,
    new T.SphereGeometry(182, 36, 22),
    shader(s, skyFrag, '', {}, { side: T.BackSide, depthWrite: false }),
  )
  sky.castShadow = false
  sky.renderOrder = -4
  s.update = (time, state = {}) => {
    uniforms.time.value = time
    light(state.sky ?? 0.94)
    for (const f of animate) f(time, state)
  }
  s.free = () => {
    dispose(scene)
    Object.values(shapes).forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    t.dispose()
  }
  return s
}
export function distanceHills(s, height = 5, base = -1) {
  for (let j = 0; j < 3; j++) {
    const radius = 15 + 12 * j
    const g = grid(
      s.eco ? 92 : 240,
      s.eco ? 3 : 9,
      (u, v) => {
        let a = u * TAU,
          x = sin(a),
          z = cos(a),
          f = fb(x * 4 + j * 16, z * 4)
        let y = base + height * (0.14 + f * 0.94 + j * 0.17)
        const k = radius + v * 5 + f * 6
        return [x * k, mix(-7, y, v), z * k]
      },
      (x, y, z, u, v) => lerp('#183e37', '#45695b', v * noise(x, z)),
      11,
    )
    const o = add(s.scene, g, s.mat('white', 'ground'))
    o.castShadow = false
  }
}
export function mist(s, y, size = 55, amount = 0.62) {
  const frag = `
 uniform float strength;
 void main(){
 vec2 uv=wp.xz*.037;
 float f=grain(uv+time*.0028)*.68+grain(uv*2.-time*.002)*.32;
 vec3 shade=mix(zenith,horizon,.65)+sunColor*.19;
 vec3 c=mix(shade,vec3(1.),day*smoothstep(.68,1.,f)*.55);
 float d=length(wp.xz);
 gl_FragColor=vec4(c,smoothstep(.57,.93,f)*strength*smoothstep(0.,3.,d));`
  for (let i = 0; i < (s.eco ? 2 : 4); i++) {
    let o = add(
      s.scene,
      new T.PlaneGeometry(size, size),
      shader(
        s,
        frag,
        '',
        { strength: { value: amount } },
        { transparent: true, depthWrite: false, side: T.DoubleSide },
      ),
      [0, y + i * 0.31, 0],
    )
    o.rotation.x = -PI / 2
  }
}
export function water(s, y = 0, c = '#137d82', size = 68, amp = 0.04, center = [0, 0]) {
  const frag = `
 uniform vec3 tint;
 uniform float power;
 void main(){
 vec2 p=wp.xz;
 float k=grain(p*.13+vec2(time*.021,time*.006))+grain(p*.34+vec2(-time*.008,time*.03))*.49;
 vec3 v=normalize(cameraPosition-wp);
 vec3 n=normalize(vec3(.07*sin(3.*p.x+k*14.),1.,.17*cos(p.y*3.5+time+k*6.)+.25*(k-1.2)));
 vec3 reflectSky=reflect(-v,n);
 float fr=pow(1.-abs(dot(n,v)),3.);
 float spot=max(dot(reflectSky,lightDir),0.);
 vec3 a=tint*(.2+.78*day)*(.58+.4*k);
 a=mix(a,horizon,fr*.68+.08);
 a+=sunColor*(pow(spot,12.)*.46+pow(spot,180.)*.8);
 a=mix(a,horizon,smoothstep(12.,42.,distance(wp,cameraPosition)));
 gl_FragColor=vec4(a,1.);`
  const vert =
    'pt.y+= (sin(pt.x*2.4+time)*.29+sin(pt.z*2.5+time*1.46)*.6+.2*sin(pt.x*3.6+pt.z*4.4-time))*' +
    amp.toFixed(3) +
    ';'
  const g = new T.PlaneGeometry(size, size, s.eco ? 37 : 108, s.eco ? 37 : 108)
  g.rotateX(-PI / 2)
  const m = shader(s, frag, vert, { tint: { value: col(c) }, power: { value: amp } }, { side: T.DoubleSide })
  const o = add(s.scene, g, m, [center[0], y, center[1]])
  o.castShadow = false
  return o
}
export function particles(s, count, c, size, fn, opacity = 0.52) {
  const g = new T.BufferGeometry(),
    a = new T.BufferAttribute(new Float32Array(count * 3), 3)
  g.setAttribute('position', a)
  const m = new T.PointsMaterial({ color: c, size, depthWrite: false, transparent: true, opacity })
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.a*=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));',
    )
  }
  const o = new T.Points(g, m)
  s.scene.add(o)
  o.frustumCulled = false
  s.animate.push((t, state) => {
    for (let i = 0; i < count; i++) a.setXYZ(i, ...fn(i, t, state))
    a.needsUpdate = true
  })
  return o
}
export function tree(s, x, y, z, h = 2, kind = 'tree', c = '#42733c') {
  const { put, line, r } = s
  if (kind === 'palm') {
    let dx = (r() - 0.5) * h * 0.4,
      dz = (r() - 0.5) * h * 0.3
    let last = [x, y, z]
    for (let j = 1; j <= 7; j++) {
      const f = j / 7,
        p = [x + dx * sin(f * 1.8), y + h * f, z + dz * f]
      line(last, p, h * (0.026 - 0.009 * f), j % 2 ? '#8c7052' : '#73503b', false, 'stem')
      last = p
    }
    for (let j = 0; j < 11; j++) {
      const a = j * 2.399 + dx,
        up = 0.56 - 0.07 * j,
        l = h * (0.28 + 0.15 * r()),
        base = last
      for (let k = 0; k < 9; k++) {
        const f = (k + 0.45) / 9
        const p = [
          base[0] + l * f * cos(a),
          base[1] + l * (f * up + 0.39 * sin(PI * f)),
          base[2] + l * f * sin(a),
        ]
        put(
          'leaf',
          lerp('#193e25', '#83af45', 0.25 + 0.5 * r()),
          p,
          [l * 0.106, l * 0.026, l * (0.042 + 0.12 * sin(f * PI))],
          [0, -a, Math.atan(up + 1.22 * cos(PI * f)), 'YXZ'],
          'stem',
        )
      }
    }
    return
  }
  if (kind === 'pine') {
    put('pole', '#5d4934', [x, y + h * 0.39, z], [h * 0.034, h * 0.78, h * 0.034])
    for (let i = 0; i < 5; i++)
      put(
        'cone',
        col(c).multiplyScalar(0.77 + i * 0.09),
        [x, y + h * (0.46 + i * 0.11), z],
        [h * (0.24 - i * 0.03), h * 0.48, h * (0.24 - i * 0.03)],
        undefined,
        'stem',
      )
    return
  }
  let w = h * (kind === 'bush' ? 0.74 : 0.36),
    b = y + h * 0.73
  if (kind !== 'bush') line([x, y - 0.06, z], [x, b, z], h * 0.053, '#664533', false, 'stem')
  for (let i = 0; i < (kind === 'bush' ? 4 : 8); i++) {
    let a = 2.4 * i,
      d = w * 0.68 * r(),
      p = [x + d * cos(a), b + w * (r() - 0.45), z + d * sin(a)]
    if (i < 3 && kind !== 'bush') line([x, y + 0.39 * h, z], p, h * 0.024, '#564331', false, 'stem')
    let k = w * (0.42 + r() * 0.36)
    const shade = col(c).multiplyScalar(0.59 + 0.69 * r()),
      ky = k * (0.68 + 0.48 * r()),
      rot = [r(), r(), r()]
    if (!s.eco || i < (kind === 'bush' ? 2 : 4))
      put(
        'rock',
        shade,
        p,
        [k, ky, k].map((v) => v * (s.eco ? 1.12 : 1)),
        rot,
        'canopy',
      )
    // Dense leaf silhouettes along the lit crowns without a draw call per leaf.
    if (i < (s.eco ? 2 : 4) && k > 0.095 && Math.abs(x) < 8.5 && Math.abs(z) < 9) {
      const n = s.eco ? 9 : 22
      for (let j = 0; j < n; j++) {
        const a = j * 2.39996 + i,
          t = (j + 0.5) / n,
          radius = sqrt(1 - t * t)
        const size = k * (0.135 + 0.113 * noise(t * 7, a))
        put(
          'leaf',
          shade.clone().multiplyScalar(0.92 + 0.52 * t),
          [p[0] + k * radius * cos(a), p[1] + ky * t, p[2] + k * radius * sin(a)],
          [size, size * 0.14, size * 0.38],
          [0.4, -a, 0.18 + 0.45 * sin(a), 'YXZ'],
          'stem',
        )
      }
    }
  }
}
export function meadow(s, n, w, zlow, zhigh, fn, skip = () => false, scale = 0.25) {
  const { r, put } = s
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * w,
      z = mix(zlow, zhigh, r()),
      y = fn(x, z)
    if (skip(x, y, z)) continue
    const h = scale * (0.44 + r()),
      c = lerp('#38632d', '#b4b34f', r())
    for (let j = 0; j < 4; j++)
      put(
        'leaf',
        c,
        [x + (r() - 0.5) * h, y + h * 0.36, z + (r() - 0.5) * h],
        [h * 0.068, h * 0.62, h * 0.051],
        [r() - 0.6, r(), r() - 0.5],
      )
  }
}
export function ripple(s, x, y, z, w, phase = 0) {
  const m = new T.MeshBasicMaterial({
    color: '#faffed',
    transparent: true,
    opacity: 0.47,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const o = add(s.scene, new T.RingGeometry(0.97, 1, 54), m, [x, y, z])
  o.rotation.x = -PI / 2
  s.animate.push((t) => {
    let f = (t * 0.58 + phase) % 1
    o.scale.setScalar(0.03 + f * w)
    m.opacity = 0.6 * (1 - f)
  })
  return o
}
