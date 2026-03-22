const coinRate=0.010582;
let selCoins=700, selPrice=7.40, cRaw='', cTimer=null;

const overlay=document.getElementById('overlay');
const customSheet=document.getElementById('customSheet');
const orderSheet=document.getElementById('orderSheet');
const procModal=document.getElementById('procModal');
const successPage=document.getElementById('successPage');
const profileCard=document.getElementById('profileCard');
const defaultBalance=parseInt((document.getElementById('accBalance')?.textContent||'0').replace(/[^0-9]/g,''),10)||0;
let currentBalance=defaultBalance;
const search=typeof TikTokProfileSearch!=='undefined'?new TikTokProfileSearch():null;
const defaultAvatar='default-avatar-profile-icon-social-media-user-photo-symbol-vector.jpg';
let currentAvatar=defaultAvatar;

function clearPkgSelection(){document.querySelectorAll('.pkg').forEach(x=>x.classList.remove('sel'));}
function markCustomSelected(){
  clearPkgSelection();
  const custom=document.querySelector('.custom-tile');
  if(custom)custom.classList.add('sel');
}

function getUsername(){
  const raw=document.getElementById('usernameInput').value.trim();
  return raw || '—';
}

function formatNumber(n){return n.toLocaleString();}
function updateBalanceDisplay(){const el=document.getElementById('accBalance');if(el){el.textContent=formatNumber(currentBalance);}}
function resetBalance(){currentBalance=defaultBalance;updateBalanceDisplay();}

/* PACKAGE SELECT */
function selPkg(el,c,p){
  clearPkgSelection();
  el.classList.add('sel');
  selCoins=c; selPrice=p;
}

/* OVERLAY */
function showOvl(){overlay.classList.add('show');}
function hideOvl(){overlay.classList.remove('show');}
function closeAll(){closeCustom();closeOrder();}

/* CUSTOM SHEET */
function openCustom(){customSheet.classList.add('open');showOvl();}
function closeCustom(){
  customSheet.classList.remove('open');
  if(!orderSheet.classList.contains('open')) hideOvl();
}

function nk(k){
  if(k==='back'){cRaw=cRaw.slice(0,-1);}
  else if(k==='000'){
    if(cRaw.length<10)cRaw+=k;
  }
  else if(cRaw==='0'){cRaw=k;}
  else{if(cRaw.length<12)cRaw+=k;}
  render();
}
function setCustom(v){
  cRaw=v;render();
  selCoins=parseInt(v,10);
  selPrice=+(parseInt(v,10)*coinRate).toFixed(2);
  markCustomSelected();
}
function render(){
  const n=parseFloat(cRaw)||0;
  document.getElementById('cVal').textContent=n?n.toLocaleString():'0';
  const usdText=n?`US$${(n*coinRate).toFixed(2)}`:'US$0.00';
  document.getElementById('cTotal').textContent=usdText;
  const inline=document.getElementById('cInlineTotal');
  const chips=document.getElementById('recentRow');
  if(inline&&chips){
    if(n>0){
      inline.style.display='block';
      inline.textContent=usdText;
      chips.style.display='none';
    }else{
      inline.style.display='none';
      chips.style.display='flex';
    }
  }
}
function confirmCustom(){
  const n=parseFloat(cRaw)||0;
  if(n>0){selCoins=n;selPrice=+(n*coinRate).toFixed(2);markCustomSelected();}
  closeCustom();
  setTimeout(openOrder,180);
}

/* PROFILE CARD */
function hideProfileCard(){if(profileCard)profileCard.style.display='none';}
function showProfileCard(user){
  if(!profileCard||!user)return;
  const {nickname,username,followers,avatar,verified}=user;
  const pName=document.getElementById('pName');
  const pUser=document.getElementById('pUsername');
  const pFollow=document.getElementById('pFollowers');
  const pAvatar=document.getElementById('pAvatar');
  const pVer=document.getElementById('pVerified');
  if(pName)pName.textContent=nickname||username;
  if(pUser)pUser.textContent='@'+(username||'');
  if(pFollow)pFollow.textContent=`${search?search.formatFollowers(followers||0):followers||0} followers`;
  currentAvatar=avatar||defaultAvatar;
  if(pAvatar)pAvatar.src=currentAvatar;
  if(pVer)pVer.style.display=verified?'inline-flex':'none';
  profileCard.style.display='flex';
  updateOrderAvatars();
}

function initProfileSearch(){
  if(!search)return;
  const input=document.getElementById('usernameInput');
  search.createSearchController({
    input,
    debounceMs:400,
    onReset:()=>hideProfileCard(),
    onEmpty:()=>hideProfileCard(),
    onResults:(users)=>{if(users&&users.length)showProfileCard(users[0]);}
  });
}

/* ORDER SHEET */
function openOrder(){
  const pr=`US$${selPrice.toFixed(2)}`;
  const co=selCoins.toLocaleString();
  const user=getUsername();

  ['p1price','p2price'].forEach(id=>document.getElementById(id).textContent=pr);
  ['p1coins','p2coins'].forEach(id=>document.getElementById(id).textContent=`${co} Coins`);
  ['p1usd','p2usd'].forEach(id=>document.getElementById(id).textContent=pr);
  document.getElementById('p1Name').textContent=user;
  document.getElementById('p2Name').textContent=user;
  document.getElementById('sAccName').textContent=user;
  document.getElementById('sAccVal').textContent=user;
  updateOrderAvatars();

  show('ph1');hide('ph2');hide('ph3');
  orderSheet.scrollTop=0;
  orderSheet.classList.add('open');
  showOvl();
}
function closeOrder(){
  orderSheet.classList.remove('open');
  hideOvl();
  clearInterval(cTimer);
  clearPkgSelection();
}

/* PAYMENT METHOD */
function selPM(el){
  document.querySelectorAll('.pm-opt').forEach(x=>x.classList.remove('sel'));
  el.classList.add('sel');
  const sc=document.getElementById('savedCard');
  if(sc){
    const type=el.dataset.type;
    sc.style.display=type==='card'?'flex':'none';
  }
}

/* PROCESSING */
function startProcessing(){
  let secs=300;
  tickProc(secs);
  clearInterval(cTimer);
  cTimer=setInterval(()=>{secs=Math.max(0,secs-1);tickProc(secs);},1000);
  showProc();
  setTimeout(()=>{clearInterval(cTimer);showSuccess();},2500);
}
function tickProc(s){
  const m=Math.floor(s/60),sec=s%60;
  document.getElementById('procCountdown').textContent=`${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}
function showSuccess(){
  hideProc();
  const user=getUsername();
  const coinsText=selCoins.toLocaleString();
  const priceText=`US$${selPrice.toFixed(2)}`;
  const msg=`${coinsText} Coins were sent to ${user}`;
  const note=`This operation has been completed.<br>It will be processed within 24 hours!`;
  const msgEl=document.getElementById('spMsg');
  const noteEl=document.getElementById('spNote');
  if(msgEl)msgEl.textContent=msg;
  if(noteEl)noteEl.innerHTML=note;
  if(selCoins>0){currentBalance=Math.max(0,currentBalance-selCoins);updateBalanceDisplay();}
  resetAfterTxn();
  successPage.classList.add('show');
  clearPkgSelection();
}
function closeSuccess(){successPage.classList.remove('show');closeOrder();resetBalance();}
function showProc(){procModal.classList.add('show');}
function hideProc(){procModal.classList.remove('show');}

function resetAfterTxn(){
  selCoins=0;selPrice=0;cRaw='';render();hideProfileCard();
  const input=document.getElementById('usernameInput');if(input)input.value='';
  currentAvatar=defaultAvatar;updateOrderAvatars();
}

document.addEventListener('DOMContentLoaded',()=>{
  updateBalanceDisplay();
  initProfileSearch();
});

function updateOrderAvatars(){
  const a1=document.getElementById('p1Avatar');
  const a2=document.getElementById('p2Avatar');
  if(a1)a1.src=currentAvatar||defaultAvatar;
  if(a2)a2.src=currentAvatar||defaultAvatar;
}

function show(id){document.getElementById(id).style.display='block';}
function hide(id){document.getElementById(id).style.display='none';}
