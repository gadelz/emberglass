import { SUITS, createDuel, playCard, advanceTurn, takeRivalTurn, computeScore, endDuel, settleNight, startNextNight } from './match-rules.mjs';
const $ = id => document.getElementById(id);
const stage = { state: null, selected: null, lane: 0, busy: false };
const icons = ['♨', '⌁', '❧', '◇'];
function start(seed = 427) {
  stage.state = createDuel(seed); stage.selected = null; stage.lane = 0;
  $('title').classList.add('hidden'); $('ending').classList.add('hidden'); $('table').classList.remove('hidden'); $('overlay').classList.add('hidden');
  render();
}
function showToast(text) { const el = $('toast'); el.textContent = text; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 1500); }
function displayCard(card, index, rival = false) {
  if (rival) return `<div class="back-card" title="Rival card ${index + 1} · hand size ${stage.state.hands[1].length}">✧</div>`;
  const suit = SUITS[card.suit];
  return `<button class="card ${stage.selected === index ? 'selected' : ''} ${card.cost > stage.state.energy[0] ? 'disabled' : ''}" data-index="${index}" style="border-top:3px solid ${suit.color}" aria-label="${card.name}, ${card.cost} lumen, ${card.power} power, ${suit.name}"><div class="card-topline"><span>${card.power}</span><span>${suit.glyph}</span></div><div class="card-glyph" style="color:${suit.color}">${suit.glyph}</div><div class="card-art">${({ fox:'🦊',moth:'🦋',crown:'♛',boat:'⛵',fish:'🐟',eye:'◉',seed:'❋',stag:'♘',tree:'♧',bird:'♢',spider:'✣',tower:'♜' })[card.art]}</div><div class="card-name">${card.name}</div><div class="card-meta">${card.cost} LUMEN · ${suit.name.toUpperCase()}</div><div class="card-cost">${card.cost}</div></button>`;
}
function laneStrength(state, lane, player) { return state.board[player][lane].reduce((sum, card) => sum + card.power + (card.suit === 0 && state.beacons[lane].value > 1 ? 2 : 0) + (card.suit === 3 && card.suit !== state.beacons[lane].suit ? 3 : 0) + (card.suit === 2 ? state.board[player].filter((stack, at) => Math.abs(at - lane) === 1 && stack.some(c => c.suit === 2)).length * 2 : 0), 0); }
function renderBoard() {
  const state = stage.state;
  $('beacon-row').innerHTML = state.beacons.map((b,i)=>`<div class="beacon ${b.value > 1?'hot':''}"><span class="lantern">${icons[b.suit]}</span>${b.name.toUpperCase()} · ${b.value} ${b.value===1?'POINT':'POINTS'}</div>`).join('');
  $('lanes').innerHTML = Array.from({length:4},(_,lane)=>{
    const you=laneStrength(state,lane,0), foe=laneStrength(state,lane,1);
    const format=(side)=>state.board[side][lane].map(c=>`<div class="played" style="border-color:${SUITS[c.suit].color};color:${SUITS[c.suit].color}" title="${c.name} · ${c.power} power">${SUITS[c.suit].glyph}<small>${c.power}</small></div>`).join('')||'';
    return `<div class="lane ${lane===stage.lane?'target':''}" data-lane="${lane}" aria-label="Beacon ${lane+1}, your power ${you}, rival power ${foe}"><div class="lane-stack">${format(1)}</div><div class="lane-stack">${format(0)}</div><div class="lane-sum"><b>${foe}</b> &nbsp;VS&nbsp; <b>${you}</b></div></div>`;
  }).join('');
}
function render() {
  const s=stage.state;if(!s)return;
  $('round').textContent=String(Math.min(s.round,3)).padStart(2,'0');
  $('lumen').textContent=String(s.energy[0]).padStart(2,'0');
  $('player-score').textContent=String(s.total[0]).padStart(2,'0');$('rival-score').textContent=String(s.total[1]).padStart(2,'0');
  $('player-hand').innerHTML=s.hands[0].map((card,i)=>displayCard(card,i)).join('');
  $('rival-hand').innerHTML=s.hands[1].map((_,i)=>displayCard(null,i,true)).join('');
  $('intent').textContent=s.intent||'READING THE BEACONS';
  $('sparks').innerHTML=Array.from({length:3},(_,i)=>`<span class="spark ${i>=s.actions[0]?'off':''}"></span>`).join('');
  $('selection').textContent=stage.selected===null?'Choose a card':s.hands[0][stage.selected]?.name||'Choose a card';
  $('tip').textContent=stage.selected===null?'Hover a card to read its edge.':s.hands[0][stage.selected]?SUITS[s.hands[0][stage.selected].suit].rule:'Choose another card.';
  $('finish').disabled=stage.busy;$('finish').style.opacity=stage.busy?'.55':'1';renderBoard();
}
function endNight(s, breakdown, night) {
  $('night-no').textContent=String(night).padStart(2,'0');
  $('score-grid').innerHTML=s.beacons.map((b,i)=>`<div class="score-cell"><small>${icons[b.suit]} ${b.name.toUpperCase()}</small><b>${breakdown[0] && s.board[0][i].length && laneStrength(s,i,0)>laneStrength(s,i,1)?`+${b.value}`:breakdown[1] && laneStrength(s,i,1)>laneStrength(s,i,0)?`+${b.value}`:'—'}</b><small>${laneStrength(s,i,0)} : ${laneStrength(s,i,1)}</small></div>`).join('');
  $('night-copy').textContent=`The Wayfinder gains ${breakdown[0]} · The Glasswood gains ${breakdown[1]}. Only the brighter lane claims each beacon.`;
  $('overlay').classList.remove('hidden');stage.busy=true;render();
}
function playSelected(lane=stage.lane) {
  const s=stage.state;if(stage.selected===null||stage.busy)return;
  if(!playCard(s,stage.selected,lane,0)){showToast('Need more lumen, or no action sparks remain.');return;}
  stage.selected=null;render();
}
async function finishTurn() {
  if(stage.busy)return; const s=stage.state;
  if(s.phase!=='play')return;
  stage.busy=true;render();s.actions[0]=0;s.turn=1;
  s.intent='The rival reads the beacon row…';render();
  for(let n=0;n<2 && s.phase==='play';n++) {
    await new Promise(r=>setTimeout(r,420));
    if(s.actions[1] <= 0) break;
    if(!takeRivalTurn(s)) break;
    if(s.actions[1] > 0) s.actions[1]-=1;
    render();
  }
  const night=s.round;
  const breakdown=settleNight(s);
  stage.busy=false;
  if(s.phase==='over') render();
  endNight(s,breakdown,night);
}
function showEnding() {
  const s=stage.state; $('table').classList.add('hidden');$('overlay').classList.add('hidden');$('ending').classList.remove('hidden');
  $('ending-title').textContent=s.winner===0?'DAWN IS YOURS':s.winner===1?'THE LIGHT TURNS EAST':'AN EVEN HORIZON';
  $('ending-copy').textContent=s.winner===0?'You read the shifting beacons, and the wilds answer in your light.':s.winner===1?'The Glasswood keeper found the stronger constellation. The wilds wait for your return.':'Both keepers leave the beacons burning. Neither story outshines the other.';
  $('final-player').textContent=String(s.total[0]).padStart(2,'0');$('final-rival').textContent=String(s.total[1]).padStart(2,'0');
}
$('begin').addEventListener('click',()=>start());$('again').addEventListener('click',()=>start());
$('player-hand').addEventListener('click',e=>{const card=e.target.closest('[data-index]');if(card){stage.selected=Number(card.dataset.index);render();}});
$('lanes').addEventListener('click',e=>{const lane=e.target.closest('[data-lane]');if(lane){stage.lane=Number(lane.dataset.lane);if(stage.selected!==null)playSelected(stage.lane);else render();}});
$('player-hand').addEventListener('dblclick',e=>{const card=e.target.closest('[data-index]');if(card){stage.selected=Number(card.dataset.index);playSelected();}});
$('finish').addEventListener('click',finishTurn);
$('next').addEventListener('click',()=>{const s=stage.state;$('overlay').classList.add('hidden');stage.busy=false;if(s.phase==='over'){showEnding();return;}startNextNight(s);render();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){stage.selected=null;render();return;}if(!stage.state||$('table').classList.contains('hidden')){if(e.key==='Enter'&&$('title').classList.contains('hidden')===false)start();return;}if(e.key>='1'&&e.key<='5'){stage.selected=Number(e.key)-1;if(stage.selected>=stage.state.hands[0].length)stage.selected=null;render();}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){stage.lane=(stage.lane+(e.key==='ArrowRight'?1:3))%4;render();}if(e.key==='Enter'&&stage.selected!==null)playSelected();if(e.code==='Space'){e.preventDefault();finishTurn();}});
window.emberglass={start,finishTurn,state:()=>stage.state,play:(index,lane)=>{stage.selected=index;playSelected(lane);},forceResult:winner=>{const s=stage.state||createDuel();s.total=winner===0?[19,11]:[9,21];s.winner=winner;s.phase='over';s.result={winner,score:s.total};stage.state=s;showEnding();}};
