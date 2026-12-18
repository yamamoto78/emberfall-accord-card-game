'use strict';
/* =====================================================================
 * Emberfall Accord — make.fun card game entry (cardgame-entry)
 * An original three-lane dueling card game vs The Ashen Envoy.
 * No external assets; all art is CSS, all sound is WebAudio.
 *
 * Revision (tactical preview pass):
 *   - Clash forecast panel: before you end your turn it totals the
 *     hero damage, Accord strikes, kills and losses your clash will
 *     cause (and the Envoy's reply if the board stands), and calls
 *     out LETHAL / Accord-sealing / incoming-lethal lines in colour.
 *   - Harmony preview: hand cards that would trigger Suit Harmony
 *     right now glow and carry a "Harmony +1 Accord" tag, so combos
 *     are visible before you commit energy.
 * ===================================================================== */

// ---------- seeded RNG ----------
function mulberry32(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;
  let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;
  return((t^t>>>14)>>>0)/4294967296;}}
const params=new URLSearchParams(location.search);
const SHOT=params.get('shot'); const AUTOTEST=params.has('autotest');
let rng=mulberry32(parseInt(params.get('seed')||'7',10)||7);
const SPEED=AUTOTEST?0.02:1;
const sleep=ms=>new Promise(r=>setTimeout(r,ms*SPEED));
const $=s=>document.querySelector(s);

// ---------- card pool (all original) ----------
const SUITS={ember:{icon:'▲',label:'Ember'},tide:{icon:'●',label:'Tide'},
             thorn:{icon:'✿',label:'Thorn'},star:{icon:'★',label:'Star'}};
// fx kinds: dmg(target) dmgAll heal draw shield accord buffWard(target friendly)
// bc = battlecry when a creature enters a lane
const POOL=[
 // Ember ▲ — burn bright, burn fast
 {name:'Cinder Imp',suit:'ember',type:'creature',cost:1,atk:2,ward:1,rarity:'common',icon:'👺',
  text:'A spark with opinions.',flavor:'“It set the treaty on fire. Twice.”'},
 {name:'Ember Knight',suit:'ember',type:'creature',cost:2,atk:3,ward:2,rarity:'common',icon:'♞',
  text:'Sworn to the last lantern.',flavor:'Her oath glows hotter than her blade.'},
 {name:'Ashwood Brute',suit:'ember',type:'creature',cost:3,atk:4,ward:3,rarity:'rare',icon:'🌋',
  text:'It remembers being a forest.',flavor:'Now it is the reason forests fear.'},
 {name:'Phoenix Herald',suit:'ember',type:'creature',cost:5,atk:5,ward:4,rarity:'epic',icon:'🦚',
  bc:{kind:'dmgHero',n:2},text:'Battlecry: deal 2 damage to the rival hero.',
  flavor:'Every ending is just a warmer beginning.'},
 {name:'Kindle Bolt',suit:'ember',type:'spell',cost:1,rarity:'common',icon:'🔥',
  fx:{kind:'dmg',n:2},text:'Deal 2 damage to a creature or the rival hero.',
  flavor:'Small flame, large argument.'},
 {name:'Pyre Wave',suit:'ember',type:'spell',cost:3,rarity:'rare',icon:'☄️',
  fx:{kind:'dmgAll',n:2},text:'Deal 2 damage to ALL rival creatures.',
  flavor:'The tide, but made of fire.'},
 // Tide ● — flow, mend, endure
 {name:'Mist Sprite',suit:'tide',type:'creature',cost:1,atk:1,ward:3,rarity:'common',icon:'🧚',
  text:'Hard to hit what is mostly weather.',flavor:'She giggles from inside the fog.'},
 {name:'Tidecaller Adept',suit:'tide',type:'creature',cost:2,atk:2,ward:3,rarity:'common',icon:'🐚',
  bc:{kind:'draw',n:1},text:'Battlecry: draw a card.',flavor:'The sea answers in whispers.'},
 {name:'Pearl Guardian',suit:'tide',type:'creature',cost:3,atk:2,ward:5,rarity:'rare',icon:'🦪',
  shielded:true,text:'Shielded: ignores the first damage it takes.',
  flavor:'A pearl is just a wound that learned patience.'},
 {name:'Leviathan Pup',suit:'tide',type:'creature',cost:4,atk:4,ward:5,rarity:'epic',icon:'🐋',
  text:'Only a pup. The harbor disagrees.',flavor:'It chases ships like sticks.'},
 {name:'Renewing Rain',suit:'tide',type:'spell',cost:2,rarity:'common',icon:'🌧️',
  fx:{kind:'heal',n:4},text:'Restore 4 life to your hero.',flavor:'Rain that remembers you fondly.'},
 {name:'Second Current',suit:'tide',type:'spell',cost:2,rarity:'rare',icon:'🌊',
  fx:{kind:'draw',n:2},text:'Draw 2 cards.',flavor:'The river always keeps a spare idea.'},
 // Thorn ✿ — roots, patience, thorns
 {name:'Bramble Cub',suit:'thorn',type:'creature',cost:1,atk:2,ward:2,rarity:'common',icon:'🦔',
  text:'Mostly thorns, entirely sincere.',flavor:'Hugging is discouraged.'},
 {name:'Grove Keeper',suit:'thorn',type:'creature',cost:2,atk:1,ward:4,rarity:'common',icon:'🦉',
  bc:{kind:'heal',n:2},text:'Battlecry: restore 2 life to your hero.',
  flavor:'She prunes grudges like hedges.'},
 {name:'Venom Stalker',suit:'thorn',type:'creature',cost:3,atk:4,ward:2,rarity:'rare',icon:'🦂',
  text:'The garden bites back.',flavor:'Step softly. Apologize to the flowers.'},
 {name:'Thornwall Elder',suit:'thorn',type:'creature',cost:4,atk:3,ward:7,rarity:'epic',icon:'🌳',
  text:'A wall that grew opinions.',flavor:'It has outlived four treaties.'},
 {name:'Oaken Aegis',suit:'thorn',type:'spell',cost:2,rarity:'common',icon:'🛡️',
  fx:{kind:'shield',n:5},text:'Gain 5 shield. Shield absorbs damage first.',
  flavor:'Oak remembers every axe. And forgives none.'},
 {name:'Barkskin Blessing',suit:'thorn',type:'spell',cost:1,rarity:'rare',icon:'🍃',
  fx:{kind:'buffWard',n:3},text:'Give a friendly creature +3 ward.',
  flavor:'Bark is just armor that photosynthesizes.'},
 // Star ★ — foresight and falling light
 {name:'Starling Seer',suit:'star',type:'creature',cost:2,atk:2,ward:2,rarity:'common',icon:'🐦',
  bc:{kind:'draw',n:1},text:'Battlecry: draw a card.',flavor:'It read your fortune. It smirked.'},
 {name:'Moon Oracle',suit:'star',type:'creature',cost:3,atk:3,ward:4,rarity:'rare',icon:'🌙',
  bc:{kind:'accord',n:1},text:'Battlecry: gain 1 Accord.',flavor:'The moon keeps every promise twice.'},
 {name:'Comet Rider',suit:'star',type:'creature',cost:4,atk:5,ward:3,rarity:'rare',icon:'☄️',
  text:'Arrives loudly, leaves brighter.',flavor:'Her saddle is insured against gravity.'},
 {name:'Astral Warden',suit:'star',type:'creature',cost:5,atk:4,ward:6,rarity:'legend',icon:'🔮',
  shielded:true,text:'Shielded: ignores the first damage it takes.',
  flavor:'It guards the door between dusk and dawn.'},
 {name:'Foreseen Star',suit:'star',type:'spell',cost:1,rarity:'common',icon:'⭐',
  fx:{kind:'accord',n:2},text:'Gain 2 Accord.',flavor:'Destiny, itemized.'},
 {name:'Starfall',suit:'star',type:'spell',cost:4,rarity:'epic',icon:'🌠',
  fx:{kind:'dmg',n:5},text:'Deal 5 damage to a creature or the rival hero.',
  flavor:'The sky occasionally drops its arguments.'},
];
const byName=n=>POOL.find(c=>c.name===n);
let uidSeq=1;
function makeCard(def){return Object.assign({},def,{uid:uidSeq++,
  curWard:def.ward||0,curAtk:def.atk||0,shieldUp:!!def.shielded,bonus:0});}
function buildDeck(){
  const counts={common:2,rare:2,epic:1,legend:1};const deck=[];
  for(const def of POOL)for(let i=0;i<counts[def.rarity];i++)deck.push(makeCard(def));
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  return deck.slice(0,30);
}

// ---------- sound (generated, no files) ----------
let audio=null,muted=false,ambientNodes=null;
function ensureAudio(){
  if(SHOT)return;
  if(audio){if(audio.state==='suspended')audio.resume();return;}
  try{audio=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  const g=audio.createGain();g.gain.value=muted?0:0.035;g.connect(audio.destination);
  const o1=audio.createOscillator(),o2=audio.createOscillator();
  o1.type='sine';o1.frequency.value=196;o2.type='sine';o2.frequency.value=294.5;
  const lfo=audio.createOscillator(),lg=audio.createGain();
  lfo.frequency.value=0.07;lg.gain.value=0.016;lfo.connect(lg);lg.connect(g.gain);
  o1.connect(g);o2.connect(g);o1.start();o2.start();lfo.start();
  ambientNodes={g};
}
function tone(freq,dur,type,vol,slideTo){
  if(!audio||muted)return;
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  o.type=type||'sine';o.frequency.setValueAtTime(freq,t);
  if(slideTo)o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(vol||0.12,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+dur+0.02);
}
const sfx={
  play(){tone(392,.16,'triangle',.14,587);},
  draw(){tone(660,.09,'sine',.07,880);},
  hit(){tone(150,.2,'sawtooth',.13,60);},
  hurt(){tone(220,.25,'square',.09,110);},
  heal(){tone(523,.3,'sine',.1,784);},
  shield(){tone(440,.22,'triangle',.1,440);},
  accord(){tone(784,.18,'sine',.1);setTimeout(()=>tone(1047,.26,'sine',.1),90);},
  turn(){tone(330,.18,'triangle',.1,440);},
  win(){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.4,'triangle',.13),i*150));},
  lose(){[392,330,262,196].forEach((f,i)=>setTimeout(()=>tone(f,.42,'triangle',.12),i*170));},
  error(){tone(180,.14,'square',.07,140);},
};

// ---------- game state ----------
const DIFFS={story:{foeLife:20,label:'Story'},standard:{foeLife:24,label:'Standard'},
             ruthless:{foeLife:27,label:'Ruthless'}};
let G=null;
function newPlayer(name,icon,life){return{name,icon,life,maxLife:life,shield:0,
  energy:0,maxEnergy:0,hand:[],deck:[],discard:[],lanes:[null,null,null],accord:0,fatigue:0};}
function newGame(diff,seed){
  rng=mulberry32(seed);uidSeq=1;
  G={diff,round:1,turn:'you',busy:false,over:false,selected:-1,pending:null,
     you:newPlayer('You, Lantern Keeper','🧙',24),
     foe:newPlayer('The Ashen Envoy','🎭',DIFFS[diff].foeLife),
     log:[],stats:{played:0,dealt:0,taken:0,clashes:0,harmonies:0}};
  G.you.deck=buildDeck();G.foe.deck=buildDeck();
  for(let i=0;i<5;i++){drawCard(G.you,true);drawCard(G.foe,true);}
  startTurn('you',true);
  log(`The duel begins on ${DIFFS[diff].label}. Seal 15 Accord — or fell the Envoy.`,'big');
}
function other(p){return p===G.you?G.foe:G.you;}
function log(msg,cls){G.log.push({msg,cls:cls||''});if(G.log.length>60)G.log.shift();}
function drawCard(p,silent){
  if(p.hand.length>=7){if(!silent)log(`${p.name}: hand is full — no draw.`);return null;}
  if(p.deck.length===0){
    p.fatigue++;damageHero(p,p.fatigue,null);
    log(`Fatigue! ${p.name} takes ${p.fatigue} damage from an empty deck.`,'big');
    return null;
  }
  const c=p.deck.pop();p.hand.push(c);if(!silent&&p===G.you)sfx.draw();return c;
}
function startTurn(side,first){
  const p=G[side];G.turn=side;
  p.maxEnergy=Math.min(2+G.round,6);p.energy=p.maxEnergy;
  if(!first)drawCard(p);
  G.selected=-1;G.pending=null;
}
function harmony(p,card){return p.lanes.some(c=>c&&c.suit===card.suit);}
function gainAccord(p,n){
  p.accord+=n;
  if(p===G.you)sfx.accord();
  floater(p===G.you?'#player-bar':'#enemy-bar',`+${n} ⚖`,'accord');
  checkEnd();
}
function damageHero(p,n,source){
  let left=n;
  if(p.shield>0){const absorbed=Math.min(p.shield,left);p.shield-=absorbed;left-=absorbed;
    if(absorbed>0)floater(p===G.you?'#player-bar':'#enemy-bar',`🛡 -${absorbed}`,'info');}
  if(left>0){p.life-=left;
    floater(p===G.you?'#player-bar':'#enemy-bar',`-${left} ❤`,'dmg');
    if(source){gainAccordQuiet(source,1); // each strike on the hero earns 1 Accord
      if(source===G.you)G.stats.dealt+=left;else G.stats.taken+=left;}
    if(p===G.you)sfx.hurt();else sfx.hit();
  }
  checkEnd();
}
function gainAccordQuiet(p,n){p.accord+=n;checkEnd();}
function damageCreature(owner,card,n){
  if(card.shieldUp&&n>0){card.shieldUp=false;
    floaterEl(cardEl(card.uid),'🛡 blocked','info');sfx.shield();return;}
  card.curWard-=n;floaterEl(cardEl(card.uid),`-${n}`,'dmg');
  const el=cardEl(card.uid);if(el)el.classList.add('hit-flash');
}
function sweepDead(){
  for(const p of[G.you,G.foe])for(let i=0;i<3;i++){
    const c=p.lanes[i];
    if(c&&c.curWard<=0){p.lanes[i]=null;p.discard.push(c);
      log(`${c.name} shatters into embers.`,p===G.foe?'foe':'');}}
}
function checkEnd(){
  if(!G||G.over)return;
  const youWin=G.foe.life<=0||G.you.accord>=15;
  const foeWin=G.you.life<=0||G.foe.accord>=15;
  if(!youWin&&!foeWin)return;
  G.over=true;G.busy=false;
  const win=youWin&&!foeWin?true:foeWin&&!youWin?false:G.you.life>=G.foe.life;
  setTimeout(()=>showEnd(win),SHOT?0:650);
  if(win)sfx.win();else sfx.lose();
}

// ---------- playing cards ----------
function canAfford(p,card){return p.energy>=card.cost;}
async function playCreature(p,card,laneIdx){
  const harm=harmony(p,card);
  p.energy-=card.cost;p.hand=p.hand.filter(c=>c!==card);
  if(harm){card.curAtk+=1;card.curWard+=1;card.bonus=1;gainAccord(p,1);
    if(p===G.you)G.stats.harmonies++;}
  p.lanes[laneIdx]=card;
  if(p===G.you)G.stats.played++;
  log(`${p===G.you?'You play':'Envoy plays'} ${card.name} (${card.curAtk}/${card.curWard})${harm?' — Harmony! +1/+1, +1 ⚖':''}.`,
      p===G.foe?'foe':'');
  sfx.play();render();
  const el=cardEl(card.uid);if(el)el.classList.add('just-played');
  if(card.bc&&!G.over)await applyEffect(p,card.bc,card,harm?1:0,null);
  render();
}
async function playSpell(p,card,target){ // target: {creature,owner} | {hero:true} | null
  const harm=harmony(p,card);
  p.energy-=card.cost;p.hand=p.hand.filter(c=>c!==card);p.discard.push(card);
  if(harm){gainAccord(p,1);if(p===G.you)G.stats.harmonies++;}
  if(p===G.you)G.stats.played++;
  log(`${p===G.you?'You cast':'Envoy casts'} ${card.name}${harm?' — Harmony! +1 ⚖, stronger effect':''}.`,
      p===G.foe?'foe':'');
  sfx.play();render();
  await applyEffect(p,card.fx,card,harm?1:0,target);
  sweepDead();render();
}
async function applyEffect(p,fx,sourceCard,bonus,target){
  const foe=other(p),n=(fx.n||0)+bonus;
  switch(fx.kind){
    case 'dmg':
      if(target&&target.hero){log(`${sourceCard.name} strikes ${foe.name} for ${n}.`,p===G.foe?'foe':'');
        damageHero(foe,n,p);}
      else if(target&&target.creature){log(`${sourceCard.name} hits ${target.creature.name} for ${n}.`,p===G.foe?'foe':'');
        damageCreature(target.owner,target.creature,n);sfx.hit();}
      break;
    case 'dmgAll':
      log(`${sourceCard.name} scorches every rival creature for ${n}.`,p===G.foe?'foe':'');
      foe.lanes.forEach(c=>{if(c)damageCreature(foe,c,n);});sfx.hit();break;
    case 'dmgHero':damageHero(foe,n,p);log(`${sourceCard.name} singes ${foe.name} for ${n}.`,p===G.foe?'foe':'');break;
    case 'heal':{const healed=Math.min(n,p.maxLife-p.life);p.life+=healed;
      floater(p===G.you?'#player-bar':'#enemy-bar',`+${healed} ❤`,'heal');sfx.heal();
      log(`${p.name} restores ${healed} life.`,p===G.foe?'foe':'');break;}
    case 'draw':for(let i=0;i<n;i++)drawCard(p);
      log(`${p.name} draws ${n} card${n>1?'s':''}.`,p===G.foe?'foe':'');break;
    case 'shield':p.shield+=n;sfx.shield();
      floater(p===G.you?'#player-bar':'#enemy-bar',`+${n} 🛡`,'info');
      log(`${p.name} gains ${n} shield.`,p===G.foe?'foe':'');break;
    case 'accord':gainAccord(p,n);log(`${p.name} gains ${n} Accord.`,p===G.foe?'foe':'');break;
    case 'buffWard':
      if(target&&target.creature){target.creature.curWard+=n;sfx.shield();
        floaterEl(cardEl(target.creature.uid),`+${n} ward`,'heal');
        log(`${target.creature.name} gains +${n} ward.`,p===G.foe?'foe':'');}
      break;
  }
  await sleep(260);sweepDead();render();
}

// ---------- clash ----------
async function clash(p){
  const foe=other(p);let any=false;
  for(let i=0;i<3;i++){
    if(G.over)return;
    const atk=p.lanes[i];if(!atk)continue;
    any=true;G.stats.clashes++;
    const el=cardEl(atk.uid);
    if(el)el.classList.add(p===G.you?'lunge-up':'lunge-down');
    await sleep(300);
    const def=foe.lanes[i];
    if(def){
      log(`${atk.name} clashes with ${def.name} (${atk.curAtk} ⚔ ${def.curAtk}).`,p===G.foe?'foe':'');
      damageCreature(foe,def,atk.curAtk);
      damageCreature(p,atk,def.curAtk);
      sfx.hit();
    }else{
      log(`${atk.name} strikes ${foe.name} for ${atk.curAtk}!`,p===G.foe?'foe':'');
      damageHero(foe,atk.curAtk,p);
    }
    await sleep(340);sweepDead();render();
  }
  if(any&&!G.over)await sleep(160);
}

// ---------- tactical preview (clash forecast + harmony markers) ----------
// Pure read of the current board: what p's clash would do if it ran now.
// Shielded creatures ignore the first damage, so they neither die to the
// clash hit nor fall to retaliation — the forecast honours that.
function clashForecast(p){
  const foe=other(p);let face=0,strikes=0,kills=0,falls=0;
  for(let i=0;i<3;i++){
    const atk=p.lanes[i];if(!atk)continue;
    const def=foe.lanes[i];
    if(!def){face+=atk.curAtk;strikes++;}
    else{
      if(!def.shieldUp&&atk.curAtk>=def.curWard)kills++;
      if(!atk.shieldUp&&def.curAtk>=atk.curWard)falls++;
    }
  }
  return{face,strikes,kills,falls,
    lethal:face>=foe.life+foe.shield&&face>0,
    seals:p.accord+strikes>=15&&strikes>0};
}
function forecastLine(label,f,heroWord){
  const bits=[`${f.face} to ${heroWord}${f.strikes?` (+${f.strikes} ⚖)`:''}`];
  if(f.kills)bits.push(`${f.kills} kill${f.kills>1?'s':''}`);
  if(f.falls)bits.push(`${f.falls} of ${label==='Your clash'?'yours':'theirs'} ${f.falls>1?'fall':'falls'}`);
  return `<div class="forecast-row"><span>${label}</span><b>${bits.join(' · ')}</b></div>`;
}
function renderForecast(){
  const el=$('#clash-preview');if(!el)return;
  if(G.over){el.innerHTML='<div class="forecast-note">The duel is decided.</div>';return;}
  const mine=clashForecast(G.you),theirs=clashForecast(G.foe);
  let alert='';
  if(mine.lethal)alert='<div class="forecast-alert lethal">☠ LETHAL — ending your turn fells the Envoy</div>';
  else if(mine.seals)alert='<div class="forecast-alert seals">⚖ SEALS THE ACCORD — your clash strikes reach 15</div>';
  else if(theirs.lethal)alert='<div class="forecast-alert danger">⚠ The Envoy has lethal on its next clash</div>';
  else if(theirs.seals)alert='<div class="forecast-alert danger">⚠ The Envoy seals the Accord on its next clash</div>';
  el.innerHTML=`<h3>⚔ Clash Forecast</h3>${alert}`+
    forecastLine('Your clash',mine,'Envoy')+
    forecastLine('Envoy reply',theirs,'you')+
    '<div class="forecast-note">If the board stands. Glowing hand cards trigger Harmony.</div>';
}

// ---------- AI ----------
function cardValue(p,card){
  let v=card.cost*1.6+(harmony(p,card)?1.6:0);
  if(card.type==='creature')v+=card.curAtk*1.25+card.curWard+(card.shieldUp?1.2:0);
  if(card.fx)v+=({dmg:1.5,dmgAll:2.6,heal:1.2,draw:2.2,shield:1.4,accord:2.4,buffWard:1.1}[card.fx.kind]||1)*card.fx.n*0.55;
  if(card.bc)v+=1.1;
  return v;
}
function aiChooseLane(p,card){
  const foe=other(p);const empty=[0,1,2].filter(i=>!p.lanes[i]);
  if(!empty.length)return -1;
  if(G.diff==='story')return empty[Math.floor(rng()*empty.length)];
  // prefer an open lane opposite (face damage), else a lane it can kill and survive
  const open=empty.filter(i=>!foe.lanes[i]);
  if(open.length)return open[0];
  const kill=empty.find(i=>foe.lanes[i]&&card.curAtk>=foe.lanes[i].curWard&&card.curWard>foe.lanes[i].curAtk);
  return kill!==undefined?kill:empty[0];
}
function aiTarget(p,card){
  const foe=other(p);
  if(card.fx.kind==='buffWard'){
    const mine=p.lanes.filter(Boolean).sort((a,b)=>b.curAtk-a.curAtk);
    return mine.length?{creature:mine[0],owner:p}:null;
  }
  if(card.fx.kind!=='dmg')return null;
  const n=card.fx.n+(harmony(p,card)?1:0);
  const lethal=n>=foe.life+foe.shield;
  if(G.diff!=='story'&&(lethal||foe.life<=8))return{hero:true};
  const killable=foe.lanes.filter(c=>c&&!c.shieldUp&&c.curWard<=n)
    .sort((a,b)=>b.curAtk-a.curAtk);
  if(G.diff==='ruthless'&&killable.length&&killable[0].curAtk>=3)
    return{creature:killable[0],owner:foe};
  if(G.diff==='standard'&&killable.length&&rng()<0.7)
    return{creature:killable[0],owner:foe};
  if(G.diff==='story'&&rng()<0.5&&foe.lanes.some(Boolean)){
    const cs=foe.lanes.filter(Boolean);
    return{creature:cs[Math.floor(rng()*cs.length)],owner:foe};
  }
  return{hero:true};
}
async function aiTurn(){
  const p=G.foe;let plays=0;
  const maxPlays=G.diff==='story'?2:9;
  while(!G.over&&plays<maxPlays){
    let affordable=p.hand.filter(c=>canAfford(p,c)&&
      (c.type==='spell'||p.lanes.some(l=>!l))&&
      !(c.fx&&c.fx.kind==='buffWard'&&!p.lanes.some(Boolean))&&
      !(c.fx&&c.fx.kind==='dmgAll'&&!G.you.lanes.some(Boolean))&&
      !(c.fx&&c.fx.kind==='heal'&&p.life>=p.maxLife-1));
    if(!affordable.length)break;
    if(G.diff==='story'&&plays>0&&rng()<0.35)break;
    affordable.sort((a,b)=>cardValue(p,b)-cardValue(p,a));
    const card=G.diff==='story'
      ?affordable[Math.floor(rng()*affordable.length)]:affordable[0];
    await sleep(620);
    if(G.over)return;
    if(card.type==='creature'){
      const lane=aiChooseLane(p,card);if(lane<0)break;
      await playCreature(p,card,lane);
    }else{
      await playSpell(p,card,aiTarget(p,card));
    }
    plays++;render();
  }
  await sleep(420);
}

// ---------- turn flow ----------
async function endPlayerTurn(){
  if(!G||G.over||G.busy||G.turn!=='you')return;
  G.busy=true;G.selected=-1;G.pending=null;render();
  banner('⚔ Clash!');await sleep(620);
  await clash(G.you);
  if(G.over)return;
  banner('🎭 The Envoy Acts');sfx.turn();await sleep(760);
  G.round++;startTurn('foe');render();
  log(`— Round ${G.round}: the Envoy moves. —`,'foe');
  await aiTurn();
  if(G.over)return;
  banner('⚔ Envoy Clash');await sleep(560);
  await clash(G.foe);
  if(G.over)return;
  startTurn('you');G.busy=false;
  banner(`Round ${G.round} — Your Move`);sfx.turn();
  log(`— Round ${G.round}: your move. Energy ${G.you.energy}. —`,'big');
  render();
}

// ---------- rendering ----------
function cardEl(uid){return document.querySelector(`[data-uid="${uid}"]`);}
function floater(sel,text,cls){const el=$(sel);if(el)floaterEl(el,text,cls);}
function floaterEl(el,text,cls){
  if(!el||SHOT)return;
  const r=el.getBoundingClientRect(),f=document.createElement('div');
  f.className='floater '+(cls||'');f.textContent=text;
  f.style.left=(r.left+r.width/2)+'px';f.style.top=(r.top+r.height/2)+'px';
  $('#floaters').appendChild(f);setTimeout(()=>f.remove(),1200);
}
function banner(text){
  if(SHOT)return;
  const b=$('#banner');$('#banner-text').textContent=text;
  b.classList.remove('hidden');
  const t=$('#banner-text');t.style.animation='none';void t.offsetWidth;t.style.animation='';
  setTimeout(()=>b.classList.add('hidden'),1180);
}
const RARITY_GEM={common:'◆',rare:'◆',epic:'◆',legend:'★'};
function cardHTML(card,opts){
  opts=opts||{};
  const suit=SUITS[card.suit];
  const stats=card.type==='creature'
    ?`<div class="stats"><span class="stat atk" title="Attack">⚔${card.curAtk}</span>
       <span class="stat ward${card.curWard<card.ward?' hurt':''}" title="Ward">🛡${card.curWard}</span></div>`:'';
  return `<div class="card suit-${card.suit}${opts.cls||''}${card.shieldUp&&opts.board?' shielded':''}"
      data-uid="${card.uid}" ${opts.style?`style="${opts.style}"`:''}>
    <span class="cost" title="Energy cost">${card.cost}</span>
    <span class="rarity r-${card.rarity}" title="${card.rarity}">${RARITY_GEM[card.rarity]}</span>
    <div class="cname">${card.name}</div>
    <div class="art">${card.icon}</div>
    <div class="ctype">${suit.icon} ${suit.label} · ${card.type}</div>
    <div class="ctext">${card.text}</div>
    <div class="flavor">${card.flavor}</div>
    ${opts.key?`<span class="key-hint">[ ${opts.key} ]</span>`:''}
    ${opts.harmony?'<span class="harmony-tag" title="Suit matches your board: +1 Accord and a stronger effect">✦ Harmony +1 ⚖</span>':''}
    ${stats}</div>`;
}
function heroBarHTML(p,isFoe){
  const pips=Array.from({length:p.maxEnergy},(_,i)=>
    `<span class="pip${i<p.energy?'':' spent'}"></span>`).join('');
  const targetable=G.pending&&isFoe&&G.pending.fx.kind==='dmg';
  return `<div class="portrait${targetable?' targetable':''}" data-hero="${isFoe?'foe':'you'}"
      title="${p.name}">${p.icon}</div>
    <div><div class="hero-name">${p.name}</div>
    <div class="hero-sub">${isFoe?'rival of the Accord Table':'keeper of the last lantern'}</div></div>
    <div class="life-orb${p.life<=6?' low':''}" title="Life">${p.life}</div>
    ${p.shield>0?`<span class="shield-chip">🛡 ${p.shield} shield</span>`:''}
    <div class="energy" title="Energy">${pips}<span class="energy-label">${p.energy}/${p.maxEnergy} energy</span></div>
    <div class="accord-score">ACCORD<b>⚖ ${p.accord}/15</b></div>
    <div class="piles">
      <span>Deck<b>🂠 ${p.deck.length}</b></span>
      <span>Discard<b>♻ ${p.discard.length}</b></span>
      <span>Hand<b>✋ ${p.hand.length}</b></span>
    </div>
    ${isFoe?`<div class="bar-btns">
      <button class="icon-btn" id="mute-btn" title="Mute (M)">${muted?'🔇':'🔊'}</button>
      <button class="icon-btn" id="help-btn" title="Help / pause (H)">⏸</button></div>`
    :`<button id="end-turn" ${G.busy||G.over||G.turn!=='you'?'disabled':''}>
        ${G.turn==='you'&&!G.busy?'End Turn ⚔':'Envoy Acting…'}</button>`}`;
}
function render(){
  if(!G)return;
  $('#enemy-bar').innerHTML=heroBarHTML(G.foe,true);
  $('#player-bar').innerHTML=heroBarHTML(G.you,false);
  // opponent hand: face-down fan
  const eh=$('#enemy-hand'),n=G.foe.hand.length;
  eh.innerHTML=n?G.foe.hand.map((c,i)=>{
    const rot=(i-(n-1)/2)*5;return `<div class="card-back" style="transform:rotate(${rot}deg) translateY(${Math.abs(i-(n-1)/2)*3}px)">✦</div>`;
  }).join(''):'<div class="hand-empty">The Envoy holds no cards…</div>';
  // lanes
  const laneNames=['Ember Lane','Tide Lane','Star Lane'];
  const laneMarks=['▲','●','★'];
  const renderLanes=(p,elId)=>{
    $(elId).innerHTML=p.lanes.map((c,i)=>{
      if(c){
        const targetable=G.pending&&((G.pending.fx.kind==='dmg'&&p===G.foe)||
                                     (G.pending.fx.kind==='buffWard'&&p===G.you));
        return `<div class="lane" data-lane="${i}" data-side="${p===G.you?'you':'foe'}">
          ${cardHTML(c,{board:true,cls:targetable?' targetable':''})}</div>`;
      }
      const dropOk=p===G.you&&G.selected>=0&&G.you.hand[G.selected]&&
        G.you.hand[G.selected].type==='creature'&&!G.busy&&G.turn==='you';
      return `<div class="lane${dropOk?' drop-ok':''}" data-lane="${i}" data-side="${p===G.you?'you':'foe'}">
        <span class="lane-mark">${laneMarks[i]}</span>
        <span class="lane-name">${dropOk?'Play here':laneNames[i]}</span></div>`;
    }).join('');
  };
  renderLanes(G.foe,'#enemy-lanes');renderLanes(G.you,'#player-lanes');
  $('#phase-label').textContent=G.over?'The Duel Is Decided':
    G.pending?'Choose a target ✦':G.turn==='you'?`Round ${G.round} · Your Move`:`Round ${G.round} · Envoy Acting`;
  // player hand fan
  const ph=$('#player-hand'),m=G.you.hand.length;
  ph.innerHTML=m?G.you.hand.map((c,i)=>{
    const rot=(i-(m-1)/2)*3.6,lift=Math.abs(i-(m-1)/2)*4;
    const harm=harmony(G.you,c);
    const cls=(i===G.selected?' selected':'')+(!canAfford(G.you,c)?' unaffordable':'')+
      (harm?' harmony-ready':'');
    return cardHTML(c,{cls,key:i+1,harmony:harm,style:`transform:rotate(${rot}deg) translateY(${lift}px)`});
  }).join(''):'<div class="hand-empty">Your hand is empty — end your turn to draw.</div>';
  // accord tracks + log
  $('#acc-you').style.width=Math.min(100,G.you.accord/15*100)+'%';
  $('#acc-foe').style.width=Math.min(100,G.foe.accord/15*100)+'%';
  $('#acc-you-n').textContent=G.you.accord;$('#acc-foe-n').textContent=G.foe.accord;
  renderForecast();
  const logEl=$('#log');
  logEl.innerHTML=G.log.map(e=>`<li class="${e.cls}">${e.msg}</li>`).join('');
  logEl.scrollTop=logEl.scrollHeight;
  bindDynamic();
}
function showEnd(win){
  $('#end-icon').textContent=win?'🏆':'🌑';
  $('#end-title').textContent=win?'The Accord Is Sealed':'The Pact Burns to Ash';
  $('#end-sub').textContent=win
    ?(G.you.accord>=15?'Fifteen Accord, and the lanterns bow. The Envoy signs with a smile that is almost warm.'
      :'The Ashen Envoy dissolves into cinders, still applauding. The table is yours.')
    :(G.foe.accord>=15?'The Envoy sealed the Accord first. Somewhere, a lantern goes out politely.'
      :'Your lantern gutters and dies. The Envoy gathers the ashes — and your rematch invitation.');
  $('#end-stats').innerHTML=`
    <div class="stat-box"><b>${G.round}</b><span>Rounds</span></div>
    <div class="stat-box"><b>⚖ ${G.you.accord}–${G.foe.accord}</b><span>Accord</span></div>
    <div class="stat-box"><b>${G.you.life}–${Math.max(0,G.foe.life)}</b><span>Life Left</span></div>
    <div class="stat-box"><b>${G.stats.played}</b><span>Cards Played</span></div>
    <div class="stat-box"><b>${G.stats.harmonies}</b><span>Harmonies</span></div>
    <div class="stat-box"><b>${G.stats.dealt}</b><span>Hero Damage</span></div>`;
  $('#end-screen').classList.remove('hidden');
  log(win?'🏆 Victory — the Accord is sealed!':'🌑 Defeat — the pact burns to ash.','big');
  render();
}

// ---------- input ----------
function selectCard(i){
  if(!G||G.busy||G.over||G.turn!=='you')return;
  const card=G.you.hand[i];if(!card)return;
  ensureAudio();
  if(!canAfford(G.you,card)){sfx.error();log(`Not enough energy for ${card.name} (cost ${card.cost}).`);render();return;}
  if(card.type==='spell'&&card.fx.kind!=='dmg'&&card.fx.kind!=='buffWard'){
    G.selected=-1;G.pending=null;G.busy=true;render();
    playSpell(G.you,card,null).then(()=>{G.busy=false;render();});
    return;
  }
  if(card.type==='spell'){ // targeted
    if(card.fx.kind==='buffWard'&&!G.you.lanes.some(Boolean)){
      sfx.error();log('Barkskin needs a friendly creature on the board.');render();return;}
    G.pending=card;G.selected=i;render();return;
  }
  G.pending=null;G.selected=(G.selected===i?-1:i);render();
}
async function playSelected(laneIdx){
  const card=G.you.hand[G.selected];if(!card||G.busy)return;
  if(card.type==='creature'){
    const lane=laneIdx!==undefined?laneIdx:G.you.lanes.findIndex(l=>!l);
    if(lane<0||G.you.lanes[lane]){sfx.error();log('That lane is occupied.');render();return;}
    G.selected=-1;G.busy=true;render();
    await playCreature(G.you,card,lane);G.busy=false;render();
  }else if(G.pending===card){ // Enter = default target
    const target=card.fx.kind==='dmg'?{hero:true}
      :{creature:G.you.lanes.filter(Boolean).sort((a,b)=>b.curAtk-a.curAtk)[0],owner:G.you};
    G.pending=null;G.selected=-1;G.busy=true;render();
    await playSpell(G.you,card,target);G.busy=false;render();
  }
}
function bindDynamic(){
  const et=$('#end-turn');if(et)et.onclick=()=>{ensureAudio();endPlayerTurn();};
  const mb=$('#mute-btn');if(mb)mb.onclick=toggleMute;
  const hb=$('#help-btn');if(hb)hb.onclick=()=>$('#help-screen').classList.remove('hidden');
  document.querySelectorAll('#player-hand .card').forEach((el,i)=>{
    el.onclick=()=>selectCard(i);
    el.onmouseenter=e=>showTip(G.you.hand[i],e);
    el.onmouseleave=hideTip;
  });
  document.querySelectorAll('.lane').forEach(el=>{
    el.onclick=async()=>{
      if(!G||G.busy||G.over)return;
      const side=el.dataset.side,lane=+el.dataset.lane;
      const owner=side==='you'?G.you:G.foe,creature=owner.lanes[lane];
      if(G.pending&&creature){
        const ok=(G.pending.fx.kind==='dmg'&&side==='foe')||
                 (G.pending.fx.kind==='buffWard'&&side==='you');
        if(ok){const card=G.pending;G.pending=null;G.selected=-1;G.busy=true;render();
          await playSpell(G.you,card,{creature,owner});G.busy=false;render();}
        return;
      }
      if(side==='you'&&!creature&&G.selected>=0)playSelected(lane);
    };
  });
  const foePortrait=document.querySelector('[data-hero="foe"]');
  if(foePortrait)foePortrait.onclick=async()=>{
    if(G&&G.pending&&G.pending.fx.kind==='dmg'&&!G.busy){
      const card=G.pending;G.pending=null;G.selected=-1;G.busy=true;render();
      await playSpell(G.you,card,{hero:true});G.busy=false;render();
    }
  };
  document.querySelectorAll('.lane .card').forEach(el=>{
    const uid=+el.dataset.uid;
    const card=[...G.you.lanes,...G.foe.lanes].find(c=>c&&c.uid===uid);
    if(card){el.onmouseenter=e=>showTip(card,e);el.onmouseleave=hideTip;}
  });
}
function showTip(card,e){
  if(!card)return;const t=$('#tooltip');
  t.innerHTML=`<b>${card.name}</b> · ${SUITS[card.suit].icon} ${SUITS[card.suit].label} ${card.type}
    · cost ${card.cost}${card.type==='creature'?` · ⚔${card.curAtk} 🛡${card.curWard}`:''}<br>
    ${card.text}<br><i>${card.flavor}</i>`;
  t.classList.remove('hidden');
  const x=Math.min(e.clientX+16,innerWidth-266),y=Math.max(10,e.clientY-110);
  t.style.left=x+'px';t.style.top=y+'px';
}
function hideTip(){$('#tooltip').classList.add('hidden');}
function toggleMute(){
  muted=!muted;ensureAudio();
  if(ambientNodes)ambientNodes.g.gain.value=muted?0:0.035;
  render();
}
document.addEventListener('keydown',e=>{
  if(e.key>='1'&&e.key<='7')selectCard(+e.key-1);
  else if(e.key==='Enter'){if(!$('#title-screen').classList.contains('hidden'))startFromTitle();
    else playSelected();}
  else if(e.key==='e'||e.key==='E')endPlayerTurn();
  else if(e.key==='h'||e.key==='H')$('#help-screen').classList.toggle('hidden');
  else if(e.key==='m'||e.key==='M')toggleMute();
  else if(e.key==='Escape'){
    if(G){G.pending=null;G.selected=-1;render();}
    $('#help-screen').classList.add('hidden');
  }
});
document.addEventListener('pointerdown',ensureAudio,{once:false});

// ---------- title / flow buttons ----------
let chosenDiff='standard';
document.querySelectorAll('.diff').forEach(b=>b.onclick=()=>{
  chosenDiff=b.dataset.diff;
  document.querySelectorAll('.diff').forEach(x=>x.classList.toggle('chosen',x===b));
  ensureAudio();sfx.draw();
});
function startFromTitle(){
  ensureAudio();
  $('#title-screen').classList.add('hidden');
  $('#end-screen').classList.add('hidden');
  newGame(chosenDiff,(Math.random()*1e9)|0);
  render();banner('Round 1 — Your Move');sfx.turn();
}
$('#start-btn').onclick=startFromTitle;
$('#how-btn').onclick=()=>$('#help-screen').classList.remove('hidden');
$('#help-close').onclick=()=>$('#help-screen').classList.add('hidden');
$('#restart-btn').onclick=()=>{$('#help-screen').classList.add('hidden');startFromTitle();};
$('#quit-btn').onclick=()=>{$('#help-screen').classList.add('hidden');
  $('#title-screen').classList.remove('hidden');};
$('#again-btn').onclick=startFromTitle;
$('#end-title-btn').onclick=()=>{$('#end-screen').classList.add('hidden');
  $('#title-screen').classList.remove('hidden');};

// ---------- deterministic screenshot / autotest states ----------
function shotState(kind){
  newGame('standard',7);
  const put=(p,name,lane,ward)=>{const c=makeCard(byName(name));
    if(ward!==undefined)c.curWard=ward;p.lanes[lane]=c;return c;};
  const hand=(p,names)=>{p.hand=names.map(n=>makeCard(byName(n)));};
  G.round=5;G.you.life=17;G.foe.life=14;G.you.shield=3;
  G.you.accord=6;G.foe.accord=4;
  G.you.maxEnergy=6;G.you.energy=4;G.foe.maxEnergy=6;G.foe.energy=0;
  put(G.foe,'Venom Stalker',0,2);put(G.foe,'Pearl Guardian',1,3);put(G.foe,'Starling Seer',2,2);
  put(G.you,'Ember Knight',0,2);put(G.you,'Thornwall Elder',1,5);
  hand(G.you,['Cinder Imp','Kindle Bolt','Moon Oracle','Renewing Rain','Comet Rider','Foreseen Star']);
  hand(G.foe,['Mist Sprite','Bramble Cub','Kindle Bolt','Grove Keeper','Starfall']);
  G.you.deck=G.you.deck.slice(0,17);G.foe.deck=G.foe.deck.slice(0,16);
  G.you.discard=[makeCard(byName('Mist Sprite')),makeCard(byName('Kindle Bolt'))];
  G.foe.discard=[makeCard(byName('Cinder Imp'))];
  G.log=[
    {msg:'— Round 5: your move. Energy 6. —',cls:'big'},
    {msg:'Envoy plays Venom Stalker (4/2).',cls:'foe'},
    {msg:'Venom Stalker strikes you for 4!',cls:'foe'},
    {msg:'You play Thornwall Elder (3/7) — Harmony! +1/+1, +1 ⚖.',cls:''},
    {msg:'Ember Knight clashes with Venom Stalker (3 ⚔ 4).',cls:''},
    {msg:'Kindle Bolt hits Pearl Guardian for 2.',cls:''},
  ];
  G.stats={played:9,dealt:10,taken:7,clashes:8,harmonies:3};
  G.selected=2; // Moon Oracle lifted, lanes glow
  $('#title-screen').classList.add('hidden');
  if(kind==='win'||kind==='loss'){
    G.selected=-1;G.over=true;
    if(kind==='win'){G.foe.life=0;G.you.accord=11;G.round=8;}
    else{G.you.life=0;G.foe.accord=12;G.round=8;G.you.accord=7;}
    render();showEnd(kind==='win');
  }else render();
}
function titleFan(){
  const names=['Phoenix Herald','Leviathan Pup','Astral Warden','Thornwall Elder','Comet Rider'];
  $('#title-fan').innerHTML=names.map((n,i)=>{
    const rot=(i-2)*6;
    return cardHTML(makeCard(byName(n)),{style:`transform:rotate(${rot}deg) translateY(${Math.abs(i-2)*7}px)`});
  }).join('');
}
async function autotest(){
  const out=document.createElement('div');out.id='autotest-result';
  out.style.cssText='position:fixed;z-index:999;background:#000;color:#0f0;padding:8px;font:14px monospace';
  document.body.appendChild(out);
  try{
    chosenDiff='standard';startFromTitle();const dbg=G.you.hand.map(c=>c.name+':'+c.cost).join(',')+' energy='+G.you.energy;
    // play every affordable creature/spell via the same handlers a player uses
    for(let guard=0;guard<12&&!G.over;guard++){
      const i=G.you.hand.findIndex(c=>canAfford(G.you,c)&&
        (c.type==='spell'||G.you.lanes.some(l=>!l)));
      if(i<0)break;
      selectCard(i);await sleep(400);
      if(G.selected>=0)await playSelected();
      await sleep(400);
    }
    const before={round:G.round,foeLife:G.foe.life,played:G.stats.played};
    await endPlayerTurn();
    // keep dueling with the same simple policy until someone wins
    for(let turn=0;turn<40&&!G.over;turn++){
      for(let guard=0;guard<12&&!G.over;guard++){
        const i=G.you.hand.findIndex(c=>canAfford(G.you,c)&&
          (c.type==='spell'||G.you.lanes.some(l=>!l))&&
          !(c.fx&&c.fx.kind==='buffWard'&&!G.you.lanes.some(Boolean)));
        if(i<0)break;
        selectCard(i);await sleep(400);
        if(G.selected>=0)await playSelected();
        await sleep(400);
      }
      if(!G.over)await endPlayerTurn();
    }
    out.textContent=`AUTOTEST_OK round ${before.round}->${G.round} played=${before.played} `+
      `youLife=${G.you.life} foeLife=${G.foe.life} accord=${G.you.accord}-${G.foe.accord} `+
      `hand=${G.you.hand.length} busy=${G.busy} over=${G.over} start=[${dbg}]`;
  }catch(err){out.textContent='AUTOTEST_FAIL '+(err&&err.stack||err);}
}
titleFan();
if(SHOT==='title'){newGame('standard',7);render();}
else if(SHOT)shotState(SHOT==='play'?'play':SHOT);
else{newGame('standard',7);render();}
if(AUTOTEST)autotest();
window.__emberfall={get state(){return G;},newGame,render};
