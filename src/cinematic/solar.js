// Approved V6 solar and residential scene geometry, shaders and camera path.
export function createSolar(canvas) {
  const gl = canvas.getContext("webgl", { antialias: true });
  if (!gl) throw Error("WebGL unavailable");
  const vs = `attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat4 m;varying vec3 pos,nor,col;void main(){pos=p;nor=n;col=c;gl_Position=m*vec4(p,1.);}`;
  const fs = `precision highp float;varying vec3 pos,nor,col;uniform vec3 eye;uniform float haze;void main(){vec3 sun=normalize(vec3(-.65,.36,-.5));vec3 normal=normalize(nor);float d=max(dot(normal,sun),0.);vec3 v=normalize(eye-pos);float spec=pow(max(dot(reflect(-sun,normal),v),0.),48.);float grain=fract(sin(dot(floor(pos*34.),vec3(12.9898,78.233,41.71)))*43758.5453);float glass=step(col.r,.09)*step(.095,col.b)*step(col.g,.16);float reflected=pow(1.-abs(dot(normal,v)),3.);vec3 lit=col*(.52+d*(.85-.55*haze))*(1.+(grain-.5)*.15*(1.-glass))+vec3(.33,.47,.56)*glass*reflected*.48+vec3(1.,.76,.42)*spec*(.35+glass*.50)*(1.-haze*.55);float f=1.-exp(-length(eye-pos)*(.0014+.0048*haze));vec3 fog=mix(vec3(.48,.60,.65),vec3(.68,.53,.39),haze);gl_FragColor=vec4(mix(lit,fog,f),1.);}`;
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
      `precision highp float;varying vec2 uv;uniform float haze;uniform float time;uniform float aspect;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){float y=uv.y*.5+.5;vec3 top=mix(vec3(.09,.23,.34),vec3(.29,.32,.35),haze);vec3 bottom=mix(vec3(.68,.74,.72),vec3(.83,.65,.44),haze);vec3 c=mix(bottom,top,smoothstep(.04,.95,y));float s=length((uv-vec2(-.54,.37))*vec2(aspect,1.));c+=vec3(1.,.65,.30)*(.32*exp(-s*5.)+.8*(1.-smoothstep(.038,.044,s)))*(1.-haze*.35);float cloud=noise(vec2(uv.x*4.+time*.013,uv.y*13.))+noise(vec2(uv.x*11.,uv.y*25.))*.35;c=mix(c,vec3(.72,.60,.48),smoothstep(.65,1.12,cloud)*.23*(.4+haze));gl_FragColor=vec4(c,1.);}`,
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
    return (
      0.34 * Math.sin(x * 0.054) * Math.cos(z * 0.045) +
      0.2 * Math.sin(z * 0.095 + x * 0.05) +
      Math.max(0, Math.abs(x) - 56) * (0.06 + 0.04 * Math.sin(z * 0.025)) +
      Math.max(0, -z - 205) * 0.045 * (1 + 0.7 * Math.cos(x * 0.024))
    );
  }
  for (let z = -330; z < 120; z += 4)
    for (let x = -180; x < 180; x += 4) {
      let f = 0.045 * Math.sin(x * 0.06 + z * 0.04) + rand() * 0.025;
      quad(
        [x, ground(x, z), z],
        [x, ground(x, z + 4), z + 4],
        [x + 4, ground(x + 4, z + 4), z + 4],
        [x + 4, ground(x + 4, z), z],
        [0.2 + f, 0.255 + f, 0.135 + f * 0.5],
      );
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
  // Individual photovoltaic modules, silver frames, etched cell grid, and supports.
  for (let row = 0; row < 22; row++) {
    let z = -8 - row * 8.6;
    for (let j = 0; j < 25; j++) {
      let x = (j - 12) * 4.2;
      if (Math.abs(x) < 3.5) continue;
      let y = ground(x, z);
      let front = y + 1.1,
        back = y + 2.45;
      box(x, y, z, 0.09, 1.4, 0.12, [0.34, 0.36, 0.34]);
      let a = [x - 1.99, back, z - 1.6],
        b = [x + 1.99, back, z - 1.6],
        c = [x + 1.99, front, z + 1.6],
        d = [x - 1.99, front, z + 1.6];
      quad(a, d, c, b, [0.48, 0.53, 0.54]);
      for (let i = 0; i < 8; i++)
        for (let k = 0; k < 5; k++) {
          let l = x - 1.94 + i * 0.485,
            r = l + 0.462,
            zz = z - 1.55 + k * 0.62,
            zz2 = zz + 0.591,
            Y = (t) => back + ((front - back) * (t - (z - 1.6))) / 3.2 + 0.025;
          let q = rand() * 0.025;
          quad(
            [l, Y(zz), zz],
            [l, Y(zz2), zz2],
            [r, Y(zz2), zz2],
            [r, Y(zz), zz],
            [0.035 + q, 0.095 + q, 0.16 + q],
          );
        }
    }
  }
  // Tree silhouettes and low hedgerows frame the installation.
  function tree(x, z, h) {
    let y = ground(x, z);
    box(x, y, z, 0.25, h * 0.6, 0.25, [0.17, 0.12, 0.08]);
    for (let layer = 0; layer < 3; layer++) {
      let r = h * (0.35 - layer * 0.08),
        b = y + h * (0.25 + layer * 0.19),
        t = b + h * 0.48;
      for (let k = 0; k < 7; k++) {
        let a = (k * 6.283) / 7,
          a2 = ((k + 1) * 6.283) / 7;
        tri(
          [x + Math.cos(a) * r, b, z + Math.sin(a) * r],
          [x, t, z],
          [x + Math.cos(a2) * r, b, z + Math.sin(a2) * r],
          [0.075 + rand() * 0.05, 0.14 + rand() * 0.05, 0.085],
        );
      }
    }
  }
  for (let i = 0; i < 280; i++) {
    let x = (rand() < 0.5 ? -1 : 1) * (62 + rand() * 105),
      z = -300 + rand() * 390;
    tree(x, z, 3 + Math.pow(rand(), 1.8) * 12);
  }
  for (let i = 0; i < 120; i++)
    tree(-170 + rand() * 340, -220 - rand() * 80, 5 + rand() * 10);
  // Synthetic neighborhood, separate from the solar farm; not an actual mapped installation.
  function house(x, z, w, d, h) {
    let y = ground(x, z),
      r = y + h,
      peak = r + 2.2;
    let wall = [
      0.58 + rand() * 0.12,
      0.53 + rand() * 0.1,
      0.45 + rand() * 0.09,
    ];
    box(x, y, z, w, h, d, wall);
    let a = [x - w / 2, r, z - d / 2],
      b = [x + w / 2, r, z - d / 2],
      c = [x + w / 2, r, z + d / 2],
      e = [x - w / 2, r, z + d / 2],
      l = [x - w / 2, peak, z],
      q = [x + w / 2, peak, z];
    quad(a, l, q, b, [0.23, 0.24, 0.23]);
    quad(l, e, c, q, [0.23, 0.24, 0.23]);
    tri(a, e, l, wall);
    tri(b, q, c, wall);
    for (let j = 0; j < 4; j++) {
      let xx = x - w * 0.37 + j * w * 0.19;
      let zz = z + 0.22;
      quad(
        [xx, peak - 0.13, zz],
        [xx, peak - 1.62, z + d * 0.37],
        [xx + w * 0.15, peak - 1.62, z + d * 0.37],
        [xx + w * 0.15, peak - 0.13, zz],
        [0.045, 0.1, 0.16],
      );
    }
    for (let j = 0; j < 3; j++)
      box(
        x - w * 0.32 + j * w * 0.31,
        y + 1.2,
        z + d / 2 + 0.01,
        0.8,
        1.05,
        0.04,
        [0.15, 0.23, 0.27],
      );
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5; j++) {
      let x = 79 + j * 14,
        z = -10 - i * 19;
      house(x, z, 8 + rand() * 3, 9, 3.4 + rand() * 0.8);
      tree(x + 5, z + 5, 3 + rand() * 4);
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
  let current = 0,
    h = 0;
  function draw(progress, haze, time, paused = false) {
    let w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5)),
      height = Math.round(
        canvas.clientHeight * Math.min(devicePixelRatio, 1.5),
      );
    if (canvas.width !== w || canvas.height !== height) {
      canvas.width = w;
      canvas.height = height;
    }
    gl.viewport(0, 0, w, height);
    current = progress;
    h = paused ? haze : h + (haze - h) * 0.045;
    let p = current;
    const shots = [
      { p: 0, e: [-65, 73, 65], t: [8, 0, -90] },
      { p: 0.24, e: [-3, 5.2, 12], t: [18, 1.8, -42] },
      { p: 0.5, e: [-2, 4.8, -5], t: [14, 1.6, -63] },
      { p: 0.72, e: [-2, 4.8, -5], t: [14, 1.6, -63] },
      { p: 0.79, e: [38, 35, 30], t: [90, 3, -35] },
      { p: 1, e: [64, 18, 24], t: [115, 3, -34] },
    ];
    let k = 0;
    while (k < shots.length - 2 && p > shots[k + 1].p) k++;
    let a0 = shots[k],
      b0 = shots[k + 1],
      f = Math.max(0, Math.min(1, (p - a0.p) / (b0.p - a0.p)));
    f = f * f * (3 - 2 * f);
    let e = a0.e.map((v, i) => v + (b0.e[i] - v) * f),
      t = a0.t.map((v, i) => v + (b0.t[i] - v) * f);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(sky);
    gl.bindBuffer(gl.ARRAY_BUFFER, sb);
    let a = gl.getAttribLocation(sky, "p");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(gl.getUniformLocation(sky, "haze"), h);
    gl.uniform1f(gl.getUniformLocation(sky, "time"), time);
    gl.uniform1f(gl.getUniformLocation(sky, "aspect"), w / height);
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
