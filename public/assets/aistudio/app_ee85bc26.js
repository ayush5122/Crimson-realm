/* Crimson Realm front end. Yuzuriha is the player's avatar; companion chats use the other characters. */
const CHARACTERS = {
  yuzuriha: { name: 'Yuzuriha', mood: 'Calm', moodIcon: '🌸', color: '#e98eae', file: 'yuzuriha.html',
    art: 'images/yuzuriha-companion.webp', zoom: '100%', artH: '100vh', artTop: '0vh', avZoom: '100%',
    traits: ['Calm', 'Caring', 'Mysterious'],
    about: 'A gentle moonlit guardian who listens closely, remembers your stories, and finds warmth in quiet moments.',
    intro: "You're back… I was waiting for you. How has your day been?" },
  hisoka: { name: 'Kiana', mood: 'Energetic', moodIcon: '✦', color: '#f3b24e', file: 'hisoka.html',
    art: 'images/cut/kiana.webp', zoom: '295%', artH: '88vh', artTop: '10vh', avZoom: '150%',
    traits: ['Bold', 'Bright', 'Fearless'],
    about: 'Bright, energetic, and always ready to turn an ordinary moment into an adventure.',
    intro: "Hey, you made it! Come on, let's make this journey unforgettable." },
  merry: { name: 'Himeko', mood: 'Passionate', moodIcon: '🔥', color: '#e8435e', file: 'Merry.html',
    art: 'images/cut/himeko.webp', zoom: '330%', artH: '150vh', artTop: '2vh', avZoom: '250%',
    traits: ['Warm', 'Witty', 'Adventurous'],
    about: 'A warm-hearted adventurer whose confidence makes every moment brighter.',
    intro: "You're here... I was waiting." },
  hinata: { name: 'Ban Yue', mood: 'Thoughtful', moodIcon: '☾', color: '#93a2ff', file: 'hinata.html',
    art: 'images/cut/banyue.webp', zoom: '320%', artH: '150vh', artTop: '4vh', avZoom: '240%',
    traits: ['Calm', 'Curious', 'Intelligent'],
    about: 'A seeker of truth, Ban Yue treads the boundary between knowledge and emotion. Her presence is quiet, yet profoundly comforting.',
    intro: "You're here... I was wondering if you would come." },
  yuri: { name: 'Yuri', mood: 'Mysterious', moodIcon: '❄', color: '#b57bff', file: 'yuri.html',
    art: 'images/cut/yuri.webp', zoom: '330%', artH: '150vh', artTop: '3vh', avZoom: '260%',
    traits: ['Elegant', 'Poised', 'Reserved'],
    about: 'An elegant and thoughtful soul with a gentle strength and a story of her own.',
    intro: "Hello. I'm glad our paths crossed. Shall we discover something wonderful?" }
};
const ORDER = ['hisoka', 'merry', 'hinata', 'yuri'];
const $ = (s, r = document) => r.querySelector(s);

const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 14h2"/></svg>',
  people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5a3.2 3.2 0 0 1 0 6M18 14c2 .7 3 2.6 3 6"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
  smile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.6 2.4 2.3 4 2.3s3-.7 4-2.3M9 9.5h.01M15 9.5h.01"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6l.1 6.5L15 12 3.5 13.9z"/></svg>',
  flower: '<svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><g opacity=".9"><ellipse cx="12" cy="6" rx="2.6" ry="4.2"/><ellipse cx="12" cy="6" rx="2.6" ry="4.2" transform="rotate(72 12 12)"/><ellipse cx="12" cy="6" rx="2.6" ry="4.2" transform="rotate(144 12 12)"/><ellipse cx="12" cy="6" rx="2.6" ry="4.2" transform="rotate(216 12 12)"/><ellipse cx="12" cy="6" rx="2.6" ry="4.2" transform="rotate(288 12 12)"/></g><circle cx="12" cy="12" r="2" fill="#fff3d6"/></svg>'
};

/* falling sakura petals (skipped for reduced motion) */
function petals(count = 14) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'petals'; layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    p.style.cssText = `left:${Math.random() * 100}%;--s:${8 + Math.random() * 9}px;--d:${11 + Math.random() * 10}s;--delay:${-Math.random() * 20}s;--sway:${(Math.random() - .5) * 18}vw`;
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
}

/* ---------- home ---------- */
function initGameHud() {
  if (document.body.classList.contains('page-home') || document.body.classList.contains('page-dashboard') || document.querySelector('.game-hud')) return;
  const hud=document.createElement('a'); hud.className='game-hud'; hud.href='realm.html'; hud.innerHTML='<span class="hud-level">LV 1</span><span>◈ <b data-hud-coins>—</b></span><span>✧ <b data-hud-crystals>—</b></span><small>TRAVELER HALL ↗</small>'; document.body.appendChild(hud);
  fetch('/api/profile').then(r=>r.ok?r.json():null).then(d=>{if(!d?.player)return;document.body.dataset.roomTheme=d.equipped?.Room||'';document.body.dataset.profileFrame=d.equipped?.Profile||'';document.body.dataset.badge=d.equipped?.Badge||'';hud.querySelector('.hud-level').textContent='LV '+d.player.level;hud.querySelector('[data-hud-coins]').textContent=Number(d.player.ember_coins).toLocaleString();hud.querySelector('[data-hud-crystals]').textContent=Number(d.player.realm_crystals).toLocaleString();}).catch(()=>{});
}

function initHome() {
  const btn = $('#enterRealm'); if (!btn) return;
  btn.addEventListener('click', () => {
    if (document.body.classList.contains('entering')) return;
    document.body.classList.add('entering'); btn.disabled = true;
    setTimeout(() => { location.href = 'web.html'; }, 2250);
  });
}

/* ---------- companion select ---------- */
let sel = 0;
function initSelect() {
  const track = $('#track'); if (!track) return;
  const detail = $('#detail'), dots = $('#dots');
  const go = i => { sel = (i + ORDER.length) % ORDER.length; paint(); };
  function paint() {
    const id = ORDER[sel], c = CHARACTERS[id];
    track.innerHTML = ORDER.map((k, i) => {
      const x = CHARACTERS[k];
      return `<button type="button" class="pick ${i === sel ? 'on' : ''}" data-i="${i}" style="--accent:${x.color};--zoom:${x.zoom}" aria-pressed="${i === sel}" aria-label="${x.name}"><span class="pick-shape"></span><span class="pick-art"><img src="${x.art}" alt=""></span><span class="pick-name">${x.name}</span></button>`;
    }).join('');
    detail.style.setProperty('--accent', c.color);
    detail.innerHTML = `<div class="flower">${ICONS.flower}</div><h2>${c.name}</h2><div class="chips">${c.traits.map(t => `<span>${t}</span>`).join('')}</div><p>${c.about}</p><a class="btn-frame btn-violet" id="choose" style="--edge:${c.color};--fill:linear-gradient(color-mix(in srgb,${c.color} 45%,#1a1440),color-mix(in srgb,${c.color} 22%,#0e0f2c))" href="${c.file}">SELECT</a>`;
    dots.innerHTML = ORDER.map((_, i) => `<button type="button" class="${i === sel ? 'on' : ''}" data-i="${i}" aria-label="Show ${CHARACTERS[ORDER[i]].name}"></button>`).join('');
    track.querySelectorAll('.pick').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i;
      if (i === sel) location.href = c.file; else go(i);
    }));
    dots.querySelectorAll('button').forEach(b => b.addEventListener('click', () => go(+b.dataset.i)));
  }
  $('#prev').addEventListener('click', () => go(sel - 1));
  $('#next').addEventListener('click', () => go(sel + 1));
  let x0 = 0;
  track.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) go(sel + (d < 0 ? 1 : -1)); }, { passive: true });
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') go(sel + 1);
    if (e.key === 'ArrowLeft') go(sel - 1);
    if (e.key === 'Enter' && document.activeElement === document.body) location.href = CHARACTERS[ORDER[sel]].file;
  });
  paint();
}

/* ---------- chat ---------- */
function initChat() {
  const messages = $('#msgs'); if (!messages) return;
  const page = (location.pathname.split('/').pop() || '').toLowerCase();
  if (page.startsWith('yuzuriha')) { location.replace('index.html'); return; }
  const id = page.startsWith('hinata') ? 'hinata' : page.startsWith('merry') ? 'merry' : page.startsWith('yuri') ? 'yuri' : 'hisoka';
  const c = CHARACTERS[id], storeKey = 'crimson-chat-' + id;
  const root = document.documentElement.style;
  root.setProperty('--accent', c.color); root.setProperty('--art-h', c.artH); root.setProperty('--art-top', c.artTop);
  document.title = `Crimson Realm — ${c.name}`;
  $('#sceneImg').src = c.art; $('#sceneImg').alt = c.name;
  const avatar = `<span class="avatar" style="--avzoom:${c.avZoom}"><img src="${c.art}" alt=""></span>`;
  $('#headAvatar').outerHTML = avatar.replace('class="avatar"', 'class="avatar" id="headAvatar"');
  $('#chatName').textContent = c.name;

  $('#roster').innerHTML = ORDER.map(k => {
    const x = CHARACTERS[k];
    return `<li><a class="who" style="--accent:${x.color}" href="${x.file}" ${k === id ? 'aria-current="page"' : ''}><span class="avatar" style="--avzoom:${x.avZoom}"><img src="${x.art}" alt=""></span><span><b>${x.name}</b><small>${x.mood} ${x.moodIcon}</small></span></a></li>`;
  }).join('');
  $('#railIcons').innerHTML = `<a href="index.html" aria-label="Home">${ICONS.home}</a><a href="${c.file}" aria-label="Chat" aria-current="page">${ICONS.chat}</a><a href="web.html" aria-label="Choose a companion">${ICONS.people}</a><a href="realm.html" aria-label="Traveler Hall">${ICONS.wallet}</a>`;
  $('#menuBtn').innerHTML = ICONS.more; $('#emojiBtn').innerHTML = ICONS.smile; $('#sendButton').innerHTML = ICONS.send;
  const levelBar=document.createElement('div');levelBar.className='chat-level-bar';levelBar.innerHTML='<span><small>CHAT BOND</small><b id="chatBondLevel">LEVEL 1 · FIRST ENCOUNTER</b></span><button type="button" id="chatLevelUnlock">Next level</button>';$('#msgs').before(levelBar);

  const input = $('#messageInput'), send = $('#sendButton'), typing = $('#typing');
  let history = [];
  try { history = JSON.parse(localStorage.getItem(storeKey) || '[]'); } catch { history = []; }
  const save = () => { try { localStorage.setItem(storeKey, JSON.stringify(history.slice(-100))); } catch { /* storage full or blocked */ } };
  const clock = ts => ts ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  function add(text, who, ts, extra = '') {
    const row = document.createElement('div');
    row.className = `row ${who === 'user' ? 'user' : 'bot'} ${extra}`;
    const bubble = document.createElement('div'); bubble.className = 'bubble'; bubble.textContent = text;
    const t = document.createElement('span'); t.className = 'time'; t.textContent = clock(ts);
    if (who !== 'user') row.insertAdjacentHTML('beforeend', avatar);
    row.append(bubble, t);
    messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;
  }
  function paint() {
    messages.innerHTML = '';
    if (!history.length) add(c.intro, 'bot', Date.now());
    history.forEach(m => add(m.text, m.role === 'user' ? 'user' : 'bot', m.ts));
  }
  const setBusy = v => { send.disabled = v; typing.classList.toggle('show', v); if (v) messages.scrollTop = messages.scrollHeight; };
  function chatToast(t){const n=document.createElement('div');n.className='reward-toast';n.textContent=t;document.body.appendChild(n);setTimeout(()=>n.remove(),2800);}
  async function refreshChatLevel(){try{const r=await fetch(`/api/chat/levels/${id}`),d=await r.json();if(!r.ok)throw new Error(d.error);const cur=d.levels.find(x=>x.level===d.current),next=d.levels.find(x=>x.level===d.current+1);$('#chatBondLevel').textContent=`LEVEL ${d.current} · ${cur?.title||'Companion'}`;const b=$('#chatLevelUnlock');if(!next){b.textContent='MAX LEVEL ✦';b.disabled=true;return;}b.textContent=`Unlock L${next.level}`;b.disabled=!next.canUnlock;b.title=`${next.affinity} affinity · ${next.shards} shards · ${next.gems} gems`;b.onclick=async()=>{try{const u=await fetch(`/api/chat/levels/${id}/unlock`,{method:'POST'}),x=await u.json();if(!u.ok)throw new Error(x.error);chatToast(`Chat level ${x.level} unlocked — ${x.title}`);refreshChatLevel();}catch(e){chatToast(e.message);}};}catch(_){$('#chatBondLevel').textContent='CHAT LEVEL OFFLINE';$('#chatLevelUnlock').disabled=true;}}

  async function sendMessage() {
    const message = input.value.trim();
    if (!message || send.disabled) return;
    const now = Date.now();
    if (!history.length) messages.innerHTML = '';
    history.push({ role: 'user', text: message, ts: now }); save();
    add(message, 'user', now);
    input.value = ''; input.style.height = 'auto'; setBusy(true);
    try {
      const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ character: id, message }) });
      let data = {}; try { data = await response.json(); } catch { /* non-JSON error body */ }
      if (!response.ok) throw new Error(data.details || data.error || `Server error (${response.status})`);
      if (!data.reply) throw new Error('The reply came back empty.');
      if (data.reward) { const reward=document.createElement('div'); reward.className='reward-toast'; reward.textContent=`+${data.reward.coins} Ember · +${data.reward.shards||0} Moon Shard · +${data.reward.crystals||0} Gem · +${data.reward.xp} XP · +1 Bond`; document.body.appendChild(reward); setTimeout(()=>reward.remove(),2600); const hud=document.querySelector('.game-hud'); if(hud&&data.profile?.player){hud.querySelector('[data-hud-coins]').textContent=Number(data.profile.player.ember_coins).toLocaleString();hud.querySelector('.hud-level').textContent='LV '+data.profile.player.level;} }
      refreshChatLevel();
      const ts = Date.now();
      history.push({ role: 'bot', text: data.reply, ts }); save(); add(data.reply, 'bot', ts);
    } catch (err) {
      add(`Couldn't reach ${c.name}: ${err.message}`, 'bot', Date.now(), 'error');
    } finally { setBusy(false); input.focus(); }
  }
  send.addEventListener('click', sendMessage);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } });
  input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; });

  const menu = $('#menu'), emoji = $('#emoji');
  $('#menuBtn').addEventListener('click', e => { e.stopPropagation(); emoji.classList.remove('open'); menu.classList.toggle('open'); });
  $('#emojiBtn').addEventListener('click', e => { e.stopPropagation(); menu.classList.remove('open'); emoji.classList.toggle('open'); });
  document.addEventListener('click', e => { if (!menu.contains(e.target)) menu.classList.remove('open'); if (!emoji.contains(e.target)) emoji.classList.remove('open'); });
  emoji.innerHTML = ['😊', '😄', '🥰', '😉', '😮', '🤔', '😢', '🌸', '🏮', '🌙', '🍵', '❤️'].map(e => `<button type="button">${e}</button>`).join('');
  emoji.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { input.value += b.textContent; input.focus(); }));

  $('#clearChat').addEventListener('click', () => {
    menu.classList.remove('open');
    if (confirm(`Clear your conversation with ${c.name}?`)) { fetch(`/api/chat/history/${id}`,{method:'DELETE'}).catch(()=>{}); history = []; save(); paint(); }
  });
  $('#exportChat').addEventListener('click', () => {
    menu.classList.remove('open');
    const text = history.map(m => `${m.role === 'user' ? 'You' : c.name}: ${m.text}`).join('\n\n') || 'No messages yet.';
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const a = document.createElement('a'); a.href = url; a.download = `crimson-${id}-chat.txt`; a.click(); URL.revokeObjectURL(url);
  });
  paint();refreshChatLevel();
  fetch(`/api/chat/history/${id}`).then(r=>r.ok?r.json():null).then(saved=>{if(Array.isArray(saved)&&saved.length){history=saved;save();paint();}}).catch(()=>{});
}

document.addEventListener('DOMContentLoaded', () => {
  petals(document.querySelector('#msgs') ? 8 : 14);
  initHome(); initSelect(); initChat(); initGameHud();
});
