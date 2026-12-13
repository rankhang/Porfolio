(()=>{
  const vi=document.documentElement.lang==='vi';
  const label=(en,vn)=>vi?vn:en;
  async function weather(){
    const el=document.querySelector('[data-forecast]');
    if(!el)return;
    try{
      const result=await fetch('/Match/Weather/'+el.dataset.forecast);
      const {forecast,later}=await result.json();
      if(later)el.textContent=label('Forecast available during game week.','Dự báo sẽ có trong tuần diễn ra trận đấu.');
      else if(forecast){
        el.textContent=label('At kickoff','Lúc bắt đầu')+' · '+forecast.temperature+'°F'+
          (forecast.rain==null?'':' · '+forecast.rain+label('% chance of rain','% khả năng có mưa'));
      }else throw Error();
    }catch{el.textContent=label('Forecast unavailable. Check the weather service below.','Chưa có dự báo. Xem thời tiết ở liên kết bên dưới.');}
  }
  weather();
  document.addEventListener('game-updated',weather);
  const panel=document.getElementById(location.hash.slice(1));
  if(panel?.matches('details')){panel.open=true;panel.scrollIntoView();}
  document.addEventListener('click',async event=>{
    const copy=event.target.closest('.copy-msg');
    if(copy){
      const message=copy.dataset.message+label(' players. Join us!',' người. Tham gia nhé!')+'\n'+new URL(copy.dataset.link,location.origin);
      try{await navigator.clipboard.writeText(message);toast(label('Copied. Paste into Messenger.','Đã sao chép. Dán vào Messenger nhé.'));}
      catch{prompt(label('Copy this message','Sao chép tin nhắn này'),message);}
    }
    const button=event.target.closest('.export');
    if(button)download(button.parentElement.querySelector('.pitch'));
  });
  function download(pitch){
    const canvas=document.createElement('canvas');
    canvas.width=1000;canvas.height=1400;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#073b30';ctx.fillRect(0,0,1000,1400);
    ctx.textAlign='center';ctx.fillStyle='white';ctx.font='bold 36px sans-serif';
    ctx.fillText(pitch.dataset.title,500,68,940);
    ctx.translate(30,110);
    for(let i=0;i<10;i++){
      ctx.fillStyle=i%2?'#18765a':'#146d54';ctx.fillRect(0,i*126,940,126);
    }
    ctx.lineWidth=4;ctx.strokeStyle='#ffffff99';
    ctx.strokeRect(0,0,940,1260);ctx.strokeRect(0,0,940,630);
    ctx.strokeRect(230,0,480,185);ctx.strokeRect(230,1075,480,185);
    ctx.beginPath();ctx.arc(470,630,122,0,2*Math.PI);ctx.stroke();
    for(const marker of pitch.querySelectorAll('.marker')){
      const x=parseFloat(marker.style.left)*9.4,y=parseFloat(marker.style.top)*12.6;
      ctx.beginPath();ctx.arc(x,y,38,0,2*Math.PI);
      ctx.fillStyle=pitch.dataset.color;ctx.fill();ctx.stroke();
      ctx.font='bold 27px sans-serif';ctx.lineWidth=4;
      const name=marker.querySelector('span').textContent;
      const nx=Math.max(90,Math.min(850,x));
      ctx.strokeStyle='#102c21';ctx.fillStyle='white';
      for(const [text,cx,cy,width] of [[name,nx,y+66,210],[marker.querySelector('b').textContent,x,y+10,62]]){
        ctx.strokeText(text,cx,cy,width);ctx.fillText(text,cx,cy,width);
      }
      ctx.strokeStyle='#ffffff99';
    }
    const link=document.createElement('a');
    link.download='Orlando-Viet-Soccer.png';link.href=canvas.toDataURL();link.click();
  }
  const coords=m=>[parseFloat(m.style.left),parseFloat(m.style.top)];
  function alignLabel(m){
    const [x,y]=coords(m);
    m.classList.toggle('low',y>=85);
    m.classList.toggle('near-left',x<12);
    m.classList.toggle('near-right',x>88);
  }
  document.querySelectorAll('.marker').forEach(alignLabel);
  document.addEventListener('game-updated',()=>document.querySelectorAll('.marker').forEach(alignLabel));
  function move(m,x,y){
    const clamp=n=>Math.min(94,Math.max(6,Math.round(n)))+'%';
    m.style.left=clamp(x);m.style.top=clamp(y);alignLabel(m);
  }
  let selected=null,drag=null;
  function select(marker){
    selected?.classList.remove('selected');
    selected=marker;
    selected?.classList.add('selected');
  }
  async function save(m,before,target=null,split=false){
    const [x,y]=coords(m);
    const command=split?'Split':target?'Pair':'Move';
    if(command==='Move'&&x===before[0]&&y===before[1])return;
    const side=m.closest('.lineup');
    const form=side.querySelector('.move-form');
    const body=new FormData(form);
    const player=split?m.dataset.partner:m.dataset.player;
    for(const [key,value] of Object.entries({command,player,x,y}))body.set(key,value);
    if(target||split)body.set('partner',split?m.dataset.player:target.dataset.player);
    side.dataset.busy='1';
    let saved=false;
    try{
      const r=await fetch(form.action,{method:'POST',body});
      if(!r.ok||r.redirected)throw Error();
      saved=true;
      const state=document.querySelector('#team-state small');
      if(state)state.textContent=label('Unpublished','Chưa công bố');
      const status=side.closest('.teamgrid')?.previousElementSibling?.querySelector('.publish-status');
      if(status)status.textContent=label('Unpublished','Chưa công bố');
      if(command!=='Move'){
        const response=await fetch(location.href,{cache:'no-store'});
        const page=new DOMParser().parseFromString(await response.text(),'text/html');
        const fresh=page.getElementById(side.id);
        if(!fresh)throw Error();
        fresh.querySelectorAll(".marker").forEach(alignLabel);
        side.replaceWith(fresh);
        fresh.querySelector('.marker[data-player="'+(target||m).dataset.player+'"]')?.focus({preventScroll:true});
      }
      toast(label('Formation saved to draft.','Đã lưu sơ đồ vào bản nháp.'));
    }catch{
      if(saved){location.reload();return;}
      move(m,...before);
      toast(label('Could not save. Refresh and try again.','Không lưu được. Tải lại và thử lại.'));
    }finally{delete side.dataset.busy;}
  }
  function tap(m){
    if(m.closest('[data-busy]'))return;
    const first=selected;
    select(null);
    if(m.dataset.partner)return save(m,coords(m),null,true);
    if(m===first)return;
    if(first?.parentElement===m.parentElement)return save(first,coords(first),m);
    select(m);
    toast(label('Select a teammate to share this spot.','Chọn đồng đội để thay phiên nhau.'));
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('.separate');
    if(button)return tap(button.closest('.lineup').querySelector('.marker[data-player="'+button.dataset.player+'"]'));
    const m=e.target.closest('.marker:enabled');
    if(!m)select(null);
    else if(e.detail===0)tap(m);
  });
  document.addEventListener('pointerdown',e=>{
    const m=e.target.closest('.marker:enabled');
    if(!m||drag||m.closest('[data-busy]')||e.button!==0)return;
    m.setPointerCapture(e.pointerId);
    drag={m,before:coords(m),id:e.pointerId,x:e.clientX,y:e.clientY,box:m.parentElement.getBoundingClientRect()};
  });
  function update(e){
    const {m,box,x,y}=drag;
    if(!drag.moving&&Math.hypot(e.clientX-x,e.clientY-y)<5)return;
    drag.moving=true;
    select(null);
    m.classList.add('moving');
    move(m,100*(e.clientX-box.left)/box.width,100*(e.clientY-box.top)/box.height);
    drag.target?.classList.remove('drop-target');
    drag.target=[...m.parentElement.querySelectorAll('.marker')].find(other=>{
      if(other===m)return false;
      const rect=other.getBoundingClientRect();
      return Math.hypot(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2)<25;
    });
    drag.target?.classList.add('drop-target');
  }
  function finish(){
    drag.m.classList.remove('moving');
    drag.target?.classList.remove('drop-target');
    const result=drag;drag=null;return result;
  }
  document.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)update(e);});
  document.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    update(e);
    const {m,before,moving,target}=finish();
    if(!moving)return tap(m);
    if(target){
      move(m,...before);
      if(target.dataset.partner||m.dataset.partner)
        return toast(label('Only two players can share a spot.','Mỗi chỗ chỉ dành cho hai người.'));
    }
    save(m,before,target);
  });
  document.addEventListener('lostpointercapture',e=>{
    if(drag?.id===e.pointerId){const {m,before}=finish();move(m,...before);}
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')select(null);
    const m=e.target;
    if(!m.matches('.marker:enabled')||!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    if(drag||m.closest('[data-busy]'))return;
    select(null);
    const [x,y]=coords(m);
    move(m,x+3*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y+3*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
    save(m,[x,y]);
  });
  // Leave an active edit alone and never switch to another game's lineup.
  if(document.getElementById('lineups')){
    const url=new URL(location.href);
    url.searchParams.set('game',document.getElementById('team-game').value);
    let loading=false;
    const idle=el=>!document.hidden && !drag && !selected &&
      !el.querySelector('[data-busy], .kit[open], .marker:focus, form:focus-within');
    async function refresh(){
      const el=document.getElementById('lineups');
      if(loading || !el || !idle(el))return;
      loading=true;
      try{
        const response=await fetch(url,{cache:'no-store'});
        if(response.redirected||[401,403,404].includes(response.status)){location.reload();return;}
        if(!response.ok)throw Error();
        const fresh=new DOMParser().parseFromString(await response.text(),'text/html').getElementById('lineups');
        if(!fresh || !idle(el) || !el.isConnected)return;
        if(el.dataset.revision===fresh.dataset.revision && !el.dataset.stale)return;
        for(const pitch of el.querySelectorAll('.pitch-panel:not([open])')){
          fresh.querySelector('#'+pitch.closest('.lineup').id+' .pitch-panel')?.removeAttribute('open');
        }
        el.replaceWith(fresh);
        fresh.querySelectorAll('.marker').forEach(alignLabel);
      }catch{
        el.dataset.stale='1';
        el.querySelector('.sync').textContent=label('Reconnecting…','Đang kết nối lại…');
      }finally{loading=false;}
    }
    setInterval(refresh,6000);
    document.addEventListener('visibilitychange',refresh);
  }
})();
