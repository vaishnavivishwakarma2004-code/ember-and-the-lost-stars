const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
const overlay=document.querySelector('#overlay'),playBtn=document.querySelector('#playBtn');
const levelMenu=document.querySelector('#levelMenu'),levelCards=document.querySelector('#levelCards');
const progressKey='ember-lost-stars-completed-levels';
const ratingsKey='ember-lost-stars-best-ratings';
const resultScreen=document.querySelector('#resultScreen');
let completedLevels=0;
try{completedLevels=Math.max(0,Math.min(8,Number(localStorage.getItem(progressKey))||0))}catch{}
let bestRatings=Array(8).fill(0);
try{const saved=JSON.parse(localStorage.getItem(ratingsKey));if(Array.isArray(saved))bestRatings=bestRatings.map((_,i)=>Math.max(0,Math.min(3,Number(saved[i])||0)))}catch{}
// Older saves tracked unlocks but not ratings. A cleared level earns at least one star.
for(let i=0;i<completedLevels;i++)bestRatings[i]=Math.max(1,bestRatings[i]);
try{localStorage.setItem(ratingsKey,JSON.stringify(bestRatings))}catch{}
const W=960,H=540;let worldW=1260,keys={},state='title',camera=0,last=0,time=0,levelElapsed=0,levelHits=0,shake=0,sound=true,particles=[],enemies=[],fragments=[],levelIndex=0,level;
function portraitGame(){return window.matchMedia('(max-width:700px) and (orientation:portrait)').matches}
function visibleWorldWidth(){return portraitGame()?Math.min(W,H*canvas.clientWidth/Math.max(1,canvas.clientHeight)):W}
const rotateBtn=document.querySelector('#rotateBtn');
if(document.documentElement.requestFullscreen&&screen.orientation?.lock)rotateBtn.hidden=false;
rotateBtn.addEventListener('click',async()=>{
  try{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch{
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  }
});
const fullscreenBtn=document.querySelector('#fullscreenBtn');
if(document.documentElement.requestFullscreen)fullscreenBtn.hidden=false;
fullscreenBtn.addEventListener('click',async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else{
      await document.documentElement.requestFullscreen();
      if(screen.orientation?.lock&&window.matchMedia('(pointer:coarse)').matches)
        await screen.orientation.lock('landscape').catch(()=>{});
    }
  }catch{}
});
document.addEventListener('fullscreenchange',()=>{
  fullscreenBtn.textContent=document.fullscreenElement?'⛶ Exit fullscreen':'⛶ Fullscreen';
});
let player={x:72,y:310,vx:0,vy:0,w:24,h:35,onGround:false,light:true,energy:100,hearts:3,invuln:0,facing:1,frags:0,checkpoint:72};
let solid=[],hidden=[],decor=[],moving=[],spikes=[];
const levels=[
 {name:'Whispering Cliffs',width:1260,exit:1140,colors:['#0b102c','#20254d','#5b4665'],
  solid:[[0,430,285],[370,395,225],[690,350,210],[990,420,270]],hidden:[[298,392,58],[612,357,63],[914,370,64]],
  decor:[[95,430,95],[485,395,120],[785,350,95],[1080,420,110]],fragment:[788,302],enemies:[[1070,391,1050,65]],moving:[],spikes:[]},
 {name:'Mirror Marsh',width:1450,exit:1340,colors:['#081e29','#174b56','#4b776f'],
  solid:[[0,420,270],[355,385,190],[655,420,205],[960,355,195],[1250,410,200]],hidden:[[282,385,59],[568,371,55],[874,376,65],[1170,366,61]],
  decor:[[115,420,145],[475,385,110],[765,420,130],[1060,355,95],[1350,410,140]],fragment:[1030,305],enemies:[[735,391,735,70],[1300,381,1310,75]],moving:[[610,333,72,35],[1067,312,68,44]],spikes:[]},
 {name:'Starfall Keep',width:1700,exit:1580,colors:['#180e29','#38224b','#84516a'],
  solid:[[0,415,250],[350,370,170],[620,335,170],[895,390,180],[1185,345,175],[1460,410,240]],hidden:[[265,380,70],[535,337,70],[804,345,71],[1091,353,75],[1375,370,68]],
  decor:[[105,415,95],[435,370,85],[715,335,90],[990,390,95],[1260,345,105],[1560,410,125]],fragment:[1260,296],enemies:[[705,307,710,55],[1020,362,1015,60],[1525,381,1525,75]],moving:[],spikes:[[405,370,28],[970,390,30],[1235,345,30]]},
 {name:'Moonlit Gardens',width:1580,exit:1460,colors:['#0d193a','#26375b','#526783'],
  solid:[[0,420,270],[350,380,190],[645,345,195],[945,390,210],[1250,410,330]],hidden:[[283,386,55],[557,350,67],[855,355,72],[1170,370,64]],
  decor:[[110,420,130],[430,380,95],[740,345,115],[1030,390,100],[1365,410,135]],fragment:[1030,350],enemies:[[710,316,710,65],[1320,381,1320,80]],moving:[[810,310,67,24]],spikes:[]},
 {name:'Crystal Cavern',width:1640,exit:1510,colors:['#10152e','#293b59','#455875'],
  solid:[[0,425,265],[350,390,180],[635,355,190],[930,410,205],[1235,365,185],[1460,415,180]],hidden:[[278,390,56],[548,355,69],[840,365,70],[1150,375,65],[1430,370,31]],
  decor:[[130,425,80],[425,390,80],[705,355,85],[1005,410,90],[1295,365,90],[1540,415,90]],fragment:[1300,328],enemies:[[740,326,735,65],[1030,381,1030,70]],moving:[],spikes:[[405,390,25],[985,410,28],[1260,365,25]]},
 {name:'Sky Ruins',width:1720,exit:1590,colors:['#08172e','#254565','#627891'],
  solid:[[0,430,265],[355,395,180],[640,350,185],[930,390,205],[1230,345,195],[1500,405,220]],hidden:[[282,390,58],[550,355,70],[845,365,66],[1150,350,66],[1438,370,52]],
  decor:[[105,430,110],[435,395,95],[710,350,120],[1010,390,105],[1315,345,110],[1580,405,95]],fragment:[1310,305],enemies:[[735,321,735,70],[1300,316,1300,80]],moving:[[850,325,70,32],[1450,330,55,35]],spikes:[],wind:.65},
 {name:'Eclipse Crossing',width:1780,exit:1650,colors:['#0b1027','#2f2855','#675478'],
  solid:[[0,420,260],[355,375,180],[655,410,185],[940,350,195],[1235,390,200],[1535,415,245]],hidden:[[280,380,61],[550,350,72],[855,370,67],[1150,350,70],[1450,370,66]],
  decor:[[90,420,90],[430,375,100],[730,410,105],[1010,350,95],[1320,390,100],[1625,415,95]],fragment:[1305,350],enemies:[[730,381,730,60],[1020,321,1020,70],[1610,386,1610,75]],moving:[[1170,310,62,34]],spikes:[[425,375,25],[980,350,25]]},
 {name:'The Last Beacon',width:1900,exit:1775,colors:['#0b102c','#293354','#5d536f'],
  solid:[[0,430,265],[360,390,180],[650,350,190],[950,410,205],[1255,355,195],[1560,405,340]],hidden:[[280,395,65],[555,355,72],[855,365,72],[1170,370,68],[1465,365,74]],
  decor:[[100,430,110],[435,390,95],[735,350,110],[1035,410,90],[1340,355,115],[1680,405,150]],fragment:[1350,318],enemies:[[720,321,720,75],[1020,381,1020,85],[1640,376,1640,90]],moving:[[885,315,60,27]],spikes:[[420,390,28],[1020,410,25],[1290,355,25],[1620,405,30]],wind:.45}
];
const starsFixed=Array.from({length:100},(_,i)=>({x:(i*137.7)%worldW,y:20+(i*73.3)%245,r:.5+(i%4)*.35,phase:i*1.7}));
function loadLevel(i){levelIndex=i;level=levels[i];worldW=level.width;solid=level.solid.map(([x,y,w])=>({x,y,w,h:H-y}));hidden=level.hidden.map(([x,y,w])=>({x,y,w,h:13}));decor=level.decor.map(([x,y,h])=>({x,y,h}));moving=level.moving.map(([x,y,w,range],n)=>({x,y,w,h:13,baseY:y,range,phase:n*2}));spikes=level.spikes.map(([x,y,w])=>({x,y,w}));fragments=[{x:level.fragment[0],y:level.fragment[1],taken:false}];enemies=level.enemies.map(([x,y,base,range])=>({x,y,base,range,dir:1}));player.x=60;player.y=solid[0].y-player.h;player.vx=0;player.vy=0;player.onGround=true;player.energy=100;player.light=true;player.checkpoint=60;camera=0;levelElapsed=0;levelHits=0;particles=[];shake=0;keys={};document.querySelector('.objective').textContent=`✧ Level ${i+1}/${levels.length}: ${level.name} · Find the fragment and reach the beacon.`}
function renderLevelCards(){
  levelCards.replaceChildren();
  levels.forEach((entry,i)=>{
    const card=document.createElement('button');
    card.type='button';card.className='level-card';card.dataset.level=String(i);
    card.style.left=`${[12,56,26,62,13,55,30,61][i]}%`;
    card.style.bottom=`${58+i*175}px`;
    card.disabled=i>completedLevels;
    const status=i>completedLevels?'🔒':i<completedLevels?'✦':'▶';
    const rating=bestRatings[i];
    card.setAttribute('aria-label',`Level ${i+1}: ${entry.name}, ${i>completedLevels?'locked':rating+' of 3 stars'}`);
    card.title=`Level ${i+1}: ${entry.name}`;
    card.innerHTML=`<span class="level-state">${status}</span><span class="level-number">${i+1}</span><span class="level-rating" aria-hidden="true">${'★'.repeat(rating)}${'☆'.repeat(3-rating)}</span>`;
    card.addEventListener('click',()=>startSelectedLevel(i));levelCards.append(card);
  });
}
function showTitle(){state='title';keys={};document.body.classList.remove('is-playing');overlay.classList.remove('hidden');levelMenu.classList.add('hidden');resultScreen.classList.add('hidden');document.querySelector('.objective').textContent='✧ Follow the star trail across eight islands.'}
function showLevelMenu(){state='menu';keys={};document.body.classList.remove('is-playing');overlay.classList.add('hidden');resultScreen.classList.add('hidden');levelMenu.classList.remove('hidden');renderLevelCards();const map=document.querySelector('#levelMap');map.scrollTop=map.scrollHeight;requestAnimationFrame(()=>{if(state==='menu')map.scrollTop=map.scrollHeight});document.querySelector('.objective').textContent='✧ Scroll upward to discover more levels.'}
function startSelectedLevel(i){if(i>completedLevels||i<0||i>=levels.length)return;startMusic();player={x:72,y:310,vx:0,vy:0,w:24,h:35,onGround:false,light:true,energy:100,hearts:3,invuln:0,facing:1,frags:i,checkpoint:72};loadLevel(i);state='play';document.body.classList.add('is-playing');overlay.classList.add('hidden');levelMenu.classList.add('hidden');resultScreen.classList.add('hidden')}
function reset(){startSelectedLevel(levelIndex)}
function nextLevel(){startSelectedLevel(levelIndex+1)}
function showResult(won,rating=0){
  state=won?'complete':'lose';keys={};document.body.classList.remove('is-playing');overlay.classList.add('hidden');levelMenu.classList.add('hidden');resultScreen.classList.remove('hidden');
  document.querySelector('#resultEyebrow').textContent=won?'CONGRATS!':'TRY AGAIN';
  document.querySelector('#resultStars').innerHTML=`${'★'.repeat(rating)}<span class="empty">${'☆'.repeat(3-rating)}</span>`;
  document.querySelector('#resultStars').setAttribute('aria-label',`${rating} of 3 stars`);
  document.querySelector('#resultTitle').textContent=won?(levelIndex===levels.length-1?'STARS RESTORED':'LEVEL UP'):'GAME OVER';
  document.querySelector('#resultText').textContent=won?(levelIndex===levels.length-1?'You restored every beacon!':`Level ${levelIndex+2} unlocked: ${levels[levelIndex+1].name}`):`The shadows caught Ember in Level ${levelIndex+1}. Try again!`;
  document.querySelector('#resultNext').textContent=won?(levelIndex===levels.length-1?'LEVELS →':'NEXT →'):'RETRY →';
}
function performanceRating(){const par=80+level.width/28;return levelHits===0&&levelElapsed<=par?3:levelHits<=1&&levelElapsed<=par*1.5?2:1}
function completeLevel(){
  const rating=performanceRating();
  completedLevels=Math.max(completedLevels,levelIndex+1);
  bestRatings[levelIndex]=Math.max(bestRatings[levelIndex],rating);
  try{localStorage.setItem(progressKey,String(completedLevels));localStorage.setItem(ratingsKey,JSON.stringify(bestRatings))}catch{}
  renderLevelCards();showResult(true,rating);
  const minutes=Math.floor(levelElapsed/60),seconds=String(Math.floor(levelElapsed%60)).padStart(2,'0');
  document.querySelector('#resultText').textContent+=` · ${minutes}:${seconds} · ${levelHits} hit${levelHits===1?'':'s'} · ${rating} star${rating===1?'':'s'}`;
  playTone(620,.2);
}
function end(win){if(win){completeLevel();return}showResult(false);playTone(190,.25)}
let audioContext;
const music=document.querySelector('#music');
const soundBtn=document.querySelector('#soundBtn');
music.volume=.55;
function updateSoundButton(){soundBtn.textContent=sound?'♪ Sound on':'♪ Sound off';soundBtn.setAttribute('aria-pressed',String(sound))}
function startMusic(){
  if(!sound)return;
  const attempt=music.play();
  if(attempt?.catch)attempt.catch(()=>{if(!music.paused)return;sound=false;updateSoundButton()});
}
function unlockAudio(){
  if(!sound)return;
  try{
    audioContext??=new (window.AudioContext||window.webkitAudioContext)();
    if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  }catch{}
}
function tone(freq,duration=.08,type='sine',volume=.05){
  if(!sound)return;
  unlockAudio();
  if(!audioContext)return;
  const a=audioContext,o=a.createOscillator(),g=a.createGain(),start=a.currentTime;
  o.type=type;o.frequency.setValueAtTime(freq,start);
  g.gain.setValueAtTime(.001,start);g.gain.exponentialRampToValueAtTime(volume,start+.012);
  g.gain.exponentialRampToValueAtTime(.001,start+duration);
  o.connect(g).connect(a.destination);o.start(start);o.stop(start+duration+.01);
  o.onended=()=>{o.disconnect();g.disconnect()};
}
function playTone(freq,duration){tone(freq,duration,'sine',.07);setTimeout(()=>tone(freq*1.5,duration*.8,'sine',.04),90)}
function collide(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function burst(x,y,color,count=13){for(let i=0;i<count;i++)particles.push({x,y,vx:(Math.random()-.5)*5,vy:(Math.random()-.5)*5,life:1,color,size:1+Math.random()*3})}
function hurt(){if(player.invuln>0||state!=='play')return;player.hearts--;levelHits++;player.invuln=1.5;shake=9;burst(player.x+12,player.y+15,'#ff8e99',18);tone(160,.3,'sawtooth',.035);if(player.hearts<=0)end(false);else{player.x=player.checkpoint;player.y=solid[0].y-player.h;player.vx=0;player.vy=0;player.energy=Math.max(45,player.energy)}}
function update(dt){if(state!=='play')return;time+=dt;dt=Math.min(dt,.033);levelElapsed+=dt;player.invuln=Math.max(0,player.invuln-dt);shake*=.87;
  let move=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);player.vx+=(move*3.25-player.vx)*Math.min(1,dt*13);if(move)player.facing=move;
  if((keys.Space||keys.ArrowUp||keys.KeyW)&&player.onGround){player.vy=-10.8;player.onGround=false;keys.Space=keys.ArrowUp=keys.KeyW=false;tone(390,.11)}
  player.vy=Math.min(13,player.vy+27*dt);const oldBottom=player.y+player.h;const wind=(level.wind??(levelIndex===1?.55:0))*Math.sin(time*1.9);player.x=Math.max(0,Math.min(worldW-player.w,player.x+(player.vx+wind)*dt*60));player.y+=player.vy*dt*60;player.onGround=false;
  for(const p of moving)p.y=p.baseY+Math.sin(time*1.6+p.phase)*p.range;
  for(const p of [...solid,...(player.light?hidden:[]),...moving])if(player.vy>=0&&oldBottom<=p.y+8&&collide(player,p)){player.y=p.y-player.h;player.vy=0;player.onGround=true}
  if(player.light)player.energy=Math.max(0,player.energy-dt*5);else player.energy=Math.min(100,player.energy+dt*9);if(player.energy===0)player.light=false;
  if(player.y>H+80)hurt();
  for(const f of fragments)if(!f.taken&&Math.hypot(player.x+12-f.x,player.y+15-f.y)<31){f.taken=true;player.frags++;player.energy=Math.min(100,player.energy+30);burst(f.x,f.y,'#ffda8e',25);playTone(520,.14)}
  for(const e of enemies){const near=Math.abs(player.x-e.x)<215&&player.light;e.x+=e.dir*(near?1.75:.62)*dt*60;if(e.x>e.base+e.range||e.x<e.base-e.range)e.dir*=-1;e.y+=Math.sin(time*2+e.base)*.15;if(Math.hypot(player.x+12-e.x,player.y+18-e.y)<26)hurt()}
  for(const s of spikes)if(collide(player,{x:s.x+3,y:s.y-17,w:s.w-6,h:17}))hurt();
  if(player.x>level.exit-25&&fragments[0].taken)completeLevel();
  const viewWidth=visibleWorldWidth();
  camera+=(Math.max(0,Math.min(worldW-viewWidth,player.x-viewWidth*.35))-camera)*Math.min(1,dt*5);
  for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.08;p.life-=dt*1.4}particles=particles.filter(p=>p.life>0)
}
function rounded(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function draw(){let sx=shake?((Math.random()-.5)*shake):0;ctx.save();ctx.translate(sx,0);
  const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,level.colors[0]);sky.addColorStop(.6,level.colors[1]);sky.addColorStop(1,level.colors[2]);ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.translate(-camera*.16,0);ctx.fillStyle='#f8e4b5';ctx.shadowColor='#e9d0b1';ctx.shadowBlur=38;ctx.beginPath();ctx.arc(738,110,37,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#151b3b';ctx.beginPath();ctx.arc(723,100,34,0,Math.PI*2);ctx.fill();for(const s of starsFixed){ctx.globalAlpha=.3+.5*(.5+.5*Math.sin(time*1.5+s.phase));ctx.fillStyle='#ebecff';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill()}ctx.globalAlpha=1;ctx.restore();
  for(let layer=0;layer<3;layer++){ctx.save();ctx.translate(-camera*(.22+layer*.13),0);ctx.fillStyle=['#222a4c','#263252','#303451'][layer];for(let i=-2;i<16;i++){let x=i*235+layer*70,h=85+((i*37+layer*49)%110);ctx.beginPath();ctx.moveTo(x,H);ctx.lineTo(x+30,H-h);ctx.lineTo(x+95,H-h-25);ctx.lineTo(x+180,H-h+15);ctx.lineTo(x+235,H);ctx.fill()}ctx.restore()}
  ctx.save();ctx.translate(-camera,0);
  for(const p of solid){ctx.fillStyle='#161e35';ctx.fillRect(p.x,p.y+8,p.w,H-p.y);ctx.fillStyle='#566678';ctx.fillRect(p.x,p.y,p.w,10);ctx.fillStyle='#94a7a2';ctx.fillRect(p.x,p.y,p.w,3);ctx.fillStyle='#334453';for(let i=0;i<p.w;i+=32)ctx.fillRect(p.x+i,p.y+12,8,18)}
  for(const p of hidden){ctx.globalAlpha=player.light?.87:.10;ctx.shadowColor='#92d8de';ctx.shadowBlur=player.light?18:0;rounded(p.x,p.y,p.w,p.h,5,'#8ed5da');ctx.shadowBlur=0;ctx.globalAlpha=1}
  for(const p of moving){ctx.shadowColor='#b6f5e4';ctx.shadowBlur=18;rounded(p.x,p.y,p.w,p.h,6,'#a4e1d1');ctx.shadowBlur=0}
  for(const s of spikes){ctx.fillStyle='#df8aaf';ctx.shadowColor='#f59ab6';ctx.shadowBlur=12;for(let i=0;i<s.w;i+=10){ctx.beginPath();ctx.moveTo(s.x+i,s.y);ctx.lineTo(s.x+i+5,s.y-17);ctx.lineTo(s.x+i+10,s.y);ctx.fill()}ctx.shadowBlur=0}
  for(const d of decor){ctx.fillStyle='#273848';ctx.fillRect(d.x-8,d.y-d.h,16,d.h);ctx.fillStyle='#3b5660';ctx.beginPath();ctx.moveTo(d.x-46,d.y-d.h+23);ctx.lineTo(d.x,d.y-d.h-36);ctx.lineTo(d.x+46,d.y-d.h+23);ctx.fill();ctx.strokeStyle='#9da497';ctx.lineWidth=2;ctx.strokeRect(d.x-3,d.y-d.h+13,6,18);ctx.fillStyle='#e7bc78';ctx.shadowColor='#ffd488';ctx.shadowBlur=player.light?15:6;ctx.fillRect(d.x-2,d.y-d.h+16,4,13);ctx.shadowBlur=0}
  // Ancient doorway and beacon.
  const exitY=solid.at(-1).y,ex=level.exit;ctx.fillStyle='#293547';ctx.fillRect(ex-38,exitY-197,76,197);ctx.fillStyle='#566878';ctx.fillRect(ex-45,exitY-207,90,12);ctx.fillStyle='#0d162b';ctx.beginPath();ctx.arc(ex,exitY-99,25,Math.PI,0);ctx.lineTo(ex+25,exitY);ctx.lineTo(ex-25,exitY);ctx.fill();ctx.strokeStyle=fragments[0].taken?'#ffe09c':'#776c83';ctx.lineWidth=4;ctx.shadowColor='#ffd17c';ctx.shadowBlur=fragments[0].taken?35:0;ctx.beginPath();ctx.arc(ex,exitY-99,25,Math.PI,0);ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#f3c779';ctx.font='36px Georgia';ctx.fillText('✦',ex-17,exitY-202);
  for(const f of fragments)if(!f.taken){let y=f.y+Math.sin(time*3+f.x)*5;ctx.save();ctx.translate(f.x,y);ctx.rotate(time);ctx.shadowColor='#ffdb83';ctx.shadowBlur=24;ctx.fillStyle='#ffe2a0';ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(5,-5);ctx.lineTo(16,0);ctx.lineTo(5,5);ctx.lineTo(0,16);ctx.lineTo(-5,5);ctx.lineTo(-16,0);ctx.lineTo(-5,-5);ctx.fill();ctx.restore()}
  for(const e of enemies){let a=player.light&&Math.abs(player.x-e.x)<240?1:.8;ctx.globalAlpha=a;ctx.fillStyle='#111527';ctx.shadowColor='#bd8bca';ctx.shadowBlur=18;ctx.beginPath();ctx.ellipse(e.x,e.y,19,23,0,0,7);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#e9a5ba';ctx.fillRect(e.x-8,e.y-4,5,3);ctx.fillRect(e.x+4,e.y-4,5,3);ctx.globalAlpha=1}
  if(player.light){let lx=player.x+12+player.facing*12,ly=player.y+17;let glow=ctx.createRadialGradient(lx,ly,4,lx,ly,125);glow.addColorStop(0,'#ffd58d99');glow.addColorStop(.4,'#e6ad5b44');glow.addColorStop(1,'#e6ad5b00');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(lx,ly,125,0,7);ctx.fill()}
  if(player.invuln===0||Math.floor(time*13)%2===0){let x=player.x,y=player.y;ctx.fillStyle='#8da9b1';rounded(x+3,y+8,19,25,7,'#a8b9b7');ctx.fillStyle='#d8a48c';ctx.beginPath();ctx.arc(x+12,y+9,9,0,7);ctx.fill();ctx.fillStyle='#34445b';ctx.beginPath();ctx.arc(x+12,y+5,10,Math.PI,0);ctx.fill();ctx.fillStyle='#f3c67e';ctx.fillRect(x+player.facing*13+8,y+17,7,12);ctx.shadowColor='#ffd78b';ctx.shadowBlur=player.light?17:0;ctx.fillStyle=player.light?'#ffe0a0':'#655c64';ctx.fillRect(x+player.facing*13+10,y+19,3,7);ctx.shadowBlur=0;ctx.fillStyle='#203149';ctx.fillRect(x+5,y+31,6,5);ctx.fillRect(x+16,y+31,6,5)}
  for(const p of particles){ctx.globalAlpha=p.life;ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size)}ctx.globalAlpha=1;ctx.restore();
  // HUD.
  if(portraitGame()){
    const viewWidth=visibleWorldWidth();
    rounded(10,10,viewWidth-20,70,11,'#0b102cdd');
    ctx.font='21px sans-serif';ctx.fillStyle='#ff9eaa';ctx.fillText('♥'.repeat(player.hearts),20,40);
    ctx.font='13px sans-serif';ctx.fillStyle='#f2d5aa';ctx.fillText(`✦ ${player.frags}/${levels.length}   LEVEL ${levelIndex+1}/${levels.length}`,118,38);
    ctx.fillStyle='#cfd6e7';ctx.font='10px sans-serif';ctx.fillText('LANTERN',20,64);
    rounded(83,55,Math.max(35,viewWidth-105),8,4,'#37364d');
    rounded(83,55,Math.max(35,viewWidth-105)*player.energy/100,8,4,'#efbf79');
    ctx.restore();return;
  }
  rounded(21,20,205,49,12,'#0b102cbb');ctx.font='19px sans-serif';ctx.fillStyle='#ff9eaa';ctx.fillText('♥'.repeat(player.hearts),36,51);ctx.font='13px sans-serif';ctx.fillStyle='#d4d8e5';ctx.fillText('✦ '+player.frags+'/'+levels.length,143,49);
  rounded(236,20,147,49,12,'#0b102cbb');ctx.fillStyle='#cfd6e7';ctx.font='11px sans-serif';ctx.fillText('LANTERN',249,40);rounded(249,47,118,8,4,'#37364d');rounded(249,47,118*player.energy/100,8,4,'#efbf79');
  rounded(395,20,250,49,12,'#0b102cbb');ctx.fillStyle='#f2d5aa';ctx.font='11px sans-serif';ctx.fillText(`LEVEL ${levelIndex+1} / ${levels.length} · ${level.name.toUpperCase()}`,408,49);
  if(player.x>level.exit-170&&!fragments[0].taken){rounded(650,23,289,38,9,'#0b102cdd');ctx.fillStyle='#f5d49f';ctx.font='13px sans-serif';ctx.fillText('Find this level’s star fragment',663,47)}
  ctx.restore()}
const STEP=1/60;
let accumulator=0;
function loop(ts){
  if(!last)last=ts;
  accumulator+=Math.min((ts-last)/1000,.1);
  last=ts;
  let steps=0;
  while(accumulator>=STEP&&steps<6){update(STEP);accumulator-=STEP;steps++}
  if(steps===6)accumulator=0;
  drawFrame();
  requestAnimationFrame(loop);
}
function drawFrame(){drawScene()}
// Keep the renderer separate from the animation loop for easy replay.
const drawScene=draw;
function toggleLantern(){if(state==='play'&&(player.energy>2||player.light)){player.light=!player.light;tone(player.light?530:270,.1)}}
window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='KeyF'&&!e.repeat)toggleLantern();keys[e.code]=true});
window.addEventListener('keyup',e=>keys[e.code]=false);
window.addEventListener('blur',()=>{keys={};last=0;accumulator=0});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys={};last=0;accumulator=0}});
document.querySelectorAll('.touch-controls button').forEach(button=>{
  const key=button.dataset.key;
  let activePointer=null;
  button.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(activePointer!==null)return;
    activePointer=e.pointerId;
    button.setPointerCapture(e.pointerId);
    button.blur();
    button.classList.add('pressed');
    if(key==='KeyF')toggleLantern();else keys[key]=true;
  });
  const release=e=>{
    e.preventDefault();
    if(e.pointerId!==activePointer)return;
    activePointer=null;
    button.classList.remove('pressed');
    if(key!=='KeyF')keys[key]=false;
  };
  button.addEventListener('pointerup',release);
  button.addEventListener('pointercancel',release);
  button.addEventListener('lostpointercapture',release);
  for(const eventName of ['click','contextmenu','selectstart','dragstart'])
    button.addEventListener(eventName,e=>e.preventDefault());
});
let installPrompt;
const installBtn=document.querySelector('#installBtn');
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;installBtn.hidden=false});
installBtn.addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;installBtn.hidden=true});
window.addEventListener('appinstalled',()=>{installPrompt=null;installBtn.hidden=true});
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}));
document.addEventListener('pointerdown',unlockAudio,{capture:true});
playBtn.addEventListener('click',()=>{startMusic();unlockAudio();showLevelMenu();playTone(520,.13)});
document.querySelector('#menuBack').addEventListener('click',showTitle);
document.querySelector('#resultBack').addEventListener('click',showLevelMenu);
document.querySelector('#resultNext').addEventListener('click',()=>state==='lose'?reset():levelIndex===levels.length-1?showLevelMenu():nextLevel());
document.querySelector('#levelsBtn').addEventListener('click',()=>{startMusic();showLevelMenu()});
soundBtn.addEventListener('click',()=>{sound=!sound;updateSoundButton();if(sound){startMusic();unlockAudio();playTone(660,.13)}else music.pause()});
document.querySelector('#helpBtn').addEventListener('click',()=>alert(`Move: A / D or left / right arrows\nJump: Space, W or up arrow\nToggle lantern: F\nCollect one star fragment in each level, then reach its beacon. Clear all ${levels.length} levels to win.`));
loadLevel(0);showTitle();requestAnimationFrame(loop);
