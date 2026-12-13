(()=>{
  const room=document.getElementById('draft-room');
  const network=document.getElementById('draft-network');
  let pending=false;
  document.addEventListener('submit',e=>{
    if(e.defaultPrevented||!room.contains(e.target))return;
    if(pending)e.preventDefault();
    pending=true;
  });
  window.addEventListener('pageshow',()=>pending=false);
  async function sync(){
    if(pending||document.hidden||room.firstElementChild.dataset.active!=='yes')return;
    try{
      const response=await fetch(room.dataset.state,{cache:'no-store',headers:{'X-Draft-Version':room.firstElementChild.dataset.revision}});
      if(response.redirected||response.status===403){location.reload();return;}
      if(!response.ok)throw Error();
      network.textContent='';
      if(response.status!==204){
        const html=await response.text();
        if(!pending)room.innerHTML=html;
      }
    }catch{network.textContent='Reconnecting to the draft…';}
  }
  async function poll(){await sync();setTimeout(poll,2500);}
  poll();
})();
