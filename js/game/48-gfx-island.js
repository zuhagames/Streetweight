// ---------- GFX, the part that needs the island: sea, grass, wind, draw distance ----------
cullStep = function () {
  const v = GP.view,
    l = GP.lay,
    sh = Math.min(v, SUNS.length && GP.sm.length > 2 ? 320 : GP.ext[GP.ext.length - 1] * 2);
  for (const c of CHUNKS) {
    const d = Math.hypot(c.x - C.position.x, c.z - C.position.z) - c.r;
    c.m.visible = d < (c.lay ? l : v);
    if (c.sh === undefined) c.sh = c.m.castShadow;
    if (c.sh) c.m.castShadow = d < (c.lay ? Math.min(l, 34) : sh);
  }
};
sea = function () {
  const d = new Uint8Array(HNX * HNZ * 4);
  for (let k = 0; k < TH.length; k++) {
    d[k * 4] = cl((SEA - TH[k]) / 6, 0, 1) * 255;
    d[k * 4 + 1] = cl((TH[k] - SEA + 1) * 127, 0, 255);
    d[k * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, HNX, HNZ, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      t: { value: 0 },
      tH: { value: t },
      sd: { value: SD },
      fc: { value: S.fog.color },
      dnk: DNSKY.n,
      mdir: DNSKY.m,
    },
    vertexShader:
      'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `precision highp float;uniform float t;uniform sampler2D tH;uniform vec3 sd,fc;varying vec3 w;${SKYGLSL}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float wv(vec2 p,float fa){mat2 m=mat2(.8,.6,-.6,.8);float a=n(p*.16+t*vec2(.16,.07))*1.5;p=m*p;a+=n(p*.42-t*vec2(.22,.30))*.62;p=m*p;a+=n(p*1.1+t*vec2(.5,-.35))*.24*(1.-fa*.7);p=m*p;a+=n(p*2.9+t*vec2(-.7,.8))*.085*(1.-fa);return a;}
void main(){vec2 p=w.xz;float di=length(cameraPosition-w),fa=clamp(di/170.,0.,1.),e=.10+di*.0035;float a=wv(p,fa),b=wv(p+vec2(e,0.),fa),c=wv(p+vec2(0.,e),fa);vec3 N=normalize(vec3((a-b)/e*.30,1.,(a-c)/e*.30));N=normalize(mix(N,vec3(0,1,0),clamp(di/900.,0.,.72)));
 vec3 V_=normalize(cameraPosition-w);float F=.02+.98*pow(1.-max(dot(N,V_),0.),5.);F=min(F,.92);vec2 uv=(p+vec2(${HX}.,${HZ}.))/vec2(${HX * 2}.,${HZ * 2}.);uv=uv*vec2(${HX}.,${HZ}.)/vec2(${HX + 1}.,${HZ + 1}.)+.5/vec2(${HX + 1}.,${HZ + 1}.);float d=uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.?1.:texture2D(tH,uv).r;
 vec3 deep=vec3(.010,.075,.125),sh=vec3(.07,.36,.36);vec3 col=mix(sh,deep,smoothstep(0.,.55,d));col+=vec3(.02,.12,.11)*max(0.,a-1.15)*.55;col*=1.-.74*dnk;
 vec3 r=reflect(-V_,N);r.y=abs(r.y)+.02;r=normalize(r);vec3 sk=skyBase(r,sd);col=mix(col,sk,F);float g=max(dot(r,sd),0.),gm=max(dot(r,mdir),0.);col+=vec3(1.,.85,.6)*(pow(g,420.)*9.+pow(g,60.)*.35)*(1.-dnk)+vec3(.75,.82,1.)*pow(gm,420.)*5.*dnk;
 float fo=smoothstep(.16,.0,d+(n(p*1.4+t*.4)-.5)*.1+sin(t*.8+n(p*.12)*6.)*.025);fo*=smoothstep(.35,.62,n(p*3.+t*.3)+.25);col=mix(col,vec3(1.05,1.08,1.1),fo*.8*(1.-.55*dnk));
 float cap=smoothstep(.86,1.02,n(p*.9+t*.3)*n(p*.21-t*.1)*1.6+n(p*7.+t)*.22-.11)*(1.-fa);col=mix(col,vec3(.95,1.,1.02),cap*.35*smoothstep(.2,.8,d)*(1.-.5*dnk));
 float al=mix(.5,.97,smoothstep(0.,.2,d));al=max(al,max(fo,F));col=mix(col,fc,min(.62,1.-exp(-max(di-150.,0.)/2600.)));col=mix(col,skyBase(normalize(vec3(-V_.x,.01,-V_.z)),sd),smoothstep(900.,3600.,di));gl_FragColor=vec4(col,al);}`,
  });
  WATER = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000, 1, 1).rotateX(-Math.PI / 2), m);
  WATER.position.y = SEA;
  WATER.frustumCulled = false;
  WATER.renderOrder = 1;
  S.add(WATER);
};

// ---- grass that follows the player: every blade is placed by the graphics card from one map of the island ----
window.GRASS = (() => {
  let mesh = null,
    max = 0;
  const U = {
    gC: { value: new THREE.Vector2() },
    gL: { value: 64 },
    gH: { value: null },
    gT: GFXU.t,
    gP: { value: new V() },
  };
  function maskTex() {
    const W = 4 * HX,
      HH = 4 * HZ,
      g = new Uint8Array(W * HH);
    for (let j = 0; j < HH; j++)
      for (let i = 0; i < W; i++) {
        const k = j * W + i,
          x = i / 2 - HX + 0.25,
          z = j / 2 - HZ + 0.25;
        if (SURF[k]) continue;
        const l = landD(x, z);
        if (l < 15) continue;
        const h = H(x, z),
          s = Math.hypot(H(x + 1, z) - h, H(x, z + 1) - h);
        if (s > 0.42) continue;
        g[k] = Math.round(255 * smooth01(15, 24, l) * (1 - smooth01(0.28, 0.42, s)));
      }
    for (const l of LOTS) {
      const o = l.o,
        soft = l.type == 'house' || l.type == 'church' || l.type == 'tower',
        hw = soft ? l.w / 2 + 0.25 : o.hw + 0.3,
        hd = soft ? l.d / 2 + 0.25 : o.hd + 0.3,
        cx = soft ? l.f.x : o.x,
        cz = soft ? l.f.z : o.z,
        c = soft ? l.f.c : o.c,
        s = soft ? l.f.s : o.s,
        r = Math.hypot(hw, hd) + 1;
      for (let z = cz - r; z < cz + r; z += 0.5)
        for (let x = cx - r; x < cx + r; x += 0.5) {
          const X = x - cx,
            Z = z - cz;
          if (Math.abs(X * c - Z * s) < hw && Math.abs(X * s + Z * c) < hd) {
            const i = Math.floor((x + HX) * 2),
              j = Math.floor((z + HZ) * 2);
            if (i >= 0 && j >= 0 && i < W && j < HH) g[j * W + i] = 0;
          }
        }
    }
    // everything drawn flat on the ground: paths, drives, slabs
    for (const c of CHUNKS) {
      const m = c.m;
      if (c.lay || !m.geometry.index) continue;
      const mt = Object.keys(IM).find(k => IM[k] == m.material);
      if (
        !['asphalt', 'paving', 'conc', 'planks', 'line', 'rock', 'plain', 'wood', 'tiles', 'lamI', 'tileI'].includes(mt)
      )
        continue;
      const p = m.geometry.attributes.position.array,
        n = m.geometry.attributes.normal.array;
      for (let v = 0; v + 11 < p.length; v += 12) {
        if (n[v + 1] < 0.8) continue;
        const ax = p[v],
          az = p[v + 2],
          y = p[v + 1];
        if (y - H(ax, az) > 0.6) continue;
        const ux = p[v + 3] - ax,
          uz = p[v + 5] - az,
          wx = p[v + 9] - ax,
          wz = p[v + 11] - az,
          lu = Math.hypot(ux, uz),
          lw = Math.hypot(wx, wz);
        if (lu * lw < 0.04 || lu * lw > 4000) continue;
        const nu = Math.ceil(lu * 3),
          nw = Math.ceil(lw * 3);
        for (let a = 0; a <= nu; a++)
          for (let b = 0; b <= nw; b++) {
            const x = ax + (ux * a) / nu + (wx * b) / nw,
              z = az + (uz * a) / nu + (wz * b) / nw,
              i = Math.floor((x + HX) * 2),
              j = Math.floor((z + HZ) * 2);
            if (i >= 0 && j >= 0 && i < W && j < HH) g[j * W + i] = 0;
          }
      }
    }
    // no grass on the dirt of the MX park (65-mx-park.js)
    if (window.MXPARK)
      for (const T of MXPARK.tracks)
        for (const [px, pz] of T.pts)
          for (let dz = -T.hw - 1; dz <= T.hw + 1; dz += 0.5)
            for (let dx = -T.hw - 1; dx <= T.hw + 1; dx += 0.5) {
              if (dx * dx + dz * dz > (T.hw + 1) ** 2) continue;
              const i = Math.floor((px + dx + HX) * 2),
                j = Math.floor((pz + dz + HZ) * 2);
              if (i >= 0 && j >= 0 && i < W && j < HH) g[j * W + i] = 0;
            }
    const GW = 2 * HX,
      GH = 2 * HZ,
      d = new Float32Array(GW * GH * 4);
    for (let j = 0; j < GH; j++)
      for (let i = 0; i < GW; i++) {
        const k = (j * GW + i) * 4,
          a = j * 2 * W + i * 2,
          x = i - HX + 0.5,
          z = j - HZ + 0.5;
        d[k] = H(x, z);
        d[k + 1] = Math.min(g[a], g[a + 1], g[a + W], g[a + W + 1]) / 255;
        d[k + 2] = fbm(x / 26 + 3, z / 26 + 7);
        d[k + 3] = 1;
      }
    const t = new THREE.DataTexture(d, GW, GH, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = R.getContext().getExtension('OES_texture_float_linear')
      ? THREE.LinearFilter
      : THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }
  function make(n) {
    if (mesh) {
      S.remove(mesh);
      mesh.geometry.dispose();
      mesh = null;
    }
    if (!n || !LOTS.length) return;
    if (!U.gH.value) U.gH.value = maskTex();
    max = n;
    const pos = [],
      nor = [],
      idx = [];
    for (let b = 0; b < 3; b++) {
      const a = b * 2.1 + 0.4,
        c = Math.cos(a),
        s = Math.sin(a),
        ox = Math.cos(b * 2.3) * 0.07,
        oz = Math.sin(b * 2.3) * 0.07,
        hh = 0.75 + (0.25 * ((b * 7) % 3)) / 2,
        k = pos.length / 3;
      for (const [w, y] of [
        [-0.5, 0],
        [0.5, 0],
        [-0.36, 0.5],
        [0.36, 0.5],
        [0, 1],
      ]) {
        pos.push(ox + c * w * 0.017, y * hh, oz + s * w * 0.017);
        nor.push(c, b, s);
      }
      idx.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    const o = new Float32Array(n * 4),
      r = rngOf(99);
    for (let i = 0; i < o.length; i++) o[i] = r();
    g.setAttribute('off', new THREE.InstancedBufferAttribute(o, 4));
    g.instanceCount = n;
    U.gL.value = n < 20000 ? 34 : n < 60000 ? 46 : n < 100000 ? 58 : 72;
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide });
    m.envMapIntensity = 0.55;
    m.defines = { SUN_CHEAP: '' }; // a few shadow taps for grass: thousands of blades overlap on every pixel
    m.onBeforeCompile = q => {
      Object.assign(q.uniforms, U);
      q.vertexShader =
        'attribute vec4 off;uniform vec2 gC;uniform float gL,gT;uniform sampler2D gH;uniform vec3 gP;varying vec3 vG;\n' +
        q.vertexShader
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(normal.x*.25,1.,normal.z*.25));')
          .replace(
            '#include <begin_vertex>',
            `
vec2 gb=mod(off.xy*gL-gC+gL*.5,gL)-gL*.5+gC;vec4 hm=texture2D(gH,(gb+vec2(${HX}.,${HZ}.))/vec2(${HX * 2}.,${HZ * 2}.));float di=length(gb-cameraPosition.xz),fd=1.-smoothstep(gL*.30,gL*.49,di);
float tall=mix(.6,1.5,smoothstep(.35,.75,hm.b))*mix(.55,1.25,off.z)*.145*smoothstep(.35,.9,hm.g)*fd,an=off.w*6.2832;mat2 ro=mat2(cos(an),-sin(an),sin(an),cos(an));
vec3 transformed=vec3(0.);float wd=1.+di*.07;vec2 q2=ro*(position.xz*wd);float y_=position.y;float gu=sin(gT*1.7+gb.x*.35+gb.y*.22)*.5+sin(gT*3.9+gb.x*1.3+off.w*9.)*.22;vec2 bend=(vec2(.8,.45)*(gu*.35+.18)+ro*vec2(.35,0.)*off.z)*y_*y_*tall;
vec2 aw=gb-gP.xz;float pd=length(aw);bend+=aw/max(pd,.05)*smoothstep(.75,.15,pd)*y_*.16;
transformed=vec3(gb.x+q2.x+bend.x,hm.r-.045+y_*tall*(1.-.25*smoothstep(.75,.15,pd)),gb.y+q2.y+bend.y);if(tall<.012)transformed=vec3(0.,-50.,0.);vG=vec3(y_,off.z,hm.b);`
          );
      q.fragmentShader =
        'varying vec3 vG;\n' +
        q.fragmentShader
          .replace(
            '#include <map_fragment>',
            'diffuseColor.rgb=mix(vec3(.075,.12,.030),mix(vec3(.15,.235,.05),vec3(.27,.31,.10),vG.y*.45+vG.z*.45),vG.x);'
          )
          .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');
    };
    mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    S.add(mesh);
    API.mesh = mesh;
  }
  const API = {
    setCount(n) {
      if (n != max || !mesh)
        try {
          make(n);
          max = n;
        } catch (e) {
          console.error('grass', e);
        }
    },
    step() {
      if (!mesh) return;
      mesh.visible = P.p.x < 600;
      U.gC.value.set(C.position.x, C.position.z);
      U.gP.value.copy(P.inCar ? new V(0, -99, 0) : P.p);
    },
    mesh: null,
  };
  return API;
})();
{
  const ar = aimSuns;
  aimSuns = function () {
    GRASS.step();
    ar();
  };
}
// the sky dome must stay inside the camera far plane: the short test-yard distance (900 m) would clip a 3.9 km dome and leave a black sky
{
  const ar2 = aimSuns;
  aimSuns = function () {
    ar2();
    const sk = Math.min(26, Math.max(1, C.far / 170));
    if (Math.abs(sky.scale.x - sk) > 0.001) sky.scale.setScalar(sk);
  };
}

// ---- leaves move in the wind and let some sun through ----
{
  const mm = makeMats;
  makeMats = function () {
    mm();
    for (const k of ['leaf', 'palm', 'grassc']) {
      const m = IM[k],
        ob = m.onBeforeCompile;
      m.onBeforeCompile = q => {
        ob(q);
        q.uniforms.gT = GFXU.t;
        q.vertexShader =
          'uniform float gT;\n' +
          q.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n{float a=position.x*.6+position.z*.5;float k_=' +
              (k == 'grassc' ? '.02' : '.045') +
              ';transformed.x+=(sin(gT*1.5+a)+.5*sin(gT*3.7+a*2.3+position.y*2.))*k_;transformed.z+=cos(gT*1.2+a*1.3)*k_*.7;transformed.y+=sin(gT*2.6+a*3.)*k_*.3;}'
          );
        q.fragmentShader = q.fragmentShader.replace(
          '#include <lights_fragment_end>',
          '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{float bk=pow(max(dot(-normalize(vViewPosition)*-1.,-directionalLights[0].direction),0.),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*bk*vec3(.5,.6,.2)*.35;}\n#endif'
        );
      };
      m.envMapIntensity = 0.6;
      const ck = m.customProgramCacheKey;
      m.customProgramCacheKey = () => ck() + 'w';
      m.roughness = 0.75;
    }
    // rooms get their light from lamps and windows, not from the open sky
    for (const k in IM) if (/I$/.test(k)) IM[k].envMapIntensity = 0.35;
    for (const k in IM) if (IM[k].isMeshStandardMaterial && !IM[k].transparent) IM[k].shadowSide = THREE.DoubleSide;
    IM.asphalt.envMapIntensity = 0.45;
    IM.asphalt.color = lum(1.9);
    IM.glass.envMapIntensity = 1.1;
    IM.glass.opacity = 0.2;
    IM.metal.envMapIntensity = 1;
    IM.paint.envMapIntensity = 0.8;
  };
}
{
  const bw = buildWorld;
  buildWorld = async function (A) {
    await bw(A);
    S.fog.color.setRGB(0.6, 0.76, 0.95);
    S.fog.near = 150;
    S.fog.far = 2600;
    C.far = 4200;
    C.updateProjectionMatrix();
    sky.scale.setScalar(26);
    gfxApply();
    GRASS.setCount(GP.grass);
  };
}
