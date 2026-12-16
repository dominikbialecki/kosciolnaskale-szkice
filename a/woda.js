// Żywa woda na zdjęciach z chrztu. Shader porusza tylko wodą: maska chroni ludzi.
// Następne zdjęcie wchodzi od dołu jak fala, a dotknięcie wody zostawia kręgi.
const WIERZCHOLKI = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
const PIKSELE = `precision highp float;
varying vec2 v;
uniform sampler2D zA, zB, mA, mB;
uniform vec3 kA, kB;          // kadr: punkt zdjęcia w środku (x, y) i zbliżenie
uniform float przejscie, czas, proporcja;
uniform vec3 kregi[6];        // x, y, wiek
float los(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float szum(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(los(i),los(i+vec2(1,0)),f.x), mix(los(i+vec2(0,1)),los(i+vec2(1,1)),f.x), f.y); }
float fale(vec2 p){ return szum(p*vec2(9.,30.)+vec2(czas*.35,czas*.55))*.6 + szum(p*vec2(22.,64.)-vec2(czas*.5,-czas*.4))*.4; }
vec3 zdjecie(sampler2D z, sampler2D m, vec3 k, vec2 ruch, float sila){
  vec2 c = vec2((v.x-.5)*proporcja/1.5, v.y-.5) / k.z + k.xy;
  float woda = 1. - texture2D(m, c).r;
  float dal = .35 + clamp(c.y,0.,1.)*.9;                    // bliżej widza fale są większe
  float e = .004;
  float h = fale(c), hx = fale(c+vec2(e,0.)) - h, hy = fale(c+vec2(0.,e)) - h;
  vec2 d = (vec2(hx*.018, hy*.030)*dal*sila + ruch/k.z) * woda;
  vec3 kol = texture2D(z, clamp(c+d, .001, .999)).rgb;
  float jasnosc = dot(kol, vec3(.3,.6,.1));
  kol += woda * sila * smoothstep(.62,.9,h) * smoothstep(.25,.75,jasnosc) * .10; // iskry światła
  return kol;
}
void main(){
  vec2 ruch = vec2(0.);
  for(int i=0;i<6;i++){
    vec3 q = kregi[i]; if(q.z<0.) continue;
    vec2 r = (v-q.xy)*vec2(proporcja,1.7); float d = length(r)+.0001;
    float czolo = smoothstep(q.z*.34+.02, q.z*.34-.05, d);
    ruch += r/d * sin(d*70.-q.z*11.) * exp(-d*3.5-q.z*1.5) * czolo * .016;
  }
  vec3 kol = zdjecie(zA, mA, kA, ruch, 1.);
  if(przejscie>0.){
    float brzeg = przejscie*1.5 - .2 - (1.-v.y) + (szum(vec2(v.x*5., czas*.6))-.5)*.22;
    float m = smoothstep(0.,.16,brzeg);
    float fala = smoothstep(0.,.08,brzeg)*(1.-smoothstep(.08,.22,brzeg));
    vec3 b = zdjecie(zB, mB, kB, ruch + vec2(0., fala*.035*sin(v.x*24.+czas*3.)), 1.);
    kol = mix(kol, b, m) + fala*.07;
  }
  gl_FragColor = vec4(kol,1.);
}`;

function ozywWode(plotno, obrazy, maski, kadry) {
  const gl = plotno.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const cien = (typ, kod) => { const s = gl.createShader(typ); gl.shaderSource(s, kod); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, cien(gl.VERTEX_SHADER, WIERZCHOLKI));
  gl.attachShader(prog, cien(gl.FRAGMENT_SHADER, PIKSELE));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const tekstura = (zrodlo) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    // Rzuca błąd, gdy przeglądarka uzna zdjęcie za obce (np. plik otwarty z dysku). Wtedy zostają zwykłe zdjęcia.
    if (zrodlo) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, zrodlo);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255]));
    return t;
  };
  const zdjecia = obrazy.map(tekstura);
  const oslony = maski.map(tekstura);
  const u = (n) => gl.getUniformLocation(prog, n);
  const miejsca = { kA: u('kA'), kB: u('kB'), przejscie: u('przejscie'), czas: u('czas'), proporcja: u('proporcja'), kregi: u('kregi') };
  ['zA', 'zB', 'mA', 'mB'].forEach((n, i) => gl.uniform1i(u(n), i));

  let krok = 0, a = 0, b = null, start = 0, dziala = false, klatka = 0, poprzednio = 0;
  const kadr = kadry.map((k) => [...k.od ?? k.do]);
  const kregi = Array.from({ length: 6 }, () => [0, 0, -1]);
  let nastepny = 0;
  const gladko = (x) => x * x * (3 - 2 * x);

  function rysuj(teraz) {
    if (!dziala) return;
    klatka = requestAnimationFrame(rysuj);
    const dt = Math.min(.05, (teraz - poprzednio) / 1000); poprzednio = teraz;
    const skala = Math.min(devicePixelRatio, 1.5);
    const w = Math.round(plotno.clientWidth * skala), h = Math.round(plotno.clientHeight * skala);
    if (plotno.width !== w || plotno.height !== h) { plotno.width = w; plotno.height = h; gl.viewport(0, 0, w, h); }
    const proporcja = w / h;
    let p = 0;
    if (b !== null) {
      p = Math.min(1, (teraz - start) / 1400);
      if (p === 1) { a = b; b = null; p = 0; }
    }
    // Kamera dogania swój cel, więc szybkie przewijanie nie szarpie obrazem.
    for (const i of b === null ? [a] : [a, b]) {
      const c = i === zKroku(krok) ? celKroku(krok) : kadr[i];
      for (let j = 0; j < 3; j++) kadr[i][j] += (c[j] - kadr[i][j]) * (1 - Math.exp(-dt * 1.9));
    }
    const okadruj = ([x, y, s]) => {
      const z = Math.max(s, proporcja / 1.5);
      const px = proporcja / 1.5 / z / 2, py = .5 / z;
      return [Math.min(1 - px, Math.max(px, x)), Math.min(1 - py, Math.max(py, y)), z];
    };
    const warstwy = [zdjecia[a], zdjecia[b ?? a], oslony[a], oslony[b ?? a]];
    warstwy.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.uniform3fv(miejsca.kA, okadruj(kadr[a]));
    gl.uniform3fv(miejsca.kB, okadruj(kadr[b ?? a]));
    gl.uniform1f(miejsca.przejscie, gladko(p));
    gl.uniform1f(miejsca.czas, teraz / 1000 % 1000);
    gl.uniform1f(miejsca.proporcja, proporcja);
    for (const k of kregi) if (k[2] >= 0) k[2] = k[2] > 4 ? -1 : k[2] + dt;
    gl.uniform3fv(miejsca.kregi, kregi.flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // Kroki 2 i 3 to to samo zdjęcie: najpierw sama woda, potem kadr wraca do ludzi.
  const zKroku = (k) => kadry.findIndex((x) => x.kroki.includes(k));
  const celKroku = (k) => { const x = kadry[zKroku(k)]; return x.cele?.[k] ?? x.do; };

  return {
    krok(k) {
      if (k === krok) return;
      const stary = zKroku(krok), nowy = zKroku(k);
      krok = k;
      if (nowy === (b ?? a)) return;
      if (b !== null) a = b;
      if (stary !== nowy) { kadr[nowy] = [...(kadry[nowy].od ?? celKroku(k))]; b = nowy; start = performance.now(); }
    },
    krag(x, y) { kregi[nastepny] = [x, y, 0]; nastepny = (nastepny + 1) % 6; },
    graj(tak) {
      if (tak === dziala) return;
      dziala = tak;
      if (tak) { poprzednio = performance.now(); klatka = requestAnimationFrame(rysuj); } else cancelAnimationFrame(klatka);
    },
  };
}
