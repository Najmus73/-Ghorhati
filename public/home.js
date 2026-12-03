const $=s=>document.querySelector(s);
const tk=n=>'\u09F3'+Number(n).toLocaleString('en-US');
const jget=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const IMG={'Comfort Cushion':'bedding.jpg','Throw Blanket':'bedding.jpg','Bed Sheet Set':'bedding.jpg','Bedside Comfort Kit':'bedding.jpg','GhorHatti Mug':'tea.jpg','Electric Kettle':'tea.jpg','Dinner Plate Set':'tea.jpg','Tea-Time Kit':'tea.jpg','Study Lamp LED':'study.jpg','Desk Organizer':'study.jpg','Study Corner Kit':'study.jpg','Wall Frame Set':'living.jpg','Indoor Plant Pot':'living.jpg','Shelf Basket':'living.jpg'};
const ICON={'Home Decor':'\uD83C\uDFE0','Kitchen & Dining':'\uD83C\uDF73','Storage & Organizers':'\uD83E\uDDF0','Personal Care':'\uD83E\uDDF4','Study & Office':'\uD83D\uDCBB','Living Essentials':'\uD83D\uDECB','Fashion & Lifestyle':'\uD83D\uDC55','Cleaning':'\uD83E\uDDFD'};
let all=[],cats=[],cart=jget('cart',[]),list=jget('ghorlist',[1,10,2,11]),cat='',term='';
function ph(p){const f=IMG[p.name];return '<div class="ph"><span>'+p.name[0]+'</span>'+(f?'<img src="/img/'+f+'" alt="" onerror="this.style.display=\'none\'">':'')+'</div>';}
function card(p){const h=list.includes(p.id);return '<div class="card"><button class="heart '+(h?'on':'')+'" onclick="fav('+p.id+')" aria-label="Save">&#9829;</button>'+ph(p)+'<h4>'+p.name+'</h4><small>'+(p.tag||p.category)+'</small><div class="row"><b>'+tk(p.price)+'</b><button class="btn sm" onclick="add('+p.id+')">Add to Cart</button></div></div>';}
function shop(){
  const r=all.filter(p=>p.category!=='Ready Boxes'&&(!cat||p.category===cat)&&p.name.toLowerCase().includes(term));
  $('#grid').innerHTML=r.length?r.map(card).join(''):'<p>No products found.</p>';
  $('#chips').innerHTML=['All'].concat(cats).map((c,i)=>{const on=(i===0&&!cat)||c===cat;return '<button class="chip '+(on?'on':'')+'" onclick="setCat('+(i-1)+')">'+c+'</button>';}).join('');
}
function setCat(i){cat=i<0?'':cats[i];shop();$('#shop').scrollIntoView();}
function gl(){
  const items=list.map(id=>all.find(p=>p.id===id)).filter(Boolean).slice(0,5);
  $('#gl').innerHTML=items.length?items.map(p=>'<div class="glrow"><span>\u2714 '+p.name+'</span><button class="btn sm" onclick="add('+p.id+')">Restock</button></div>').join(''):'<p class="muted">Tap the heart on a product to save it here.</p>';
}
function fav(id){list=list.includes(id)?list.filter(x=>x!==id):list.concat(id);localStorage.setItem('ghorlist',JSON.stringify(list));gl();shop();renderBoxes();}
function restockAll(){list.forEach(id=>{const c=cart.find(x=>x.id===id);c?c.qty++:cart.push({id,qty:1});});save();toast('GhorList added to cart');openCart();}
function renderBoxes(){$('#boxlist').innerHTML=all.filter(p=>p.category==='Ready Boxes').map(card).join('');}
function save(){localStorage.setItem('cart',JSON.stringify(cart));cartUI();}
function add(id){const c=cart.find(x=>x.id===id);c?c.qty++:cart.push({id,qty:1});save();toast('Added to cart');}
function qty(id,d){const c=cart.find(x=>x.id===id);c.qty+=d;if(c.qty<1)cart=cart.filter(x=>x!==c);save();}
function totals(){const sub=cart.reduce((s,c)=>{const p=all.find(x=>x.id===c.id);return s+(p?p.price*c.qty:0)},0);const del=(!sub||sub>=999)?0:60;return {sub,del,total:sub+del};}
function cartUI(){
  $('#count').textContent=cart.reduce((s,c)=>s+c.qty,0);
  $('#lines').innerHTML=cart.map(c=>{const p=all.find(x=>x.id===c.id);if(!p)return '';return '<div class="orow"><span>'+p.name+'<br><small>'+tk(p.price)+'</small></span><span><button class="btn sm" onclick="qty('+p.id+',-1)">-</button> '+c.qty+' <button class="btn sm" onclick="qty('+p.id+',1)">+</button></span></div>';}).join('')||'<p class="muted">Cart is empty.</p>';
  const t=totals();
  $('#sum').innerHTML='<p>Subtotal: '+tk(t.sub)+'<br>Delivery: '+(t.del?tk(t.del):'Free')+'<br><b>Total: '+tk(t.total)+'</b></p>';
}
function openCart(){$('#drawer').classList.add('open');}
function closeCart(){$('#drawer').classList.remove('open');}
function checkout(){if(!cart.length)return toast('Cart is empty');const t=totals();$('#msum').innerHTML='<b>Total: '+tk(t.total)+'</b>';$('#modal').classList.add('open');}
async function placeOrder(e){
  e.preventDefault();
  const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:$('#cn').value,phone:$('#cp').value,address:$('#ca').value,items:cart})});
  const d=await r.json();
  if(d.ok){cart=[];save();$('#modal').classList.remove('open');closeCart();toast('Order placed! ID: '+d.id);}else toast(d.error||'Error');
}
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',2500);}
$('#q').addEventListener('input',e=>{term=e.target.value.toLowerCase();shop();});
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter')$('#shop').scrollIntoView();});
fetch('/api/products').then(r=>r.json()).then(d=>{
  all=d.products.concat(d.boxes);cats=d.categories;
  $('#tiles').innerHTML=cats.map((c,i)=>'<button class="tile" onclick="setCat('+i+')"><i>'+(ICON[c]||'\uD83D\uDECD')+'</i>'+c+'</button>').join('');
  renderBoxes();gl();shop();cartUI();
}).catch(()=>toast('Could not load products'));
