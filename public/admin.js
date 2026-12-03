const $=s=>document.querySelector(s);
const tk=n=>'\u09F3'+Number(n).toLocaleString('en-US');
const ago=t=>{const m=Math.floor((Date.now()-new Date(t))/6e4);return m<60?m+'m ago':m<1440?Math.floor(m/60)+'h ago':Math.floor(m/1440)+'d ago';};
const colors=['#1b6b3a','#f28c1e','#f6d55c','#4caf50','#a5d6a7','#8e8e8e'];
async function load(){
  const d=await (await fetch('/api/admin/summary')).json();
  const st=[['Total Orders',d.orders,'#e3f1e0'],['Total Revenue',tk(d.revenue),'#fdebd0'],['Total Customers',d.customers,'#e3f1e0'],['Total Products',d.products,'#e8e4f7']];
  $('#stats').innerHTML=st.map(s=>'<div class="stat" style="background:'+s[2]+'">'+s[0]+'<b>'+s[1]+'</b></div>').join('');
  const max=Math.max(1,...d.series.map(s=>s.total)),w=600,h=220;
  const pts=d.series.map((s,i)=>(i*w/29)+','+(h-10-(s.total/max)*(h-30)));
  $('#chart').innerHTML='<svg viewBox="0 0 '+w+' '+h+'" width="100%"><polygon points="0,'+h+' '+pts.join(' ')+' '+w+','+h+'" fill="#1b6b3a22"/><polyline points="'+pts.join(' ')+'" fill="none" stroke="#1b6b3a" stroke-width="3"/></svg><small class="muted">Peak day: '+tk(max)+'</small>';
  $('#orders').innerHTML=d.recent.map(o=>'<div class="orow"><span><b>#'+o.id+'</b><br><small>'+o.customer+'</small></span><span>'+tk(o.total)+'</span><select onchange="setStatus(\''+o.id+'\',this.value)">'+['Processing','Shipped','Delivered'].map(s=>'<option '+(s===o.status?'selected':'')+'>'+s+'</option>').join('')+'</select><small>'+ago(o.createdAt)+'</small></div>').join('');
  $('#top').innerHTML=d.top.map((p,i)=>'<div class="orow"><span>'+(i+1)+'. '+p.name+'</span><span>'+tk(p.price)+'<br><small>'+p.sold+' sold</small></span></div>').join('');
  const e=Object.entries(d.categories),tot=e.reduce((s,x)=>s+x[1],0)||1;let acc=0;
  const segs=e.map((x,i)=>{const a=acc/tot*100;acc+=x[1];return colors[i%6]+' '+a+'% '+(acc/tot*100)+'%';});
  $('#pie').innerHTML='<div class="pie" style="background:conic-gradient('+segs.join(',')+')"></div>'+e.map((x,i)=>'<div class="leg"><i style="background:'+colors[i%6]+'"></i>'+x[0]+' <b>'+Math.round(x[1]/tot*100)+'%</b></div>').join('');
}
async function setStatus(id,s){await fetch('/api/admin/orders/'+id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:s})});load();}
$('#pf').addEventListener('submit',async e=>{
  e.preventDefault();
  await fetch('/api/admin/products',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:$('#pn').value,category:$('#pc').value,price:$('#pp').value})});
  e.target.reset();load();alert('Product added');
});
fetch('/api/products').then(r=>r.json()).then(d=>{$('#pc').innerHTML=d.categories.map(c=>'<option>'+c+'</option>').join('');});
load();
