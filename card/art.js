// 적 그림. 잉크 선 하나로 통일.
const ART = {
letter:`<svg viewBox="0 0 220 190"><g class="ink">
  <path class="sh" d="M38 176h146"/>
  <path fill="#e9dcc3" d="M30 58 112 20l80 34-6 108-150 4z"/>
  <path fill="#d9c7a5" d="M30 58 104 112 192 54 112 20z"/>
  <path fill="#5b1d1a" d="M62 88c24 18 66 18 92-4-4 34-22 48-46 48S66 118 62 88z"/>
  <path fill="#fff" d="m70 95 8 12 8-7 8 11 9-10 9 11 9-12 9 9 8-14"/>
  <path fill="#c33b2e" d="M96 122c8-6 20-6 27 0-2 8-24 8-27 0z"/>
  <path d="M62 56l28 12M160 52l-28 14" stroke-width="6"/>
  <circle cx="82" cy="75" r="6" fill="#1a1a18"/><circle cx="140" cy="73" r="6" fill="#1a1a18"/>
  <g transform="rotate(-12 158 140)"><rect x="132" y="126" width="50" height="24" fill="none" stroke="#b3271e"/><text x="157" y="144" class="seal">독촉</text></g>
  <path d="M30 118 10 104l-6 8M192 116l20-16 6 8M78 164v14h-12M138 162v15h13"/></g></svg>`,
box:`<svg viewBox="0 0 220 190"><g class="ink">
  <path class="sh" d="M30 180h164"/>
  <path fill="#7d5a36" d="M34 66h152v100H34z"/>
  <path fill="#c89a5e" d="M34 66h152v94H34z"/>
  <path fill="#dbb177" d="M34 66 12 40l70-6 26 32zM186 66l24-24-68-10-34 34z"/>
  <path fill="#f4efe2" d="M70 64V22h34v40M96 62 106 14l34 8-8 44"/>
  <path d="M78 32h18M78 42h18M112 28l20 5M110 38l20 5" stroke-width="2"/>
  <path fill="#f4efe2" d="M52 84h50v30H52zM118 84h50v30h-50z"/>
  <path d="M102 96h16"/>
  <path fill="#1a1a18" d="M70 94h14v14H70zM136 94h14v14h-14z"/>
  <path d="M50 76l48 4M170 76l-48 4" stroke-width="6"/>
  <path d="M84 140c16-10 36-10 52 0" stroke-width="5"/>
  <path fill="#efe3b8" d="M34 146h152v12H34z"/><text x="110" y="156" class="tape">압수물 · 압수물 · 압수물</text>
  <path d="M34 120 10 132v18M186 120l24 12v18M70 166v14H56M150 166v14h14"/></g></svg>`,
ball:`<svg viewBox="0 0 220 190"><g class="ink">
  <path class="sh" d="M22 182h176"/>
  <path fill="#e6e1d2" d="M58 34 96 12l44 6 36 28 20 44-12 48-38 32-54 6-44-26-24-46 10-44z"/>
  <path fill="#d2cbb7" d="M34 60 74 72 58 34zM140 18l-16 40 52-12zM196 90l-40 10 28 38zM92 176l10-34 44 28zM24 104l38 14-14 32z"/>
  <path d="M74 72l50-14 32 42-54 42-40-24z" fill="#f3efe4"/>
  <path d="M80 34h30M84 42h20M160 66l18 14M40 84l16 6M118 158l18-4" stroke-width="2"/>
  <path fill="#5b1d1a" d="M72 116c22 10 56 8 78-10-2 30-20 44-40 44s-36-14-38-34z"/>
  <path fill="#fff" d="m78 119 8 11 9-8 8 11 10-10 8 9 9-13 8 7 6-13"/>
  <path fill="#c33b2e" d="M66 78c10-8 24-6 30 6-10 10-26 8-30-6zM124 80c8-12 22-14 32-6-4 14-22 18-32 6z"/>
  <circle cx="83" cy="82" r="4" fill="#1a1a18"/><circle cx="141" cy="78" r="4" fill="#1a1a18"/>
  <path d="M62 64l36 12M160 58l-38 16" stroke-width="6"/>
  <text x="150" y="150" class="pct" transform="rotate(-14 150 150)">+22/100,000</text></g></svg>`
};
