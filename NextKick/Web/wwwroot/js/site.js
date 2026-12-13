const $=s=>document.querySelector(s), feedback=$('#feedback');
let timer;
function toast(text){
  feedback.textContent=text;
  clearTimeout(timer);
  timer=setTimeout(()=>feedback.textContent="",4200);
}
if(feedback.textContent)toast(feedback.textContent);
$('#mode').onclick=()=>{
  const root=document.documentElement;
  root.dataset.bsTheme=root.dataset.bsTheme==='dark'?'light':'dark';
  localStorage.setItem('nextkick-theme',root.dataset.bsTheme);
};
function countdown(){
  document.querySelectorAll('[data-count]').forEach(el=>{
    const seconds=Math.ceil(Number(el.dataset.count)-Date.now()/1000);
    if(seconds<=0){
      if(navigator.onLine&&el.dataset.started) location.reload();
      else el.textContent='Refresh to check registration';
      return;
    }
    el.dataset.started='yes';
    el.textContent='Opens in '+Math.floor(seconds/3600)+'h '+Math.floor(seconds%3600/60)+'m '+seconds%60+'s';
  });
}
countdown();setInterval(countdown,1000);
document.addEventListener('submit',async e=>{
  const f=e.target;
  if(!f.matches('[data-live]'))return;
  e.preventDefault();
  if(!navigator.onLine)return toast('Connect to the internet to update your spot.');
  if(f.dataset.confirm==='yes'){
    const dialog=$('#confirm');
    dialog.returnValue='no';dialog.showModal();
    if(await new Promise(done=>dialog.onclose=()=>done(dialog.returnValue))!=='yes')return;
  }
  const button=f.querySelector('button');
  if(button.disabled||f.closest('.poll')?.querySelector('[aria-busy=true]'))return;
  button.disabled=true;button.setAttribute('aria-busy','true');
  try{
    const response=await fetch(f.action,{method:'POST',body:new FormData(f),headers:{'X-NextKick':'1'}});
    if(response.redirected){location.assign(response.url);return;}
    const text=await response.text();
    if(!response.ok||!response.headers.has('X-Result')){
      toast(text.length<160&&text?text:'Refresh to check your registration.');return;
    }
    $('#live').innerHTML=text;
    document.dispatchEvent(new Event("game-updated"));
    const bell=$('a.icon');
    if(bell&&response.headers.get('X-Unread')==='1'&&!bell.querySelector('em'))bell.append(document.createElement('em'));
    $('#live form[data-live] button')?.focus({preventScroll:true});
    countdown();toast(response.headers.get('X-Result'));
  }catch{toast('Could not verify your spot. Reconnect and refresh.');}
  finally{button.disabled=false;button.removeAttribute('aria-busy');}
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-share]');
  if(!b)return;
  const url=new URL(b.dataset.share,location.origin).href;
  try{
    if(navigator.share)await navigator.share({url});
    else{await navigator.clipboard.writeText(url);toast('Link copied.');}
  }catch(error){if(error.name!=='AbortError')prompt('Copy this link',url);}
});
document.addEventListener('submit', event => {
  const question=event.submitter?.dataset.ask;
  if(question&&!confirm(question))event.preventDefault();
});
const memberSearch=$('#member-search');
if(memberSearch){
  const members=[...document.querySelectorAll('[data-member]')];
  function filterMembers(){
    const query=memberSearch.value.trim().toLocaleLowerCase();
    members.forEach(row=>row.hidden=!row.dataset.member.toLocaleLowerCase().includes(query));
    $('#no-members').hidden=members.some(row=>!row.hidden);
  }
  memberSearch.addEventListener('input',filterMembers);
  filterMembers();
}

// Preserve the usual duration and signup cutoff when changing kickoff.
// datetime-local numbers represent the group's wall clock, independent of browser zone.
if($('#game-form')){
  const start=$('#Start');
  let previous=start.valueAsNumber;
  start.addEventListener('change',()=>{
    if(!Number.isFinite(start.valueAsNumber))return;
    const delta=start.valueAsNumber-previous;
    previous=start.valueAsNumber;
    if(!Number.isFinite(delta))return;
    for(const field of ['End','Closes','PromoteBy','CancelBy']){
      const input=$('#'+field);
      if(!Number.isFinite(input.valueAsNumber))continue;
      input.valueAsNumber+=delta;
      if(field==='Closes' && input.valueAsNumber<=$('#Opens').valueAsNumber && start.valueAsNumber>$('#Opens').valueAsNumber){
        // A same-day game may be shorter than the default voting window.
        input.valueAsNumber=Math.max(start.valueAsNumber-3600000,$('#Opens').valueAsNumber+60000);
      }
    }
  });
  $('#game-form').addEventListener('invalid',e=>{
    const panel=e.target.closest('details');
    if(panel)panel.open=true;
  },true);
}
document.getElementById('team-game')?.addEventListener('change',event=>event.target.form.requestSubmit());
document.getElementById('PlayersPerSide')?.addEventListener('change',event=>{
  if(event.target.value)document.getElementById('Capacity').value=Number(event.target.value)*2;
});

// Return to the ratings after an organizer saves a skill level.
if(location.hash==='#skills' && $('#skills')) $('#skills').open=true;
const captainFields=$('.captain-fields');
if(captainFields){
  const [first,second]=captainFields.querySelectorAll('select');
  function updateCaptainChoices(){
    for(const [current,other] of [[first,second],[second,first]]){
      for(const option of current.options)option.disabled=!!option.value && option.value===other.value;
    }
  }
  captainFields.addEventListener('change',updateCaptainChoices);
  updateCaptainChoices();
}

// Keep the password visible only while the user requests it.
document.querySelectorAll('.signin input[type="password"]').forEach(input=>{
  const label=input.closest('label');
  if(!label)return;
  const field=document.createElement('div');
  field.className='password-field';
  label.before(field);
  const button=document.createElement('button');
  button.type='button';
  button.className='reveal';
  const icon=document.createElement('i');
  icon.setAttribute('aria-hidden','true');
  button.append(icon);
  field.append(label,button);
  function reveal(visible){
    input.type=visible?'text':'password';
    icon.className=visible?'bi bi-eye-slash':'bi bi-eye';
    const vi=document.documentElement.lang==='vi';
    button.setAttribute('aria-label',visible?(vi?'Ẩn mật khẩu':'Hide password'):(vi?'Hiện mật khẩu':'Show password'));
  }
  reveal(false);
  button.onclick=()=>reveal(input.type==='password');
  window.addEventListener('pagehide',()=>reveal(false));
});
