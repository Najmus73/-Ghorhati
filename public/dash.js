const $=s=>document.querySelector(s);
const tk=n=>'\u09F3'+Number(n||0).toLocaleString('en-US');
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',2000);}
function nav(){toast('Coming soon');}
function doLogin(e){e.preventDefault();if($('#u').value.trim()==='admin'&&$('#p').value==='admin'){sessionStorage.setItem('adm','1');start();}else{$('#err').textContent='Wrong username or password';}return false;}
function logout(){sessionStorage.removeItem('adm');location.reload();}
function start(){$('#login').style.display='none';$('#app').style.display='flex';load();}
async function load(){
  let orders=[],prods=[];
  try{const r=await fetch('/api/orders');const d=await r.json();orders=Array.isArray(d)?d:(d.orders||[]);}catch(e){}
  try{const r=await fetch('/api/products');const d=await r.json();prods=(d.products||[]).concat(d.boxes||[]);}catch(e){}
  if(!Array.isArray(orders))orders=[];
  const tot=o=>Number(o.total||o.amount||o.grandTotal||0)||0;
  $('#s1').textContent=orders.length;
  $('#ob').textContent=orders.length;
  $('#s2').textContent=tk(orders.reduce((s,o)=>s+tot(o),0));
  $('#s3').textContent=new Set(orders.map(o=>o.phone||o.name).filter(Boolean)).size;
  $('#s4').textContent=prods.length;
  const recent=orders.slice(-4).reverse();
  $('#ro').innerHTML=recent.length?recent.map(o=>'<div class="orow"><i></i><div><b>#'+(o.id||'')+'</b><br><small>'+(o.name||'')+'</small></div><b>'+tk(tot(o))+'</b><span class="pill">'+(o.status||'Processing')+'</span></div>').join(''):'<div class="empty">No orders yet</div>';
  const top=prods.filter(p=>p.category!=='Ready Boxes').slice(0,4);
  $('#tp').innerHTML=(top.length?top:[{name:'-',price:0},{name:'-',price:0},{name:'-',price:0},{name:'-',price:0}]).map((p,i)=>'<div class="tp"><b>'+(i+1)+'</b><i></i><div>'+p.name+'<div class="bar"></div></div><div><b>'+tk(p.price)+'</b><small>0 sold</small></div></div>').join('');
}
if(sessionStorage.getItem('adm'))start();
