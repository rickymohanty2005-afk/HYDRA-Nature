// Generates dark-mode overrides for every color utility class used in src. Output is appended to src/index.css between markers.
import fs from 'fs'; import path from 'path';
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const src=walk('src').filter(f=>/\.(tsx|ts)$/.test(f)).map(f=>fs.readFileSync(f,'utf8')).join('\n')+fs.readFileSync('index.html','utf8');

const grays={50:'#f9fafb',100:'#f3f4f6',200:'#e5e7eb',300:'#d1d5db',400:'#9ca3af',500:'#6b7280',600:'#4b5563',700:'#374151',800:'#1f2937',900:'#111827'};
const stones={50:'#fafaf9',100:'#f5f5f4',200:'#e7e5e4',300:'#d6d3d1',400:'#a8a29e',500:'#78716c',600:'#57534e',700:'#44403c',800:'#292524',900:'#1c1917'};
const tailwindTints={
  'emerald-50':'#ecfdf5','emerald-100':'#d1fae5','emerald-200':'#a7f3d0','emerald-600':'#059669','emerald-700':'#047857','emerald-800':'#065f46',
  'amber-50':'#fffbeb','amber-100':'#fef3c7','amber-200':'#fde68a','amber-600':'#d97706','amber-700':'#b45309','amber-800':'#92400e',
  'red-50':'#fef2f2','red-100':'#fee2e2','red-200':'#fecaca','red-500':'#ef4444','red-600':'#dc2626','red-700':'#b91c1c',
  'blue-50':'#eff6ff','blue-100':'#dbeafe','blue-200':'#bfdbfe','blue-600':'#2563eb','blue-700':'#1d4ed8',
  'indigo-50':'#eef2ff','indigo-100':'#e0e7ff','indigo-200':'#c7d2fe','indigo-700':'#4338ca',
  'cyan-50':'#ecfeff','cyan-100':'#cffafe','cyan-200':'#a5f3fc',
  'green-50':'#f0fdf4','green-100':'#dcfce7','green-200':'#bbf7d0','green-700':'#15803d',
};
const hydra={dark:'#13382B',darker:'#0C241B',deep:'#1A4938',accent:'#C5A880',accentLight:'#E8DFD0',accentDark:'#A68962',sand:'#FAF8F5',cream:'#F4F0EB',sage:'#EAF1EB',sageText:'#3F6352',border:'#E8E4DD',muted:'#687770',charcoal:'#1A211D'};
const orig=(tok)=>{
  if(tok==='white')return '#ffffff'; if(tok==='black')return '#000000';
  let m=tok.match(/^\[(#[0-9a-fA-F]{3,6})\]$/); if(m)return m[1];
  m=tok.match(/^(?:gray|slate|zinc|neutral)-(\d+)$/); if(m)return grays[m[1]]||null;
  m=tok.match(/^stone-(\d+)$/); if(m)return stones[m[1]]||null;
  if(tailwindTints[tok])return tailwindTints[tok];
  m=tok.match(/^hydra-(\w+)$/); if(m)return hydra[m[1]]||null;
  return null;
};
const norm=h=>{h=h.toLowerCase(); if(h.length===4)h='#'+[...h.slice(1)].map(c=>c+c).join(''); return h;};

// kind -> { hex(lowercase, original) : dark replacement } — True Neutral Obsidian/Charcoal Dark Theme (no green tint)
const BG={
  '#faf8f5':'#0a0a0c',
  '#ffffff':'#121215',
  '#eaf1eb':'#18181c',
  '#f4f0eb':'#16161a',
  '#f7faf8':'#141418',
  '#f6faf6':'#141418',
  '#f7f5f0':'#16161a',
  '#fbf7f0':'#16161a',
  '#f0ece4':'#18181c',
  '#f3f3f1':'#18181c',
  '#f3efe9':'#18181c',
  '#fcfbf9':'#141418',
  '#f4f7f7':'#0a0a0c',
  '#f7f7f5':'#0a0a0c',
  '#fafaf9':'#141418',
  '#f5f5f4':'#18181c',
  '#e7e5e4':'#24242b',
  '#d6d3d1':'#2e2e36',
  '#d8e8dc':'#1f1f26',
  '#ede8e1':'#202026',
  '#e6e6e6':'#24242b',
  '#f9fafb':'#141418',
  '#f3f4f6':'#18181c',
  '#e5e7eb':'#24242b',
  '#d1d5db':'#2e2e36',
  '#13382b':'#26262e',
  '#1e4d3b':'#2f2f38',
  '#0b0b0b':'#26262e',
  '#000000':'#1e1e24',
  '#f3e4c8':'#2c2519',
  '#d3eeee':'#172629',
  '#e8dfd0':'#262420',
  '#c9beb0':'#363432',
  '#2e6b48':'#27272f',
  '#fff7ed':'#261e14',
  '#fffbeb':'#262114',
  '#fef3c7':'#2f2614',
  '#fef2f2':'#2a1618',
  '#fee2e2':'#331a1d',
  '#f0fdf4':'#14221a',
  '#dcfce7':'#172b1f',
  '#ecfdf5':'#14221a',
  '#d1fae5':'#172b21',
  '#eff6ff':'#141e2e',
  '#dbeafe':'#182538',
  '#eef2ff':'#1a1b2e',
  '#e0e7ff':'#21223b',
  '#ecfeff':'#132428',
  '#cffafe':'#172c30',
  '#fefce8':'#262314',
};
const TEXT={
  '#13382b':'#f4f4f6',
  '#0c241b':'#f4f4f6',
  '#2e6b48':'#d4d4dc',
  '#04282b':'#f4f4f6',
  '#031f26':'#f4f4f6',
  '#3f6352':'#b4b4be',
  '#1a211d':'#f4f4f6',
  '#0b0b0b':'#f4f4f6',
  '#000000':'#f4f4f6',
  '#3d4a4a':'#b8b8c4',
  '#687770':'#9a9aa6',
  '#6b8075':'#9a9aa6',
  '#556b60':'#a1a1ad',
  '#56645d':'#a1a1ad',
  '#708078':'#9a9aa6',
  '#8e9e95':'#8e8e9a',
  '#9caaa1':'#8e8e9a',
  '#6b6b6b':'#9a9aa6',
  '#2d634c':'#d4d4dc',
  '#111827':'#f4f4f6',
  '#1f2937':'#ededf0',
  '#374151':'#c8c8d2',
  '#4b5563':'#b8b8c4',
  '#6b7280':'#9a9aa6',
  '#9ca3af':'#82828e',
  '#1c1917':'#f4f4f6',
  '#292524':'#ededf0',
  '#44403c':'#c8c8d2',
  '#57534e':'#b8b8c4',
  '#78716c':'#9a9aa6',
  '#a8a29e':'#82828e',
  '#059669':'#34d399',
  '#047857':'#6ee7b7',
  '#065f46':'#6ee7b7',
  '#15803d':'#86efac',
  '#d97706':'#fbbf24',
  '#b45309':'#fcd34d',
  '#92400e':'#fcd34d',
  '#ef4444':'#f87171',
  '#dc2626':'#f87171',
  '#b91c1c':'#fca5a5',
  '#2563eb':'#60a5fa',
  '#1d4ed8':'#93c5fd',
  '#4338ca':'#a5b4fc',
  '#a68962':'#d8be94',
};
const BORDER={
  '#ede8e1':'#26262e',
  '#e2dbd1':'#2b2b34',
  '#e8dfd0':'#2b2b34',
  '#d9d0c4':'#34343e',
  '#e8e4dd':'#26262e',
  '#e6e6e6':'#26262e',
  '#e3eaea':'#26262e',
  '#cfe2d4':'#2e2e38',
  '#e7e5e4':'#26262e',
  '#d6d3d1':'#32323c',
  '#f3f4f6':'#202027',
  '#e5e7eb':'#26262e',
  '#d1d5db':'#32323c',
  '#9ca3af':'#464652',
  '#13382b':'#4a4a56',
  '#0b0b0b':'#4a4a56',
  '#000000':'#3f3f4a',
  '#b8dac2':'#2e2e38',
  '#b9d1be':'#2e2e38',
  '#c5dbcb':'#2e2e38',
  '#22503e':'#3d3d48',
  '#2e6b48':'#3d3d48',
  '#04282b':'#3d3d48',
  '#a7f3d0':'#244235',
  '#fde68a':'#473a1b',
  '#fecaca':'#4a2428',
  '#bfdbfe':'#22344d',
  '#c7d2fe':'#2c2e4f',
  '#a5f3fc':'#1e3b42',
  '#bbf7d0':'#244230',
};
const maps={bg:BG,text:TEXT,border:BORDER,divide:BORDER,ring:{'#13382b':'#71717a','#0b0b0b':'#71717a','#000000':'#71717a'},placeholder:TEXT};
const prop={bg:'background-color',text:'color',border:'border-color',divide:'border-color',ring:'--tw-ring-color',placeholder:'color'};
const BP={sm:640,md:768,lg:1024,xl:1280,'2xl':1536};
const rgb=h=>{h=norm(h);return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',');};

const re=/(?<![\w-])((?:(?:sm|md|lg|xl|2xl|hover|focus|active|group-hover|focus-within):)*)(bg|text|border|divide|ring|placeholder)-(\[#[0-9a-fA-F]{3,6}\]|white|black|(?:gray|slate|zinc|neutral|stone|emerald|amber|red|blue|indigo|cyan|green)-\d+|hydra-\w+)(?:\/(\d+|\[[\d.]+\]))?(?![\w-])/g;
const seen=new Map();
for(const m of src.matchAll(re)){seen.set(m[0],m);}
const esc=s=>s.replace(/[^a-zA-Z0-9_-]/g,c=>'\\'+c);
const out=[], byBp={};
for(const [cls,m] of seen){
  const [,prefixes,kind,tok,op]=m;
  const o=orig(tok); if(!o)continue;
  const hex=norm(o);
  const parts=prefixes.split(':').filter(Boolean);
  const states=parts.filter(p=>!BP[p]);
  const bp=parts.find(p=>BP[p]);
  const isState=states.length>0;
  const mapped=maps[kind][hex];
  const val=mapped||(isState?hex:null);
  if(!val)continue;
  if(kind==='text'&&hex==='#ffffff'&&!isState)continue;
  let color=op?`rgba(${rgb(val)},${op.startsWith('[')?op.slice(1,-1):(+op/100)})`:val;
  let sel='.dark .'+esc(cls);
  if(states.includes('hover'))sel+=':hover';
  if(states.includes('focus'))sel+=':focus';
  if(states.includes('active'))sel+=':active';
  if(states.includes('focus-within'))sel+=':focus-within';
  if(states.includes('group-hover'))sel='.dark .group:hover .'+esc(cls);
  if(kind==='placeholder')sel+='::placeholder';
  if(kind==='divide')sel+=' > :not([hidden]) ~ :not([hidden])';
  let rule=`${sel}{${prop[kind]}:${color}}`;
  if(kind==='ring')rule=`${sel}{--tw-ring-color:${color}}`;
  if(bp)(byBp[bp]??=[]).push(rule); else out.push(rule);
}
// ordering: non-state before state so hover wins
const isSt=r=>/:hover|:focus|:active|group:hover/.test(r);
let css=[...out.filter(r=>!isSt(r)),...out.filter(isSt)].join('\n');
for(const bp of Object.keys(BP)) if(byBp[bp]) css+=`\n@media (min-width:${BP[bp]}px){\n${byBp[bp].join('\n')}\n}`;

const extra=`
.dark .bg-\\[\\#85CED1\\].text-\\[\\#0C241B\\],.dark .bg-\\[\\#85CED1\\] .text-\\[\\#0C241B\\],.dark .bg-\\[\\#85CED1\\].text-black,.dark .bg-\\[\\#85CED1\\] .text-black{color:#0a0a0c}
.dark .bg-\\[\\#C5A880\\].text-\\[\\#13382B\\],.dark .bg-\\[\\#C5A880\\] .text-\\[\\#13382B\\]{color:#0a0a0c}
.dark .bg-\\[\\#F3E4C8\\] .text-\\[\\#13382B\\]{color:#f3e4c8}
.dark .after\\:bg-black::after{background-color:#f4f4f6}
.dark .bg-black\\/5{background-color:rgba(255,255,255,0.06)}
.dark .hover\\:bg-black\\/5:hover{background-color:rgba(255,255,255,0.1)}
.dark .border-black\\/10{border-color:rgba(255,255,255,0.12)}
.dark .border-black\\/20{border-color:rgba(255,255,255,0.2)}
.dark nav img[alt="Hydra Professional Beauty"]{filter:brightness(0) invert(1)}
.dark input,.dark textarea,.dark select{color:#f4f4f6;color-scheme:dark}
.dark input::placeholder,.dark textarea::placeholder{color:#71717a}
.dark ::-webkit-scrollbar-track{background:#0a0a0c}
.dark ::-webkit-scrollbar-thumb{background:#3f3f46}
.dark ::-webkit-scrollbar-thumb:hover{background:#71717a}
.dark body{background-color:#0a0a0c;color:#f4f4f6}
.dark .luxury-card{background:#121215;border-color:rgba(255,255,255,0.09)}
.dark img{filter:brightness(.94)}
`;
const START='/* DARK-MODE:START (generated by scripts/gen-dark.mjs) */', END='/* DARK-MODE:END */';
let base=fs.readFileSync('src/index.css','utf8');
const i=base.indexOf(START); if(i>=0)base=base.slice(0,i).trimEnd()+'\n';
fs.writeFileSync('src/index.css',base+'\n'+START+'\n'+css+'\n'+extra+END+'\n');
console.log('rules',out.length+Object.values(byBp).flat().length);
