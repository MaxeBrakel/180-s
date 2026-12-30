/* 180's Icon-Set. Eigene Zeichnung, 24er Raster, 1,75 Strich, runde Enden, currentColor.
   Nutzung: ICON('board') oder ICON('check', 20). Liefert ein Inline-SVG als Text. */
(function(){
const dot=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r||1.1}" fill="currentColor" stroke="none"/>`;
const mirror=s=>`<g transform="matrix(-1 0 0 1 24 0)">${s}</g>`;
const flip=s=>`<g transform="matrix(1 0 0 -1 0 24)">${s}</g>`;
const WEDGE='<path d="M12 21.5 6.14 4.48A18 18 0 0 1 17.86 4.48z"/>';
const CAM_BODY='<path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h2.5L9 4.5h6L16.5 7H19a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z"/>';
const SPEAKER='<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>';
const REFRESH='<path d="M19 4.5V9h-4.5"/><path d="M19 9A7.5 7.5 0 1 0 19.5 14"/>';
const TREND='<path d="M4 17l5.5-5.5 4 4L20 9"/><path d="M15 9h5v5"/>';
const P={
  /* Navigation */
  home:'<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
  training:'<path d="M5 5.5v13M9 5.5v13M13 5.5v13M17 5.5v13M3 15.5l18-7"/>',
  stats:'<path d="M4 20h16M7 16.5V12M12 16.5V6.5M17 16.5v-7"/>',
  profile:'<circle cx="12" cy="8.5" r="3.75"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  shop:'<path d="M5.5 8.5h13l-1 11a1 1 0 0 1-1 .9H7.5a1 1 0 0 1-1-.9z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  tournament:'<path d="M4 5h5v5H4M9 7.5h3M4 14h5v5H4M9 16.5h3M12 7.5v9M12 12h8"/>',
  settings:'<path d="M4 6h8M16 6h4M4 12h2M10 12h10M4 18h10M18 18h2"/><circle cx="14" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
  /* Aktionen */
  back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
  'arrow-right':'<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-up':'<path d="M12 19V5M6 11l6-6 6 6"/>',
  'arrow-down':'<path d="M12 5v14M6 13l6 6 6-6"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  edit:'<path d="M14.5 5.5l4 4L8 20H4v-4z"/><path d="M12.5 7.5l4 4"/>',
  delete:'<path d="M4.5 7h15M10 4h4M6.5 7l.9 12.1a1 1 0 0 0 1 .9h7.2a1 1 0 0 0 1-.9L17.5 7M10 11v5.5M14 11v5.5"/>',
  add:'<path d="M12 5v14M5 12h14"/>',
  remove:'<path d="M5 12h14"/>',
  backspace:'<path d="M9 5.5h10a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H9L3.5 12z"/><path d="M11.5 9.5l5 5M16.5 9.5l-5 5"/>',
  share:'<path d="M12 4v11M8 8l4-4 4 4"/><path d="M6 12v6.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V12"/>',
  download:'<path d="M12 4v11M8 11l4 4 4-4M5 20h14"/>',
  upload:'<path d="M12 15V4M8 8l4-4 4 4M5 20h14"/>',
  camera:CAM_BODY+'<circle cx="12" cy="13" r="3.5"/>',
  'camera-off':CAM_BODY+'<path d="M3 3l18 18"/>',
  'zoom-in':'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20M10.5 7.75v5.5M7.75 10.5h5.5"/>',
  'zoom-out':'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20M7.75 10.5h5.5"/>',
  lens:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M8.6 8.2a5.5 5.5 0 0 1 2.4-1.1"/>',
  refresh:REFRESH,
  'rotate-right':REFRESH,
  'rotate-left':mirror(REFRESH),
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  warning:'<path d="M12 4 3.5 19h17z"/><path d="M12 10v4"/>'+dot(12,16.6,1),
  info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/>'+dot(12,8,1),
  lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="1.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2"/>',
  coin:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/>',
  trophy:'<path d="M8 4.5h8V10a4 4 0 0 1-8 0z"/><path d="M8 6.5H5.5a2.5 2.5 0 0 0 2.6 3.5M16 6.5h2.5a2.5 2.5 0 0 1-2.6 3.5M12 14v6M8.5 20h7"/>',
  medal:'<path d="M8 3.5l2.6 5.8M16 3.5l-2.6 5.8"/><circle cx="12" cy="14.5" r="5.5"/><path d="M11 13.2l1.2-.9v4.6"/>',
  star:'<path d="M12 3.8 14.17 9.41 20.18 9.74 15.52 13.54 17.05 19.36 12 16.1 6.95 19.36 8.48 13.54 3.82 9.74 9.83 9.41z"/>',
  flame:'<path d="M12 20.5A5.5 5.5 0 0 0 17.5 15c0-4-3-6-4-11-2.5 2-4 4.5-4 7-1-.5-1.6-1.5-1.8-2.6C6.5 9.8 6.5 12 6.5 15a5.5 5.5 0 0 0 5.5 5.5z"/><path d="M12 20.5a2.5 2.5 0 0 1-2.5-2.5c0-1.6 1.4-2.6 2.5-4.5 1.1 1.9 2.5 2.9 2.5 4.5a2.5 2.5 0 0 1-2.5 2.5z"/>',
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>'+dot(12,12,1.3),
  bot:'<rect x="4.5" y="8" width="15" height="11" rx="2.5"/><path d="M12 8V5M2.5 12v3M21.5 12v3M9.5 12.5v1.5M14.5 12.5v1.5M9.5 16.5h5"/>'+dot(12,4.3,1),
  user:'<circle cx="12" cy="8.5" r="3.75"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  users:'<circle cx="9.5" cy="9" r="3.25"/><path d="M3.5 19.5c.7-3.1 3-4.8 6-4.8s5.3 1.7 6 4.8M15.5 5.9a3.25 3.25 0 0 1 0 6.2M17.5 14.9c1.6.6 2.6 2.2 3 4.6"/>',
  cloud:'<path d="M7 18.5h10a4 4 0 0 0 .6-8A5.5 5.5 0 0 0 7 9.5a4.5 4.5 0 0 0 0 9z"/>',
  wifi:'<path d="M8.5 15.5a5 5 0 0 1 7 0M5.2 12.2a9.6 9.6 0 0 1 13.6 0M2 8.9a14 14 0 0 1 20 0"/>'+dot(12,19,1.1),
  'wifi-off':'<path d="M8.5 15.5a5 5 0 0 1 7 0M5.2 12.2a9.6 9.6 0 0 1 13.6 0M2 8.9a14 14 0 0 1 20 0M4 3.5l16 17"/>'+dot(12,19,1.1),
  'sound-on':SPEAKER+'<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  'sound-off':SPEAKER+'<path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  voice:'<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5M9 20.5h6"/>',
  timer:'<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3.5h4M17.5 8l1.5-1.5"/>',
  play:'<path d="M8 5.6v12.8a.6.6 0 0 0 .92.5l10.1-6.4a.6.6 0 0 0 0-1L8.92 5.1A.6.6 0 0 0 8 5.6z"/>',
  pause:'<path d="M8.5 5v14M15.5 5v14"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  record:'<circle cx="12" cy="12" r="6" fill="currentColor"/>',
  'chevron-left':'<path d="M14.5 6l-6 6 6 6"/>',
  'chevron-right':'<path d="M9.5 6l6 6-6 6"/>',
  'chevron-down':'<path d="M6 9.5l6 6 6-6"/>',
  'chevron-up':'<path d="M6 14.5l6-6 6 6"/>',
  'trend-up':TREND,
  'trend-down':flip(TREND),
  tasten:[6,12,18].map(y=>[6,12,18].map(x=>dot(x,y,1.9)).join('')).join(''),
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  more:dot(6,12,1.5)+dot(12,12,1.5)+dot(18,12,1.5),
  qr:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.5v2.5M20 14v.01M14 20h.01M17.5 20H20v-3"/>',
  key:'<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5 19.5 4M16.5 7l2.5 2.5M14 9.5l2 2"/>',
  mail:'<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M4 7l8 6 8-6"/>',
  logout:'<path d="M10 4.5H6A1.5 1.5 0 0 0 4.5 6v12A1.5 1.5 0 0 0 6 19.5h4M14.5 8l4 4-4 4M18.5 12h-9"/>',
  /* Darts */
  dart:'<path d="M3.5 3.5 7 7M12 12l2.5 2.5"/><path d="M6.2 7.8 7.8 6.2l5 5-1.6 1.6z"/><path d="M14.5 14.5 21 16.5l-2.5 2-2 2.5z"/>',
  board:'<circle cx="12" cy="12" r="8.75"/><circle cx="12" cy="12" r="5.25"/><path d="M12 3.25v3.5M12 17.25v3.5M3.25 12h3.5M17.25 12h3.5M5.8 5.8l2.5 2.5M15.7 15.7l2.5 2.5M18.2 5.8l-2.5 2.5M8.3 15.7l-2.5 2.5"/>'+dot(12,12,1.6),
  treble:WEDGE+'<path d="M8.91 12.52A9.5 9.5 0 0 1 15.09 12.52L15.91 10.15A12 12 0 0 0 8.09 10.15z" fill="currentColor"/>',
  double:WEDGE+'<path d="M6.95 6.84A15.5 15.5 0 0 1 17.05 6.84L17.86 4.48A18 18 0 0 0 6.14 4.48z" fill="currentColor"/>',
  bull:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>'+dot(12,12,2.4),
  oche:'<path d="M3.5 4.5h17"/><path d="M9 8c1.7 0 2.5 1.5 2.5 4s-.6 3.3-.8 4.5c-.2 1.3.2 3-1.7 3s-1.5-1.7-1.7-3-.8-2-.8-4.5S7.3 8 9 8zM15 8c1.7 0 2.5 1.5 2.5 4s-.6 3.3-.8 4.5c-.2 1.3.2 3-1.7 3s-1.5-1.7-1.7-3-.8-2-.8-4.5S13.3 8 15 8z"/>',
  'mark-1':'<path d="M7 18 17 6"/>',
  'mark-2':'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  'mark-3':'<circle cx="12" cy="12" r="8.5"/><path d="M8.75 8.75l6.5 6.5M15.25 8.75l-6.5 6.5"/>'
};
/* Alte Schlüssel aus der App */
const ALIAS={train:'training',cam:'camera',play_tab:'board',tour:'tournament',tournaments:'tournament',minus:'remove',plus:'add',trash:'delete',x:'close',ok:'check',mic:'voice',streak:'flame','sound':'sound-on',mute:'sound-off'};
window.ICONS=P;
/* Kurzform für die Tab-Schlüssel der App (play = Spielen-Tab = Scheibe). Wird u. a. vom Komponentenblatt genutzt. */
const TAB={play:'board',freunde:'users',train:'training',cam:'camera'};
window.Icons={svg:(k,size)=>window.ICON(TAB[k]||k,size),names:()=>Object.keys(P)};
window.ICON_GROUPS=[
  ['Navigation',['home','board','training','stats','profile','shop','tournament','settings']],
  ['Aktionen',['back','close','undo','edit','delete','add','remove','backspace','share','download','upload','check','refresh','rotate-left','rotate-right','arrow-right','arrow-up','arrow-down','trend-up','trend-down','chevron-left','chevron-right','chevron-up','chevron-down','menu','more']],
  ['Kamera und Ton',['camera','camera-off','zoom-in','zoom-out','lens','sound-on','sound-off','voice','timer','play','pause','stop','record','tasten']],
  ['Status',['warning','info','lock','cloud','wifi','wifi-off','qr','key','mail','logout','user','users','bot']],
  ['Belohnung',['coin','trophy','medal','star','flame','target']],
  ['Darts',['dart','board','treble','double','bull','oche','mark-1','mark-2','mark-3']]
];
window.ICON=function(name,size){
  const k=P[name]?name:ALIAS[name];
  if(!k)return'';
  const s=size||24;/* Zahl in px oder Text wie '1em' */
  return`<svg class="icn icn-${k}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[k]}</svg>`;
};
})();
