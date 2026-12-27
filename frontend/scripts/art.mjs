import fs from 'node:fs';
let lines = '';
for (let i = 0; i < 23; i++) {
  const r = 13 + i * 10;
  let d = '';
  for (let j = 0; j <= 160; j++) {
    const a = j / 160 * Math.PI * 2;
    const w = 1 + .13 * Math.sin(3*a+.4) + .09 * Math.cos(5*a-.8);
    const x = 293 + Math.cos(a)*r*1.17*w;
    const y = 207 + Math.sin(a)*r*.79*w;
    d += (j ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }
  lines += '<path d="' + d + 'Z" stroke="' + (i % 5 === 0 ? '#62ae91' : '#a1cbb7') + '" stroke-width="' + (i % 5 === 0 ? 1.6 : .9) + '" fill="none" opacity=".88"/>';
}
const pins = [[156,136,'AIR'],[384,239,'WATER'],[248,292,'NODE']];
let marks = '';
for (const [x,y,label] of pins) marks += '<g transform="translate('+x+' '+y+')"><circle r="18" fill="#28755e" opacity=".17"/><circle r="10" fill="#e9f6ed" stroke="#1d6e53" stroke-width="2"/><circle r="4" fill="#1d6e53"/><rect x="15" y="-12" width="'+(label.length*7+12)+'" height="23" rx="5" fill="#183e32"/><text x="21" y="4" font-family="monospace" font-size="11" fill="#e0f4e8">'+label+'</text></g>';
fs.writeFileSync('public/sensor-field.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 420"><defs><pattern id="g" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#a7cbb5" stroke-width=".65" opacity=".6"/></pattern><clipPath id="c"><rect width="580" height="420" rx="24"/></clipPath></defs><g clip-path="url(#c)"><rect width="580" height="420" fill="#dcece0"/><rect width="580" height="420" fill="url(#g)"/>'+lines+marks+'</g></svg>');
