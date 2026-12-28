// 描画の土台：カメラ、日ざしと影、空、床への映り込み、重いときの自動調整
import * as T from '../vendor/three.js';
import { U, buildStatic, canvasTex } from './mats.js';
import { Build } from './build.js';

export class View {
  constructor(canvas){
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .92; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(64, 1, .025, 120); this.cam.rotation.order = 'YXZ'; this.scene.add(this.cam);
    const s = this.sun = new T.DirectionalLight(0xffffff, 1); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0004; s.shadow.normalBias = .018; this.scene.add(s, s.target);
    this.cubeRT = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.cube = new T.CubeCamera(.05, 100, this.cubeRT); this.scene.add(this.cube);
    this.q = 1; this.maxDpr = Math.min(devicePixelRatio || 1, 2); this.ft = 16; this.fr = 0; this.shadowEvery = 2; this.resize();
    // 空
    const sky = this.sky = new T.Mesh(new T.SphereGeometry(100, 24, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, s: { value: new T.Vector3() }, uTime: U.uTime },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 a,b,s; uniform float uTime;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(b,a,pow(y,.5)); vec2 p=v.xz/(y+.18)*1.5+uTime*.004; float f=n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*9.)*.08; float k=smoothstep(.5,.78,f)*smoothstep(.02,.2,y); c=mix(c,vec3(1.5,1.48,1.42),k*.85); c+=vec3(1.,.85,.6)*pow(max(dot(v,s),0.),180.)*3.; gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); sky.frustumCulled = false; sky.renderOrder = -1; this.scene.add(sky);
    this.world = null;
  }
  async load(mod, name){
    if (this.world){ this.scene.remove(this.world); this.world.traverse(o => { o.geometry?.dispose(); if (o.material?.map && !o.material.map.userData.keep) o.material.map.dispose(); o.material?.dispose?.(); o.skeleton?.dispose(); }); }
    const B = this.B = new Build(7); mod.layout(B);
    const pr = canvasTex(1024, 1024, (g, w) => mod.prints(g, w/4)), root = await buildStatic(B, name, pr); this.world = new T.Group(); this.world.add(root); this.scene.add(this.world); this.probeAt = root.userData.probeAt;
    const L = mod.LIGHT, d = new T.Vector3(...L.dir).normalize(); this.sunDir = d; this.r.toneMappingExposure = L.exp || 1; const m = Math.max(...L.sun); this.sun.color.setRGB(L.sun[0]/m, L.sun[1]/m, L.sun[2]/m); this.sun.intensity = m*Math.PI;
    this.sky.material.uniforms.a.value.setRGB(...L.zen); this.sky.material.uniforms.b.value.setRGB(...L.hor); this.sky.material.uniforms.s.value.copy(d); this.sky.position.set(0, 0, 0);
    this.scene.fog = name === 'town' ? new T.Fog(new T.Color(.80, .87, .93), 26, 90) : null; this.name = name;
    const b = mod.BOUNDS; U.uEMin.value.set(...b.min); U.uEMax.value.set(...b.max); U.uEPos.value.set(...b.eye); this.bounds = b; this.shadowSpan = name === 'home' ? 7.2 : 9;
    return B;
  }
  sunAt(x, y, z){ // その点に日ざしが届くか（自分の手の明るさに使う）
    const d = this.sunDir; if (this.name === 'home'){ const k = (3.5-z)/d.z, X = x+d.x*k, Y = y+d.y*k; return X > -3.4 && X < .4 && Y < 2.1 ? 1 : 0; } if (this.name === 'mall'){ const k = (3.65-y)/d.y, X = x+d.x*k, Z = z+d.z*k; return Math.abs(X) < 7.4 && Z > -2.1 && Z < 2.9 ? .85 : 0; } return z > 2.2 || (x > -8 && x < -2) ? .55 : .9; }
  bakeEnv(hide = []){ // 床への映り込み用に、まわりを1回だけ写しとる
    hide.forEach(o => o.visible = false); this.aim(new T.Vector3(...this.bounds.eye)); U.uEnv.value = null; const f = this.scene.fog; this.scene.fog = null; this.r.shadowMap.needsUpdate = true; this.cube.position.set(...this.bounds.eye); this.cube.update(this.r, this.scene); U.uEnv.value = this.cubeRT.texture; this.scene.fog = f; hide.forEach(o => o.visible = true); }
  aim(p){ // 影をつくる範囲を、子どものまわりに合わせる
    const s = this.sun, k = this.shadowSpan, c = s.shadow.camera; if (c.right !== k){ c.left = c.bottom = -k; c.right = c.top = k; c.near = 1; c.far = 40; c.updateProjectionMatrix(); }
    const cx = this.name === 'home' ? 0 : Math.round(p.x/1)*1, cz = this.name === 'home' ? 0 : this.name === 'mall' ? Math.round(p.z) : -.5; s.target.position.set(cx, 0, cz); s.position.copy(s.target.position).addScaledVector(this.sunDir || new T.Vector3(0,1,0), 20); s.target.updateMatrixWorld(); }
  fov(){ const a = innerWidth/innerHeight; return a >= 1.2 ? 62 : Math.min(84, 2*Math.atan(Math.tan(31*Math.PI/180)*1.0/Math.max(.2, a)*.86)*180/Math.PI); }
  resize(){ const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.maxDpr*this.q); this.r.setSize(w, h, false); this.cam.aspect = w/h; this.baseFov = this.fov(); this.cam.fov = this.baseFov; this.cam.updateProjectionMatrix(); }
  render(dt){
    this.fr++; if (this.fr % this.shadowEvery === 0) this.r.shadowMap.needsUpdate = true; this.sky.position.copy(this.cam.position); this.r.render(this.scene, this.cam);
    if (dt > 0 && dt < .2){ this.ft += (dt*1000 - this.ft)*.04; if (this.fr % 45 === 0 && this.fr > 60){ // 重いときは細かさを下げ、軽ければ戻す
      if (this.ft > 21 && this.q > .5){ this.q = Math.max(.5, this.q - .12); if (this.q < .8) this.shadowEvery = 3; this.resize(); } else if (this.ft < 14 && this.q < 1){ this.q = Math.min(1, this.q + .06); this.resize(); } } }
  }
}
