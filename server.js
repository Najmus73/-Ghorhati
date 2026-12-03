const express=require('express');
const fs=require('fs');
const path=require('path');
const app=express();
const PORT=3001;
const DB=path.join(__dirname,'data','db.json');
const IMG=path.join(__dirname,'Images');
const categories=['Home Decor','Kitchen & Dining','Storage & Organizers','Personal Care','Study & Office','Living Essentials','Fashion & Lifestyle','Cleaning'];

function seed(){
  const raw=[
    ['Comfort Cushion','Home Decor',499,1250],['GhorHatti Mug','Kitchen & Dining',299,980],
    ['Storage Box Large','Storage & Organizers',749,720],['Study Lamp LED','Study & Office',1199,600],
    ['Wall Frame Set','Home Decor',899,310],['Throw Blanket','Living Essentials',1099,280],
    ['Dinner Plate Set','Kitchen & Dining',1299,240],['Electric Kettle','Kitchen & Dining',1499,200],
    ['Desk Organizer','Study & Office',399,420],['Laundry Detergent 1L','Cleaning',349,510],
    ['Hand Wash','Personal Care',149,640],['Face Towel Pack','Personal Care',349,330],
    ['Shelf Basket','Storage & Organizers',549,260],['Cotton Tote Bag','Fashion & Lifestyle',249,190],
    ['Bed Sheet Set','Living Essentials',1599,150],['Indoor Plant Pot','Home Decor',449,220]
  ];
  const products=raw.map((r,i)=>({id:i+1,name:r[0],category:r[1],price:r[2],sold:r[3]}));
  const boxes=[
    {id:101,name:'Study Corner Kit',tag:'Study Smart, Live Better',category:'Ready Boxes',price:1499},
    {id:102,name:'Tea-Time Kit',tag:'Sip, Relax, Repeat',category:'Ready Boxes',price:999},
    {id:103,name:'Bedside Comfort Kit',tag:'Dream Better, Live Cozy',category:'Ready Boxes',price:1799}
  ];
  const names=['Fahim Rahman','Raisa Akter','Tanvir Hasan','Nusrat Jahan','Sadia Akter','Rafi Ahmed'];
  const orders=[];
  for(let i=0;i<60;i++){
    const p=products[i%products.length]; const qty=1+(i%3);
    orders.push({id:'GH-'+(10200+i),customer:names[i%6],phone:'0170000000'+(i%6),address:'Dhaka',
      items:[{id:p.id,name:p.name,price:p.price,qty}],total:p.price*qty,
      status:i<2?'Processing':(i<4?'Shipped':'Delivered'),
      createdAt:new Date(Date.now()-i*12*3600*1000).toISOString()});
  }
  return {products,boxes,orders};
}
function load(){
  if(!fs.existsSync(DB)){fs.mkdirSync(path.dirname(DB),{recursive:true});fs.writeFileSync(DB,JSON.stringify(seed(),null,2));}
  return JSON.parse(fs.readFileSync(DB,'utf8'));
}
function save(d){fs.writeFileSync(DB,JSON.stringify(d,null,2));}
function imgFiles(){try{return fs.readdirSync(IMG).filter(f=>/\.(png|jpe?g|webp|gif|svg|jfif)$/i.test(f));}catch(e){return [];}}
function norm(s){return s.toLowerCase().replace(/\.[a-z]+$/,'').replace(/[^a-z0-9]/g,'');}
function withImages(list){
  const files=imgFiles().filter(f=>!/logo|hero|banner/i.test(f));
  return list.map(p=>{
    const k=norm(p.name);
    const f=files.find(f=>{const n=norm(f);return n===k||n.includes(k)||(n.length>3&&k.includes(n));});
    return Object.assign({},p,{image:f||''});
  });
}

app.use(express.json());
app.use('/images',express.static(IMG));
app.use(express.static(path.join(__dirname,'public')));

app.get('/api/products',(req,res)=>{
  const d=load(); const files=imgFiles();
  res.json({products:withImages(d.products),boxes:withImages(d.boxes),categories,
    logo:files.find(f=>/logo/i.test(f))||'',hero:files.find(f=>/hero|banner/i.test(f))||''});
});
app.get('/api/images',(req,res)=>res.json(imgFiles()));

app.post('/api/orders',(req,res)=>{
  const d=load(); const b=req.body||{};
  if(!b.name||!b.phone||!b.address||!Array.isArray(b.items)||!b.items.length) return res.status(400).json({error:'Missing details'});
  const all=d.products.concat(d.boxes); const items=[]; let sub=0;
  for(const it of b.items){
    const p=all.find(x=>x.id===it.id); const q=Math.max(1,parseInt(it.qty)||1);
    if(p){items.push({id:p.id,name:p.name,price:p.price,qty:q});sub+=p.price*q;}
  }
  if(!items.length) return res.status(400).json({error:'No valid items'});
  const delivery=sub>=999?0:60;
  const o={id:'GH-'+(10200+d.orders.length),customer:b.name,phone:b.phone,address:b.address,items,total:sub+delivery,status:'Processing',createdAt:new Date().toISOString()};
  d.orders.unshift(o); save(d); res.json({ok:true,id:o.id,total:o.total});
});

app.get('/api/admin/summary',(req,res)=>{
  const d=load(); const cat={},day={},sold={}; let revenue=0; const cust=new Set();
  d.orders.forEach(o=>{
    revenue+=o.total; cust.add(o.phone+o.customer);
    const k=o.createdAt.slice(0,10); day[k]=(day[k]||0)+o.total;
    o.items.forEach(i=>{
      const p=d.products.find(x=>x.id===i.id); const c=p?p.category:'Ready Boxes';
      cat[c]=(cat[c]||0)+i.price*i.qty; sold[i.id]=(sold[i.id]||0)+i.qty;
    });
  });
  const series=[];
  for(let i=29;i>=0;i--){const k=new Date(Date.now()-i*864e5).toISOString().slice(0,10);series.push({date:k,total:day[k]||0});}
  const top=withImages(d.products).map(p=>Object.assign({},p,{sold:p.sold+(sold[p.id]||0)})).sort((a,b)=>b.sold-a.sold).slice(0,4);
  res.json({orders:d.orders.length,revenue,customers:cust.size,products:d.products.length+d.boxes.length,series,categories:cat,top,recent:d.orders.slice(0,8)});
});
app.patch('/api/admin/orders/:id',(req,res)=>{
  const d=load(); const o=d.orders.find(x=>x.id===req.params.id);
  if(!o) return res.status(404).json({error:'Not found'});
  o.status=req.body.status; save(d); res.json({ok:true});
});
app.post('/api/admin/products',(req,res)=>{
  const d=load(); const b=req.body||{};
  if(!b.name||!b.price) return res.status(400).json({error:'Name and price required'});
  const id=Math.max(...d.products.map(p=>p.id))+1;
  d.products.push({id,name:b.name,category:b.category||'Home Decor',price:Number(b.price),sold:0});
  save(d); res.json({ok:true});
});

app.listen(PORT,()=>console.log('GhorHatti running: http://localhost:'+PORT+'  |  Admin: http://localhost:'+PORT+'/admin.html'));


