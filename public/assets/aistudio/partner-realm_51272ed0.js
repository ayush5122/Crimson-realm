(() => {
  const $ = (s) => document.querySelector(s);
  const PARTNER_ID = 'hisoka'; // Kiana; matches server.js CHARACTER_NAMES/PERSONALITIES.
  const PARTNER_NAME = 'Kiana';
  const MAX_AFFINITY = 99;
  const esc = (v) => String(v ?? '').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
  const toast = (message) => { const el=$('#toast'); if(!el)return; el.textContent=message; el.classList.add('show'); clearTimeout(window.__realmToastTimer); window.__realmToastTimer=setTimeout(()=>el.classList.remove('show'),2600); };
  const safeText = (value) => String(value ?? '');
  function addMessage(role, text, time='Now') {
    const row=document.createElement('div'); row.className=`message ${role==='user'?'user-msg':'partner-msg'}`;
    if(role!=='user'){const av=document.createElement('div');av.className='msg-avatar';av.textContent='✿';row.append(av);}
    const wrap=document.createElement('div');
    if(role!=='user'){const name=document.createElement('small');name.textContent=PARTNER_NAME;wrap.append(name);}
    const p=document.createElement('p');p.textContent=safeText(text);const tm=document.createElement('time');tm.textContent=time;wrap.append(p,tm);row.append(wrap);$('#messages').append(row);$('#messages').scrollTop=$('#messages').scrollHeight;
  }
  async function checkUnlock(){
    try {
      const response=await fetch('/api/profile',{headers:{'Accept':'application/json'}});
      if(!response.ok) throw new Error('Could not load your player profile.');
      const data=await response.json(); const points=Number(data.affinity?.[PARTNER_ID]||0);
      $('#affinityText').textContent=`${Math.min(points,MAX_AFFINITY)} / ${MAX_AFFINITY}`;
      $('#realmShards').textContent=data.player?.moon_shards||0;$('#realmGems').textContent=data.player?.realm_crystals||0;$('#realmCoins').textContent=data.player?.ember_coins||0;
      $('#progressFill').style.width=`${Math.min(100,points/MAX_AFFINITY*100)}%`;
      if(points<MAX_AFFINITY){
        $('#lockedPoints').textContent=`${points} / ${MAX_AFFINITY} affinity`;
        $('#lockedProgress').style.width=`${Math.min(100,points/MAX_AFFINITY*100)}%`;
        $('#lockedOverlay').classList.add('show');
        return false;
      }
      $('#lockedOverlay').classList.remove('show');
      return true;
    } catch(error) {
      $('#lockedTitle').textContent='Connect to your Realm';
      $('#lockedMessage').textContent='The Partner Realm checks your saved affinity through the Crimson server. Start the project with npm start, then open this page through the local server (not Live Server or a file:// URL).';
      $('#lockedPoints').textContent='Affinity status unavailable';
      $('#lockedProgress').style.width='0%';$('#lockedOverlay').classList.add('show');
      return false;
    }
  }
  async function loadHistory(){
    try{const r=await fetch(`/api/chat/history/${PARTNER_ID}`);if(!r.ok)return;const rows=await r.json();if(!rows.length)return;$('#messages').innerHTML='<div class="date-label">YOUR SHARED MEMORIES</div>';rows.forEach(m=>addMessage(m.role==='user'?'user':'bot',m.text,m.ts?new Date(m.ts).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):'Earlier'));}
    catch(_){/* Keep the introductory conversation visible when history is unavailable. */}
  }
  $('#openChatBtn').addEventListener('click',()=>{$('#chatPanel').scrollIntoView({behavior:'smooth',block:'nearest'});$('#chatInput').focus();});
  $('#closeChat').addEventListener('click',()=>$('#chatPanel').classList.toggle('collapsed'));
  $('#exploreBtn').addEventListener('click',()=>toast('You take a quiet walk beneath the sakura blossoms.'));
  document.querySelectorAll('.location').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('.location').forEach(x=>x.classList.remove('active'));btn.classList.add('active');
    const place=btn.dataset.location;$('.chat-context p').textContent=place;
    const captions={'Moonlit Shrine':'A thousand petals drift by, and for once, there is nowhere else you need to be.','Sakura Lakeside':'The moon paints silver paths across the water as you sit together.','Lantern Pavilion':'Warm lantern light surrounds you while the night grows quiet.'};
    $('#locationCaption').textContent=captions[place];toast(`You travelled to ${place}`);
  }));
  $('#chatForm').addEventListener('submit',async e=>{
    e.preventDefault();const input=$('#chatInput'),message=input.value.trim();if(!message)return;
    input.value='';addMessage('user',message);
    const send=$('#chatForm button');send.disabled=true;
    try{
      const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({character:PARTNER_ID,message})});
      const data=await r.json();if(!r.ok)throw new Error(data.error||`Server error (${r.status})`);
      addMessage('bot',data.reply);if(data.reward)toast(`+${data.reward.shards||0} Moon Shard · +${data.reward.crystals||0} Gem · +${data.reward.xp||0} XP`);
      await checkUnlock();await loadMissions();await loadChatLevels();
    }catch(error){addMessage('bot',`I couldn't reach the server just now: ${error.message}`);}
    finally{send.disabled=false;input.focus();}
  });
  async function loadMissions(){
    const host=$('#realmMissions');if(!host)return;
    try{const r=await fetch('/api/quests');if(!r.ok)throw new Error();const missions=await r.json();host.innerHTML='';
      missions.forEach(m=>{const item=document.createElement('div');item.className='realm-mission';const pct=Math.min(100,Math.round(m.progress/m.goal*100));item.innerHTML=`<div class="mission-top"><b>${esc(m.icon)} ${esc(m.title)}</b><span>${m.progress}/${m.goal}</span></div><p>${esc(m.description)}</p><div class="mission-track"><i style="width:${pct}%"></i></div><small>Reward: ${m.xp||50} XP · ${m.coins} Ember · ${m.crystals} Gems · ${m.shards||0} Shards</small>${m.claimed?'<em class="mission-done">CLAIMED ✓</em>':m.complete?`<button class="claim-mission" data-code="${esc(m.code)}">Claim reward</button>`:''}`;host.append(item);});
      host.querySelectorAll('.claim-mission').forEach(btn=>btn.addEventListener('click',async()=>{btn.disabled=true;try{const r=await fetch(`/api/quests/${encodeURIComponent(btn.dataset.code)}/claim`,{method:'POST'});const d=await r.json();if(!r.ok)throw new Error(d.error);toast('Mission reward claimed!');await loadMissions();await checkUnlock();}catch(e){toast(e.message);}finally{btn.disabled=false;}}));
    }catch(_){host.innerHTML='<p class="mission-loading">Missions are available when the game server is connected.</p>';}
  }
  async function loadChatLevels(){
    const button=$('#unlockChatLevel');if(!button)return;
    try{const r=await fetch(`/api/chat/levels/${PARTNER_ID}`);const d=await r.json();if(!r.ok)throw new Error(d.error);const current=d.levels.find(x=>x.level===d.current);const next=d.levels.find(x=>x.level===d.current+1);$('#chatLevelText').textContent=`LEVEL ${d.current} · ${current?.title||'Companion'}`;
      if(!next){button.textContent='Max level ✦';button.disabled=true;button.onclick=null;return;}
      button.textContent=`Unlock L${next.level}`;button.disabled=!next.canUnlock;button.title=`Requires ${next.affinity} affinity, ${next.shards} shards and ${next.gems} gems`;
      button.onclick=async()=>{try{const u=await fetch(`/api/chat/levels/${PARTNER_ID}/unlock`,{method:'POST'});const out=await u.json();if(!u.ok)throw new Error(out.error);toast(`Chat level ${out.level} unlocked!`);await loadChatLevels();await checkUnlock();}catch(e){toast(e.message);}};
    }catch(e){$('#chatLevelText').textContent='LEVEL STATUS UNAVAILABLE';button.disabled=true;}
  }
  $('#soundBtn').addEventListener('click',()=>toast('Background music can be connected when you add your licensed soundtrack.'));
  checkUnlock().then(unlocked=>{if(unlocked)loadHistory();});loadMissions();loadChatLevels();
})();
