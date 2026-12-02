(() => {
  const $ = (s) => document.querySelector(s);
  const toast = (message) => { const el=$('#dashToast'); if(!el)return; el.textContent=message; el.classList.add('show'); clearTimeout(window.__dashToastTimer); window.__dashToastTimer=setTimeout(()=>el.classList.remove('show'),2300); };
  const fmt = (v) => Number(v || 0).toLocaleString();
  async function loadProfile(){
    try {
      const response=await fetch('/api/profile',{headers:{'Accept':'application/json'}});
      if(!response.ok) return;
      const data=await response.json(); const p=data.player||data.profile?.player; if(!p)return;
      $('#dashPlayerName').textContent=p.display_name||'Traveler';
      $('#dashCoins').textContent=fmt(p.ember_coins); $('#dashCrystals').textContent=fmt(p.realm_crystals); $('#dashShards').textContent=fmt(p.moon_shards);
      $('#dashLevel').textContent=p.level||1; $('#profileLevel').textContent='LV. '+(p.level||1);
      $('#dashXp').textContent=fmt(p.xp)+' XP'; $('#profileXpText').textContent=fmt(p.xp)+' / '+fmt(Math.max(250,(p.level||1)*250))+' XP';
      const pct=Math.max(2,Math.min(100,(Number(p.xp||0)/Math.max(250,(p.level||1)*250))*100));
      $('#profileXpBar').style.width=pct+'%';
      $('#statStreak').textContent=p.streak||0;
      const partnerPoints=Number(data.affinity?.hisoka||0);
      const unlocked=partnerPoints>=99;
      const realmNav=$('#partnerRealmNav'),realmQuick=$('#partnerRealmQuick');
      if(realmNav){realmNav.classList.toggle('realm-unlocked',unlocked);realmNav.classList.toggle('realm-locked',!unlocked);realmNav.querySelector('.realm-lock-label').textContent=unlocked?'UNLOCKED':`${partnerPoints}/99`;}
      if(realmQuick){realmQuick.classList.toggle('realm-locked',!unlocked);realmQuick.querySelector('small').textContent=unlocked?'Your shared sanctuary':'Unlock at 99 affinity';}
    } catch (_) { /* dashboard remains usable in preview mode */ }
  }
  async function loadMissions(){try{const r=await fetch('/api/quests');if(!r.ok)throw new Error();const qs=await r.json();const host=$('#dashboardMissionList');host.innerHTML=qs.map(q=>{const pct=Math.min(100,Math.round(q.progress/q.goal*100));return `<div class="dashboard-mission"><div><b>${q.icon} ${q.title}</b><small>${q.progress}/${q.goal} · +${q.xp||50} XP · +${q.shards||0} Shards</small></div><span class="mission-mini-track"><i style="width:${pct}%"></i></span>${q.claimed?'<em>CLAIMED</em>':q.complete?`<button data-dashboard-claim="${q.code}">CLAIM</button>`:'<small>IN PROGRESS</small>'}</div>`;}).join('');$('#missionCount').textContent=qs.filter(q=>q.claimed).length+' / '+qs.length;host.querySelectorAll('[data-dashboard-claim]').forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;try{const c=await fetch(`/api/quests/${encodeURIComponent(b.dataset.dashboardClaim)}/claim`,{method:'POST'});const d=await c.json();if(!c.ok)throw new Error(d.error);toast('Mission rewards added to your inventory!');await loadMissions();await loadProfile();}catch(e){toast(e.message);b.disabled=false;}}));}catch(_){$('#dashboardMissionList').innerHTML='<small>Connect the game server to load missions.</small>';}}

  $('#partnerRealmNav')?.addEventListener('click',e=>{if(!e.currentTarget.classList.contains('realm-unlocked')){e.preventDefault();toast('Reach 99 affinity with Kiana to unlock your Partner Realm.');}});
  $('#partnerRealmQuick')?.addEventListener('click',e=>{if(!e.currentTarget.classList.contains('realm-unlocked')){e.preventDefault();toast('Reach 99 affinity with Kiana to unlock your Partner Realm.');}});
  $('#notificationButton')?.addEventListener('click',()=>toast('You are all caught up, Traveler.'));
  $('#statMessages').textContent='—';
  loadProfile(); loadMissions();
})();