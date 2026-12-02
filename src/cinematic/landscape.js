// Approved V6 scene geometry, shaders and camera paths.
export function createLandscape(canvas, kind) {
  // Original procedural WebGL scene. No external assets or dependencies.
  const gl = canvas.getContext("webgl", { antialias: true });
  if (!gl) throw Error("WebGL unavailable");
  const vs = `attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat4 m;uniform float plant,time;varying vec3 pos,nor,col;void main(){pos=p;pos.x+=plant*max(p.y-.2,0.)*.025*sin(time*1.4+p.z*.48+p.x*.7);pos.z+=plant*max(p.y-.3,0.)*.017*cos(time*1.1+p.x*.55);nor=n;col=c;gl_Position=m*vec4(pos,1.);}`;
  const fs = `precision highp float;varying vec3 pos,nor,col;uniform vec3 eye;uniform float haze,plant;void main(){vec3 sun=normalize(vec3(-.65,.36,-.5));vec3 normal=normalize(nor);float d=mix(max(dot(normal,sun),0.),abs(dot(normal,sun)),plant);vec3 v=normalize(eye-pos);float spec=pow(max(dot(reflect(-sun,normal),v),0.),48.);float canopy=(1.-smoothstep(.0,2.5,pos.y))*plant;float grain=fract(sin(dot(floor(pos*70.),vec3(12.9898,78.233,41.71)))*43758.5453);float light=mix(.44+d*.92, .70+d*.16,haze);float leafLight=(.42+d*1.15*(1.-haze)+haze*.53)*(1.-canopy*mix(.62,.18,haze));float rowShadow=smoothstep(.06,.2,abs(fract((pos.x+pos.y*.9)/1.85)-.5));leafLight*=mix(.74+.26*rowShadow,1.,haze);float wall=step(abs(normal.y),.15)*step(.29,col.r)*step(.19,col.g)*(1.-plant);float mortar=step(.93,fract(pos.y*7.5));float joint=step(.96,fract((pos.x+pos.z)*2.8+floor(pos.y*7.5)*.5));float detail=1.-wall*max(mortar,joint)*.16;vec3 lit=col*mix(light,leafLight,plant)*(.94+grain*.12)*detail+vec3(1.,.76,.42)*spec*.55*(1.-haze*.55);float f=1.-exp(-length(eye-pos)*(.0014+.0048*haze));vec3 fog=mix(vec3(.48,.60,.65),vec3(.68,.53,.39),haze);gl_FragColor=vec4(mix(lit,fog,f),1.);}`;
  function program(v, f) {
    let q = gl.createProgram();
    for (let [t, s] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      let a = gl.createShader(t);
      gl.shaderSource(a, s);
      gl.compileShader(a);
      if (!gl.getShaderParameter(a, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(a));
      gl.attachShader(q, a);
    }
    gl.linkProgram(q);
    if (!gl.getProgramParameter(q, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(q));
    return q;
  }
  const prog = program(vs, fs),
    sky = program(
      `attribute vec2 p;varying vec2 uv;void main(){uv=p;gl_Position=vec4(p,0.,1.);}`,
      `precision highp float;varying vec2 uv;uniform float haze;uniform float time;uniform float aspect;uniform float plant;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){float y=uv.y*.5+.5;vec3 top=mix(vec3(.09,.23,.34),vec3(.29,.32,.35),haze);top=mix(top,vec3(.24,.46,.65),plant*(1.-haze));vec3 bottom=mix(vec3(.68,.74,.72),vec3(.83,.65,.44),haze);vec3 c=mix(bottom,top,smoothstep(.04,.95,y));float s=length((uv-vec2(-.54,.37))*vec2(aspect,1.));c+=vec3(1.,.65,.30)*(.32*exp(-s*5.)+.8*(1.-smoothstep(.038,.044,s)))*(1.-haze*.35);float cloud=noise(vec2(uv.x*4.+time*.013,uv.y*13.))+noise(vec2(uv.x*11.,uv.y*25.))*.35;c=mix(c,vec3(.72,.60,.48),smoothstep(.65,1.12,cloud)*.23*(.4+haze));gl_FragColor=vec4(c,1.);}`,
    );
  let verts = [];
  const sub = (a, b) => a.map((x, i) => x - b[i]),
    cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ],
    norm = (a) => {
      let l = Math.hypot(...a) || 1;
      return a.map((x) => x / l);
    };
  function tri(a, b, c, col) {
    let n = norm(cross(sub(b, a), sub(c, a)));
    for (let p of [a, b, c]) verts.push(...p, ...n, ...col);
  }
  function quad(a, b, c, d, col) {
    tri(a, b, c, col);
    tri(a, c, d, col);
  }
  let seed = 78;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function ground(x, z) {
    return 0;
  }
  function box(x, y, z, w, h, d, col) {
    let a = [x - w / 2, y, z - d / 2],
      b = [x + w / 2, y, z - d / 2],
      c = [x + w / 2, y, z + d / 2],
      e = [x - w / 2, y, z + d / 2],
      A = [a[0], y + h, a[2]],
      B = [b[0], y + h, b[2]],
      C = [c[0], y + h, c[2]],
      E = [e[0], y + h, e[2]];
    quad(A, E, C, B, col);
    quad(a, b, B, A, col);
    quad(b, c, C, B, col);
    quad(c, e, E, C, col);
    quad(e, a, A, E, col);
  }

  function tube(a, b, r1, r2, col, sides = 9) {
    let axis = norm(sub(b, a)),
      u = norm(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = cross(axis, u);
    let p = (c, r, k) =>
      c.map(
        (x, i) =>
          x +
          r *
            (u[i] * Math.cos((k * 6.283) / sides) +
              v[i] * Math.sin((k * 6.283) / sides)),
      );
    for (let k = 0; k < sides; k++)
      quad(p(a, r1, k), p(b, r2, k), p(b, r2, k + 1), p(a, r1, k + 1), col);
  }
  function leaf(x, y, z, angle, len, width, col) {
    let dir = [Math.cos(angle), 0, Math.sin(angle)],
      side = [-dir[2], 0, dir[0]];
    let c = (t, w) => [
      x + dir[0] * len * t + side[0] * w,
      y + Math.sin(t * Math.PI * 0.91) * len * 0.48 - t * t * len * 0.4,
      z + dir[2] * len * t + side[2] * w,
    ];
    for (let j = 0; j < 14; j++) {
      let t = j / 14,
        q = (j + 1) / 14,
        W = (t) => width * Math.pow(Math.sin(t * Math.PI), 0.75);
      for (let sign of [-1, 1]) {
        let c0 = c(t, 0),
          c1 = c(q, 0),
          e0 = c(t, sign * W(t)),
          e1 = c(q, sign * W(q));
        e0[1] -= W(t) * (0.28 + 0.14 * Math.sin(t * 18 + angle));
        e1[1] -= W(q) * (0.28 + 0.14 * Math.sin(q * 18 + angle));
        quad(
          c0,
          c1,
          e1,
          e0,
          col.map((v, i) => v * (sign === 1 ? 1.04 : 0.88)),
        );
        let v0 = c(t, sign * W(t) * 0.055),
          v1 = c(q, sign * W(q) * 0.055);
        v0[1] += 0.003;
        v1[1] += 0.003;
        let m0 = c(t, 0),
          m1 = c(q, 0);
        m0[1] += 0.003;
        m1[1] += 0.003;
        quad(m0, m1, v1, v0, [0.31, 0.43, 0.13]);
      }
    }
  }
  function ellipsoid(x, y, z, rx, ry, rz, col) {
    let point = (u, v) => [
      x + rx * Math.sin(v) * Math.cos(u),
      y + ry * Math.cos(v),
      z + rz * Math.sin(v) * Math.sin(u),
    ];
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 9; k++)
        quad(
          point((k * 6.283) / 9, (j * Math.PI) / 5),
          point(((k + 1) * 6.283) / 9, (j * Math.PI) / 5),
          point(((k + 1) * 6.283) / 9, ((j + 1) * Math.PI) / 5),
          point((k * 6.283) / 9, ((j + 1) * Math.PI) / 5),
          col,
        );
  }
  if (kind === "plant") {
    for (let z = -38; z < 12; z += 2)
      for (let x = -22; x < 22; x += 2) {
        let q = rand() * 0.035;
        quad(
          [x, 0, z],
          [x, 0, z + 2],
          [x + 2, 0, z + 2],
          [x + 2, 0, z],
          [0.19 + q, 0.14 + q, 0.075 + q],
        );
      }
    for (let row = 0; row < 12; row++)
      for (let i = 0; i < 19; i++) {
        let x = 2 + (row - 3) * 1.85 + (rand() - 0.5) * 0.4,
          z = -i * 1.6 + rand() * 0.25,
          h = 2.5 + rand() * 0.7;
        if (x < 0.8 && x > -0.8) continue;
        tube([x, 0, z], [x, h, z], 0.039, 0.024, [0.26, 0.39, 0.095]);
        for (let k = 0; k < 6; k++) {
          let y = 0.35 + k * h * 0.125,
            ang = k * 2.45 + row * 0.7;
          leaf(x, y, z, ang, 1.05 + rand() * 0.7, 0.13 + rand() * 0.045, [
            0.13 + rand() * 0.07,
            0.33 + rand() * 0.12,
            0.07 + rand() * 0.03,
          ]);
        }
        if (i < 9) {
          let yy = h * 0.55,
            az = row * 2.1 + i * 0.8;
          let xx = x + Math.cos(az) * 0.11,
            zz = z + Math.sin(az) * 0.11;
          tube(
            [xx, yy - 0.05, zz],
            [xx + Math.cos(az) * 0.12, yy + 0.36, zz + Math.sin(az) * 0.12],
            0.08,
            0.035,
            [0.26, 0.43, 0.11],
            8,
          );
        }
        for (let k = 0; k < 7; k++) {
          let angle = (k * 6.283) / 7;
          tube(
            [x, h - 0.05, z],
            [
              x + Math.cos(angle) * 0.24,
              h + 0.28 + rand() * 0.16,
              z + Math.sin(angle) * 0.24,
            ],
            0.012,
            0.006,
            [0.67, 0.52, 0.24],
          );
        }
      }
  } else {
    for (let z = -155; z < 25; z += 4)
      for (let x = -65; x < 65; x += 4) {
        let q = rand() * 0.03;
        quad(
          [x, 0, z],
          [x, 0, z + 4],
          [x + 4, 0, z + 4],
          [x + 4, 0, z],
          [0.19 + q, 0.23 + q, 0.17 + q],
        );
      }
    box(0, 0.015, -60, 13, 0.03, 170, [0.15, 0.17, 0.18]);
    for (let z = -138; z < 18; z += 9)
      box(0, 0.052, z, 0.14, 0.01, 3.5, [0.69, 0.6, 0.42]);
    for (let z of [-12, -33, -57, -82])
      for (let x = -5.5; x < 6; x += 1.1)
        box(x, 0.054, z, 0.55, 0.01, 2.4, [0.65, 0.65, 0.58]);
    for (let side of [-1, 1]) {
      box(side * 6.65, 0.04, -60, 0.17, 0.12, 170, [0.69, 0.65, 0.58]);
      for (let z = -122; z < 10; z += 15) {
        let x = side * 7.45;
        tube([x, 0.12, z], [x, 4.25, z], 0.065, 0.045, [0.16, 0.2, 0.2], 8);
        tube(
          [x, 4.25, z],
          [x - side * 0.85, 4.45, z],
          0.045,
          0.035,
          [0.16, 0.2, 0.2],
          8,
        );
        box(x - side * 0.9, 4.32, z, 0.35, 0.13, 0.55, [0.54, 0.52, 0.41]);
      }
      for (let z = -112; z < 10; z += 22) {
        let x = side * 9.0;
        box(x, 0.12, z, 1.05, 0.16, 0.55, [0.3, 0.24, 0.17]);
        box(x, 0.28, z, 0.94, 0.47, 0.08, [0.38, 0.29, 0.19]);
        box(x - 0.39, 0.04, z, 0.09, 0.21, 0.48, [0.18, 0.2, 0.2]);
        box(x + 0.39, 0.04, z, 0.09, 0.21, 0.48, [0.18, 0.2, 0.2]);
      }
    }
    for (let side of [-1, 1]) {
      box(side * 8, 0.03, -60, 2.7, 0.13, 170, [0.5, 0.48, 0.42]);
      for (let j = 0; j < 14; j++) {
        let z = 3 - j * 10.5,
          x = side * (13 + rand() * 2),
          w = 5 + rand() * 3,
          d = 8 + rand() * 2,
          h = 5 + rand() * 8;
        let wall = [
          0.39 + rand() * 0.22,
          0.34 + rand() * 0.16,
          0.27 + rand() * 0.14,
        ];
        box(x, 0, z, w, h, d, wall);
        box(x, h, z, w + 0.4, 0.35, d + 0.4, [0.29, 0.27, 0.25]);
        if (j % 3 === 1)
          box(x, h + 0.35, z - 1, w * 0.37, 0.75, d * 0.28, [0.4, 0.4, 0.36]);
        let face = x - side * (w / 2 + 0.025);
        box(face, 0.1, z, 0.08, 2.35, 1.35, [0.17, 0.23, 0.25]);
        box(face - side * 0.3, 2.45, z, 0.75, 0.15, 2.5, [0.43, 0.44, 0.4]);
        for (let yy = 1.7; yy < h - 0.6; yy += 2.35)
          for (let zz = z - d * 0.35; zz < z + d * 0.42; zz += 2.1) {
            box(face, yy, zz, 0.05, 1.25, 1.0, [0.12, 0.19, 0.21]);
            box(
              face - side * 0.015,
              yy + 0.02,
              zz,
              0.07,
              0.07,
              1.12,
              [0.53, 0.49, 0.4],
            );
          }
        if (j % 2 === 0) {
          let tx = side * 9.3,
            tz = z + 3.3;
          box(tx, 0, tz, 0.25, 4.5, 0.25, [0.21, 0.15, 0.1]);
          for (let k = 0; k < 5; k++)
            ellipsoid(
              tx + (rand() - 0.5) * 1.9,
              3.7 + rand() * 1.3,
              tz + (rand() - 0.5) * 1.9,
              1.4 + rand() * 0.5,
              1.7,
              1.4,
              [0.18 + rand() * 0.06, 0.28 + rand() * 0.07, 0.13],
            );
        }
      }
    }
  }
  let buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  let count = verts.length / 9;
  let sb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sb);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  function mul(a, b) {
    let c = new Array(16).fill(0);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 4; k++) c[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k];
    return c;
  }
  function view(e, t) {
    let z = norm(sub(e, t)),
      x = norm(cross([0, 1, 0], z)),
      y = cross(z, x),
      dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
    return [
      x[0],
      y[0],
      z[0],
      0,
      x[1],
      y[1],
      z[1],
      0,
      x[2],
      y[2],
      z[2],
      0,
      -dot(x, e),
      -dot(y, e),
      -dot(z, e),
      1,
    ];
  }
  function perspective(a) {
    let f = 1 / Math.tan(Math.PI / 6),
      n = 0.2,
      F = 700;
    return [
      f / a,
      0,
      0,
      0,
      0,
      f,
      0,
      0,
      0,
      0,
      (F + n) / (n - F),
      -1,
      0,
      0,
      (2 * F * n) / (n - F),
      0,
    ];
  }
  let h = 0;
  let upperView;
  function draw(progress, haze, time, paused = false, leaf = "lower") {
    let w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5)),
      height = Math.round(
        canvas.clientHeight * Math.min(devicePixelRatio, 1.5),
      );
    if (canvas.width !== w || canvas.height !== height) {
      canvas.width = w;
      canvas.height = height;
    }
    gl.viewport(0, 0, w, height);
    h = paused ? haze : h + (haze - h) * 0.045;
    const p = progress;
    const shots =
      kind === "plant"
        ? [
            { p: 0, e: [-1.1, 1.65, 5], t: [2, 1.4, -5] },
            { p: 0.32, e: [-0.8, 1.15, 1], t: [1.4, 1.4, -5] },
            { p: 0.65, e: [0.1, 0.65, -2], t: [1.4, 2.1, -7] },
            { p: 1, e: [0.1, 0.8, -4], t: [2, 3.8, -6] },
          ]
        : [
            { p: 0, e: [-16, 16, 24], t: [0, 2, -18] },
            { p: 0.12, e: [-9, 10, 18], t: [0, 2, -26] },
            { p: 0.22, e: [-2.4, 2.8, 10], t: [0, 2, -34] },
            { p: 0.36, e: [-1.3, 2.2, -2], t: [0, 2, -28] },
            { p: 0.52, e: [-0.8, 2.15, -18], t: [0.05, 2, -48] },
            { p: 0.68, e: [-0.35, 2.12, -34], t: [0.08, 2, -70] },
            { p: 0.84, e: [-0.05, 2.1, -52], t: [0.12, 2, -92] },
            { p: 1, e: [0.15, 2.1, -72], t: [0.15, 2, -116] },
          ];
    let k = 0;
    while (k < shots.length - 2 && p > shots[k + 1].p) k++;
    let a0 = shots[k],
      b0 = shots[k + 1],
      f = Math.max(0, Math.min(1, (p - a0.p) / (b0.p - a0.p)));
    f = f * f * (3 - 2 * f);
    let e = a0.e.map((v, i) => v + (b0.e[i] - v) * f),
      t = a0.t.map((v, i) => v + (b0.t[i] - v) * f);
    if (kind === "plant") {
      const targetView = leaf === "upper" ? 1 : 0;
      upperView = paused || upperView === undefined
        ? targetView
        : upperView + (targetView - upperView) * 0.18;
      // Follow the same path down the row at the height of the selected leaves.
      e[1] = 0.45 + e[1] * 0.45 + upperView * 1.15;
      t[1] = 0.72 + t[1] * 0.3 + upperView * 0.95;
    }
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(sky);
    gl.bindBuffer(gl.ARRAY_BUFFER, sb);
    let a = gl.getAttribLocation(sky, "p");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(gl.getUniformLocation(sky, "haze"), h);
    gl.uniform1f(gl.getUniformLocation(sky, "time"), time);
    gl.uniform1f(gl.getUniformLocation(sky, "aspect"), w / height);
    gl.uniform1f(gl.getUniformLocation(sky, "plant"), kind === "plant" ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (let [i, k] of ["p", "n", "c"].entries()) {
      let a = gl.getAttribLocation(prog, k);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, i * 12);
    }
    gl.uniformMatrix4fv(
      gl.getUniformLocation(prog, "m"),
      false,
      new Float32Array(mul(perspective(w / height), view(e, t))),
    );
    gl.uniform3fv(gl.getUniformLocation(prog, "eye"), e);
    gl.uniform1f(gl.getUniformLocation(prog, "haze"), h);
    gl.uniform1f(
      gl.getUniformLocation(prog, "plant"),
      kind === "plant" ? 1 : 0,
    );
    gl.uniform1f(gl.getUniformLocation(prog, "time"), time);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }

  return {
    draw,
    dispose() {
      gl.deleteBuffer(buf);
      gl.deleteBuffer(sb);
      gl.deleteProgram(prog);
      gl.deleteProgram(sky);
    },
  };
}
