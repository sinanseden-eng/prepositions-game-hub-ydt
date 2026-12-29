const TEAM_COLORS = ['#38bdf8', '#fbbf24', '#f43f5e', '#10b981'];
const TEAM_TOKENS = ['🐺', '🦉', '🦊', '🐻‍❄️'];
const DEFAULT_NAMES = ['Frost Wolves', 'Snow Owls', 'Arctic Foxes', 'Glacier Bears'];

let teams = [
  { name: 'Frost Wolves', score: 0, color: TEAM_COLORS[0], token: TEAM_TOKENS[0] },
  { name: 'Snow Owls', score: 0, color: TEAM_COLORS[1], token: TEAM_TOKENS[1] }
];
let activeTeamIdx = 0;
let soundEnabled = true;
let timerSeconds = 25;

let audioCtx = null;

function getAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playSound(type) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'click' || type === 'tick') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'click' ? 740 : 980, now);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.start(now); osc.stop(now + 0.05);
    } else if (type === 'dice') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(240 + Math.random() * 240, now);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.start(now); osc.stop(now + 0.06);
    } else if (type === 'climb') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.07);
      osc.frequency.setValueAtTime(659.25, now + 0.14);
      osc.frequency.setValueAtTime(880, now + 0.21);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now); osc.stop(now + 0.45);
    } else if (type === 'correct') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now); osc.stop(now + 0.32);
    } else if (type === 'wrong') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.linearRampToValueAtTime(120, now + 0.28);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now); osc.stop(now + 0.34);
    } else if (type === 'suspense') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(245, now + 0.55);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now); osc.stop(now + 0.62);
    } else if (type === 'fanfare') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      osc.frequency.setValueAtTime(1046.5, now + 0.27);
      gain.gain.setValueAtTime(0.17, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      osc.start(now); osc.stop(now + 0.65);
    } else if (type === 'pop') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now); osc.stop(now + 0.18);
    }
  } catch (e) {}
}

const $ = id => document.getElementById(id);
const svg = id => `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
function escapeText(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function shuffle(items) {
  const list = [...items];
  for (let i=list.length-1; i>0; i--) {
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function toggleSound() {
  soundEnabled = !soundEnabled;
  $('sound-toggle').innerHTML=svg(soundEnabled?'sound':'mute');
  $('sound-toggle').setAttribute('aria-pressed',soundEnabled);
  $('sound-toggle').title=soundEnabled?'Sound on':'Sound off';
  if(soundEnabled) playSound('correct');
}
async function toggleFullScreen(){
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { showToast('Full screen is unavailable in this browser.'); }
}
if(!document.fullscreenEnabled) $('full').remove();
document.addEventListener('fullscreenchange',()=>{
  const label=document.fullscreenElement?'Exit full screen':'Full screen';
  if($('full')) { $('full').title=label; $('full').setAttribute('aria-label',label); }
});

// A quiz clock runs only while its question is visible. Settings and the hub pause it.
const clocks = new Map();
function setTimerSetting(v) {
  timerSeconds = Number(v);
  clocks.forEach(clock => { clock.left=timerSeconds; paintClock(clock); });
  showToast(timerSeconds ? `Question timer: ${timerSeconds}s` : 'Question timer: Unlimited');
}
function paintClock(clock) {
  clock.el.style.display=timerSeconds?'inline-flex':'none';
  clock.el.textContent=Math.ceil(clock.left)+'s';
}
function clearTimer(id) {
  const key=id || (modalOpen()?'modal':currentViewKey);
  const clock=clocks.get(key);
  if(clock) clock.el.style.display='none';
  clocks.delete(key);
}
function startTimer(badgeId,onExpire) {
  const el=$(badgeId);
  const key=el.closest('#app-modal')?'modal':el.closest('.screen').id.slice(7);
  const clock={el,left:timerSeconds,onExpire};
  clocks.set(key,clock);
  paintClock(clock);
}
let lastTick=performance.now();
setInterval(()=>{
  const now=performance.now(), delta=Math.min((now-lastTick)/1000,1);
  lastTick=now;
  if(document.hidden || !timerSeconds || peekActive) return;
  const key=modalOpen()?'modal':currentViewKey;
  const clock=clocks.get(key);
  if(!clock) return;
  const before=Math.ceil(clock.left);
  clock.left-=delta;
  if(clock.left<=0){ clearTimer(key); clock.onExpire(); }
  else if(Math.ceil(clock.left)!==before){
    if(clock.left<=5) playSound('tick');
    paintClock(clock);
  }
},100);

let modalOrigin=null;
function modalOpen(){return $('app-modal').classList.contains('open')}
function openModal(html) {
  if(!modalOpen()) modalOrigin=document.activeElement;
  clearTimer('modal');
  const box=$('app-modal-box');
  box.innerHTML=html;
  box.setAttribute('aria-label',box.querySelector('h3')?.innerText || 'Game options');
  $('app-modal').classList.add('open');
  $('app-shell').inert=true;
  box.scrollTop=0;
  box.focus({preventScroll:true});
}
function closeModal() {
  if(!modalOpen())return;
  clearTimer('modal');
  $('app-modal').classList.remove('open');
  $('app-shell').inert=false;
  modalOrigin?.focus({preventScroll:true});
  $('app-modal-box').replaceChildren();
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(modalOpen()) document.querySelector('#app-modal-box [onclick="closeModal()"]')?.click();
  else if(peekActive)togglePeek();
});
let resolvingBill=false, wheelPending=false;
function turnBusy(){
  if(monoRolling || wheelSpinning || memBusy || resolvingBill){
    showToast('Wait for this move to finish.'); return true;
  }
  return false;
}
function chooseTeam(i){
  if(turnBusy() || i===activeTeamIdx)return;
  if(currentViewKey==='wheel' && (wheelPending || wheelDouble))return showToast('Finish this spin first.');
  if(currentViewKey==='bingo' && currentBingoClue && !bingoAllTeamsMode)return showToast('Match or reveal this clue first.');
  if(currentViewKey==='memory' && memFlipped.length)return showToast('Turn over the second card first.');
  if(currentViewKey==='memory')resetStreak();
  activeTeamIdx=i; renderScoreboard(); syncTeamViews();
}
function renderScoreboard(){
  $('scoreboard-strip').innerHTML=teams.map((t,i)=>`
    <button class="team" onclick="chooseTeam(${i})" aria-pressed="${activeTeamIdx===i}" title="${activeTeamIdx===i?'Current turn':'Switch to'} · ${escapeText(t.name)}">
      <span class="animal">${t.token}</span><span class="name">${escapeText(t.name)}</span><strong>${t.score}</strong>
    </button>`).join('');
}
function manageTeams(){
  if(turnBusy())return;
  openModal(`
    <div class="modal-top"><h3>Teams &amp; scores</h3><button class="btn btn-gold" onclick="closeModal()">Done</button></div>
    <p>Select a team on the scoreboard to give it the next turn. The gold outline shows who’s playing.</p>
    ${teams.map((t,i)=>`<div class="editor-row">${t.token}
      <input aria-label="Team ${i+1} name" maxlength="20" value="${escapeText(t.name)}" oninput="renameTeam(${i},this.value)">
      <button class="ctrl-btn" onclick="adjustScore(${i},-50);manageTeams()">−50</button>
      <strong>${t.score}</strong>
      <button class="ctrl-btn" onclick="adjustScore(${i},50);manageTeams()">+50</button>
    </div>`).join('')}
    <div class="buttons">
      <button class="btn btn-ice" onclick="changeTeams(1)" ${teams.length===4?'disabled':''}>+ Add team</button>
      <button class="btn btn-ice" onclick="changeTeams(-1)" ${teams.length===2?'disabled':''}>Remove last team</button>
      <button class="btn btn-ice" onclick="if(confirm('Reset all team scores to zero?')){resetAllScores();manageTeams()}">Reset scores</button>
    </div>
    <small>Changing the number of teams deals new Tombala cards and restarts Winter Metropolis.</small>
  `);
}
function renameTeam(i,name){
  teams[i].name=name.trim()||'Team '+(i+1);
  renderScoreboard();syncTeamViews();
}
function changeTeams(delta){
  if(wheelPending || wheelDouble || memFlipped.length || currentBingoClue){
    return showToast('Finish the open turn in '+(wheelPending||wheelDouble?'Wheel Blitz':memFlipped.length?'Memory':'Tombala')+' first.');
  }
  if((bingoCount || Object.keys(monoOwners).length || monoPlayers.some(p=>p.pos || p.cash!==1500)) &&
     !confirm('Restart Tombala and Winter Metropolis to change teams?'))return;
  if(delta>0)addTeam();else removeTeam();
  manageTeams();
}
function surprise(){showScreen(shuffle(Object.keys(SCENE_META).filter(k=>k!=='hub'))[0])}
function showScreen(name) {
  if(turnBusy())return;
  if(peekActive)togglePeek();
  closeModal();
  if(currentViewKey==='memory' && memFlipped.length){
    $('mc-'+memFlipped[0]).classList.remove('flipped');
    $('mc-'+memFlipped[0]).setAttribute('aria-label','Card '+(memFlipped[0]+1));
    memFlipped=[];
  }
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id==='screen-'+name));
  document.body.dataset.view=name;
  setBackdropForView(name);
  if(name==='memory' && memoryTeam!==activeTeamIdx)resetStreak();
  if(name==='billionaire'&&!billQ)initBillionaire();
  if(name==='jeopardy'&&!jeoGrid.length)initJeopardy();
  if(name==='wheel'){
    drawWheel();
    if(wheelPending||wheelDouble){activeTeamIdx=wheelTeam;renderScoreboard();}
  }
  if(name==='bingo' && currentBingoClue&&!bingoAllTeamsMode){activeTeamIdx=bingoTeam;renderScoreboard();}
  syncTeamViews();
  window.scrollTo(0,0);
}
const SCENE_META={
  hub:{label:'Game hub',title:'Midnight in Istanbul'},
  billionaire:{label:'Billionaire',title:'The golden crown'},
  bingo:{label:'New Year Tombala',title:'Lantern market'},
  monopoly:{label:'Winter Metropolis',title:'Alpine village'},
  jeopardy:{label:'Snowfall Jeopardy',title:'The trophy stage'},
  wheel:{label:'Blizzard Wheel Blitz',title:'Winter carnival'},
  memory:{label:'Frosty Memory',title:'Northern lights'},
  forge:{label:'Sentence Forge',title:'Pine forest'}
};
const customImages={};
let activeBgSlot='a',currentViewKey='hub',bgDimPercent=30,peekActive=false;
function getThumbDataUrl(key){return customImages[key]?.src || 'assets/'+key+'.webp'}
function setBackdropForView(key){
  currentViewKey=key;
  const next=activeBgSlot==='a'?'b':'a';
  const slot=$('bg-slot-'+next);
  slot.src=getThumbDataUrl(key);
  slot.classList.add('active');
  $('bg-slot-'+activeBgSlot).classList.remove('active');
  activeBgSlot=next;
}
function togglePeek(){
  closeModal();
  peekActive=!peekActive;
  document.body.classList.toggle('peek-mode',peekActive);
  document.querySelector('main').inert=peekActive;
  if(peekActive)$('peek-toggle').focus();
}
function initBackdrops(){
  try {setDimmer(localStorage.getItem('ydt_prepositions_bg_dim')??30)}catch{setDimmer(30)}
}
let toastT = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  if (toastT) clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

function adjustScore(i, delta) { teams[i].score += delta; renderScoreboard(); }
function awardActiveTeam(pts) { teams[activeTeamIdx].score += pts; renderScoreboard(); }
function advanceTeamTurn() { activeTeamIdx = (activeTeamIdx + 1) % teams.length; renderScoreboard(); syncTeamViews(); }

function addTeam() {
  if (teams.length >= 4) { showToast('Maximum 4 teams reached!'); return; }
  const i = teams.length;
  teams.push({ name: DEFAULT_NAMES[i], score: 0, color: TEAM_COLORS[i], token: TEAM_TOKENS[i] });
  renderScoreboard();
  initBingo();
  initMonopoly();
  showToast(`${DEFAULT_NAMES[i]} joined the Winter Gala!`);
}

function removeTeam() {
  if (teams.length <= 2) { showToast('Minimum 2 teams required!'); return; }
  teams.pop();
  if (activeTeamIdx >= teams.length) activeTeamIdx = 0;
  renderScoreboard();
  initBingo();
  initMonopoly();
}

function resetAllScores() {
  teams.forEach(t => t.score = 0);
  renderScoreboard();
  showToast('All team scores reset to 0');
}

function syncTeamViews() {
  if (document.getElementById('screen-bingo').classList.contains('active')) renderBingoBoards();
  if (document.getElementById('screen-monopoly').classList.contains('active')) renderMonopoly();
}

function setDimmer(val) {
  bgDimPercent = Math.max(0, Math.min(75, parseInt(val, 10) || 0));
  document.documentElement.style.setProperty('--bg-dim', (bgDimPercent / 100).toFixed(2));

  const modVal = document.getElementById('dimmer-val');

  if (modVal) modVal.textContent = bgDimPercent + '%';
  try { localStorage.setItem('ydt_prepositions_bg_dim', String(bgDimPercent)); } catch (e) {}
}

function handleCustomBackdropUpload(key, input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    const img = new Image();
    img.onload = function () {
      customImages[key] = img;
      if (currentViewKey === key) setBackdropForView(key);
      openBackdropsModal();
      showToast(`Uploaded custom photo for ${SCENE_META[key].label}!`);
    };
    img.onerror=()=>showToast('Choose a valid JPG, PNG or WebP image.');
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function resetCustomBackdrop(key) {
  delete customImages[key];
  if (currentViewKey === key) setBackdropForView(key);
  openBackdropsModal();
  showToast(`Restored built-in scene for ${SCENE_META[key].label}`);
}

function resetAllBackdrops() {
  Object.keys(customImages).forEach(k => delete customImages[k]);
  setDimmer(30);
  setBackdropForView(currentViewKey);
  openBackdropsModal();
  showToast('All 8 scenes & dimmer reset to defaults!');
}

function openBackdropsModal() {
  if(turnBusy())return;
  const cardsHtml = Object.entries(SCENE_META).map(([k, meta]) => {
    const url = getThumbDataUrl(k);
    const isCur = k === currentViewKey;
    return `
      <div class="backdrop-card${isCur ? ' current-scene' : ''}">
        <button class="backdrop-thumb" style="background-image:url('${url}');" onclick="showScreen('${k}')" title="Jump to ${meta.label}"></button>
        <div style="font-size:0.82rem; font-weight:800; color:#fff;">${meta.label}</div>
        <div style="font-size:0.72rem; color:var(--muted);">${customImages[k] ? 'Custom Uploaded Photo' : meta.title}</div>
        <div style="display:flex; gap:6px; margin-top:auto;">
          <label class="ctrl-btn" style="flex:1; justify-content:center; font-size:0.74rem; padding:5px 7px;">
            📁 Upload Photo
            <input type="file" accept="image/png,image/jpeg,image/webp" style="display:none;" onchange="handleCustomBackdropUpload('${k}', this)">
          </label>
          ${customImages[k] ? `<button class="ctrl-btn" style="font-size:0.74rem; padding:5px 7px;" onclick="resetCustomBackdrop('${k}')">↺</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  openModal(`
    <div class="modal-top">
      <h3 style="color:var(--gold-light);">Backdrops &amp; dimmer</h3>
      <div style="display:flex; gap:6px;">
        <button class="ctrl-btn" onclick="togglePeek()">View photo</button><button class="ctrl-btn" onclick="resetAllBackdrops()">↺ Reset All</button>
        <button class="ctrl-btn" onclick="closeModal()">✕ Close</button>
      </div>
    </div>
    <div class="dimmer-row">
      <span style="font-weight:800; font-size:0.88rem; color:var(--ice-bright);">Background dimming</span>
      <input aria-label="Background dimming" type="range" min="0" max="75" value="${bgDimPercent}" oninput="setDimmer(this.value)">
      <span id="dimmer-val" style="font-weight:900; color:var(--gold-light); min-width:40px; text-align:right;">${bgDimPercent}%</span>
    </div>
    <div style="font-size:0.82rem; color:var(--muted);">Select a photo to open its game. Custom photos stay in this tab until you reload.</div>
    <div class="backdrop-grid">${cardsHtml}</div>
  `);
}

const fxCanvas = document.getElementById('snow-canvas');
const fxCtx = fxCanvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const burstsCanvas=$('celebration'), fire=burstsCanvas.getContext('2d');
let snowMode = reduced?'off':'gentle'; // gentle | blizzard | off
let flakes = [];
let sparks = [];
let windTime = 0;

function cycleSnow() {
  snowMode = snowMode === 'gentle' ? 'blizzard' : snowMode === 'blizzard' ? 'off' : 'gentle';
  snowLabel(); buildFlakes();
}
function snowLabel(){
  const label=snowMode[0].toUpperCase()+snowMode.slice(1);
  $('snow-toggle').innerHTML=svg('snow')+'<span>'+label+'</span>';
  $('snow-toggle').title='Snow: '+label;
  $('snow-toggle').setAttribute('aria-label','Snow: '+label);
  $('snow-toggle').style.opacity=snowMode==='off'?'.58':'1';
}

function buildFlakes() {
  flakes = [];
  if (snowMode === 'off') return;
  const count = snowMode === 'blizzard' ? 240 : 100;
  for (let i = 0; i < count; i++) {
    flakes.push({
      x: Math.random() * fxCanvas.width,
      y: Math.random() * fxCanvas.height,
      r: Math.random() * (snowMode === 'blizzard' ? 2.6 : 1.65) + 0.5,
      vy: Math.random() * (snowMode === 'blizzard' ? 2.4 : 0.9) + 0.35,
      drift: Math.random() * 1.4 + 0.3,
      phase: Math.random() * Math.PI * 2,
      a: Math.random() * 0.56 + 0.18,
      star: Math.random() > 0.84
    });
  }
}

function resizeFx() {
  fxCanvas.width = window.innerWidth;
  fxCanvas.height = window.innerHeight;
  burstsCanvas.width=fxCanvas.width; burstsCanvas.height=fxCanvas.height; buildFlakes();
}

function triggerFireworks(bursts = 3, manual = false) {
  if(reduced && !manual)return;
  const colors = ['#38bdf8', '#e0f2fe', '#fbbf24', '#fde68a', '#f43f5e', '#ffffff'];
  for (let b = 0; b < bursts; b++) {
    setTimeout(() => {
      playSound('pop');
      const cx = fxCanvas.width * (0.16 + Math.random() * 0.68);
      const cy = fxCanvas.height * (0.14 + Math.random() * 0.44);
      const c = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 42; i++) {
        const ang = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.2;
        const spd = Math.random() * 4.8 + 1.8;
        sparks.push({
          x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          life: 1, decay: Math.random() * 0.016 + 0.012,
          color: Math.random() > 0.3 ? c : '#fde68a', r: Math.random() * 2.5 + 1.1
        });
      }
    }, b * 220);
  }
}

let lastFrame=0;
function animateFx(now=0) {
  requestAnimationFrame(animateFx);
  if(now-lastFrame<1000/45)return;
  const dt=Math.min((now-lastFrame)/16.67,3);
  lastFrame=now;
  fire.clearRect(0,0,burstsCanvas.width,burstsCanvas.height);

  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  windTime += 0.012*dt;
  if (snowMode !== 'off') {
    for (let f of flakes) {
      f.y += f.vy*dt;
      f.x += dt*(Math.sin(windTime+f.phase)*f.drift*0.5+(snowMode==='blizzard'?1.5:0.11));
      if (f.y > fxCanvas.height + 8) { f.y = -8; f.x = Math.random() * fxCanvas.width; }
      if (f.x > fxCanvas.width + 8) f.x = -8;
      if (f.x < -8) f.x = fxCanvas.width + 8;

      fxCtx.save();
      fxCtx.globalAlpha = f.a*(0.85+Math.sin(windTime*2+f.phase)*0.15);
      fxCtx.fillStyle = '#e0f2fe';
      fxCtx.strokeStyle = '#bae6fd';
      if (f.star) {
        fxCtx.translate(f.x, f.y);
        fxCtx.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          fxCtx.rotate(Math.PI / 3);
          fxCtx.beginPath();
          fxCtx.moveTo(-f.r * 1.4, 0);
          fxCtx.lineTo(f.r * 1.4, 0);
          fxCtx.stroke();
        }
      } else {
        fxCtx.beginPath();
        fxCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
    }
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    const x=p.x,y=p.y;
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=0.062*dt;
    p.vx*=Math.pow(.979,dt); p.vy*=Math.pow(.986,dt); p.life-=p.decay*dt;
    if(p.life<=0){sparks.splice(i,1);continue}
    fire.globalAlpha=p.life;
    fire.lineCap='round';fire.strokeStyle=p.color;fire.lineWidth=p.r*p.life;
    fire.beginPath();fire.moveTo(x-2*p.vx,y-2*p.vy);fire.lineTo(p.x,p.y);fire.stroke();
    fire.fillStyle='#fff9ce';fire.beginPath();fire.arc(p.x,p.y,p.r*.5,0,2*Math.PI);fire.fill();
  }
}

/* =====================================================================
   2. 150 PREPOSITION QUESTIONS (FIVE TOPICS)
   ===================================================================== */
const Q_BANK = [
  {
    "id": 1,
    "tag": "noun",
    "tier": 1,
    "q": "During the storm, residents had no access ___ the internet.",
    "opts": [
      "to",
      "for",
      "on",
      "at"
    ],
    "ans": 0,
    "exp": "During the storm, residents had no access to the internet. — Access to something means being able to reach or use it.",
    "hint": "Access is followed by this preposition before the thing available."
  },
  {
    "id": 2,
    "tag": "noun",
    "tier": 1,
    "q": "There is little room ___ another desk in this classroom.",
    "opts": [
      "for",
      "of",
      "to",
      "on"
    ],
    "ans": 0,
    "exp": "There is little room for another desk in this classroom. — Room for something means available space.",
    "hint": "Think of the space needed for an object."
  },
  {
    "id": 3,
    "tag": "noun",
    "tier": 1,
    "q": "A lack ___ sleep can affect your concentration.",
    "opts": [
      "of",
      "for",
      "with",
      "on"
    ],
    "ans": 0,
    "exp": "A lack of sleep can affect your concentration. — A lack of something is an insufficient amount of it.",
    "hint": "What follows the noun lack?"
  },
  {
    "id": 4,
    "tag": "noun",
    "tier": 1,
    "q": "There has been a sharp increase ___ the number of online applications.",
    "opts": [
      "in",
      "for",
      "to",
      "with"
    ],
    "ans": 0,
    "exp": "There has been a sharp increase in the number of online applications. — An increase in the number means that the number has risen.",
    "hint": "The following noun names what has changed."
  },
  {
    "id": 5,
    "tag": "noun",
    "tier": 1,
    "q": "The coach has complete confidence ___ her players.",
    "opts": [
      "in",
      "on",
      "of",
      "at"
    ],
    "ans": 0,
    "exp": "The coach has complete confidence in her players. — Have confidence in somebody or something.",
    "hint": "Confidence is trust in a person or ability."
  },
  {
    "id": 6,
    "tag": "noun",
    "tier": 1,
    "q": "We need a permanent solution ___ the parking problem.",
    "opts": [
      "to",
      "at",
      "on",
      "with"
    ],
    "ans": 0,
    "exp": "We need a permanent solution to the parking problem. — A solution to a problem is a way to resolve it.",
    "hint": "The same preposition follows answer and key in similar expressions."
  },
  {
    "id": 7,
    "tag": "noun",
    "tier": 1,
    "q": "Can you give a reason ___ your absence?",
    "opts": [
      "for",
      "at",
      "to",
      "with"
    ],
    "ans": 0,
    "exp": "Can you give a reason for your absence? — A reason for an event gives its cause or justification.",
    "hint": "The reason explains the absence."
  },
  {
    "id": 8,
    "tag": "noun",
    "tier": 1,
    "q": "Their reaction ___ the announcement surprised us.",
    "opts": [
      "to",
      "of",
      "in",
      "for"
    ],
    "ans": 0,
    "exp": "Their reaction to the announcement surprised us. — A reaction to something is a response to it.",
    "hint": "The announcement prompted the reaction."
  },
  {
    "id": 9,
    "tag": "noun",
    "tier": 1,
    "q": "The school has a responsibility ___ the safety of its students.",
    "opts": [
      "for",
      "on",
      "with",
      "at"
    ],
    "ans": 0,
    "exp": "The school has a responsibility for the safety of its students. — Responsibility for something means being accountable for it.",
    "hint": "The noun means duty or accountability."
  },
  {
    "id": 10,
    "tag": "noun",
    "tier": 1,
    "q": "The school gave us permission ___ the school trip.",
    "opts": [
      "for",
      "on",
      "at",
      "of"
    ],
    "ans": 0,
    "exp": "The school gave us permission for the school trip. — Permission for an activity means approval to do it.",
    "hint": "Permission concerns an activity."
  },
  {
    "id": 11,
    "tag": "noun",
    "tier": 2,
    "q": "The new policy had a positive impact ___ attendance.",
    "opts": [
      "on",
      "of",
      "for",
      "at"
    ],
    "ans": 0,
    "exp": "The new policy had a positive impact on attendance. — An impact on something is an effect on it.",
    "hint": "Impact is followed by this preposition before the thing affected."
  },
  {
    "id": 12,
    "tag": "noun",
    "tier": 2,
    "q": "Scientists found no proof ___ life on the planet.",
    "opts": [
      "of",
      "at",
      "for",
      "by"
    ],
    "ans": 0,
    "exp": "Scientists found no proof of life on the planet. — Proof of something is evidence that it exists.",
    "hint": "The proof would establish the existence of life."
  },
  {
    "id": 13,
    "tag": "noun",
    "tier": 2,
    "q": "There has been a steady decline ___ newspaper sales.",
    "opts": [
      "in",
      "for",
      "at",
      "with"
    ],
    "ans": 0,
    "exp": "There has been a steady decline in newspaper sales. — A decline in sales means sales have fallen.",
    "hint": "Sales are the thing that declined."
  },
  {
    "id": 14,
    "tag": "noun",
    "tier": 2,
    "q": "She has extensive experience ___ teaching teenagers.",
    "opts": [
      "in",
      "to",
      "for",
      "against"
    ],
    "ans": 0,
    "exp": "She has extensive experience in teaching teenagers. — Experience in a field or activity is practical knowledge of it.",
    "hint": "This describes experience in a particular activity."
  },
  {
    "id": 15,
    "tag": "noun",
    "tier": 2,
    "q": "Her participation ___ the school debate was highly successful.",
    "opts": [
      "in",
      "at",
      "with",
      "of"
    ],
    "ans": 0,
    "exp": "Her participation in the school debate was highly successful. — Participation in an activity means taking part in it.",
    "hint": "The debate is the activity she took part in."
  },
  {
    "id": 16,
    "tag": "noun",
    "tier": 2,
    "q": "The doctor's familiarity ___ the symptoms helped her identify the illness.",
    "opts": [
      "with",
      "to",
      "for",
      "on"
    ],
    "ans": 0,
    "exp": "The doctor's familiarity with the symptoms helped her identify the illness. — Familiarity with something means knowing it well.",
    "hint": "Familiarity refers to knowledge of something."
  },
  {
    "id": 17,
    "tag": "noun",
    "tier": 2,
    "q": "The two countries are trying to settle a dispute ___ fishing rights.",
    "opts": [
      "over",
      "at",
      "to",
      "from"
    ],
    "ans": 0,
    "exp": "The two countries are trying to settle a dispute over fishing rights. — A dispute over an issue is a disagreement about it.",
    "hint": "The fishing rights are the issue in dispute."
  },
  {
    "id": 18,
    "tag": "noun",
    "tier": 2,
    "q": "A close relationship ___ her colleagues made the project run smoothly.",
    "opts": [
      "with",
      "on",
      "for",
      "in"
    ],
    "ans": 0,
    "exp": "A close relationship with her colleagues made the project run smoothly. — A relationship with somebody describes a connection to that person.",
    "hint": "The colleagues are the people involved."
  },
  {
    "id": 19,
    "tag": "noun",
    "tier": 2,
    "q": "What was the main cause ___ the power cut?",
    "opts": [
      "of",
      "to",
      "with",
      "on"
    ],
    "ans": 0,
    "exp": "What was the main cause of the power cut? — The cause of an event is what makes it happen.",
    "hint": "The power cut is the resulting event."
  },
  {
    "id": 20,
    "tag": "noun",
    "tier": 2,
    "q": "The scholarship committee sent her an invitation ___ the interview.",
    "opts": [
      "to",
      "of",
      "with",
      "on"
    ],
    "ans": 0,
    "exp": "The scholarship committee sent her an invitation to the interview. — An invitation to an event asks someone to attend it.",
    "hint": "The interview is the event she is invited to attend."
  },
  {
    "id": 21,
    "tag": "noun",
    "tier": 3,
    "q": "The report examines public dependence ___ private cars.",
    "opts": [
      "on",
      "to",
      "from",
      "with"
    ],
    "ans": 0,
    "exp": "The report examines public dependence on private cars. — Dependence on something means relying on it.",
    "hint": "Dependence is followed by the thing relied upon."
  },
  {
    "id": 22,
    "tag": "noun",
    "tier": 3,
    "q": "The treaty offers protection ___ discrimination in the workplace.",
    "opts": [
      "against",
      "by",
      "of",
      "to"
    ],
    "ans": 0,
    "exp": "The treaty offers protection against discrimination in the workplace. — Protection against a harmful practice means safeguarding people against it.",
    "hint": "The harmful practice is what the protection is intended to oppose."
  },
  {
    "id": 23,
    "tag": "noun",
    "tier": 3,
    "q": "The crisis has led to a serious shortage ___ qualified nurses.",
    "opts": [
      "of",
      "to",
      "with",
      "against"
    ],
    "ans": 0,
    "exp": "The crisis has led to a serious shortage of qualified nurses. — A shortage of something means there is too little of it.",
    "hint": "The nurses are what is lacking."
  },
  {
    "id": 24,
    "tag": "noun",
    "tier": 3,
    "q": "The manager expressed admiration ___ the team's perseverance.",
    "opts": [
      "for",
      "at",
      "on",
      "with"
    ],
    "ans": 0,
    "exp": "The manager expressed admiration for the team's perseverance. — Admiration for somebody or something means respect for it.",
    "hint": "The perseverance is what the manager admires."
  },
  {
    "id": 25,
    "tag": "noun",
    "tier": 3,
    "q": "There is growing demand ___ affordable housing in the city.",
    "opts": [
      "for",
      "of",
      "on",
      "to"
    ],
    "ans": 0,
    "exp": "There is growing demand for affordable housing in the city. — Demand for something is the desire or need for it.",
    "hint": "Housing is what people want."
  },
  {
    "id": 26,
    "tag": "noun",
    "tier": 3,
    "q": "The committee reached a consensus ___ the revised timetable.",
    "opts": [
      "on",
      "at",
      "for",
      "into"
    ],
    "ans": 0,
    "exp": "The committee reached a consensus on the revised timetable. — A consensus on an issue is general agreement about it.",
    "hint": "The timetable is the subject of the agreement."
  },
  {
    "id": 27,
    "tag": "noun",
    "tier": 3,
    "q": "The distance ___ the station to the campus is about two kilometres.",
    "opts": [
      "from",
      "of",
      "with",
      "against"
    ],
    "ans": 0,
    "exp": "The distance from the station to the campus is about two kilometres. — Distance from X to Y gives the separation between two points.",
    "hint": "Use the first half of the from ... to pattern."
  },
  {
    "id": 28,
    "tag": "noun",
    "tier": 3,
    "q": "The scientist's theory is based on the distinction ___ two types of memory.",
    "opts": [
      "between",
      "of",
      "amongst",
      "with"
    ],
    "ans": 0,
    "exp": "The scientist's theory is based on the distinction between two types of memory. — A distinction between two things identifies how they differ.",
    "hint": "Exactly two types are being contrasted."
  },
  {
    "id": 29,
    "tag": "noun",
    "tier": 3,
    "q": "They are entitled to compensation ___ the damage to their property.",
    "opts": [
      "for",
      "with",
      "at",
      "of"
    ],
    "ans": 0,
    "exp": "They are entitled to compensation for the damage to their property. — Compensation for damage is payment or another benefit to make up for it.",
    "hint": "The damage is the loss being compensated."
  },
  {
    "id": 30,
    "tag": "noun",
    "tier": 3,
    "q": "The new rules demonstrate a commitment ___ equal opportunities.",
    "opts": [
      "to",
      "at",
      "of",
      "with"
    ],
    "ans": 0,
    "exp": "The new rules demonstrate a commitment to equal opportunities. — A commitment to something expresses dedication to it.",
    "hint": "Commitment is a dedication to a goal."
  },
  {
    "id": 31,
    "tag": "adjective",
    "tier": 1,
    "q": "The students were proud ___ their achievement.",
    "opts": [
      "of",
      "to",
      "at",
      "with"
    ],
    "ans": 0,
    "exp": "The students were proud of their achievement. — Be proud of an achievement.",
    "hint": "Their achievement is the source of pride."
  },
  {
    "id": 32,
    "tag": "adjective",
    "tier": 1,
    "q": "My sister is very good ___ solving puzzles.",
    "opts": [
      "at",
      "on",
      "to",
      "of"
    ],
    "ans": 0,
    "exp": "My sister is very good at solving puzzles. — Be good at an activity.",
    "hint": "The following activity is a skill."
  },
  {
    "id": 33,
    "tag": "adjective",
    "tier": 1,
    "q": "Many teenagers are interested ___ environmental issues.",
    "opts": [
      "in",
      "at",
      "on",
      "for"
    ],
    "ans": 0,
    "exp": "Many teenagers are interested in environmental issues. — Be interested in something.",
    "hint": "The issues are the subject of their interest."
  },
  {
    "id": 34,
    "tag": "adjective",
    "tier": 1,
    "q": "The library is famous ___ its rare manuscripts.",
    "opts": [
      "for",
      "to",
      "with",
      "at"
    ],
    "ans": 0,
    "exp": "The library is famous for its rare manuscripts. — Be famous for something.",
    "hint": "The manuscripts are what make it well known."
  },
  {
    "id": 35,
    "tag": "adjective",
    "tier": 1,
    "q": "I'm not familiar ___ this software yet.",
    "opts": [
      "with",
      "at",
      "on",
      "from"
    ],
    "ans": 0,
    "exp": "I'm not familiar with this software yet. — Be familiar with something.",
    "hint": "The software is what you do not know well."
  },
  {
    "id": 36,
    "tag": "adjective",
    "tier": 1,
    "q": "The village is very different ___ the city where I grew up.",
    "opts": [
      "from",
      "at",
      "of",
      "with"
    ],
    "ans": 0,
    "exp": "The village is very different from the city where I grew up. — Be different from another thing.",
    "hint": "Use the standard comparison pattern in the reference."
  },
  {
    "id": 37,
    "tag": "adjective",
    "tier": 1,
    "q": "The boy was afraid ___ the dark.",
    "opts": [
      "of",
      "at",
      "with",
      "on"
    ],
    "ans": 0,
    "exp": "The boy was afraid of the dark. — Be afraid of something.",
    "hint": "The dark is what caused the fear."
  },
  {
    "id": 38,
    "tag": "adjective",
    "tier": 1,
    "q": "We were pleased ___ the final score.",
    "opts": [
      "with",
      "on",
      "for",
      "to"
    ],
    "ans": 0,
    "exp": "We were pleased with the final score. — Be pleased with a result.",
    "hint": "The score is the result we are happy with."
  },
  {
    "id": 39,
    "tag": "adjective",
    "tier": 1,
    "q": "My brother is keen ___ learning to ski.",
    "opts": [
      "on",
      "in",
      "for",
      "at"
    ],
    "ans": 0,
    "exp": "My brother is keen on learning to ski. — Be keen on doing something.",
    "hint": "He is enthusiastic about the activity."
  },
  {
    "id": 40,
    "tag": "adjective",
    "tier": 1,
    "q": "The organisers are responsible ___ ticket sales.",
    "opts": [
      "for",
      "at",
      "to",
      "with"
    ],
    "ans": 0,
    "exp": "The organisers are responsible for ticket sales. — Be responsible for a task.",
    "hint": "Ticket sales are their duty."
  },
  {
    "id": 41,
    "tag": "adjective",
    "tier": 2,
    "q": "The instructions were identical ___ those on the old form.",
    "opts": [
      "to",
      "of",
      "at",
      "for"
    ],
    "ans": 0,
    "exp": "The instructions were identical to those on the old form. — Be identical to something.",
    "hint": "Identical means exactly the same."
  },
  {
    "id": 42,
    "tag": "adjective",
    "tier": 2,
    "q": "This medicine should be kept separate ___ food.",
    "opts": [
      "from",
      "for",
      "with",
      "of"
    ],
    "ans": 0,
    "exp": "This medicine should be kept separate from food. — Be separate from something.",
    "hint": "Separate means kept apart."
  },
  {
    "id": 43,
    "tag": "adjective",
    "tier": 2,
    "q": "The team is capable ___ finishing ahead of schedule.",
    "opts": [
      "of",
      "to",
      "with",
      "at"
    ],
    "ans": 0,
    "exp": "The team is capable of finishing ahead of schedule. — Be capable of doing something.",
    "hint": "Capable is followed by a preposition and an -ing form."
  },
  {
    "id": 44,
    "tag": "adjective",
    "tier": 2,
    "q": "The manager was deeply concerned ___ rising costs.",
    "opts": [
      "about",
      "to",
      "in",
      "of"
    ],
    "ans": 0,
    "exp": "The manager was deeply concerned about rising costs. — Be concerned about an issue.",
    "hint": "The costs are the subject of her worry."
  },
  {
    "id": 45,
    "tag": "adjective",
    "tier": 2,
    "q": "Her opinion is completely independent ___ mine.",
    "opts": [
      "of",
      "to",
      "at",
      "with"
    ],
    "ans": 0,
    "exp": "Her opinion is completely independent of mine. — Be independent of something.",
    "hint": "The opinions do not depend on one another."
  },
  {
    "id": 46,
    "tag": "adjective",
    "tier": 2,
    "q": "She is accustomed ___ working in a noisy environment.",
    "opts": [
      "to",
      "with",
      "at",
      "for"
    ],
    "ans": 0,
    "exp": "She is accustomed to working in a noisy environment. — Be accustomed to doing something.",
    "hint": "This means she is used to it. The -ing form follows the preposition."
  },
  {
    "id": 47,
    "tag": "adjective",
    "tier": 2,
    "q": "Children are often curious ___ how things work.",
    "opts": [
      "about",
      "on",
      "with",
      "for"
    ],
    "ans": 0,
    "exp": "Children are often curious about how things work. — Be curious about something.",
    "hint": "They want to know about a topic."
  },
  {
    "id": 48,
    "tag": "adjective",
    "tier": 2,
    "q": "Applicants under eighteen are not eligible ___ the award.",
    "opts": [
      "for",
      "at",
      "with",
      "on"
    ],
    "ans": 0,
    "exp": "Applicants under eighteen are not eligible for the award. — Be eligible for a benefit or award.",
    "hint": "Eligible means meeting the requirements."
  },
  {
    "id": 49,
    "tag": "adjective",
    "tier": 2,
    "q": "The factory is dependent ___ imported materials.",
    "opts": [
      "on",
      "from",
      "with",
      "of"
    ],
    "ans": 0,
    "exp": "The factory is dependent on imported materials. — Be dependent on something.",
    "hint": "Dependent means relying on a resource."
  },
  {
    "id": 50,
    "tag": "adjective",
    "tier": 2,
    "q": "The speaker was disappointed ___ his colleague for cancelling the meeting.",
    "opts": [
      "with",
      "of",
      "to",
      "on"
    ],
    "ans": 0,
    "exp": "The speaker was disappointed with his colleague for cancelling the meeting. — Be disappointed with somebody.",
    "hint": "The colleague is the person who let him down."
  },
  {
    "id": 51,
    "tag": "adjective",
    "tier": 3,
    "q": "The new equipment is compatible ___ our existing system.",
    "opts": [
      "with",
      "to",
      "at",
      "of"
    ],
    "ans": 0,
    "exp": "The new equipment is compatible with our existing system. — Be compatible with something.",
    "hint": "Compatible things can work together."
  },
  {
    "id": 52,
    "tag": "adjective",
    "tier": 3,
    "q": "The manager was grateful ___ her staff for their extra work.",
    "opts": [
      "to",
      "of",
      "at",
      "with"
    ],
    "ans": 0,
    "exp": "The manager was grateful to her staff for their extra work. — Be grateful to somebody for something.",
    "hint": "The staff are the people receiving her thanks."
  },
  {
    "id": 53,
    "tag": "adjective",
    "tier": 3,
    "q": "People who are susceptible ___ infection should take extra care.",
    "opts": [
      "to",
      "on",
      "of",
      "at"
    ],
    "ans": 0,
    "exp": "People who are susceptible to infection should take extra care. — Be susceptible to something.",
    "hint": "Susceptible means easily affected."
  },
  {
    "id": 54,
    "tag": "adjective",
    "tier": 3,
    "q": "The final decision is subject ___ approval by the board.",
    "opts": [
      "to",
      "of",
      "with",
      "for"
    ],
    "ans": 0,
    "exp": "The final decision is subject to approval by the board. — Be subject to approval means approval is required.",
    "hint": "The decision depends on this approval."
  },
  {
    "id": 55,
    "tag": "adjective",
    "tier": 3,
    "q": "That habit can be detrimental ___ your health.",
    "opts": [
      "to",
      "on",
      "of",
      "with"
    ],
    "ans": 0,
    "exp": "That habit can be detrimental to your health. — Be detrimental to something.",
    "hint": "Detrimental means harmful."
  },
  {
    "id": 56,
    "tag": "adjective",
    "tier": 3,
    "q": "The article is critical ___ the government's approach.",
    "opts": [
      "of",
      "to",
      "on",
      "at"
    ],
    "ans": 0,
    "exp": "The article is critical of the government's approach. — Be critical of somebody or something.",
    "hint": "Critical here means expressing criticism."
  },
  {
    "id": 57,
    "tag": "adjective",
    "tier": 3,
    "q": "The child is prone ___ making careless mistakes when tired.",
    "opts": [
      "to",
      "with",
      "on",
      "at"
    ],
    "ans": 0,
    "exp": "The child is prone to making careless mistakes when tired. — Be prone to doing something.",
    "hint": "Prone means likely to experience or do something."
  },
  {
    "id": 58,
    "tag": "adjective",
    "tier": 3,
    "q": "Several witnesses were suspicious ___ the explanation.",
    "opts": [
      "of",
      "on",
      "to",
      "for"
    ],
    "ans": 0,
    "exp": "Several witnesses were suspicious of the explanation. — Be suspicious of somebody or something.",
    "hint": "Suspicious describes a lack of trust."
  },
  {
    "id": 59,
    "tag": "adjective",
    "tier": 3,
    "q": "The region is deprived ___ access to clean water.",
    "opts": [
      "of",
      "for",
      "to",
      "on"
    ],
    "ans": 0,
    "exp": "The region is deprived of access to clean water. — Be deprived of something means being denied it.",
    "hint": "Deprived means denied something necessary."
  },
  {
    "id": 60,
    "tag": "adjective",
    "tier": 3,
    "q": "This detail is irrelevant ___ our current discussion.",
    "opts": [
      "to",
      "with",
      "on",
      "at"
    ],
    "ans": 0,
    "exp": "This detail is irrelevant to our current discussion. — Be irrelevant to something.",
    "hint": "Irrelevant means unrelated to the subject."
  },
  {
    "id": 61,
    "tag": "verb",
    "tier": 1,
    "q": "Please concentrate ___ the question before answering.",
    "opts": [
      "on",
      "to",
      "with",
      "of"
    ],
    "ans": 0,
    "exp": "Please concentrate on the question before answering. — Concentrate on something.",
    "hint": "Concentrate means focus your attention."
  },
  {
    "id": 62,
    "tag": "verb",
    "tier": 1,
    "q": "You should listen ___ the instructions carefully.",
    "opts": [
      "to",
      "at",
      "on",
      "for"
    ],
    "ans": 0,
    "exp": "You should listen to the instructions carefully. — Listen to somebody or something.",
    "hint": "This verb takes a preposition before its direct target."
  },
  {
    "id": 63,
    "tag": "verb",
    "tier": 1,
    "q": "We are searching ___ the missing notebook.",
    "opts": [
      "for",
      "to",
      "of",
      "with"
    ],
    "ans": 0,
    "exp": "We are searching for the missing notebook. — Search for something.",
    "hint": "The notebook is the thing we hope to find."
  },
  {
    "id": 64,
    "tag": "verb",
    "tier": 1,
    "q": "They finally agreed ___ a date for the tournament.",
    "opts": [
      "on",
      "at",
      "from",
      "into"
    ],
    "ans": 0,
    "exp": "They finally agreed on a date for the tournament. — Agree on a date or a decision.",
    "hint": "The date is the decision they reached together."
  },
  {
    "id": 65,
    "tag": "verb",
    "tier": 1,
    "q": "The green backpack belongs ___ my cousin.",
    "opts": [
      "to",
      "at",
      "for",
      "on"
    ],
    "ans": 0,
    "exp": "The green backpack belongs to my cousin. — Belong to somebody.",
    "hint": "My cousin is its owner."
  },
  {
    "id": 66,
    "tag": "verb",
    "tier": 1,
    "q": "We may have to rely ___ public transport during the strike.",
    "opts": [
      "on",
      "of",
      "with",
      "to"
    ],
    "ans": 0,
    "exp": "We may have to rely on public transport during the strike. — Rely on or upon somebody or something.",
    "hint": "Rely means depend."
  },
  {
    "id": 67,
    "tag": "verb",
    "tier": 1,
    "q": "The children laughed ___ the silly joke.",
    "opts": [
      "at",
      "to",
      "from",
      "with"
    ],
    "ans": 0,
    "exp": "The children laughed at the silly joke. — Laugh at a joke or something amusing.",
    "hint": "The joke is what made them laugh."
  },
  {
    "id": 68,
    "tag": "verb",
    "tier": 1,
    "q": "She paid ___ the tickets using her card.",
    "opts": [
      "for",
      "to",
      "of",
      "at"
    ],
    "ans": 0,
    "exp": "She paid for the tickets using her card. — Pay for something.",
    "hint": "The tickets are what she purchased."
  },
  {
    "id": 69,
    "tag": "verb",
    "tier": 1,
    "q": "The nurse cared ___ the patients during the night shift.",
    "opts": [
      "for",
      "of",
      "to",
      "against"
    ],
    "ans": 0,
    "exp": "The nurse cared for the patients during the night shift. — Care for somebody means look after them.",
    "hint": "Cared here means looked after."
  },
  {
    "id": 70,
    "tag": "verb",
    "tier": 1,
    "q": "We need to protect the plants ___ frost.",
    "opts": [
      "from",
      "to",
      "of",
      "with"
    ],
    "ans": 0,
    "exp": "We need to protect the plants from frost. — Protect something from harm.",
    "hint": "Choose the source of potential harm."
  },
  {
    "id": 71,
    "tag": "verb",
    "tier": 2,
    "q": "The teacher congratulated me ___ winning the contest.",
    "opts": [
      "on",
      "to",
      "of",
      "with"
    ],
    "ans": 0,
    "exp": "The teacher congratulated me on winning the contest. — Congratulate somebody on doing something.",
    "hint": "The contest win is the achievement."
  },
  {
    "id": 72,
    "tag": "verb",
    "tier": 2,
    "q": "They accused the employee ___ breaking company rules.",
    "opts": [
      "of",
      "for",
      "on",
      "with"
    ],
    "ans": 0,
    "exp": "They accused the employee of breaking company rules. — Accuse somebody of doing something.",
    "hint": "Accuse names an alleged wrongdoing."
  },
  {
    "id": 73,
    "tag": "verb",
    "tier": 2,
    "q": "Could you explain the procedure ___ the new students?",
    "opts": [
      "to",
      "with",
      "for",
      "on"
    ],
    "ans": 0,
    "exp": "Could you explain the procedure to the new students? — Explain something to somebody.",
    "hint": "The new students are the recipients of the explanation."
  },
  {
    "id": 74,
    "tag": "verb",
    "tier": 2,
    "q": "He apologised ___ his neighbour for the noise.",
    "opts": [
      "to",
      "of",
      "at",
      "with"
    ],
    "ans": 0,
    "exp": "He apologised to his neighbour for the noise. — Apologise to somebody for a mistake.",
    "hint": "The neighbour is receiving the apology."
  },
  {
    "id": 75,
    "tag": "verb",
    "tier": 2,
    "q": "She complained ___ the manager about the poor service.",
    "opts": [
      "to",
      "at",
      "with",
      "on"
    ],
    "ans": 0,
    "exp": "She complained to the manager about the poor service. — Complain to somebody about an issue.",
    "hint": "The manager receives the complaint."
  },
  {
    "id": 76,
    "tag": "verb",
    "tier": 2,
    "q": "Please remind me ___ my appointment tomorrow.",
    "opts": [
      "about",
      "at",
      "with",
      "to"
    ],
    "ans": 0,
    "exp": "Please remind me about my appointment tomorrow. — Remind somebody about an event or obligation.",
    "hint": "The appointment is the event you want to remember."
  },
  {
    "id": 77,
    "tag": "verb",
    "tier": 2,
    "q": "Our team will compete ___ the other school in the final.",
    "opts": [
      "against",
      "from",
      "of",
      "at"
    ],
    "ans": 0,
    "exp": "Our team will compete against the other school in the final. — Compete against somebody means contest them.",
    "hint": "The other school is their opponent."
  },
  {
    "id": 78,
    "tag": "verb",
    "tier": 2,
    "q": "The coach insisted ___ starting the match on time.",
    "opts": [
      "on",
      "with",
      "for",
      "of"
    ],
    "ans": 0,
    "exp": "The coach insisted on starting the match on time. — Insist on doing something.",
    "hint": "Insist is followed by a preposition and -ing."
  },
  {
    "id": 79,
    "tag": "verb",
    "tier": 2,
    "q": "She translated the instructions ___ Turkish.",
    "opts": [
      "into",
      "of",
      "with",
      "at"
    ],
    "ans": 0,
    "exp": "She translated the instructions into Turkish. — Translate something into another language.",
    "hint": "Turkish is the target language."
  },
  {
    "id": 80,
    "tag": "verb",
    "tier": 2,
    "q": "He applied ___ the university for a scholarship.",
    "opts": [
      "to",
      "of",
      "with",
      "on"
    ],
    "ans": 0,
    "exp": "He applied to the university for a scholarship. — Apply to an organisation for something.",
    "hint": "The university receives the application."
  },
  {
    "id": 81,
    "tag": "verb",
    "tier": 3,
    "q": "The driver was prevented ___ entering the restricted area.",
    "opts": [
      "from",
      "of",
      "to",
      "with"
    ],
    "ans": 0,
    "exp": "The driver was prevented from entering the restricted area. — Prevent somebody from doing something.",
    "hint": "Prevent is followed by a preposition and -ing."
  },
  {
    "id": 82,
    "tag": "verb",
    "tier": 3,
    "q": "The final chapter consists ___ three short sections.",
    "opts": [
      "of",
      "from",
      "to",
      "at"
    ],
    "ans": 0,
    "exp": "The final chapter consists of three short sections. — Consist of means be made up of.",
    "hint": "The three sections form the chapter."
  },
  {
    "id": 83,
    "tag": "verb",
    "tier": 3,
    "q": "The company attributed the delay ___ a technical fault.",
    "opts": [
      "to",
      "with",
      "of",
      "on"
    ],
    "ans": 0,
    "exp": "The company attributed the delay to a technical fault. — Attribute something to a cause.",
    "hint": "The fault is identified as the cause."
  },
  {
    "id": 84,
    "tag": "verb",
    "tier": 3,
    "q": "The staff must comply ___ the safety regulations.",
    "opts": [
      "with",
      "at",
      "of",
      "from"
    ],
    "ans": 0,
    "exp": "The staff must comply with the safety regulations. — Comply with regulations or requirements.",
    "hint": "Comply means follow rules."
  },
  {
    "id": 85,
    "tag": "verb",
    "tier": 3,
    "q": "Please refrain ___ using your phone during the performance.",
    "opts": [
      "from",
      "with",
      "to",
      "at"
    ],
    "ans": 0,
    "exp": "Please refrain from using your phone during the performance. — Refrain from doing something.",
    "hint": "Refrain means deliberately avoid doing something."
  },
  {
    "id": 86,
    "tag": "verb",
    "tier": 3,
    "q": "The teacher divided the class ___ four groups.",
    "opts": [
      "into",
      "of",
      "with",
      "at"
    ],
    "ans": 0,
    "exp": "The teacher divided the class into four groups. — Divide something into parts or groups.",
    "hint": "The groups are the results of dividing."
  },
  {
    "id": 87,
    "tag": "verb",
    "tier": 3,
    "q": "The new evidence may account ___ the unusual results.",
    "opts": [
      "for",
      "of",
      "to",
      "on"
    ],
    "ans": 0,
    "exp": "The new evidence may account for the unusual results. — Account for something means provide an explanation for it.",
    "hint": "Account here means explain."
  },
  {
    "id": 88,
    "tag": "verb",
    "tier": 3,
    "q": "The team benefited ___ the extra practice sessions.",
    "opts": [
      "from",
      "to",
      "on",
      "of"
    ],
    "ans": 0,
    "exp": "The team benefited from the extra practice sessions. — Benefit from something means gain an advantage from it.",
    "hint": "The sessions were the source of the advantage."
  },
  {
    "id": 89,
    "tag": "verb",
    "tier": 3,
    "q": "Can you distinguish ___ facts and opinions?",
    "opts": [
      "between",
      "of",
      "into",
      "at"
    ],
    "ans": 0,
    "exp": "Can you distinguish between facts and opinions? — Distinguish between two things means recognise the difference.",
    "hint": "Two categories are being compared."
  },
  {
    "id": 90,
    "tag": "verb",
    "tier": 3,
    "q": "The increase in prices resulted ___ a fall in demand.",
    "opts": [
      "in",
      "from",
      "of",
      "at"
    ],
    "ans": 0,
    "exp": "The increase in prices resulted in a fall in demand. — Result in introduces a consequence; result from introduces a cause.",
    "hint": "The fall was the consequence of the increase."
  },
  {
    "id": 91,
    "tag": "phrase",
    "tier": 1,
    "q": "I sent the wrong file ___ mistake.",
    "opts": [
      "by",
      "on",
      "at",
      "of"
    ],
    "ans": 0,
    "exp": "I sent the wrong file by mistake. — By mistake means accidentally.",
    "hint": "It was an accidental action."
  },
  {
    "id": 92,
    "tag": "phrase",
    "tier": 1,
    "q": "All tickets are currently ___ sale at the entrance.",
    "opts": [
      "for",
      "of",
      "at",
      "by"
    ],
    "ans": 0,
    "exp": "All tickets are currently for sale at the entrance. — For sale means available for purchase.",
    "hint": "They are available to buy."
  },
  {
    "id": 93,
    "tag": "phrase",
    "tier": 1,
    "q": "The old elevator is ___ of order.",
    "opts": [
      "out",
      "at",
      "on",
      "by"
    ],
    "ans": 0,
    "exp": "The old elevator is out of order. — Out of order means not functioning.",
    "hint": "It is broken and cannot be used."
  },
  {
    "id": 94,
    "tag": "phrase",
    "tier": 1,
    "q": "She knows the entire poem ___ heart.",
    "opts": [
      "by",
      "with",
      "at",
      "to"
    ],
    "ans": 0,
    "exp": "She knows the entire poem by heart. — By heart means from memory.",
    "hint": "She has memorised it."
  },
  {
    "id": 95,
    "tag": "phrase",
    "tier": 1,
    "q": "We are ___ a hurry, so let's take a taxi.",
    "opts": [
      "in",
      "on",
      "at",
      "for"
    ],
    "ans": 0,
    "exp": "We are in a hurry, so let's take a taxi. — In a hurry means rushed.",
    "hint": "We need to move quickly."
  },
  {
    "id": 96,
    "tag": "phrase",
    "tier": 1,
    "q": "The two classmates have a lot ___ common.",
    "opts": [
      "in",
      "for",
      "to",
      "by"
    ],
    "ans": 0,
    "exp": "The two classmates have a lot in common. — In common means shared.",
    "hint": "They share interests or characteristics."
  },
  {
    "id": 97,
    "tag": "phrase",
    "tier": 1,
    "q": "The hotel asked us to pay ___ advance.",
    "opts": [
      "in",
      "on",
      "at",
      "with"
    ],
    "ans": 0,
    "exp": "The hotel asked us to pay in advance. — In advance means beforehand.",
    "hint": "The payment is made before arrival."
  },
  {
    "id": 98,
    "tag": "phrase",
    "tier": 1,
    "q": "The laptop is still ___ guarantee.",
    "opts": [
      "under",
      "off",
      "from",
      "to"
    ],
    "ans": 0,
    "exp": "The laptop is still under guarantee. — Under guarantee means still covered by a guarantee.",
    "hint": "The guarantee remains valid."
  },
  {
    "id": 99,
    "tag": "phrase",
    "tier": 1,
    "q": "We left the restaurant ___ delay when we heard the alarm.",
    "opts": [
      "without",
      "from",
      "on",
      "to"
    ],
    "ans": 0,
    "exp": "We left the restaurant without delay when we heard the alarm. — Without delay means immediately.",
    "hint": "They left immediately."
  },
  {
    "id": 100,
    "tag": "phrase",
    "tier": 1,
    "q": "The old newspaper is ___ of date.",
    "opts": [
      "out",
      "at",
      "on",
      "by"
    ],
    "ans": 0,
    "exp": "The old newspaper is out of date. — Out of date means no longer current.",
    "hint": "Its information is no longer current."
  },
  {
    "id": 101,
    "tag": "phrase",
    "tier": 2,
    "q": "The firefighters brought the blaze ___ control.",
    "opts": [
      "under",
      "at",
      "from",
      "off"
    ],
    "ans": 0,
    "exp": "The firefighters brought the blaze under control. — Under control means being successfully managed.",
    "hint": "The blaze was managed and contained."
  },
  {
    "id": 102,
    "tag": "phrase",
    "tier": 2,
    "q": "___ the whole, the trip was a great success.",
    "opts": [
      "On",
      "By",
      "At",
      "Of"
    ],
    "ans": 0,
    "exp": "On the whole, the trip was a great success. — On the whole means generally.",
    "hint": "The phrase introduces an overall judgement."
  },
  {
    "id": 103,
    "tag": "phrase",
    "tier": 2,
    "q": "The new bridge is still ___ construction.",
    "opts": [
      "under",
      "for",
      "with",
      "by"
    ],
    "ans": 0,
    "exp": "The new bridge is still under construction. — Under construction means currently being built.",
    "hint": "It is being built."
  },
  {
    "id": 104,
    "tag": "phrase",
    "tier": 2,
    "q": "We tried to open the door ___ vain; it was locked.",
    "opts": [
      "in",
      "to",
      "on",
      "by"
    ],
    "ans": 0,
    "exp": "We tried to open the door in vain; it was locked. — In vain means without success.",
    "hint": "The attempt was unsuccessful."
  },
  {
    "id": 105,
    "tag": "phrase",
    "tier": 2,
    "q": "The patient is now ___ risk of further complications.",
    "opts": [
      "at",
      "to",
      "on",
      "for"
    ],
    "ans": 0,
    "exp": "The patient is now at risk of further complications. — At risk means exposed to possible danger.",
    "hint": "The patient faces a danger."
  },
  {
    "id": 106,
    "tag": "phrase",
    "tier": 2,
    "q": "The students collected supplies ___ behalf of the local shelter.",
    "opts": [
      "on",
      "in",
      "at",
      "by"
    ],
    "ans": 0,
    "exp": "The students collected supplies on behalf of the local shelter. — On behalf of means representing or for the benefit of someone.",
    "hint": "They are acting as representatives."
  },
  {
    "id": 107,
    "tag": "phrase",
    "tier": 2,
    "q": "He found the missing ring ___ chance while gardening.",
    "opts": [
      "by",
      "on",
      "for",
      "with"
    ],
    "ans": 0,
    "exp": "He found the missing ring by chance while gardening. — By chance means accidentally or unexpectedly.",
    "hint": "The discovery was unexpected."
  },
  {
    "id": 108,
    "tag": "phrase",
    "tier": 2,
    "q": "___ my surprise, everyone arrived early.",
    "opts": [
      "To",
      "On",
      "At",
      "With"
    ],
    "ans": 0,
    "exp": "To my surprise, everyone arrived early. — To one's surprise introduces a surprising event.",
    "hint": "The sentence describes an unexpected event."
  },
  {
    "id": 109,
    "tag": "phrase",
    "tier": 2,
    "q": "The two teams are ___ good terms with each other.",
    "opts": [
      "on",
      "at",
      "by",
      "of"
    ],
    "ans": 0,
    "exp": "The two teams are on good terms with each other. — On good terms with somebody means having a friendly relationship.",
    "hint": "Their relationship is friendly."
  },
  {
    "id": 110,
    "tag": "phrase",
    "tier": 2,
    "q": "The company will respond ___ a week at the latest.",
    "opts": [
      "within",
      "throughout",
      "for",
      "during"
    ],
    "ans": 0,
    "exp": "The company will respond within a week at the latest. — Within a week means before that week-long period ends.",
    "hint": "A maximum period is being set."
  },
  {
    "id": 111,
    "tag": "phrase",
    "tier": 3,
    "q": "The debate is already ___ progress; please enter quietly.",
    "opts": [
      "in",
      "at",
      "on",
      "for"
    ],
    "ans": 0,
    "exp": "The debate is already in progress; please enter quietly. — In progress means currently taking place.",
    "hint": "The debate is currently happening."
  },
  {
    "id": 112,
    "tag": "phrase",
    "tier": 3,
    "q": "The contract remains valid ___ the conditions stated below.",
    "opts": [
      "under",
      "among",
      "onto",
      "off"
    ],
    "ans": 0,
    "exp": "The contract remains valid under the conditions stated below. — Under these conditions means subject to them.",
    "hint": "It applies subject to the specified conditions."
  },
  {
    "id": 113,
    "tag": "phrase",
    "tier": 3,
    "q": "The committee acted ___ accordance with the regulations.",
    "opts": [
      "in",
      "on",
      "to",
      "at"
    ],
    "ans": 0,
    "exp": "The committee acted in accordance with the regulations. — In accordance with means following a rule or agreement.",
    "hint": "The decision followed the rules."
  },
  {
    "id": 114,
    "tag": "phrase",
    "tier": 3,
    "q": "Students borrowed reference books ___ search of evidence.",
    "opts": [
      "in",
      "on",
      "by",
      "for"
    ],
    "ans": 0,
    "exp": "Students borrowed reference books in search of evidence. — In search of means looking for something.",
    "hint": "They were looking for evidence."
  },
  {
    "id": 115,
    "tag": "phrase",
    "tier": 3,
    "q": "The charges were reduced ___ virtue of a special agreement.",
    "opts": [
      "by",
      "on",
      "at",
      "for"
    ],
    "ans": 0,
    "exp": "The charges were reduced by virtue of a special agreement. — By virtue of means because of or through the effect of something.",
    "hint": "The agreement is the reason the reduction was possible."
  },
  {
    "id": 116,
    "tag": "phrase",
    "tier": 3,
    "q": "The two proposals differ considerably ___ terms of cost.",
    "opts": [
      "in",
      "by",
      "for",
      "to"
    ],
    "ans": 0,
    "exp": "The two proposals differ considerably in terms of cost. — In terms of means with regard to a particular aspect.",
    "hint": "The comparison concerns one particular aspect."
  },
  {
    "id": 117,
    "tag": "phrase",
    "tier": 3,
    "q": "We planted extra trees ___ the sake of future generations.",
    "opts": [
      "for",
      "with",
      "of",
      "to"
    ],
    "ans": 0,
    "exp": "We planted extra trees for the sake of future generations. — For the sake of means for the benefit of.",
    "hint": "The phrase introduces the people who benefit."
  },
  {
    "id": 118,
    "tag": "phrase",
    "tier": 3,
    "q": "The speaker is ___ the verge of announcing the winners.",
    "opts": [
      "on",
      "in",
      "for",
      "at"
    ],
    "ans": 0,
    "exp": "The speaker is on the verge of announcing the winners. — On the verge of means about to do or experience something.",
    "hint": "The event is about to occur."
  },
  {
    "id": 119,
    "tag": "phrase",
    "tier": 3,
    "q": "The team worked ___ pressure to meet the deadline.",
    "opts": [
      "under",
      "at",
      "on",
      "to"
    ],
    "ans": 0,
    "exp": "The team worked under pressure to meet the deadline. — Under pressure means experiencing stress or demands.",
    "hint": "They worked in stressful conditions."
  },
  {
    "id": 120,
    "tag": "phrase",
    "tier": 3,
    "q": "The volunteers received free training ___ return for their help.",
    "opts": [
      "in",
      "on",
      "at",
      "by"
    ],
    "ans": 0,
    "exp": "The volunteers received free training in return for their help. — In return for means as something given in exchange.",
    "hint": "The training was given in exchange for their help."
  },
  {
    "id": 121,
    "tag": "space",
    "tier": 1,
    "q": "The ladder is leaning ___ the bookcase, with its top touching the shelves.",
    "opts": [
      "against",
      "across",
      "among",
      "through"
    ],
    "ans": 0,
    "exp": "The ladder is leaning against the bookcase, with its top touching the shelves. — Against describes contact with a surface.",
    "hint": "One surface rests against another.",
    "photo": "photos/ladder.webp"
  },
  {
    "id": 122,
    "tag": "space",
    "tier": 1,
    "q": "The lamp hangs directly ___ the table without touching it.",
    "opts": [
      "above",
      "inside",
      "among",
      "across"
    ],
    "ans": 0,
    "exp": "The lamp hangs directly above the table without touching it. — Above means at a higher level than something.",
    "hint": "The lamp is at a higher level.",
    "photo": "photos/lamp.webp"
  },
  {
    "id": 123,
    "tag": "space",
    "tier": 1,
    "q": "The dog is standing ___ the corridor, near the far wall.",
    "opts": [
      "at the end of",
      "in the middle of",
      "on top of",
      "throughout"
    ],
    "ans": 0,
    "exp": "The dog is standing at the end of the corridor, near the far wall. — At the end of means at the final part of a place.",
    "hint": "The dog is at the furthest point.",
    "photo": "photos/dog.webp"
  },
  {
    "id": 124,
    "tag": "space",
    "tier": 1,
    "q": "The suitcase is resting ___ the wardrobe.",
    "opts": [
      "on top of",
      "beneath",
      "inside",
      "next to"
    ],
    "ans": 0,
    "exp": "The suitcase is resting on top of the wardrobe. — On top of indicates position on the upper surface.",
    "hint": "The suitcase touches the upper surface.",
    "photo": "photos/suitcase.webp"
  },
  {
    "id": 125,
    "tag": "space",
    "tier": 1,
    "q": "The cat is jumping ___ the open cardboard box.",
    "opts": [
      "into",
      "out of",
      "away from",
      "past"
    ],
    "ans": 0,
    "exp": "The cat is jumping into the open cardboard box. — Into expresses movement to the inside of something.",
    "hint": "Its movement is from outside to the interior.",
    "photo": "photos/cat.webp"
  },
  {
    "id": 126,
    "tag": "space",
    "tier": 1,
    "q": "The walker is moving ___ the path, staying on it as it curves.",
    "opts": [
      "along",
      "into",
      "off",
      "among"
    ],
    "ans": 0,
    "exp": "The walker is moving along the path, staying on it as it curves. — Along expresses movement following a line or route.",
    "hint": "The person moves in the direction of the path.",
    "photo": "photos/path.webp"
  },
  {
    "id": 127,
    "tag": "space",
    "tier": 1,
    "q": "The walker is passing ___ the stone tunnel from one entrance to the other.",
    "opts": [
      "through",
      "over",
      "underneath",
      "around"
    ],
    "ans": 0,
    "exp": "The walker is passing through the stone tunnel from one entrance to the other. — Through expresses movement within a space from one side to another.",
    "hint": "The tunnel is the space the person passes inside.",
    "photo": "photos/tunnel.webp"
  },
  {
    "id": 128,
    "tag": "space",
    "tier": 1,
    "q": "The pedestrian is walking ___ the bridge to reach the other bank.",
    "opts": [
      "across",
      "beneath",
      "into",
      "away from"
    ],
    "ans": 0,
    "exp": "The pedestrian is walking across the bridge to reach the other bank. — Across means from one side to the other.",
    "hint": "The movement links opposite sides.",
    "photo": "photos/bridge.webp"
  },
  {
    "id": 129,
    "tag": "space",
    "tier": 1,
    "q": "After the lesson, everyone got ___ the school bus at the stop.",
    "opts": [
      "off",
      "over",
      "through",
      "above"
    ],
    "ans": 0,
    "exp": "After the lesson, everyone got off the school bus at the stop. — Get off a bus means exit it.",
    "hint": "They left the vehicle."
  },
  {
    "id": 130,
    "tag": "space",
    "tier": 1,
    "q": "The spare coins have sunk ___ the bottom of the glass jar.",
    "opts": [
      "to",
      "through",
      "against",
      "off"
    ],
    "ans": 0,
    "exp": "The spare coins have sunk to the bottom of the glass jar. — To marks the destination of movement.",
    "hint": "The bottom is the destination of the movement."
  },
  {
    "id": 131,
    "tag": "space",
    "tier": 2,
    "q": "The note was hidden ___ a pile of papers, completely covered by them.",
    "opts": [
      "underneath",
      "above",
      "outside",
      "beside"
    ],
    "ans": 0,
    "exp": "The note was hidden underneath a pile of papers, completely covered by them. — Underneath means directly below or covered by something.",
    "hint": "The papers conceal the note."
  },
  {
    "id": 132,
    "tag": "space",
    "tier": 2,
    "q": "The temperature fell ___ freezing point overnight.",
    "opts": [
      "below",
      "underneath",
      "inside",
      "through"
    ],
    "ans": 0,
    "exp": "The temperature fell below freezing point overnight. — Below is used for levels, amounts and temperatures.",
    "hint": "The reference point is a level on a scale."
  },
  {
    "id": 133,
    "tag": "space",
    "tier": 2,
    "q": "The bus is already ___ the garage; it entered ten minutes ago.",
    "opts": [
      "in",
      "into",
      "through",
      "across"
    ],
    "ans": 0,
    "exp": "The bus is already in the garage; it entered ten minutes ago. — In indicates a location inside; into describes the movement there.",
    "hint": "Describe the bus's current location."
  },
  {
    "id": 134,
    "tag": "space",
    "tier": 2,
    "q": "We drove ___ the tunnel to reach the far side of the mountain.",
    "opts": [
      "through",
      "beneath",
      "outside",
      "opposite"
    ],
    "ans": 0,
    "exp": "We drove through the tunnel to reach the far side of the mountain. — Through describes movement from one end of an enclosed space to the other.",
    "hint": "The route goes inside the tunnel."
  },
  {
    "id": 135,
    "tag": "space",
    "tier": 2,
    "q": "I need to arrive at school ___ 8:30 at the latest.",
    "opts": [
      "by",
      "until",
      "during",
      "throughout"
    ],
    "ans": 0,
    "exp": "I need to arrive at school by 8:30 at the latest. — By 8:30 means no later than 8:30.",
    "hint": "This sets the deadline for arriving."
  },
  {
    "id": 136,
    "tag": "space",
    "tier": 2,
    "q": "The library will stay open ___ midnight.",
    "opts": [
      "until",
      "within",
      "by",
      "into"
    ],
    "ans": 0,
    "exp": "The library will stay open until midnight. — Until expresses continuation up to a time.",
    "hint": "The state of being open continues to an endpoint."
  },
  {
    "id": 137,
    "tag": "space",
    "tier": 2,
    "q": "She had completed the repair ___ two hours of receiving the request.",
    "opts": [
      "within",
      "throughout",
      "until",
      "during"
    ],
    "ans": 0,
    "exp": "She had completed the repair within two hours of receiving the request. — Within two hours means before two hours have passed.",
    "hint": "The period expresses the maximum time allowed."
  },
  {
    "id": 138,
    "tag": "space",
    "tier": 2,
    "q": "Strong winds continued ___ the entire night without stopping.",
    "opts": [
      "throughout",
      "within",
      "by",
      "into"
    ],
    "ans": 0,
    "exp": "Strong winds continued throughout the entire night without stopping. — Throughout means during the whole of a time or place.",
    "hint": "The weather lasted for all of the period."
  },
  {
    "id": 139,
    "tag": "space",
    "tier": 2,
    "q": "The passengers are already ___ the ship, and departure is in ten minutes.",
    "opts": [
      "aboard",
      "off",
      "opposite",
      "above"
    ],
    "ans": 0,
    "exp": "The passengers are already aboard the ship, and departure is in ten minutes. — Aboard means on or in a ship, plane or other vehicle.",
    "hint": "They have boarded the ship."
  },
  {
    "id": 140,
    "tag": "space",
    "tier": 2,
    "q": "From the entrance, the café is directly ___ the station on the other side of the street.",
    "opts": [
      "opposite",
      "along",
      "through",
      "within"
    ],
    "ans": 0,
    "exp": "From the entrance, the café is directly opposite the station on the other side of the street. — Opposite means facing something on the other side.",
    "hint": "The café faces the station across the road."
  },
  {
    "id": 141,
    "tag": "space",
    "tier": 3,
    "q": "The employee has taken three days ___ work to recover.",
    "opts": [
      "off",
      "over",
      "against",
      "out"
    ],
    "ans": 0,
    "exp": "The employee has taken three days off work to recover. — Days off work are days when one is absent from work.",
    "hint": "She will not be working on those days."
  },
  {
    "id": 142,
    "tag": "space",
    "tier": 3,
    "q": "The train was travelling ___ a speed of 180 kilometres per hour.",
    "opts": [
      "at",
      "by",
      "with",
      "on"
    ],
    "ans": 0,
    "exp": "The train was travelling at a speed of 180 kilometres per hour. — At a speed of introduces a rate of travel.",
    "hint": "A rate or measured speed follows this preposition."
  },
  {
    "id": 143,
    "tag": "space",
    "tier": 3,
    "q": "Our team won the final ___ two points.",
    "opts": [
      "by",
      "at",
      "on",
      "with"
    ],
    "ans": 0,
    "exp": "Our team won the final by two points. — Win by a number of points describes the difference in scores.",
    "hint": "The two points are the margin of victory."
  },
  {
    "id": 144,
    "tag": "space",
    "tier": 3,
    "q": "She was shocked ___ the sudden announcement.",
    "opts": [
      "at",
      "of",
      "to",
      "for"
    ],
    "ans": 0,
    "exp": "She was shocked at the sudden announcement. — Be shocked at an event or news.",
    "hint": "The announcement is the cause of her surprise. Choose the reaction pattern."
  },
  {
    "id": 145,
    "tag": "space",
    "tier": 3,
    "q": "The two climbers walked ___ the summit, but turned back before reaching it.",
    "opts": [
      "towards",
      "into",
      "inside",
      "through"
    ],
    "ans": 0,
    "exp": "The two climbers walked towards the summit, but turned back before reaching it. — Towards indicates direction without necessarily reaching a destination.",
    "hint": "Their destination was in that direction, but they did not arrive."
  },
  {
    "id": 146,
    "tag": "space",
    "tier": 3,
    "q": "Can you write your response ___ pencil?",
    "opts": [
      "in",
      "on",
      "to",
      "at"
    ],
    "ans": 0,
    "exp": "Can you write your response in pencil? — In pencil, in ink and in pen refer to the writing medium.",
    "hint": "The response is written using a medium."
  },
  {
    "id": 147,
    "tag": "space",
    "tier": 3,
    "q": "The restaurant is located ___ the end of the road.",
    "opts": [
      "at",
      "to",
      "through",
      "across"
    ],
    "ans": 0,
    "exp": "The restaurant is located at the end of the road. — At the end of identifies a location at the final part.",
    "hint": "The phrase describes a particular point on the road."
  },
  {
    "id": 148,
    "tag": "space",
    "tier": 3,
    "q": "The child pressed her ear ___ the door to listen.",
    "opts": [
      "against",
      "through",
      "into",
      "past"
    ],
    "ans": 0,
    "exp": "The child pressed her ear against the door to listen. — Against can express contact or pressure against a surface.",
    "hint": "Her ear was in contact with the door."
  },
  {
    "id": 149,
    "tag": "space",
    "tier": 3,
    "q": "The travellers stayed ___ of town during the festival, away from the city centre.",
    "opts": [
      "out",
      "over",
      "under",
      "off"
    ],
    "ans": 0,
    "exp": "The travellers stayed out of town during the festival, away from the city centre. — Out of town means away from the town itself.",
    "hint": "They stayed outside the town."
  },
  {
    "id": 150,
    "tag": "space",
    "tier": 3,
    "q": "The audience applauded ___ the end of the performance.",
    "opts": [
      "at",
      "through",
      "across",
      "into"
    ],
    "ans": 0,
    "exp": "The audience applauded at the end of the performance. — At the end of refers to the final point in a period or event.",
    "hint": "This identifies when the applause occurred."
  }
];

function questionMarkup(q){
  const tag=JEO_CATS.find(cat=>cat.tags.includes(q.tag))?.name || 'Prepositions';
  return `<div class="prep-question${q.photo?' has-photo':''}">${q.photo?`<img class="question-photo" src="${q.photo}" alt="Scene for the grammar question" onerror="this.parentElement.classList.remove('has-photo');this.remove()">`:''}
    <div><span class="question-topic">${escapeText(tag)}</span><div>${escapeText(q.q)}</div></div>
  </div>`;
}

let usedQuestionIds = new Set();
function getFreshQuestion(filterFn = null) {
  let pool = filterFn ? Q_BANK.filter(filterFn) : Q_BANK;
  let avail = pool.filter(q => !usedQuestionIds.has(q.id));
  if (avail.length === 0) {
    pool.forEach(q => usedQuestionIds.delete(q.id));
    avail = pool;
  }
  const chosen = avail[Math.floor(Math.random() * avail.length)];
  usedQuestionIds.add(chosen.id);
  const indices=shuffle(chosen.opts.map((_,i)=>i));
  return {...chosen,opts:indices.map(i=>chosen.opts[i]),ans:indices.indexOf(chosen.ans)};
}

/* =====================================================================
   3. GAME 1 (FLAGSHIP): BILLIONAIRE 2027 WITH ILLUSTRATED PICTURE LADDER
   ===================================================================== */
const BILL_RUNGS = [
  { amt: '$1,000', label: 'Hot Cocoa Mug', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><path d="M6 11h12v8a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4v-8z" fill="#f43f5e"/><path d="M18 13h2a2.5 2.5 0 0 1 0 5h-2" fill="none" stroke="#fde68a" stroke-width="2"/><path d="M9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4" stroke="#e0f2fe" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>' },
  { amt: '$5,000', label: 'Cozy Wool Scarf', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><rect x="5" y="7" width="18" height="6" rx="3" fill="#f43f5e"/><rect x="14" y="12" width="6" height="12" rx="2" fill="#fbbf24"/><line x1="15" y1="24" x2="15" y2="26" stroke="#fde68a" stroke-width="1.6"/><line x1="19" y1="24" x2="19" y2="26" stroke="#fde68a" stroke-width="1.6"/></svg>' },
  { amt: '$20,000', label: 'Snowboard', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><rect x="4" y="11" width="20" height="6" rx="3" transform="rotate(-28 14 14)" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.3"/><circle cx="11" cy="15.5" r="1.4" fill="#fbbf24"/><circle cx="17" cy="12.5" r="1.4" fill="#fbbf24"/></svg>' },
  { amt: '$50,000', label: 'Ski Chalet', safe: true, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><polygon points="14,4 3,13 25,13" fill="#e0f2fe"/><rect x="6" y="13" width="16" height="11" fill="#b45309"/><rect x="11" y="17" width="6" height="7" fill="#fde68a"/><rect x="8" y="15" width="3" height="3" fill="#38bdf8"/></svg>' },
  { amt: '$150,000', label: 'Snowmobile', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><path d="M5 17h12l5-4-3-3h-6l-4 3H5z" fill="#38bdf8"/><rect x="4" y="19" width="11" height="3" rx="1.5" fill="#1e293b"/><path d="M17 21h7l2-2" stroke="#fbbf24" stroke-width="2" fill="none" stroke-linecap="round"/></svg>' },
  { amt: '$500,000', label: 'Luxury Winter Train', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><rect x="4" y="9" width="20" height="11" rx="3" fill="#f43f5e"/><rect x="7" y="11" width="5" height="4" rx="1" fill="#bae6fd"/><rect x="15" y="11" width="6" height="4" rx="1" fill="#bae6fd"/><circle cx="9" cy="22" r="2.2" fill="#fbbf24"/><circle cx="19" cy="22" r="2.2" fill="#fbbf24"/></svg>' },
  { amt: '$1,000,000', label: 'Private Jet', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><path d="M3 16l20-6-5 8-6 1-3 5-2-4-4-4z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.2"/></svg>' },
  { amt: '$5,000,000', label: 'Alpine Mansion', safe: true, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><rect x="6" y="12" width="16" height="12" fill="#38bdf8"/><polygon points="6,12 9,5 12,12" fill="#e0f2fe"/><polygon points="16,12 19,5 22,12" fill="#e0f2fe"/><polygon points="11,12 14,3 17,12" fill="#fde68a"/><rect x="12" y="18" width="4" height="6" fill="#071326"/></svg>' },
  { amt: '$25,000,000', label: 'Icebreaker Yacht', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><polygon points="3,18 25,18 21,23 7,23" fill="#fbbf24"/><polygon points="8,18 14,9 20,18" fill="#e0f2fe"/><rect x="13" y="6" width="2" height="5" fill="#f43f5e"/></svg>' },
  { amt: '$100,000,000', label: 'Golden Satellite', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><rect x="11" y="11" width="6" height="6" rx="1" fill="#fbbf24"/><rect x="3" y="12" width="7" height="4" fill="#38bdf8"/><rect x="18" y="12" width="7" height="4" fill="#38bdf8"/><line x1="14" y1="7" x2="14" y2="11" stroke="#e0f2fe" stroke-width="1.6"/></svg>' },
  { amt: '$500,000,000', label: 'Lunar Snow Base', safe: false, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><path d="M5 21 a9 9 0 0 1 18 0 z" fill="#bae6fd" stroke="#fff" stroke-width="1.2"/><circle cx="14" cy="16" r="2.5" fill="#fbbf24"/><line x1="14" y1="8" x2="14" y2="12" stroke="#fde68a" stroke-width="1.6"/></svg>' },
  { amt: '$1,000,000,000', label: '2027 Golden Crown', safe: true, svg: '<svg viewBox="0 0 28 28" width="24" height="24"><polygon points="4,21 6,9 11,14 14,6 17,14 22,9 24,21" fill="#fbbf24" stroke="#fff" stroke-width="1.3"/><circle cx="14" cy="16" r="2" fill="#f43f5e"/></svg>' }
];

let billStep = 0;
let billQ = null;
let billSelected = -1;
let billLocked = false;
let billUsed = { ll50: false, llClass: false, llPhone: false };

function initBillionaire() {
  if(resolvingBill)return;
  billStep = 0;
  billUsed = { ll50: false, llClass: false, llPhone: false };
  document.getElementById('bll-5050').disabled = false;
  document.getElementById('bll-class').disabled = false;
  document.getElementById('bll-phone').disabled = false;
  renderBillLadder();
  loadBillionaireStep();
}

function renderBillLadder() {
  const container = document.getElementById('bill-ladder');
  const mascot = document.getElementById('climber-mascot');
  const rl = container.querySelector('.ladder-rail-left');
  const rr = container.querySelector('.ladder-rail-right');
  container.innerHTML = '';
  container.appendChild(rl);
  container.appendChild(rr);
  container.appendChild(mascot);

  BILL_RUNGS.forEach((r, i) => {
    const div = document.createElement('div');
    div.className = 'ladder-rung' + (r.safe ? ' safe' : '') + (i === billStep ? ' current' : i < billStep ? ' passed' : '');
    div.id = `rung-${i}`;
    div.innerHTML = `
      <div class="rung-left">
        <span class="rung-num">${i + 1}</span>
        <span class="rung-icon">${r.svg}</span>
        <span class="rung-info">
          <span class="rung-amt">${r.amt}</span>
          <span class="rung-label">${r.label}</span>
        </span>
      </div>
      ${r.safe ? `<span class="safe-tag">${i === 11 ? '👑 SUMMIT' : '🛡️ SAFE'}</span>` : ''}
    `;
    container.appendChild(div);
  });
  positionClimber(billStep, false);
}

function positionClimber(stepIdx, animClass = '') {
  const mascot = document.getElementById('climber-mascot');
  if (!mascot) return;
  mascot.classList.remove('climbing', 'nervous', 'parachuting', 'celebrate');
  const shortLadder=matchMedia('(min-width:901px) and (max-height:820px)').matches;
  const bottomPx = Math.max(0, stepIdx) * (shortLadder?42:50);
  mascot.dataset.step=stepIdx;
  mascot.style.bottom = bottomPx + 'px';
  if (animClass) {
    void mascot.offsetWidth;
    mascot.classList.add(animClass);
  }
}

function loadBillionaireStep() {
  $('bll-5050').disabled=billUsed.ll50;
  $('bll-class').disabled=billUsed.llClass;
  $('bll-phone').disabled=billUsed.llPhone;
  const tier = billStep < 4 ? 1 : billStep < 8 ? 2 : 3;
  billQ = getFreshQuestion(q => q.tier === tier);
  $('bank').disabled=false;
  billSelected = -1;
  billLocked = false;
  renderBillLadder();
  document.getElementById('bill-step-label').textContent = `Rung ${billStep + 1} / 12 • ${BILL_RUNGS[billStep].amt}`;
  $('bill-question').innerHTML=questionMarkup(billQ);
  document.getElementById('bill-poll').className = 'poll-chart';
  document.getElementById('bill-phone-box').className = 'explain-box';
  document.getElementById('bill-explain').className = 'explain-box';
  document.getElementById('bill-lock-bar').style.display = 'none';
  document.getElementById('bill-next-btn').style.display = 'none';

  const wrap = document.getElementById('bill-options');
  wrap.innerHTML = '';
  const letters = ['A', 'B', 'C', 'D'];
  billQ.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.className = 'opt-btn';
    b.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
    b.onclick = () => selectBillionaireOpt(i);
    wrap.appendChild(b);
  });

  startTimer('bill-timer', () => {
    if (!billLocked) { billSelected = -1; resolveBillionaire(false); }
  });
}

function selectBillionaireOpt(i) {
  if (billLocked) return;
  billSelected = i;
  playSound('click');
  const btns = document.querySelectorAll('#bill-options .opt-btn');
  btns.forEach((b, idx) => b.classList.toggle('selected-amber', idx === i));
  document.getElementById('bill-lock-bar').style.display = 'flex';
  positionClimber(billStep, 'nervous');
}

function cancelBillionaireSelect() {
  if (billLocked) return;
  billSelected = -1;
  document.querySelectorAll('#bill-options .opt-btn').forEach(b => b.classList.remove('selected-amber'));
  document.getElementById('bill-lock-bar').style.display = 'none';
  positionClimber(billStep, '');
}

function lockBillionaireAnswer() {
  if (billLocked || billSelected < 0) return;
  billLocked = true;
  clearTimer();
  document.getElementById('bill-lock-bar').style.display = 'none';
  playSound('suspense');
  resolvingBill=true;
  $('bank').disabled=true;
  setTimeout(()=>{resolvingBill=false;resolveBillionaire(billSelected===billQ.ans)},reduced?0:620);
}

function resolveBillionaire(isCorrect) {
  $('bill-lock-bar').style.display='none';
  $('bank').disabled=!isCorrect || billStep===11;
  for(const id of ['bll-5050','bll-class','bll-phone'])$(id).disabled=true;
  billLocked = true;
  clearTimer();
  const btns = document.querySelectorAll('#bill-options .opt-btn');
  btns.forEach(b => { b.disabled = true; b.classList.remove('selected-amber'); });
  btns[billQ.ans].classList.add('correct');
  const exp = document.getElementById('bill-explain');

  if (isCorrect) {
    awardActiveTeam(100);
    if (billStep === 11) {
      awardActiveTeam(500);
      playSound('fanfare');
      triggerFireworks(10);
      positionClimber(11, 'celebrate');
      exp.className = 'explain-box show';
      exp.innerHTML = `<strong>👑 SUMMIT BILLIONAIRE! $1,000,000,000! (+600 Hub pts for ${escapeText(teams[activeTeamIdx].name)})</strong><br>${billQ.exp}`;
    } else {
      playSound('climb');
      if (billStep === 3 || billStep === 7) { triggerFireworks(4); playSound('fanfare'); }
      positionClimber(billStep, 'climbing');
      exp.className = 'explain-box show';
      exp.innerHTML = `<strong>✅ Correct! Unlocked ${BILL_RUNGS[billStep].label} (+100 Hub pts).</strong> ${billQ.exp}`;
      document.getElementById('bill-next-btn').style.display = 'inline-flex';
    }
  } else {
    if (billSelected >= 0) btns[billSelected].classList.add('wrong');
    playSound('wrong');
    const safeRung = billStep >= 8 ? 7 : billStep >= 4 ? 3 : 0;
    const safePts = billStep >= 8 ? 250 : billStep >= 4 ? 100 : 0;
    const safeText = billStep >= 8 ? '$5,000,000 (Alpine Mansion)' : billStep >= 4 ? '$50,000 (Ski Chalet)' : '$0';
    if (safePts > 0) awardActiveTeam(safePts);
    positionClimber(safeRung, 'parachuting');
    exp.className = 'explain-box show wrong-exp';
    exp.innerHTML = `<strong>🪂 Parachute Deployed! You glide safely to ${safeText}.</strong> ${billQ.exp}`;
    advanceTeamTurn();
  }
  if(!isCorrect || billStep===11){
    exp.innerHTML+='<div style="margin-top:10px"><button class="btn btn-gold" onclick="initBillionaire()">Start a new climb</button></div>';
  }
}

function nextBillionaireStep() {
  billStep++;
  loadBillionaireStep();
  positionClimber(billStep, 'climbing');
}

function walkAwayBillionaire() {
  clearTimer();
  const completed=billStep+(billLocked?1:0);
  const prize=completed?BILL_RUNGS[completed-1].amt:'$0';
  const bonus=completed*25;
  if (bonus > 0) awardActiveTeam(bonus);
  showToast(`${teams[activeTeamIdx].name} banked ${prize} (+${bonus} Hub pts)!`);
  playSound('fanfare');
  initBillionaire();
}

function billLifeline5050() {
  if (billUsed.ll50 || billLocked) return;
  billUsed.ll50 = true;
  document.getElementById('bll-5050').disabled = true;
  playSound('click');
  const wrongs=shuffle([0,1,2,3].filter(i=>i!==billQ.ans));
  const btns = document.querySelectorAll('#bill-options .opt-btn');
  if(wrongs.slice(0,2).includes(billSelected))cancelBillionaireSelect();
  btns[wrongs[0]].disabled=btns[wrongs[1]].disabled=true;
  btns[wrongs[0]].classList.add('eliminated');
  btns[wrongs[1]].classList.add('eliminated');
}

function billLifelineClass() {
  if (billUsed.llClass || billLocked) return;
  billUsed.llClass = true;
  document.getElementById('bll-class').disabled = true;
  playSound('click');
  const pct = [0, 0, 0, 0];
  const base = billStep < 4 ? 66 : billStep < 8 ? 54 : 42;
  pct[billQ.ans] = base + Math.floor(Math.random() * 18);
  let rem = 100 - pct[billQ.ans];
  const others = [0, 1, 2, 3].filter(i => i!==billQ.ans && !$('bill-options').children[i].disabled);
  others.forEach((o, i) => {
    if (i === others.length - 1) pct[o] = rem;
    else { const v = Math.floor(Math.random() * (rem + 1)); pct[o] = v; rem -= v; }
  });
  const letters = ['A', 'B', 'C', 'D'];
  document.getElementById('bill-poll-bars').innerHTML = pct.map((p, i) => `
    <div class="poll-col">
      <span style="font-size:0.78rem; font-weight:700; color:var(--gold-light);">${p}%</span>
      <div class="poll-bar" style="height:${Math.max(8, p)}%;"></div>
      <span style="font-weight:800;">${letters[i]}</span>
    </div>
  `).join('');
  document.getElementById('bill-poll').classList.add('show');
}

function billLifelinePhone() {
  if (billUsed.llPhone || billLocked) return;
  billUsed.llPhone = true;
  document.getElementById('bll-phone').disabled = true;
  playSound('click');
  const box = document.getElementById('bill-phone-box');
  box.className = 'explain-box show';
  box.innerHTML = `📞 <strong>Winter Mentor Hint:</strong> "${billQ.hint}"`;
}

/* =====================================================================
   4. GAME 2: NEW YEAR BINGO / TOMBALA 2027
   ===================================================================== */
const BINGO_POOL = [
  {
    "term": "to",
    "clue": "The equipment is identical ___ the model we used last year.",
    "exp": "identical to"
  },
  {
    "term": "of",
    "clue": "The committee accused him ___ ignoring the rules.",
    "exp": "accuse somebody of something"
  },
  {
    "term": "for",
    "clue": "The students are eligible ___ the exchange programme.",
    "exp": "eligible for"
  },
  {
    "term": "on",
    "clue": "You can rely ___ your classmates to support you.",
    "exp": "rely on"
  },
  {
    "term": "with",
    "clue": "All participants must comply ___ the regulations.",
    "exp": "comply with"
  },
  {
    "term": "in",
    "clue": "The competition is currently ___ progress.",
    "exp": "in progress"
  },
  {
    "term": "at",
    "clue": "The endangered species is ___ risk of extinction.",
    "exp": "at risk"
  },
  {
    "term": "from",
    "clue": "Please refrain ___ making noise during the test.",
    "exp": "refrain from"
  },
  {
    "term": "by",
    "clue": "She learned the speech ___ heart.",
    "exp": "by heart"
  },
  {
    "term": "about",
    "clue": "The children were curious ___ how the machine worked.",
    "exp": "curious about"
  },
  {
    "term": "against",
    "clue": "She voted ___ the proposal because she opposed it.",
    "exp": "vote against"
  },
  {
    "term": "into",
    "clue": "Translate this passage ___ English.",
    "exp": "translate into"
  },
  {
    "term": "between",
    "clue": "The test asks you to distinguish ___ two similar words.",
    "exp": "distinguish between"
  },
  {
    "term": "under",
    "clue": "The new library is still ___ construction.",
    "exp": "under construction"
  },
  {
    "term": "off",
    "clue": "He took two days ___ work to recover from the flu.",
    "exp": "days off"
  },
  {
    "term": "without",
    "clue": "The teacher dealt with the problem ___ delay, immediately.",
    "exp": "without delay"
  },
  {
    "term": "out of",
    "clue": "The machine is broken and cannot be used. It is ___ order.",
    "exp": "out of order"
  },
  {
    "term": "within",
    "clue": "The hotel promises to reply ___ 24 hours at most (not later than 24 hours from now).",
    "exp": "within a stated time limit"
  },
  {
    "term": "through",
    "clue": "We could see the garden ___ the transparent glass door.",
    "exp": "through a material"
  },
  {
    "term": "across",
    "clue": "She walked ___ the street from one pavement to the other.",
    "exp": "across, from one side to the other"
  },
  {
    "term": "along",
    "clue": "The walkers followed the path, moving ___ it as it curved.",
    "exp": "along a route"
  },
  {
    "term": "past",
    "clue": "We went ___ the bakery without stopping and continued farther down the street.",
    "exp": "past, beyond a point"
  },
  {
    "term": "up",
    "clue": "Make sure your contact details are ___ to date.",
    "exp": "up to date"
  },
  {
    "term": "below",
    "clue": "Use the usual expression for temperature. The temperature fell to five degrees ___ zero (−5°C).",
    "exp": "below zero"
  },
  {
    "term": "above",
    "clue": "Choose the expression meaning most importantly. ___ all, be honest.",
    "exp": "above all"
  },
  {
    "term": "until",
    "clue": "The shop stayed open ___ midnight and then closed.",
    "exp": "until a particular point in time"
  },
  {
    "term": "at the end of",
    "clue": "(4 words) The school office is ___ the corridor, by the far wall.",
    "exp": "at the end of"
  },
  {
    "term": "on top of",
    "clue": "(3 words) The suitcase is resting directly ___ the cupboard.",
    "exp": "on top of"
  },
  {
    "term": "in the middle of",
    "clue": "(4 words) The round table is exactly ___ the room, equally far from the four walls.",
    "exp": "in the middle of"
  },
  {
    "term": "at the bottom of",
    "clue": "(4 words) The marble has sunk and is resting ___ the bottle.",
    "exp": "at the bottom of"
  }
];

let bingoCount=0,bingoTeam=0,bingoBoards = [], currentBingoClue = null, bingoAllTeamsMode = false;

function toggleBingoMode() {
  if(currentBingoClue)return showToast('Match or reveal this clue before switching modes.');
  bingoAllTeamsMode = !bingoAllTeamsMode;
  renderBingoBoards();
  document.getElementById('bingo-mode-btn').textContent = bingoAllTeamsMode ? '⚡ Mode: Buzz-In (Any Team)' : '⚡ Mode: Turn-Based';
  showToast(bingoAllTeamsMode ? 'Buzz-In Mode: Click the matching tile on whichever team buzzes first!' : 'Turn-Based Mode: Only the highlighted active team stamps.');
}

function initBingo() {
  bingoBoards = teams.map(() => ({
    cells: shuffle(BINGO_POOL).slice(0, 16).map(item => ({ term: item.term, stamped: false })),
    cinko1: false, cinko2: false, tombala: false
  }));
  bingoCount=0; $('draw').disabled=false;
  currentBingoClue = null;
  document.getElementById('tombala-ball').textContent = '❄️';
  document.getElementById('bingo-clue-tag').textContent = 'Ready to play Winter Tombala!';
  document.getElementById('bingo-clue-text').textContent = 'Draw a sentence. Complete its gap with a preposition on your card.';
  document.getElementById('bingo-skip-btn').disabled = true;
  renderBingoBoards();
}

function drawBingoClue() {
  if(currentBingoClue)return;
  const playable=new Set(bingoBoards.flatMap((board,i)=>
    (bingoAllTeamsMode||i===activeTeamIdx)?board.cells.filter(c=>!c.stamped).map(c=>c.term):[]));
  const pool=BINGO_POOL.filter(q=>playable.has(q.term));
  if(!pool.length)return showToast('Full card! Deal new cards to play again.');
  currentBingoClue=shuffle(pool)[0]; bingoTeam=activeTeamIdx;
  bingoCount++; $('draw').disabled=true;
  const ball = document.getElementById('tombala-ball');
  ball.classList.remove('spin'); void ball.offsetWidth; ball.classList.add('spin');
  ball.textContent = '#' + (bingoCount);
  playSound('dice');
  document.getElementById('bingo-clue-tag').textContent = `Ball #${bingoCount} • ${bingoAllTeamsMode ? 'First Team to Match!' : teams[activeTeamIdx].name + "'s Turn"}`;
  document.getElementById('bingo-clue-text').textContent = currentBingoClue.clue;
  document.getElementById('bingo-skip-btn').disabled = false;
}

function revealBingoClue() {
  if (!currentBingoClue) return;
  $('bingo-clue-tag').textContent='Answer · '+currentBingoClue.term;
  $('bingo-clue-text').textContent=currentBingoClue.clue.replace('___',currentBingoClue.term)+' — '+currentBingoClue.exp;
  $('draw').disabled=false;
  if (!bingoAllTeamsMode) advanceTeamTurn();
  currentBingoClue = null;
  document.getElementById('bingo-skip-btn').disabled = true;
}

function renderBingoBoards() {
  const wrap = document.getElementById('bingo-boards');
  wrap.innerHTML = '';
  bingoBoards.forEach((b, tIdx) => {
    if (!teams[tIdx]) return;
    const box = document.createElement('div');
    box.className = 'bingo-card-box' + (!bingoAllTeamsMode && tIdx === activeTeamIdx ? ' active-board' : '');
    const badges = [b.cinko1 ? '🏅 1. Çinko' : '', b.cinko2 ? '🥈 2. Çinko' : '', b.tombala ? '🎆 TOMBALA!' : ''].filter(Boolean).join(' ');
    box.innerHTML = `
      <div class="bingo-card-head">
        <span>${teams[tIdx].token} ${escapeText(teams[tIdx].name)}</span>
        <span style="font-size:0.78rem; color:var(--emerald);">${badges || '0 Lines'}</span>
      </div>
      <div class="bingo-grid-4x4" id="bingo-grid-${tIdx}"></div>
    `;
    wrap.appendChild(box);
    const grid = box.querySelector(`#bingo-grid-${tIdx}`);
    b.cells.forEach((cell, cIdx) => {
      const btn = document.createElement('button');
      btn.className = 'bingo-cell' + (cell.stamped ? ' stamped' : '');
      btn.textContent = cell.term;
      btn.onclick = () => clickBingoCell(tIdx, cIdx);
      grid.appendChild(btn);
    });
  });
}

function clickBingoCell(tIdx, cIdx) {
  if (!currentBingoClue) { showToast('Click "Draw Next Clue" first!'); return; }
  if (!bingoAllTeamsMode && tIdx !== activeTeamIdx) { showToast(`It is ${teams[activeTeamIdx].name}'s turn!`); return; }
  const cell = bingoBoards[tIdx].cells[cIdx];
  if (cell.stamped) return;
  if (cell.term === currentBingoClue.term) {
    cell.stamped = true;
    playSound('correct');
    teams[tIdx].score += 100;
    renderScoreboard();
    checkBingoLines(tIdx);
    $('draw').disabled=bingoBoards[tIdx].tombala;
    $('bingo-clue-text').textContent=currentBingoClue.clue.replace('___',currentBingoClue.term)+' — '+currentBingoClue.exp;
    currentBingoClue = null;
    document.getElementById('bingo-skip-btn').disabled = true;
    document.getElementById('bingo-clue-tag').textContent = `✅ Matched by ${teams[tIdx].name}! (+100 pts)`;
    if(bingoBoards[tIdx].tombala)$('bingo-clue-tag').textContent='Tombala! '+teams[tIdx].name+' won. Deal new cards to play again.';
    else if (!bingoAllTeamsMode) advanceTeamTurn();
    renderBingoBoards();
  } else {
    playSound('wrong');
    showToast(`❌ Not "${cell.term}"! Try again or reveal answer.`);
  }
}

function checkBingoLines(tIdx) {
  const b = bingoBoards[tIdx];
  const s = b.cells.map(c => c.stamped);
  let lines = 0;
  for (let r = 0; r < 4; r++) if (s[r*4] && s[r*4+1] && s[r*4+2] && s[r*4+3]) lines++;
  for (let c = 0; c < 4; c++) if (s[c] && s[c+4] && s[c+8] && s[c+12]) lines++;
  if (s[0] && s[5] && s[10] && s[15]) lines++;
  if (s[3] && s[6] && s[9] && s[12]) lines++;
  if (lines >= 1 && !b.cinko1) { b.cinko1 = true; teams[tIdx].score += 250; playSound('fanfare'); triggerFireworks(3); showToast(`🏅 1. ÇİNKO! ${teams[tIdx].name} +250 pts!`); }
  if (lines >= 2 && !b.cinko2) { b.cinko2 = true; teams[tIdx].score += 400; playSound('fanfare'); triggerFireworks(4); showToast(`🥈 2. ÇİNKO! ${teams[tIdx].name} +400 pts!`); }
  if (s.every(Boolean) && !b.tombala) { b.tombala = true; teams[tIdx].score += 1000; playSound('fanfare'); triggerFireworks(8); showToast(`🎆 TOMBALA!! ${teams[tIdx].name} WINS +1000 PTS!`); }
  renderScoreboard();
}

/* =====================================================================
   5. GAME 3: NEW YEAR MONOPOLY — WINTER METROPOLIS (20 SPACES)
   ===================================================================== */
const MONO_SPACES = [
  { id: 0, name: '2027 SNOW GATE', type: 'go', color: '#fbbf24', pos: [6, 6] },
  { id: 1, name: 'Kadıköy Ferry Pier', type: 'prop', price: 120, rent: 40, color: '#38bdf8', pos: [6, 5] },
  { id: 2, name: 'Snow Gift Card', type: 'chance', color: '#a855f7', pos: [6, 4] },
  { id: 3, name: 'Galata Snow Tower', type: 'prop', price: 140, rent: 45, color: '#38bdf8', pos: [6, 3] },
  { id: 4, name: 'İstiklal Tramway', type: 'prop', price: 160, rent: 55, color: '#38bdf8', pos: [6, 2] },
  { id: 5, name: 'BLIZZARD DELAY', type: 'jail', color: '#94a3b8', pos: [6, 1] },
  { id: 6, name: 'Uludağ Ski Resort', type: 'prop', price: 180, rent: 60, color: '#10b981', pos: [5, 1] },
  { id: 7, name: 'New Year Tax -$100', type: 'tax', amount: 100, color: '#f43f5e', pos: [4, 1] },
  { id: 8, name: 'Cappadocia Balloons', type: 'prop', price: 200, rent: 70, color: '#10b981', pos: [3, 1] },
  { id: 9, name: 'Palandöken Peak', type: 'prop', price: 220, rent: 80, color: '#10b981', pos: [2, 1] },
  { id: 10, name: 'HOT COCOA LOUNGE', type: 'parking', color: '#fbbf24', pos: [1, 1] },
  { id: 11, name: 'Lapland Village', type: 'prop', price: 260, rent: 90, color: '#f59e0b', pos: [1, 2] },
  { id: 12, name: 'Snow Gift Card', type: 'chance', color: '#a855f7', pos: [1, 3] },
  { id: 13, name: 'Swiss Alps Lodge', type: 'prop', price: 280, rent: 100, color: '#f59e0b', pos: [1, 4] },
  { id: 14, name: 'Vienna Winter Market', type: 'prop', price: 300, rent: 110, color: '#f59e0b', pos: [1, 5] },
  { id: 15, name: 'SNOWSTORM!', type: 'gotojail', color: '#f43f5e', pos: [1, 6] },
  { id: 16, name: 'Tokyo Shibuya', type: 'prop', price: 340, rent: 125, color: '#f43f5e', pos: [2, 6] },
  { id: 17, name: 'Pamukkale Springs', type: 'prop', price: 360, rent: 135, color: '#f43f5e', pos: [3, 6] },
  { id: 18, name: 'Bosphorus Palace', type: 'prop', price: 380, rent: 145, color: '#f43f5e', pos: [4, 6] },
  { id: 19, name: 'Grand Ice Hotel', type: 'prop', price: 420, rent: 170, color: '#f43f5e', pos: [5, 6] }
];

const MONO_CHANCE = [
  { text: 'You won the New Year Tombala! Collect $150.', fn: (p) => { p.cash += 150; } },
  { text: 'Advance to 2027 SNOW GATE and collect $200!', fn: (p) => { p.pos = 0; p.cash += 200; } },
  { text: 'Host a Hot Cocoa Party! Pay $50 to each rival team.', fn: (p, idx) => { monoPlayers.forEach((op, oi) => { if (oi !== idx) { p.cash -= 50; op.cash += 50; } }); } },
  { text: 'Grammar Scholarship! Collect $200.', fn: (p) => { p.cash += 200; } },
  { text: 'Buy winter fireworks for the class! Pay $100 to the Hot Cocoa Pot.', fn: (p) => { p.cash -= 100; monoPot += 100; } }
];

let monoPlayers = [], monoOwners = {}, monoPot = 200, monoRolling = false;

function initMonopoly() {
  if(monoRolling)return;
  $('mono-roll-btn').disabled=false;
  $('mono-log').textContent='Roll to explore the board. Answer correctly to buy or upgrade a property.';
  $('die-1').textContent=$('die-2').textContent='🎲';
  monoPlayers = teams.map((t, i) => ({ idx: i, cash: 1500, pos: 0, frozen: false }));
  monoOwners = {};
  monoPot = 200;
  monoRolling = false;
  renderMonopoly();
}

function renderMonopoly() {
  const board = document.getElementById('mono-board');
  const center = board.querySelector('.mono-center');
  board.innerHTML = '';
  board.appendChild(center);

  document.getElementById('mono-pot').textContent = monoPot;
  if (teams[activeTeamIdx]) {
    document.getElementById('mono-turn-banner').textContent = `${teams[activeTeamIdx].token} ${teams[activeTeamIdx].name}'s Turn`;
  }

  MONO_SPACES.forEach(sp => {
    const cell = document.createElement('div');
    cell.className = 'mono-space' + (['go', 'jail', 'parking', 'gotojail'].includes(sp.type) ? ' corner' : '');
    cell.style.gridRow = sp.pos[0];
    cell.style.gridColumn = sp.pos[1];
    const own = monoOwners[sp.id];
    const ownerHtml = own && teams[own.ownerIdx]
      ? `<span class="mono-owner-tag" style="background:${teams[own.ownerIdx].color};">${teams[own.ownerIdx].token}${own.hotel ? '⭐' : ''}</span>`
      : '';
    const tokensHere = monoPlayers.filter(p => p.pos === sp.id && teams[p.idx]).map(p => teams[p.idx].token).join('');
    cell.innerHTML = `
      ${sp.type === 'prop' ? `<div class="mono-color-bar" style="background:${sp.color};"></div>` : ''}
      <div class="mono-space-name">${sp.name}</div>
      ${sp.price ? `<div class="mono-space-price">$${sp.price}</div>` : ''}
      <div>${ownerHtml}</div>
      <div class="mono-tokens">${tokensHere}</div>
    `;
    board.appendChild(cell);
  });

  const side = document.getElementById('mono-sidebar');
  side.innerHTML = '<div style="font-weight:800; color:var(--gold-light); font-size:0.95rem;">❄️ Tycoon Portfolios</div>';
  monoPlayers.forEach((p, i) => {
    if (!teams[i]) return;
    const ownedList = Object.entries(monoOwners).filter(([_, v]) => v.ownerIdx === i).map(([id, v]) => {
      const sp = MONO_SPACES[Number(id)];
      return `<span style="display:inline-block; width:10px; height:10px; border-radius:3px; background:${sp.color}; margin-right:3px;" title="${sp.name}${v.hotel ? ' (Ski Chalet)' : ''}"></span>`;
    }).join('');
    const card = document.createElement('div');
    card.className = 'mono-team-card' + (i === activeTeamIdx ? ' active' : '');
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; font-weight:800; margin-bottom:4px;">
        <span>${teams[i].token} ${escapeText(teams[i].name)}</span>
        <span style="color:var(--emerald);">$${p.cash}</span>
      </div>
      <div style="font-size:0.78rem; color:var(--muted);">
        ${p.frozen ? '❄️ Blizzard Delay • ' : ''}Properties: ${ownedList || 'None yet'}
      </div>
    `;
    side.appendChild(card);
  });
}

function rollMonopolyDice() {
  if (monoRolling) return;
  const p = monoPlayers[activeTeamIdx];
  if (!p) return;
  if (p.frozen) {
    p.frozen = false;
    document.getElementById('mono-log').textContent = `❄️ ${teams[activeTeamIdx].name} cleared the snowstorm delay!`;
    advanceTeamTurn(); renderMonopoly(); return;
  }

  monoRolling = true;
  document.getElementById('mono-roll-btn').disabled = true;
  const d1 = document.getElementById('die-1'), d2 = document.getElementById('die-2');
  d1.classList.add('rolling'); d2.classList.add('rolling');

  let ticks = 0;
  const rollInt = setInterval(() => {
    playSound('dice');
    d1.textContent = Math.floor(Math.random() * 6) + 1;
    d2.textContent = Math.floor(Math.random() * 6) + 1;
    ticks++;
    if (ticks >= 8) {
      clearInterval(rollInt);
      d1.classList.remove('rolling'); d2.classList.remove('rolling');
      const v1 = Math.floor(Math.random() * 6) + 1, v2 = Math.floor(Math.random() * 6) + 1;
      d1.textContent = v1; d2.textContent = v2;
      document.getElementById('mono-log').textContent = `${teams[activeTeamIdx].name} rolled ${v1} + ${v2} = ${v1 + v2}!`;
      stepMonopolyToken(p, v1 + v2);
    }
  }, 75);
}

function stepMonopolyToken(p, remaining) {
  if (remaining <= 0) {
    monoRolling = false;
    document.getElementById('mono-roll-btn').disabled = false;
    handleMonopolyLanding(p);
    return;
  }
  p.pos = (p.pos + 1) % 20;
  if (p.pos === 0) { p.cash += 200; awardActiveTeam(50); showToast(`❄️ ${teams[p.idx].name} passed 2027 SNOW GATE! +$200`); }
  playSound('tick');
  renderMonopoly();
  setTimeout(() => stepMonopolyToken(p, remaining - 1), 185);
}

function handleMonopolyLanding(p) {
  const sp = MONO_SPACES[p.pos], tName = teams[p.idx].name;
  if (sp.type === 'go' || sp.type === 'jail') { document.getElementById('mono-log').textContent = `${tName} landed on ${sp.name}.`; advanceTeamTurn(); renderMonopoly(); return; }
  if (sp.type === 'parking') {
    p.cash += monoPot; triggerFireworks(3); playSound('fanfare');
    document.getElementById('mono-log').textContent = `☕ ${tName} collected $${monoPot} from Hot Cocoa Lounge!`;
    monoPot = 100; advanceTeamTurn(); renderMonopoly(); return;
  }
  if (sp.type === 'tax') {
    p.cash -= sp.amount; monoPot += sp.amount; playSound('wrong');
    document.getElementById('mono-log').textContent = `💸 ${tName} paid $${sp.amount} New Year Tax.`;
    advanceTeamTurn(); renderMonopoly(); return;
  }
  if (sp.type === 'gotojail') {
    p.pos = 5; p.frozen = true; playSound('wrong');
    document.getElementById('mono-log').textContent = `🌨️ Snowstorm! ${tName} is delayed for 1 turn.`;
    advanceTeamTurn(); renderMonopoly(); return;
  }
  if (sp.type === 'chance') {
    const card = MONO_CHANCE[Math.floor(Math.random() * MONO_CHANCE.length)];
    card.fn(p, p.idx); playSound('correct');
    openModal(`
      <div class="modal-top"><h3 style="color:var(--gold-light);">🎁 Snow Gift Card</h3></div>
      <div class="q-box" style="text-align:center;">${card.text}</div>
      <button class="btn btn-gold" onclick="closeModal(); advanceTeamTurn(); renderMonopoly();">Continue →</button>
    `);
    return;
  }

  const own = monoOwners[sp.id];
  if (!own) {
    openMonopolyQuestionModal(sp, getFreshQuestion(), 'buy', p);
  } else if (own.ownerIdx === p.idx) {
    if (!own.hotel) openMonopolyQuestionModal(sp, getFreshQuestion(x => x.tier >= 2), 'upgrade', p);
    else { document.getElementById('mono-log').textContent = `${tName} visited their Grand Ski Chalet at ${sp.name}.`; advanceTeamTurn(); renderMonopoly(); }
  } else {
    const rent = own.hotel ? Math.round(sp.rent * 1.5) : sp.rent;
    openModal(`
      <div class="modal-top"><h3 style="color:var(--berry);">🏨 Owned by ${escapeText(teams[own.ownerIdx].name)}!</h3></div>
      <div class="q-box">${escapeText(tName)} landed on <strong>${sp.name}</strong>${own.hotel ? ' (⭐ Ski Chalet)' : ''}.<br>Rent due: <strong style="color:var(--gold-light);">$${rent}</strong></div>
      <div style="display:flex; gap:10px; flex-wrap:wrap; justify-content:center;">
        <button class="btn btn-berry" onclick="payMonopolyRent(${p.idx}, ${own.ownerIdx}, ${rent})">💸 Pay Full Rent ($${rent})</button>
        <button class="btn btn-gold" onclick="startMonopolyRescue(${p.idx}, ${own.ownerIdx}, ${rent}, ${sp.id})">🧠 Grammar Rescue (50% Off Rent!)</button>
      </div>
    `);
  }
}

function payMonopolyRent(fromIdx, toIdx, amount) {
  monoPlayers[fromIdx].cash -= amount;
  monoPlayers[toIdx].cash += amount;
  playSound('wrong'); closeModal();
  document.getElementById('mono-log').textContent = `${teams[fromIdx].name} paid $${amount} rent to ${teams[toIdx].name}.`;
  advanceTeamTurn(); renderMonopoly();
}

function startMonopolyRescue(fromIdx, toIdx, fullRent, spId) {
  openMonopolyQuestionModal(MONO_SPACES[spId], getFreshQuestion(x => x.tier >= 2), 'rescue', monoPlayers[fromIdx], { toIdx, fullRent });
}

function openMonopolyQuestionModal(sp, q, mode, p, extra = {}) {
  const title = mode === 'buy' ? `🎩 Buy ${sp.name} ($${sp.price})` : mode === 'upgrade' ? `⭐ Upgrade ${sp.name} to Ski Chalet (+50% Rent)` : `🧠 Preposition Rescue Challenge (Cut $${extra.fullRent} Rent in Half!)`;
  const letters = ['A', 'B', 'C', 'D'];
  openModal(`
    <div class="modal-top">
      <h3 style="color:var(--gold-light);">${title}</h3>
      <span class="timer-badge" id="mono-q-timer" style="display:none;">⏱️ 25s</span>
    </div>
    <div class="q-box">${questionMarkup(q)}</div>
    <div class="options-grid" id="mono-q-opts"></div>
    <div class="explain-box" id="mono-q-exp"></div>
    <div id="mono-q-actions" style="display:none; justify-content:flex-end; gap:10px;"></div>
  `);
  let locked = false;
  const optsEl = document.getElementById('mono-q-opts'), expEl = document.getElementById('mono-q-exp'), actEl = document.getElementById('mono-q-actions');

  function finish(isCorrect) {
    if (locked) return;
    locked = true; clearTimer();
    const btns = optsEl.querySelectorAll('.opt-btn');
    btns.forEach(b => b.disabled = true);
    btns[q.ans].classList.add('correct');
    actEl.style.display = 'flex';
    if (isCorrect) {
      playSound('correct'); awardActiveTeam(50);
      expEl.className = 'explain-box show';
      if (mode === 'buy') {
        expEl.innerHTML = `<strong>✅ Correct!</strong> ${q.exp}`;
        if(p.cash<sp.price)expEl.innerHTML+=' You don’t have enough cash to buy this property.';
        actEl.innerHTML = `<button class="btn btn-ice"  onclick="closeModal(); advanceTeamTurn(); renderMonopoly();">Pass</button><button class="btn btn-gold" ${p.cash<sp.price?"disabled":""} onclick="confirmMonopolyBuy(${sp.id}, ${p.idx})">🏠 Buy for $${sp.price}</button>`;
      } else if (mode === 'upgrade') {
        monoOwners[sp.id].hotel = true; triggerFireworks(2);
        expEl.innerHTML = `<strong>⭐ Ski Chalet Built!</strong> ${sp.name} now charges +50% rent! ${q.exp}`;
        actEl.innerHTML = `<button class="btn btn-gold" onclick="closeModal(); advanceTeamTurn(); renderMonopoly();">Awesome! →</button>`;
      } else {
        const half = Math.round(extra.fullRent / 2);
        expEl.innerHTML = `<strong>🛡️ Rescue Succeeded!</strong> Rent cut in half to $${half}! ${q.exp}`;
        actEl.innerHTML = `<button class="btn btn-emerald" onclick="payMonopolyRent(${p.idx}, ${extra.toIdx}, ${half})">Pay $${half} →</button>`;
      }
    } else {
      playSound('wrong');
      expEl.className = 'explain-box show wrong-exp';
      expEl.innerHTML = `<strong>❌ Incorrect!</strong> ${q.exp}`;
      actEl.innerHTML = mode === 'rescue'
        ? `<button class="btn btn-berry" onclick="payMonopolyRent(${p.idx}, ${extra.toIdx}, ${extra.fullRent})">Pay Full Rent ($${extra.fullRent}) →</button>`
        : `<button class="btn btn-ice" onclick="closeModal(); advanceTeamTurn(); renderMonopoly();">Continue →</button>`;
    }
  }

  q.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.className = 'opt-btn';
    b.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
    b.onclick = () => { if (i !== q.ans) b.classList.add('wrong'); finish(i === q.ans); };
    optsEl.appendChild(b);
  });
  startTimer('mono-q-timer', () => finish(false));
}

function confirmMonopolyBuy(spId, pIdx) {
  const sp = MONO_SPACES[spId];
  if(monoPlayers[pIdx].cash<sp.price)return showToast('Insufficient cash. Choose Pass to continue.');
  monoPlayers[pIdx].cash -= sp.price;
  monoOwners[spId] = { ownerIdx: pIdx, hotel: false };
  triggerFireworks(2); playSound('fanfare'); closeModal();
  document.getElementById('mono-log').textContent = `🏠 ${teams[pIdx].name} bought ${sp.name} for $${sp.price}!`;
  advanceTeamTurn(); renderMonopoly();
}

function declareMonopolyTycoon() {
  if(monoRolling)return;
  const totals = monoPlayers.map((p, i) => {
    let propVal = 0;
    Object.entries(monoOwners).forEach(([id, v]) => { if (v.ownerIdx === i) propVal += MONO_SPACES[Number(id)].price + (v.hotel ? 100 : 0); });
    return { name: teams[i].name, token: teams[i].token, cash: p.cash, propVal, total: p.cash + propVal };
  }).sort((a, b) => b.total - a.total);
  triggerFireworks(6); playSound('fanfare');
  openModal(`
    <div class="modal-top"><h3 style="color:var(--gold-light);">👑 Winter Metropolis Tycoon Results</h3></div>
    <div class="q-box" style="text-align:center;">🏆 ${totals[0].total===totals[1].total?'Tie':'Winner'}: <strong style="color:var(--gold-light);">${totals.filter(t=>t.total===totals[0].total).map(t=>t.token+' '+escapeText(t.name)).join(' &amp; ')}</strong> ($${totals[0].total})</div>
    ${totals.map((r, i) => `<div class="stat-pill" style="display:flex; justify-content:space-between;"><span>#${i+1} ${r.token} ${escapeText(r.name)}</span><span>Cash $${r.cash} + Props $${r.propVal} = <strong>$${r.total}</strong></span></div>`).join('')}
    <button class="btn btn-gold" onclick="closeModal()">Close</button>
  `);
}

/* =====================================================================
   6. GAME 4: SNOWFALL JEOPARDY 2027 (5x5)
   ===================================================================== */
const JEO_CATS = [
  {
    "name": "Noun + Prep",
    "tags": [
      "noun"
    ]
  },
  {
    "name": "Adjective + Prep",
    "tags": [
      "adjective"
    ]
  },
  {
    "name": "Verb + Prep",
    "tags": [
      "verb"
    ]
  },
  {
    "name": "Fixed Phrases",
    "tags": [
      "phrase"
    ]
  },
  {
    "name": "Place, Movement & Uses",
    "tags": [
      "space"
    ]
  }
];

let jeoGrid = [], jeoUsed = new Set(), jeoDD = new Set(), jeoPenalty = false;

function toggleJeoPenalty() { jeoPenalty = !jeoPenalty; document.getElementById('jeo-pen-btn').textContent = jeoPenalty ? '⚖️ Wrong Penalty: ON' : '⚖️ Wrong Penalty: OFF'; }

function initJeopardy() {
  jeoUsed.clear(); jeoDD.clear();
  while (jeoDD.size < 2) jeoDD.add(`${Math.floor(Math.random()*5)}-${Math.floor(Math.random()*5)}`);
  jeoGrid=JEO_CATS.map((cat,col)=>{
    const candidates=Q_BANK.filter(q=>cat.tags.includes(q.tag));
    const selection=[];
    for(const tier of [1,1,2,2,3]){
      const levels=candidates.filter(q=>q.tier===tier && !selection.includes(q));
      const fresh=levels.filter(q=>!usedQuestionIds.has(q.id));
      selection.push(shuffle(fresh.length?fresh:levels)[0]);
    }
    const qs=selection.map((q,r)=>({pts:(r+1)*100,q:getFreshQuestion(item=>item.id===q.id)}));
    return {name:cat.name,qs};
  });
  renderJeopardy();
}

function renderJeopardy() {
  const board = document.getElementById('jeopardy-board');
  board.innerHTML = '';
  jeoGrid.forEach(c => { const h = document.createElement('div'); h.className = 'jeo-cat'; h.textContent = c.name; board.appendChild(h); });
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const key = `${c}-${r}`;
      const btn = document.createElement('button');
      btn.className = 'jeo-tile' + (jeoUsed.has(key) ? ' used' : '');
      btn.disabled = jeoUsed.has(key);
      btn.textContent = jeoUsed.has(key) ? '❄️' : '$' + jeoGrid[c].qs[r].pts;
      btn.onclick = () => openJeoTile(c, r);
      board.appendChild(btn);
    }
  }
}

function openJeoTile(c, r) {
  if(jeoUsed.has(c+'-'+r))return;
  const key = `${c}-${r}`, item = jeoGrid[c].qs[r];
  if (jeoDD.has(key)) {
    playSound('fanfare'); triggerFireworks(2);
    const maxWager = Math.max(500, item.pts*2, teams[activeTeamIdx].score);
    openModal(`
      <div class="modal-top"><h3 style="color:var(--gold-light);">❄️ DAILY DOUBLE SNOWFLAKE BONUS!</h3></div>
      <div class="q-box" style="text-align:center;">${escapeText(teams[activeTeamIdx].name)}, choose your wager (up to $${maxWager}):</div>
      <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
        <button class="btn btn-ice" onclick="showJeoQ(${c},${r},${item.pts})">Standard ($${item.pts})</button>
        ${item.pts*2<=maxWager?`<button class="btn btn-gold" onclick="showJeoQ(${c},${r},${item.pts*2})">Double ($${item.pts*2})</button>`:''}
        ${maxWager>item.pts*2?`<button class="btn btn-berry" onclick="showJeoQ(${c},${r},${maxWager})">Maximum ($${maxWager})</button>`:''}
      </div>
    `);
  } else showJeoQ(c, r, item.pts);
}

function showJeoQ(c, r, wager) {
  const key = `${c}-${r}`, q = jeoGrid[c].qs[r].q, letters = ['A', 'B', 'C', 'D'];
  let answered = false;
  openModal(`
    <div class="modal-top">
      <h3 style="color:var(--gold-light);">${jeoGrid[c].name} • $${wager}</h3>
      <div style="display:flex; gap:8px; align-items:center;">
        <span class="timer-badge" id="jeo-m-timer" style="display:none;">⏱️ 25s</span>
        <button class="ctrl-btn" onclick="closeModal()">✕ Close</button>
      </div>
    </div>
    <div class="q-box">${questionMarkup(q)}</div>
    <div class="options-grid" id="jeo-m-opts"></div>
    <div class="explain-box" id="jeo-m-exp"></div>
    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
      <button class="btn btn-ice" id="jeo-oral-btn">👁️ Reveal Answer (Oral)</button>
      <button class="btn btn-gold" id="jeo-done-btn" style="display:none;" onclick="closeModal()">Back to Board →</button>
    </div>
  `);
  const optsEl = document.getElementById('jeo-m-opts'), expEl = document.getElementById('jeo-m-exp');
  function resolve(idx) {
    if (answered) return;
    answered = true; clearTimer(); jeoUsed.add(key);
    const btns = optsEl.querySelectorAll('.opt-btn');
    btns.forEach(b => b.disabled = true);
    btns[q.ans].classList.add('correct');
    if (idx === q.ans) {
      playSound('correct'); awardActiveTeam(wager); triggerFireworks(2);
      expEl.className = 'explain-box show';
      expEl.innerHTML = `<strong>✅ Correct! +$${wager} for ${escapeText(teams[activeTeamIdx].name)}!</strong> ${q.exp}`;
    } else {
      if (idx >= 0) btns[idx].classList.add('wrong');
      if(idx!==-2)playSound('wrong');
      if (jeoPenalty && idx !== -2) awardActiveTeam(-wager);
      expEl.className = 'explain-box show wrong-exp';
      expEl.innerHTML = `<strong>${idx === -2 ? '👁️ Revealed:' : (idx===-1?'Time’s up!':'❌ Incorrect!')+(jeoPenalty?' −'+wager+' pts.':'')} ${q.opts[q.ans]}</strong><br>${q.exp}`;
    }
    document.getElementById('jeo-oral-btn').style.display = 'none';
    document.getElementById('jeo-done-btn').style.display = 'inline-flex';
    advanceTeamTurn(); renderJeopardy();
    if(jeoUsed.size===25){expEl.innerHTML+='<br>Board complete! Reset the board to play again.';triggerFireworks(4);}
  }
  q.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.className = 'opt-btn';
    b.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
    b.onclick = () => resolve(i);
    optsEl.appendChild(b);
  });
  document.getElementById('jeo-oral-btn').onclick = () => resolve(-2);
  startTimer('jeo-m-timer', () => resolve(-1));
}

/* =====================================================================
   7. GAME 5: BLIZZARD WHEEL BLITZ (10 WEDGES)
   ===================================================================== */
const WHEEL_WEDGES = [
  { label: '+100 PTS', color: '#0369a1', type: 'pts', val: 100 },
  { label: '+200 PTS', color: '#1d4ed8', type: 'pts', val: 200 },
  { label: 'DOUBLE x2', color: '#b45309', type: 'double' },
  { label: '+300 PTS', color: '#047857', type: 'pts', val: 300 },
  { label: 'STEAL 200', color: '#be123c', type: 'steal' },
  { label: 'PASS +200', color: '#0f766e', type: 'gift' },
  { label: 'SNOWSTORM', color: '#334155', type: 'lose' },
  { label: '+500 PTS', color: '#7e22ce', type: 'pts', val: 500 },
  { label: 'GIFT +200', color: '#0284c7', type: 'gift' },
  { label: 'MYSTERY B2', color: '#9f1239', type: 'pts', val: 400 }
];
let wheelTeam=0, wheelAngle = 0, wheelSpinning = false, wheelDouble = false;

function drawWheel() {
  const canvas = document.getElementById('wheel-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2,0,0,2,0,0);
  const cx=170,cy=170,r=161;
  const n = WHEEL_WEDGES.length, arc = (Math.PI * 2) / n;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < n; i++) {
    const start = wheelAngle + i * arc, end = start + arc;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, start, end); ctx.closePath();
    ctx.fillStyle = WHEEL_WEDGES[i].color; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = '#ffe2a1'; ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(start + arc / 2);
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif';
    ctx.fillText(WHEEL_WEDGES[i].label, r - 12, 4); ctx.restore();
  }
  ctx.beginPath();ctx.arc(cx,cy,r+3,0,2*Math.PI);ctx.lineWidth=7;ctx.strokeStyle='#e5ac50';ctx.stroke();
  for(let k=0;k<48;k++){
    ctx.beginPath();ctx.arc(cx+164*Math.cos(k*Math.PI/24),cy+164*Math.sin(k*Math.PI/24),1.8,0,Math.PI*2);
    ctx.fillStyle='#fff4cd';ctx.fill();
  }
  ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fillStyle = '#071326'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#38bdf8'; ctx.stroke();
  ctx.fillStyle = '#fde68a'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('2027', cx, cy + 4);
}

function spinWheel() {
  if (wheelSpinning||wheelPending) return;
  wheelTeam=activeTeamIdx;
  wheelSpinning = true;
  document.getElementById('spin-btn').disabled = true;
  document.getElementById('wheel-status').textContent = 'Spinning...';
  const start=performance.now(), from=wheelAngle, travel=(3+Math.random())*Math.PI*2;
  let lastIdx=-1;
  function step(now) {
    const progress=reduced?1:Math.min(1,Math.max(0,(now-start)/6500));
    wheelAngle=from+travel*(1-(1-progress)**3);drawWheel();
    const n = WHEEL_WEDGES.length, arc = (Math.PI * 2) / n;
    const pAng = (Math.PI * 1.5 - (wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const idx = Math.floor(pAng / arc) % n;
    if (idx !== lastIdx) { playSound('tick'); lastIdx = idx; }
    if (progress<1) requestAnimationFrame(step);
    else { wheelSpinning = false; document.getElementById('spin-btn').disabled = false; handleWheelResult(WHEEL_WEDGES[idx]); }
  }
  requestAnimationFrame(step);
}

function handleWheelResult(w) {
  const card = document.getElementById('wheel-card');
  document.getElementById('wheel-status').textContent = `Landed on: ${w.label}!`;
  if(matchMedia('(max-width:980px)').matches){
    requestAnimationFrame(()=>card.scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'}));
  }
  if (w.type === 'double') {
    wheelDouble = true; playSound('fanfare');
    card.innerHTML = `<div style="margin:auto; text-align:center;"><div style="font-size:2.4rem;">⚡</div><h3 style="color:var(--gold-light);">DOUBLE POINTS ACTIVE!</h3><p>Spin again. A question is worth double. Gifts, steals and snowstorms end the bonus.</p></div>`;
    return;
  }
  if (w.type === 'lose') {
    playSound('wrong'); wheelDouble = false;
    card.innerHTML = `<div style="margin:auto; text-align:center;"><div style="font-size:2.4rem;">🌨️</div><h3 style="color:var(--berry);">SNOWSTORM!</h3><p>${escapeText(teams[activeTeamIdx].name)} loses this turn.</p></div>`;
    advanceTeamTurn(); return;
  }
  if(w.type==='gift'||w.type==='steal')wheelDouble=false;
  if (w.type === 'gift') {
    playSound('fanfare'); triggerFireworks(3); awardActiveTeam(200);
    card.innerHTML = `<div style="margin:auto; text-align:center;"><div style="font-size:2.4rem;">🎁</div><h3 style="color:var(--emerald);">${w.label==='PASS +200'?'FREE PASS!':'WINTER GIFT BONUS!'}</h3><p>${escapeText(teams[activeTeamIdx].name)} receives +200 bonus points!</p></div>`;
    advanceTeamTurn(); return;
  }
  if (w.type === 'steal') {
    playSound('fanfare'); triggerFireworks(2);
    const victim = teams.map((t, i) => ({ t, i })).filter(x => x.i !== activeTeamIdx).sort((a, b) => b.t.score - a.t.score)[0];
    const amt = Math.min(200, Math.max(0, victim.t.score));
    victim.t.score -= amt; teams[activeTeamIdx].score += amt; renderScoreboard();
    card.innerHTML = `<div style="margin:auto; text-align:center;"><div style="font-size:2.4rem;">🥷</div><h3 style="color:var(--berry);">BLIZZARD STEAL!</h3><p>${escapeText(teams[activeTeamIdx].name)} stole <strong>${amt} pts</strong> from ${escapeText(victim.t.name)}!</p></div>`;
    advanceTeamTurn(); return;
  }
  const pts = wheelDouble ? w.val * 2 : w.val;
  wheelPending=true;
  $('spin-btn').disabled=true;
  const q=getFreshQuestion(w.label==='MYSTERY B2'?q=>q.tier===3:null);
  card.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <span class="stat-pill">Playing for +${pts} pts${wheelDouble ? ' (2x!)' : ''}</span>
      <strong style="color:var(--gold-light);">${escapeText(teams[activeTeamIdx].name)}</strong>
    </div>
    <div class="q-box">${questionMarkup(q)}</div>
    <div class="options-grid" id="w-opts"></div>
    <div class="explain-box" id="w-exp"></div>
  `;
  let done = false;
  const letters = ['A', 'B', 'C', 'D'], optsEl = document.getElementById('w-opts');
  q.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.className = 'opt-btn';
    b.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
    b.onclick = () => {
      if (done) return;
      done = true; clearTimer();
      const all = optsEl.querySelectorAll('.opt-btn');
      all.forEach(x => x.disabled = true);
      all[q.ans].classList.add('correct');
      const exp = document.getElementById('w-exp');
      if (i === q.ans) { playSound('correct'); awardActiveTeam(pts); triggerFireworks(2); exp.className = 'explain-box show'; exp.innerHTML = `<strong>✅ Correct! +${pts} pts!</strong> ${q.exp}`; }
      else { b.classList.add('wrong'); playSound('wrong'); exp.className = 'explain-box show wrong-exp'; exp.innerHTML = `<strong>❌ Not quite!</strong> ${q.exp}`; }
      wheelPending=wheelDouble=false; $('spin-btn').disabled=false; advanceTeamTurn();
    };
    optsEl.appendChild(b);
  });
  startTimer('wheel-timer', () => {
    if (!done) { done = true; playSound('wrong'); $('w-exp').className='explain-box show wrong-exp'; $('w-exp').textContent='Time’s up! '+q.exp; optsEl.querySelectorAll('.opt-btn').forEach((x, i) => { x.disabled = true; if (i === q.ans) x.classList.add('correct'); }); wheelPending=wheelDouble=false; $('spin-btn').disabled=false; advanceTeamTurn(); }
  });
}

/* =====================================================================
   8. GAME 6: FROSTY MEMORY SPARK (12 OR 16 CARDS, 2 DECKS)
   ===================================================================== */
const MEM_DECKS = {
  "A": [
    [
      "proud ___ the result",
      "of"
    ],
    [
      "keen ___ skiing",
      "on"
    ],
    [
      "good ___ chess",
      "at"
    ],
    [
      "eligible ___ a prize",
      "for"
    ],
    [
      "familiar ___ the topic",
      "with"
    ],
    [
      "absent ___ school",
      "from"
    ],
    [
      "accustomed ___ studying",
      "to"
    ],
    [
      "engaged ___ discussion",
      "in"
    ],
    [
      "curious ___ the cause",
      "about"
    ],
    [
      "biased ___ a group (prejudiced)",
      "against"
    ]
  ],
  "B": [
    [
      "___ purpose (deliberately)",
      "on"
    ],
    [
      "___ heart (from memory)",
      "by"
    ],
    [
      "___ a hurry",
      "in"
    ],
    [
      "___ risk of injury",
      "at"
    ],
    [
      "___ construction",
      "under"
    ],
    [
      "___ the sake of others",
      "for"
    ],
    [
      "___ delay (immediately)",
      "without"
    ],
    [
      "___ order (broken)",
      "out of"
    ],
    [
      "___ my surprise",
      "to"
    ],
    [
      "___ experience (based on what I've done)",
      "from"
    ]
  ]
};

function resetStreak(){
  memStreak=0;
  $('mem-streak').textContent='0';
}
let memoryTeam=-1,flipTimeout, memDeck = 'A', memPairsCount = 8, memCards = [], memFlipped = [], memMatches = 0, memMoves = 0, memStreak = 0, memBusy = false;

function setMemoryDeck(d) {
  memDeck = d;
  document.getElementById('mem-deck-a').className = d === 'A' ? 'btn btn-gold' : 'btn btn-ice';
  document.getElementById('mem-deck-b').className = d === 'B' ? 'btn btn-gold' : 'btn btn-ice';
  initMemory();
}
function toggleMemorySize() {
  memPairsCount = memPairsCount === 8 ? 6 : 8;
  document.getElementById('mem-size-btn').textContent = `📐 Size: ${memPairsCount * 2} Cards`;
  initMemory();
}
function initMemory() {
  clearTimeout(flipTimeout);
  memMatches = 0; memMoves = 0; memStreak = 0; memFlipped = []; memBusy = false;
  document.getElementById('mem-matches').textContent = '0';
  document.getElementById('mem-total').textContent = memPairsCount;
  document.getElementById('mem-moves').textContent = '0';
  document.getElementById('mem-streak').textContent = '0';
  const pairs = shuffle(MEM_DECKS[memDeck]).slice(0, memPairsCount);
  memCards = [];
  pairs.forEach((p, id) => { memCards.push({ id, text: p[0], matched: false }); memCards.push({ id, text: p[1], matched: false }); });
  memCards=shuffle(memCards);
  const grid = document.getElementById('memory-grid');
  grid.innerHTML = '';
  memCards.forEach((c, i) => {
    const el = document.createElement('button');
    el.setAttribute('aria-label','Card '+(i+1));
    el.className = 'mem-card'; el.id = `mc-${i}`; el.onclick = () => flipMem(i);
    el.innerHTML = `<div class="mem-inner"><div class="mem-face mem-back">${svg("snow")}</div><div class="mem-face mem-front">${c.text}</div></div>`;
    grid.appendChild(el);
  });
}
function flipMem(i) {
  if (memBusy || memCards[i].matched || memFlipped.includes(i)) return;
  playSound('click');
  document.getElementById(`mc-${i}`).classList.add('flipped');
  $('mc-'+i).setAttribute('aria-label',memCards[i].text);
  memFlipped.push(i);
  if (memFlipped.length === 2) {
    memMoves++; document.getElementById('mem-moves').textContent = memMoves;
    const [a, b] = memFlipped;
    if (memCards[a].id === memCards[b].id) {
      memCards[a].matched = memCards[b].matched = true;
      document.getElementById(`mc-${a}`).classList.add('matched');
      document.getElementById(`mc-${b}`).classList.add('matched');
      memoryTeam=activeTeamIdx;
      memMatches++; memStreak++;
      document.getElementById('mem-matches').textContent = memMatches;
      document.getElementById('mem-streak').textContent = memStreak;
      awardActiveTeam(100 + (memStreak > 1 ? 50 : 0));
      playSound('correct'); memFlipped = [];
      if (memMatches === memPairsCount) { triggerFireworks(6); playSound('fanfare'); showToast('❄️ Memory Board Cleared!'); }
    } else {
      memBusy = true; memStreak = 0; document.getElementById('mem-streak').textContent = '0';
      flipTimeout=setTimeout(() => {
        for(const id of [a,b])$('mc-'+id).setAttribute('aria-label','Card '+(id+1));
        document.getElementById(`mc-${a}`).classList.remove('flipped');
        document.getElementById(`mc-${b}`).classList.remove('flipped');
        memFlipped = []; memBusy = false; advanceTeamTurn();
      }, 800);
    }
  }
}

/* =====================================================================
   9. GAME 7: PREPOSITION FORGE (24 ROUNDS)
   ===================================================================== */
const FORGE_DATA = [
  {
    "cat": "Adjective + preposition",
    "clue": "[1] She is accustomed ___ studying in silence. [2] She is also proud ___ her progress.",
    "words": [
      "to",
      "of"
    ],
    "dist": [
      "at",
      "on"
    ],
    "exp": "Accustomed to + -ing; proud of an achievement."
  },
  {
    "cat": "Noun + preposition",
    "clue": "[1] We need a solution ___ the traffic problem. [2] There is a shortage ___ public parking spaces.",
    "words": [
      "to",
      "of"
    ],
    "dist": [
      "with",
      "at"
    ],
    "exp": "A solution to a problem; a shortage of something."
  },
  {
    "cat": "Verb + preposition",
    "clue": "[1] The teacher congratulated the class ___ their success. [2] She reminded them ___ the next competition.",
    "words": [
      "on",
      "about"
    ],
    "dist": [
      "at",
      "with"
    ],
    "exp": "Congratulate somebody on an achievement; remind somebody about an event."
  },
  {
    "cat": "Fixed expressions",
    "clue": "[1] I deleted the document ___ mistake. [2] I had to finish the task ___ a hurry.",
    "words": [
      "by",
      "in"
    ],
    "dist": [
      "on",
      "to"
    ],
    "exp": "By mistake = accidentally; in a hurry = quickly."
  },
  {
    "cat": "Adjective + preposition",
    "clue": "[1] He was grateful ___ his friends. [2] He was satisfied ___ their support.",
    "words": [
      "to",
      "with"
    ],
    "dist": [
      "of",
      "on"
    ],
    "exp": "Grateful to somebody; satisfied with something."
  },
  {
    "cat": "Verb + preposition",
    "clue": "[1] The teacher prevented the students ___ entering the empty room. [2] They had to comply ___ the school rules.",
    "words": [
      "from",
      "with"
    ],
    "dist": [
      "by",
      "to"
    ],
    "exp": "Prevent somebody from doing something; comply with rules."
  },
  {
    "cat": "Prepositions of movement",
    "clue": "[1] The child jumped ___ the pool from the edge. [2] He later climbed ___ of the pool using the steps.",
    "words": [
      "into",
      "out"
    ],
    "dist": [
      "on",
      "over"
    ],
    "exp": "Into shows movement inside; out of shows movement outside."
  },
  {
    "cat": "Noun + preposition",
    "clue": "[1] There was a rise ___ demand for public transport. [2] The delays had an impact ___ attendance.",
    "words": [
      "in",
      "on"
    ],
    "dist": [
      "of",
      "with"
    ],
    "exp": "A rise in something; an impact on something."
  },
  {
    "cat": "Fixed expressions",
    "clue": "[1] The lift is ___ of order. [2] Repairs are already ___ progress.",
    "words": [
      "out",
      "in"
    ],
    "dist": [
      "off",
      "at"
    ],
    "exp": "Out of order = broken; in progress = happening now."
  },
  {
    "cat": "Time and duration",
    "clue": "[1] Submit your homework ___ Friday at the latest. [2] The teacher will be at school ___ 4 p.m. and will leave then.",
    "words": [
      "by",
      "until"
    ],
    "dist": [
      "during",
      "into"
    ],
    "exp": "By sets a deadline; until shows an action or state continuing to an endpoint."
  },
  {
    "cat": "Verb + preposition",
    "clue": "[1] The author translated the novel ___ French. [2] It consists ___ seven chapters.",
    "words": [
      "into",
      "of"
    ],
    "dist": [
      "at",
      "to"
    ],
    "exp": "Translate into a language; consist of parts."
  },
  {
    "cat": "Adjective + preposition",
    "clue": "[1] The child is prone ___ making careless mistakes. [2] His teacher is concerned ___ his progress.",
    "words": [
      "to",
      "about"
    ],
    "dist": [
      "with",
      "on"
    ],
    "exp": "Prone to + -ing; concerned about an issue."
  },
  {
    "cat": "Fixed expressions",
    "clue": "[1] The school acted ___ accordance with the rules. [2] The project was completed ___ pressure.",
    "words": [
      "in",
      "under"
    ],
    "dist": [
      "at",
      "for"
    ],
    "exp": "In accordance with = following; under pressure = in stressful circumstances."
  },
  {
    "cat": "Noun + preposition",
    "clue": "[1] She has a strong commitment ___ the project. [2] Her familiarity ___ the topic is impressive.",
    "words": [
      "to",
      "with"
    ],
    "dist": [
      "for",
      "in"
    ],
    "exp": "A commitment to something; familiarity with something."
  },
  {
    "cat": "Place and movement",
    "clue": "[1] The bus is currently ___ the garage. [2] The driver drove it ___ the garage five minutes ago.",
    "words": [
      "in",
      "into"
    ],
    "dist": [
      "off",
      "across"
    ],
    "exp": "In shows position; into shows movement to the inside."
  },
  {
    "cat": "Verb + preposition",
    "clue": "[1] We applied ___ the university. [2] We applied ___ financial support.",
    "words": [
      "to",
      "for"
    ],
    "dist": [
      "with",
      "in"
    ],
    "exp": "Apply to an organisation for something."
  },
  {
    "cat": "Verb + preposition",
    "clue": "[1] The increase in prices resulted ___ a loss of customers. [2] The loss resulted ___ the increase in prices.",
    "words": [
      "in",
      "from"
    ],
    "dist": [
      "of",
      "on"
    ],
    "exp": "Result in introduces a consequence; result from introduces a cause."
  },
  {
    "cat": "Different uses",
    "clue": "[1] The team won the game ___ three points. [2] The train was travelling ___ a speed of 120 km/h.",
    "words": [
      "by",
      "at"
    ],
    "dist": [
      "on",
      "with"
    ],
    "exp": "By indicates the margin; at introduces a rate or speed."
  },
  {
    "cat": "Verb + preposition",
    "clue": "[1] The coach blamed the player ___ the defeat. [2] The player blamed the defeat ___ the referee.",
    "words": [
      "for",
      "on"
    ],
    "dist": [
      "of",
      "with"
    ],
    "exp": "Blame somebody for a problem; blame a problem on somebody."
  },
  {
    "cat": "Verb + preposition",
    "clue": "[1] I agree ___ your opinion. [2] The principal agreed ___ our request for a later deadline.",
    "words": [
      "with",
      "to"
    ],
    "dist": [
      "of",
      "from"
    ],
    "exp": "Agree with a person or opinion; agree to a proposal."
  },
  {
    "cat": "Adjective + preposition",
    "clue": "[1] I was grateful to the teacher ___ her advice. [2] I was fascinated ___ the documentary.",
    "words": [
      "for",
      "by"
    ],
    "dist": [
      "of",
      "to"
    ],
    "exp": "Grateful to somebody for something; fascinated by something."
  },
  {
    "cat": "Noun + preposition",
    "clue": "[1] The report addresses discrimination ___ minority groups. [2] The athlete has made a full recovery ___ her injury.",
    "words": [
      "against",
      "from"
    ],
    "dist": [
      "on",
      "of"
    ],
    "exp": "Discrimination against a group; recovery from an injury."
  },
  {
    "cat": "Different uses",
    "clue": "[1] She wrote the note ___ pencil. [2] She cut the paper ___ scissors.",
    "words": [
      "in",
      "with"
    ],
    "dist": [
      "to",
      "at"
    ],
    "exp": "In pencil indicates the writing medium; with scissors indicates the tool."
  },
  {
    "cat": "Different uses",
    "clue": "[1] He pressed his hands ___ the warm glass, touching it. [2] The signs are suspended ___ the doors, with a gap between them and the doors.",
    "words": [
      "against",
      "above"
    ],
    "dist": [
      "inside",
      "through"
    ],
    "exp": "Against indicates contact; above indicates higher position."
  }
];

let fSolved=false, fIdx = 0, fDone = 0, fRail = [], fBank = [], fChecked = false;

function initForge() { $('forge-total').textContent=FORGE_DATA.length; $('forge-done-total').textContent=FORGE_DATA.length; fIdx = 0; fDone = 0; document.getElementById('forge-done').textContent = '0'; loadForge(); }
function loadForge() {
  fSolved=false;
  $('forge-next-btn').textContent=fIdx===FORGE_DATA.length-1?'Finish →':'Next round →';
  document.querySelectorAll('.forge-panel .btn').forEach(b=>b.disabled=false);
  const r = FORGE_DATA[fIdx]; fChecked = false; fRail = [];
  fBank = shuffle([...r.words,...r.dist]);
  document.getElementById('forge-round').textContent = fIdx + 1;
  document.getElementById('forge-cat').textContent = r.cat;
  $('forge-clue').textContent=r.clue.replace(' [2]', '\n[2]');
  document.getElementById('forge-explain').className = 'explain-box';
  document.getElementById('forge-next-btn').style.display = 'none';
  renderForge();
}
function renderForge() {
  if(!fChecked)$('forge-explain').className='explain-box';
  const round=FORGE_DATA[fIdx];
  let index=0;
  $('forge-clue').textContent=round.clue.replace(/___/g,()=>fRail[index++] || '________').replace(' [2]', '\n[2]');
  const target = round.words, rail = document.getElementById('forge-rail'), bank = document.getElementById('forge-bank');
  rail.innerHTML = fRail.length ? '' : '<span style="color:var(--muted); font-size:0.88rem;">Choose a tile for gap 1, then gap 2.</span>';
  fRail.forEach((w, i) => {
    const t = document.createElement('button');
    t.disabled=fSolved;
    t.className = 'word-tile' + (fChecked ? (w === target[i] ? ' tile-correct' : ' tile-wrong') : '');
    t.textContent = (i+1)+'. '+w;
    t.onclick = () => { fChecked = false; fBank.push(fRail.splice(i, 1)[0]); playSound('click'); renderForge(); };
    rail.appendChild(t);
  });
  bank.innerHTML = '';
  fBank.forEach((w, i) => {
    const t = document.createElement('button');
    t.disabled=fSolved || fRail.length>=target.length;
    t.className = 'word-tile'; t.textContent = w;
    t.onclick = () => { fChecked = false; fRail.push(fBank.splice(i, 1)[0]); playSound('click'); renderForge(); };
    bank.appendChild(t);
  });
}
function checkForge() {
  if(fSolved)return;
  const target = FORGE_DATA[fIdx].words; fChecked = true; renderForge();
  const exp = document.getElementById('forge-explain');
  if (fRail.length === target.length && fRail.every((w, i) => w === target[i])) {
    fSolved=true;
    document.querySelectorAll('.forge-panel button:not(#forge-next-btn)').forEach(b=>b.disabled=true);
    playSound('correct'); awardActiveTeam(100); triggerFireworks(3);
    if (document.getElementById('forge-next-btn').style.display === 'none') { fDone++; document.getElementById('forge-done').textContent = fDone; }
    exp.className = 'explain-box show';
    exp.innerHTML = `<strong>✅ Perfect! +100 pts for ${escapeText(teams[activeTeamIdx].name)}!</strong> ${escapeText(FORGE_DATA[fIdx].exp)}`;
    document.getElementById('forge-next-btn').style.display = 'inline-flex';
  } else {
    playSound('wrong'); exp.className = 'explain-box show wrong-exp';
    exp.innerHTML = '<strong>❌ Almost there!</strong> Green tiles fit their numbered gaps. Return the red tiles and try the other prepositions.';
  }
}
function hintForge(){
  if(fSolved)return;
  const target=FORGE_DATA[fIdx].words;
  let p=0;while(p<target.length && fRail[p]===target[p])p++;
  if(p>=target.length)return;
  const need=target[p];
  const fromBank=fBank.indexOf(need), fromRail=fRail.indexOf(need,p);
  if(fromBank>=0){
    fBank.splice(fromBank,1);
    if(fRail.length>=target.length)fBank.push(fRail.splice(p,1)[0]);
    fRail.splice(p,0,need);
  }else if(fromRail>=0){
    fRail.splice(fromRail,1);
    fRail.splice(p,0,need);
  }
  fChecked=false;playSound('click');renderForge();
}
function clearForge() { fBank.push(...fRail); fRail = []; fChecked = false; renderForge(); }
function shuffleForgeBank() { fBank=shuffle(fBank); playSound('click'); renderForge(); }
function nextForgeRound() {
  if (fIdx < FORGE_DATA.length - 1) { fIdx++; advanceTeamTurn(); loadForge(); }
  else { triggerFireworks(6); playSound('fanfare'); showToast('All '+FORGE_DATA.length+' challenges complete!'); initForge(); showScreen('hub'); }
}

/* ================= BOOT ================= */
window.addEventListener('resize', ()=>{
  resizeFx();
  const mascot=$('climber-mascot');
  if(billQ)positionClimber(Number(mascot.dataset.step),['celebrate','parachuting','nervous'].find(c=>mascot.classList.contains(c)));
});
initBackdrops();
resizeFx();
snowLabel();
animateFx();
renderScoreboard();
initBingo();
initMonopoly();
initMemory();
initForge();
