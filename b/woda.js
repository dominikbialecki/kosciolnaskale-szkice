/* Zdjęcie chrztu: woda faluje, ludzie stoją przed napisami. Kolor wraca kręgiem, który rozchodzi się po wodzie od ochrzczonej osoby.
   Bez WebGL zostają dwa zwykłe zdjęcia, a kolor wraca przenikaniem. */
const WIERZCHOLKI = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}';
const PIKSELE = `precision highp float;varying vec2 v;uniform sampler2D zdjecie,maska;uniform vec4 kadr;uniform float t,r;uniform vec4 krople[6];
void main(){
  vec2 w=v*kadr.xy+kadr.zw; float m=texture2D(maska,w).r;
  const vec2 OD=vec2(.3074,.2620), SK=vec2(1.4438,1.3550); // zdjęcie ma dołożoną wodę z lewej i z góry, wzory liczą się w starym kadrze
  vec2 u=(w-OD)*SK; float dal=mix(.3,1.,clamp(u.y,0.,1.));
  vec2 d=vec2(sin(u.y*95./dal+t*1.5+sin(u.x*17.+t*.7)*1.9)*.0020+sin(u.x*31.-u.y*44.+t*1.1)*.0012, sin(u.x*23.+u.y*70.-t*1.3+sin(u.y*21.-t*.5))*.0016);
  vec2 e=(u-vec2(.535,.66))*vec2(1.5,2.3); float D=length(e)+.0001, f=D-r;
  float fala=exp(-f*f*70.)*smoothstep(.0,.12,r)*(1.-smoothstep(1.7,2.1,r));
  d+=e/D*fala*sin(f*46.)*.011;
  float blask=0.;
  for(int i=0;i<6;i++){ vec4 k=krople[i]; if(k.w<=0.)continue; vec2 g=(w-k.xy)*SK*vec2(1.5,2.3); float G=length(g)+.0001, q=G-k.z*.34; float s=exp(-q*q*420.)*k.w; d+=g/G*s*sin(q*95.)*.008; blask+=s*max(0.,sin(q*95.))*.10; }
  vec3 c=texture2D(zdjecie,w-d/SK*m*dal).rgb; float g=dot(c,vec3(.3,.59,.11));
  vec3 szare=vec3(clamp((g-.5)*1.12+.5,0.,1.)*.6), kolor=c*.94;
  float k=1.-smoothstep(r-.16,r+.02,D+sin(atan(e.y,e.x)*9.+D*6.)*.025*m); if(r<=.001)k=0.;
  vec3 o=mix(szare,kolor,k)+blask*m*mix(vec3(1.),vec3(1.,.8,.5),k)+vec3(.98,.68,.28)*fala*.16*m;
  gl_FragColor=vec4(o,1.);
}`;

export function woda(sekcja, spokojnie) {
  const plotno = sekcja.querySelector('[data-woda]'), para = sekcja.querySelector('[data-para]'), tlo = plotno.parentElement, ostatni = sekcja.querySelector('.krok:last-of-type');
  let barwa = 0, ruszaj;
  const licz = () => {
    const r = ostatni.getBoundingClientRect(), v = Math.min(1, Math.max(0, 1 - (r.top - innerHeight * .02) / (innerHeight * .72)));
    if (v !== barwa) { barwa = v; sekcja.style.setProperty('--barwa', v.toFixed(3)); if (spokojnie.matches) ruszaj?.(); }
  };
  addEventListener('scroll', licz, { passive: true }); licz();

  // WebGL rysuje poza ekranem. Płótno WebGL na stronie Chrome przycina w złym miejscu, gdy zasłania je pasek albo słońce.
  const szklo = document.createElement('canvas'), c = plotno.getContext('2d', { alpha: false }), p = para.getContext('2d');
  const sylwetka = new Image();
  const gl = szklo.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
  const P = gl.createProgram();
  for (const [typ, kod] of [[gl.VERTEX_SHADER, WIERZCHOLKI], [gl.FRAGMENT_SHADER, PIKSELE]]) { const s = gl.createShader(typ); gl.shaderSource(s, kod); gl.compileShader(s); gl.attachShader(P, s); }
  gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return;
  gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['zdjecie', 'maska', 'kadr', 't', 'r', 'krople'].map((n) => [n, gl.getUniformLocation(P, n)]));
  const krople = Array.from({ length: 6 }, () => ({ x: 0, y: 0, od: -9, sila: 0 })); let nr = 0;

  const wczytaj = (src, jednostka) => new Promise((ok, zle) => { const i = new Image(); i.onerror = zle; i.onload = () => {
    gl.activeTexture(gl.TEXTURE0 + jednostka); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); ok(i); } catch (e) { zle(e); }
  }; i.src = src; });

  let kadr, widac = false, gotowe = false, rama = 0, ostrosc = 1, klatki = 0, od = 0;
  let pole; // prostokąt pary w pikselach płótna
  const uklad = () => {
    // ten sam kadr co zwykłe zdjęcie w CSS
    const wzor = tlo.querySelector('.szare'), W = tlo.clientWidth, x = wzor.offsetLeft, y = wzor.offsetTop, iw = wzor.offsetWidth, ih = wzor.offsetHeight, H = Math.min(tlo.clientHeight, y + ih);
    const dpr = Math.min(devicePixelRatio || 1, 1.5) * ostrosc;
    plotno.style.height = H + 'px'; plotno.width = szklo.width = W * dpr; plotno.height = szklo.height = H * dpr; gl.viewport(0, 0, szklo.width, szklo.height);
    kadr = [W / iw, H / ih, -x / iw, -y / ih];
    const l = Math.max(0, x + iw * .505), g = Math.max(0, y + ih * .285), pr = Math.min(W, x + iw * .755), d = Math.min(H, y + ih * .785);
    Object.assign(para.style, { left: l + 'px', top: g + 'px', width: pr - l + 'px', height: d - g + 'px' }); para.width = (pr - l) * dpr; para.height = (d - g) * dpr;
    pole = { l: l * dpr, g: g * dpr, x: (x - l) * dpr, y: (y - g) * dpr, w: iw * dpr, h: ih * dpr, cien: innerWidth <= innerHeight ? tlo.clientHeight * dpr : 0 };
  };
  // para to ta sama klatka wody przycięta do sylwetek, więc kolor wraca na niej razem z kręgiem
  const wytnij = () => {
    p.globalCompositeOperation = 'copy'; p.drawImage(szklo, -pole.l, -pole.g);
    p.globalCompositeOperation = 'destination-in'; p.drawImage(sylwetka, pole.x, pole.y, pole.w, pole.h);
    if (pole.cien) { const c = p.createLinearGradient(0, pole.cien * .3 - pole.g, 0, pole.cien * .58 - pole.g); c.addColorStop(0, '#0000'); c.addColorStop(1, '#000'); p.globalCompositeOperation = 'source-atop'; p.fillStyle = c; p.fillRect(0, 0, para.width, para.height); }
  };
  const rysuj = (ms) => {
    rama = widac && gotowe && !spokojnie.matches ? requestAnimationFrame(rysuj) : 0;
    // słabszy sprzęt: gdy woda nie nadąża, liczy się w mniejszej rozdzielczości
    if (!klatki++) od = ms; else if (klatki === 13) { if ((ms - od) / 12 > 22 && ostrosc > .4) { ostrosc *= .7; uklad(); } klatki = 0; }
    const t = ms / 1000;
    gl.uniform1i(U.zdjecie, 0); gl.uniform1i(U.maska, 1); gl.uniform4fv(U.kadr, kadr); gl.uniform1f(U.t, spokojnie.matches ? 0 : t % 600); gl.uniform1f(U.r, barwa * barwa * 2.2);
    gl.uniform4fv(U.krople, krople.flatMap((k) => { const wiek = t - k.od; return [k.x, k.y, wiek, wiek < 2.6 ? k.sila * (1 - wiek / 2.6) : 0]; }));
    gl.drawArrays(gl.TRIANGLES, 0, 3); c.drawImage(szklo, 0, 0); wytnij();
  };
  ruszaj = () => { if (widac && gotowe && !rama) klatki = 0, rama = requestAnimationFrame(rysuj); };

  new IntersectionObserver(([x], o) => { if (!x.isIntersecting) return; o.disconnect();
    Promise.all([wczytaj('media/chrzest.webp', 0), wczytaj('media/woda-maska.webp', 1), new Promise((ok, zle) => { sylwetka.onload = ok; sylwetka.onerror = zle; sylwetka.src = 'media/w-chrzest-maska.webp'; })]).then(() => { uklad(); gotowe = true; tlo.classList.add('zywa'); ruszaj(); }, () => {});
  }, { rootMargin: '100% 0px' }).observe(sekcja);
  new IntersectionObserver(([x]) => { widac = x.isIntersecting; ruszaj(); }).observe(sekcja);
  addEventListener('resize', () => { if (gotowe) { uklad(); ruszaj(); } });
  let ostX = 0, ostY = 0;
  sekcja.addEventListener('pointermove', (e) => {
    if (!gotowe || Math.hypot(e.clientX - ostX, e.clientY - ostY) < 70) return; ostX = e.clientX; ostY = e.clientY;
    const r = plotno.getBoundingClientRect(); if (e.clientY > r.bottom) return;
    Object.assign(krople[nr++ % 6], { x: (e.clientX - r.left) / r.width * kadr[0] + kadr[2], y: (e.clientY - r.top) / r.height * kadr[1] + kadr[3], od: performance.now() / 1000, sila: 1 });
  });
}
