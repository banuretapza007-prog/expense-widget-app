(()=>{
const $=id=>document.getElementById(id),K='wallet_extras2_v1';
const I='w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm',BT='px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700';
const TM=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
let x={quick:[],wallets:[{id:'w_cash',name:'เงินสด',emoji:'💵'},{id:'w_bank',name:'บัญชีธนาคาร',emoji:'🏦'}],debts:[],goals:[],transfers:{},pin:'',dark:false},lastN=0,chart=null,ch={};
try{Object.assign(x,JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(x))}catch(e){}};
const esc=s=>String(s||'').replace(/"/g,'&quot;').replace(/</g,'&lt;'),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('w'+s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const catOpts=()=>state.categories.filter(c=>c.type==='expense').map(c=>`<option value="${c.id}">${c.emoji} ${c.name}</option>`).join('');
function mk(id,title){const d=document.createElement('div');d.id=id;d.className='fixed inset-0 bg-slate-900/50 z-40 hidden flex items-center justify-center p-4 overflow-y-auto';d.innerHTML=`<div class="bg-white rounded-3xl max-w-md w-full p-5 shadow-xl space-y-3 my-8"><div class="flex justify-between items-center"><h3 class="font-bold text-lg text-slate-900">${title}</h3><button onclick="closeModal('${id}')" class="p-1 text-slate-400 text-xl">✕</button></div><div id="${id}-b" class="space-y-3 text-sm"></div></div>`;document.body.appendChild(d)}
const open=(id,html)=>{$(id+'-b').innerHTML=html;openModal(id)};

/* โหมดมืด */
const st=document.createElement('style');st.textContent='html.dark{filter:invert(1) hue-rotate(180deg);background:#fff}html.dark img,html.dark canvas,html.dark .widget-card{filter:invert(1) hue-rotate(180deg)}';document.head.appendChild(st);
document.documentElement.classList.toggle('dark',!!x.dark);
window.x2Dark=()=>{x.dark=!x.dark;save();document.documentElement.classList.toggle('dark',x.dark)};

/* ล็อก PIN */
function lock(){const o=document.createElement('div');o.id='x2-lock';o.className='fixed inset-0 z-[100] bg-slate-900 flex flex-col items-center justify-center gap-4 p-6';
 o.innerHTML=`<div class="text-white text-lg font-bold">🔒 ใส่ PIN</div><input id="x2-pin" type="password" inputmode="numeric" maxlength="6" class="text-center text-2xl tracking-widest w-48 py-3 rounded-2xl"><button id="x2-go" class="px-8 py-2.5 rounded-2xl bg-emerald-600 text-white font-bold">ปลดล็อก</button><p id="x2-err" class="text-rose-400 text-sm"></p>`;document.body.appendChild(o);
 const go=async()=>{if(await sha($('x2-pin').value)===x.pin)o.remove();else{$('x2-err').textContent='PIN ไม่ถูกต้อง';$('x2-pin').value=''}};$('x2-go').onclick=go;$('x2-pin').onkeydown=e=>{if(e.key==='Enter')go()}}
if(x.pin)lock();
window.x2Pin=async()=>{if(x.pin){showConfirm('ปิด PIN','ต้องการปิดการล็อกด้วย PIN หรือไม่?',()=>{x.pin='';save();showToast('ปิด PIN แล้ว');render()});return}
 const p=prompt('ตั้ง PIN ตัวเลข 4-6 หลัก');if(!p)return;if(!/^\d{4,6}$/.test(p)){showToast('PIN ต้องเป็นตัวเลข 4-6 หลัก','error');return}x.pin=await sha(p);save();showToast('ตั้ง PIN แล้ว ครั้งหน้าที่เปิดแอปจะถูกล็อก');render()};

/* กระเป๋า + โอนอัตโนมัติเมื่อเลือกหมวด */
const oS=window.saveState;
window.saveState=function(a){const n=state.transactions.length,t=state.transactions[0];
 if(n===lastN+1&&t&&t.walletId===undefined){const s=$('tx-wallet');if(s&&s.value)t.walletId=s.value;const to=x.transfers[t.categoryId];if(to&&t.type==='expense'&&to!==t.walletId&&x.wallets.some(w=>w.id===to)){t.type='transfer';t.toWallet=to}}
 lastN=n;const rr=oS(a);setTimeout(packSlips,50);return rr};
const bal=id=>state.transactions.reduce((s,t)=>{const v=Number(t.amount);if(t.type==='transfer')return s+(t.toWallet===id?v:0)-(t.walletId===id?v:0);return t.walletId===id?s+(t.type==='income'?v:-v):s},0);
const unB=()=>state.transactions.filter(t=>t.type!=='transfer'&&!x.wallets.some(w=>w.id===t.walletId)).reduce((s,t)=>s+(t.type==='income'?1:-1)*Number(t.amount),0);
const unT=()=>state.transactions.filter(t=>t.type!=='transfer'&&!x.wallets.some(w=>w.id===t.walletId));
window.x2Assign=()=>{open('x2-w',`<p class="text-sm">มี <b>${unT().length}</b> รายการเก่าที่ยังไม่ได้เลือกกระเป๋า (ยอดรวม ${formatTHB(unB())}) ย้ายทั้งหมดเข้ากระเป๋า:</p><select id="as-w" class="${I}">${x.wallets.map(w=>`<option value="${w.id}" ${w.id==='w_bank'?'selected':''}>${w.emoji} ${esc(w.name)}</option>`).join('')}</select><button onclick="x2DoAssign()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold">ย้ายทั้งหมด</button>`)};
window.x2DoAssign=()=>{const id=$('as-w').value;unT().forEach(t=>t.walletId=id);saveState();closeModal('x2-w');renderAll();showToast('ย้ายรายการเก่าเข้ากระเป๋าแล้ว')};
const cn=id=>(state.categories.find(c=>c.id===id)||{name:'?'}).name,wn=id=>(x.wallets.find(w=>w.id===id)||{name:'?'}).name;
window.x2Wallets=()=>{open('x2-w',x.wallets.map(w=>{const tc=Object.keys(x.transfers).find(k=>x.transfers[k]===w.id);return `<div class="flex justify-between items-center border-b border-slate-100 pb-2"><span>${w.emoji} ${esc(w.name)} • <b class="font-num">${formatTHB(bal(w.id))}</b>${tc?`<br><span class="text-xs text-emerald-600">เลือกหมวด "${esc(cn(tc))}" = โอนเข้ากระเป๋านี้</span>`:''}</span><span class="shrink-0"><button onclick="x2RenW('${w.id}')" class="p-2">✏️</button><button onclick="x2MoveW('${w.id}',-1)" class="p-2">▲</button><button onclick="x2MoveW('${w.id}',1)" class="p-2">▼</button><button onclick="x2DelW('${w.id}')" class="text-rose-500 p-2">🗑</button></span></div>`}).join('')+`<div class="flex gap-2"><input id="w-e" value="🏪" class="${I} w-16 text-center"><input id="w-n" placeholder="ชื่อกระเป๋า เช่น 7-11" class="${I}"></div><label class="flex items-start gap-2 text-xs text-slate-600"><input id="w-t" type="checkbox" checked class="mt-0.5"><span>สร้างหมวดหมู่ชื่อเดียวกัน เมื่อเลือกหมวดนี้ระบบจะย้ายเงินจากกระเป๋าที่เลือกในฟอร์มเข้ากระเป๋านี้ให้เอง (ไม่นับเป็นรายจ่าย ไม่ต้องจดซ้ำ)</span></label><button onclick="x2AddW()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold">เพิ่มกระเป๋า</button>`)};
window.x2AddW=()=>{const n=$('w-n').value.trim();if(!n)return;const id='w_'+uid(),e=$('w-e').value||'💳';x.wallets.push({id,name:n,emoji:e});
 if($('w-t').checked){const cid='cat_'+uid();state.categories.push({id:cid,name:n,emoji:e,color:'#10b981',type:'expense'});x.transfers[cid]=id;saveState()}
 save();renderAll();x2Wallets()};
window.x2MoveW=(id,d)=>{const i=x.wallets.findIndex(w=>w.id===id),j=i+d;if(i<0||j<0||j>=x.wallets.length)return;[x.wallets[i],x.wallets[j]]=[x.wallets[j],x.wallets[i]];save();render();const f=$('tx-wallet');if(f)f.value=x.wallets[0].id;x2Wallets()};
window.x2DelW=id=>{if(x.wallets.length<=1){showToast('ต้องเหลืออย่างน้อย 1 กระเป๋า','error');return}x.wallets=x.wallets.filter(w=>w.id!==id);Object.keys(x.transfers).forEach(k=>{if(x.transfers[k]===id)delete x.transfers[k]});save();renderAll();x2Wallets()};

/* หน้า ยืมเงิน + หน้า ออมสิน */
const CARD='bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-4';
function renderDebts(){const p=$('x2-debts-page');if(!p)return;
 const sm=dir=>x.debts.filter(v=>!v.paid&&v.dir===dir).reduce((t,v)=>t+v.amt,0);
 p.innerHTML=`<div class="${CARD}"><h2 class="font-bold text-lg text-slate-900">🤝 ยืมเงิน</h2>
 <div class="grid grid-cols-2 gap-3"><div class="rounded-2xl bg-emerald-50 p-3"><p class="text-xs text-emerald-800">คนอื่นติดเรา</p><p class="font-num font-bold text-lg text-emerald-700">${formatTHB(sm('lent'))}</p></div><div class="rounded-2xl bg-rose-50 p-3"><p class="text-xs text-rose-800">เราติดคนอื่น</p><p class="font-num font-bold text-lg text-rose-700">${formatTHB(sm('borrowed'))}</p></div></div>
 <div class="divide-y divide-slate-100">`+(x.debts.map(d=>`<div class="py-3 flex justify-between items-center gap-2 ${d.paid?'opacity-40':''}"><span>${d.dir==='lent'?'🟢 เขายืมเรา':'🔴 เรายืมเขา'} <b>${esc(d.who)}</b><br><span class="font-num text-sm">${formatTHB(d.amt)}${d.paid?' • คืนแล้ว':''}</span></span><span class="shrink-0"><button onclick="x2PaidD('${d.id}')" class="${BT}">${d.paid?'↩️ ยกเลิก':'✅ คืนแล้ว'}</button> <button onclick="x2DelD('${d.id}')" class="text-rose-500 p-2">🗑</button></span></div>`).join('')||'<p class="text-slate-400 text-sm text-center py-6">ยังไม่มีรายการ</p>')+`</div>
 <div class="space-y-2 pt-3 border-t border-slate-100"><p class="text-xs font-bold text-slate-500">+ เพิ่มรายการ</p><select id="d-t" class="${I}"><option value="lent">เขายืมเรา (ให้ยืม)</option><option value="borrowed">เรายืมเขา</option></select><input id="d-w" placeholder="ชื่อคน" class="${I}"><input id="d-a" type="number" placeholder="จำนวนเงิน" class="${I}"><button onclick="x2AddD()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold">เพิ่มรายการ</button></div></div>`}
window.x2AddD=()=>{const a=parseFloat($('d-a').value),w=$('d-w').value.trim();if(!w||!(a>0)){showToast('ใส่ชื่อและจำนวนเงิน','error');return}x.debts.unshift({id:uid(),who:w,amt:a,dir:$('d-t').value,paid:false});save();render()};
window.x2PaidD=id=>{const d=x.debts.find(v=>v.id===id);if(d)d.paid=!d.paid;save();render()};
window.x2DelD=id=>showConfirm('ลบรายการ','ต้องการลบรายการนี้หรือไม่?',()=>{x.debts=x.debts.filter(v=>v.id!==id);save();render()});
function renderGoals(){const p=$('x2-goals-page');if(!p)return;const tot=x.goals.reduce((t,g)=>t+g.saved,0);
 p.innerHTML=`<div class="${CARD}"><div><h2 class="font-bold text-lg text-slate-900">🎯 ออมสิน</h2><p class="text-xs text-slate-500">เงินออมรวม <b class="font-num text-emerald-600">${formatTHB(tot)}</b></p></div>`+
 (x.goals.map(g=>{const q=Math.min(100,Math.round(g.saved/g.target*100));return `<div class="border border-slate-100 rounded-2xl p-4 space-y-2"><div class="flex justify-between items-center"><b>${esc(g.name)}</b><button onclick="x2DelG('${g.id}')" class="text-rose-500 p-1">🗑</button></div><div class="h-2.5 bg-slate-100 rounded-full"><div class="h-full bg-emerald-500 rounded-full" style="width:${q}%"></div></div><div class="text-xs font-num text-slate-600">${formatTHB(g.saved)} / ${formatTHB(g.target)} (${q}%) • เหลืออีก ${formatTHB(Math.max(0,g.target-g.saved))}</div><div class="flex gap-2"><input id="gd-${g.id}" type="number" placeholder="จำนวนเงิน" class="${I}"><button onclick="x2Dep('${g.id}',1)" class="${BT} text-emerald-700 shrink-0">+ ฝาก</button><button onclick="x2Dep('${g.id}',-1)" class="${BT} text-rose-600 shrink-0">− ถอน</button></div></div>`}).join('')||'<p class="text-slate-400 text-sm text-center py-6">ยังไม่มีเป้าหมาย สร้างด้านล่างได้เลย</p>')+
 `<div class="space-y-2 pt-3 border-t border-slate-100"><p class="text-xs font-bold text-slate-500">+ สร้างเป้าหมายใหม่</p><input id="g-n" placeholder="ชื่อเป้าหมาย เช่น เที่ยวญี่ปุ่น" class="${I}"><input id="g-t" type="number" placeholder="เป้าหมาย (บาท)" class="${I}"><button onclick="x2AddG()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold">สร้างเป้าหมาย</button></div></div>`}
window.x2AddG=()=>{const t=parseFloat($('g-t').value),n=$('g-n').value.trim();if(!n||!(t>0)){showToast('ใส่ชื่อและเป้าหมาย','error');return}x.goals.push({id:uid(),name:n,target:t,saved:0});save();render()};
window.x2Dep=(id,sg)=>{const g=x.goals.find(v=>v.id===id),a=Math.abs(parseFloat($('gd-'+id).value));if(!g||!(a>0))return;g.saved=Math.max(0,g.saved+sg*a);save();render();if(g.saved>=g.target)showToast(`🎉 ถึงเป้า ${g.name} แล้ว!`)};
window.x2DelG=id=>showConfirm('ลบเป้าหมาย','ต้องการลบเป้าหมายนี้หรือไม่?',()=>{x.goals=x.goals.filter(v=>v.id!==id);save();render()});

/* ปัดซ้าย-ขวา 3 หน้า */
function buildPager(){const main=document.querySelector('main'),pg=document.createElement('div');pg.id='x2-pager';
 pg.style.cssText='display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;align-items:flex-start;width:100%;scrollbar-width:none';
 const sl=el=>{const d=document.createElement('div');d.style.cssText='flex:0 0 100%;min-width:100%;scroll-snap-align:start;scroll-snap-stop:always';d.appendChild(el);return d};
 const pgEl=id=>{const d=document.createElement('div');d.id=id;d.className='max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5';return d};
 main.before(pg);pg.append(sl(main),sl(pgEl('x2-goals-page')),sl(pgEl('x2-debts-page')));
 const bar=document.createElement('nav');bar.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:35;display:flex;background:#fff;border-top:1px solid #e2e8f0;padding-bottom:env(safe-area-inset-bottom)';
 bar.innerHTML=[['💸','รายรับ-รายจ่าย'],['🎯','ออมสิน'],['🤝','ยืมเงิน']].map((t,i)=>`<button data-i="${i}" class="flex-1 py-2 text-xs font-semibold"><div class="text-lg leading-none">${t[0]}</div>${t[1]}</button>`).join('');document.body.appendChild(bar);
 const bs=[...bar.querySelectorAll('button')],set=i=>bs.forEach((b,k)=>{b.style.color=k===i?'#059669':'#64748b';b.style.borderTop=k===i?'3px solid #059669':'3px solid transparent'});set(0);let cur=0;
 bs.forEach(b=>b.onclick=()=>{pg.scrollTo({left:+b.dataset.i*pg.clientWidth,behavior:'smooth'});window.scrollTo(0,0)});
 pg.onscroll=()=>{const i=Math.round(pg.scrollLeft/pg.clientWidth);if(i!==cur){cur=i;set(i);window.scrollTo(0,0)}};
 const t=document.createElement('style');t.textContent='#toast-container{bottom:4.5rem !important}#x2-pager::-webkit-scrollbar{display:none}#transaction-list button.p-2{padding:.3rem !important}#transaction-list .x2dh{margin-top:.75rem}#transaction-list .x2dh:first-child{margin-top:0}';document.head.appendChild(t)}

/* การ์ดหลัก: คาดการณ์ + กราฟรายเดือน + สรุป */
function render(){renderGoals();renderDebts();const pb=$('x2-pin-btn');if(pb)pb.textContent=x.pin?'🔓 ปิด PIN':'🔒 ตั้ง PIN';const b=$('x2-box');if(!b)return;
 const n=new Date(),ym=getCurrentMonthStr(),dim=new Date(n.getFullYear(),n.getMonth()+1,0).getDate(),d=n.getDate(),bud=+state.monthlyBudget||0;
 const mt=state.transactions.filter(t=>t.type==='expense'&&(t.date||'').startsWith(ym)),exp=mt.reduce((s,t)=>s+ +t.amount,0),avg=exp/d,proj=avg*dim;
 let msg=`ใช้ไปเฉลี่ยวันละ ${formatTHB(Math.round(avg))}`;
 if(exp>0)msg+=bud>0&&proj>bud?` • ถ้าใช้ในอัตรานี้ งบจะหมดวันที่ ${Math.min(dim,Math.ceil(bud/avg))}`:` • คาดว่าสิ้นเดือนใช้ ~${formatTHB(Math.round(proj))} (อยู่ในงบ)`;
 const cs={};mt.forEach(t=>cs[t.categoryId]=(cs[t.categoryId]||0)+ +t.amount);const tp=Object.entries(cs).sort((a,b)=>b[1]-a[1])[0],tc=tp&&state.categories.find(c=>c.id===tp[0]);
 if(tc)msg+=` • หมวดที่ใช้มากสุด: ${tc.emoji} ${tc.name} ${formatTHB(tp[1])}`;
 const un=unB(),rows=x.wallets.map(w=>[w.emoji,w.name,bal(w.id)]);if(un)rows.push(['❔','ไม่ระบุ',un]);const tot=rows.reduce((s,r)=>s+r[2],0);const wb=$('widget-balance');if(wb)wb.textContent=formatTHB(tot);
 b.innerHTML=`<div class="flex justify-between items-center"><p class="font-bold text-slate-900">👛 กระเป๋าตังค์</p><button onclick="x2Wallets()" class="${BT}">⚙️ จัดการ</button></div>
 <div class="space-y-2">${rows.map(r=>`<div class="flex items-center justify-between rounded-2xl border border-slate-200 p-3"><div class="flex items-center gap-3 min-w-0"><span class="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0">${r[0]}</span><span class="font-semibold text-slate-800 truncate">${esc(r[1])}</span></div><span class="font-num font-bold ${r[2]<0?'text-rose-600':'text-slate-900'}">${formatTHB(r[2])}</span></div>`).join('')}
 <div class="flex justify-between px-1 pt-1 text-sm"><span class="text-slate-500">รวมทุกกระเป๋า</span><b class="font-num">${formatTHB(tot)}</b></div></div>
${unT().length?`<button onclick="x2Assign()" class="${BT} w-full">🔄 ย้ายรายการเก่าที่ "ไม่ระบุ" เข้ากระเป๋า</button>`:''}
 <p class="text-xs text-slate-600 leading-relaxed">📈 ${msg}</p>`;
 const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const sr=(p,q,ty)=>state.transactions.filter(t=>t.type===ty&&t.date>=p&&t.date<=q).reduce((s,t)=>s+ +t.amount,0);
 const bar=(id,labels,inc,exp)=>{const c=$(id);if(!c)return;if(ch[id])ch[id].destroy();ch[id]=new Chart(c,{type:'bar',data:{labels,datasets:[{label:'รายรับ',data:inc,backgroundColor:'#10b981'},{label:'รายจ่าย',data:exp,backgroundColor:'#f43f5e'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{boxWidth:10,font:{size:10}}}},scales:{y:{ticks:{font:{size:10}}},x:{ticks:{font:{size:10},maxRotation:0,autoSkip:true}}}}})};
 const ms=[];for(let i=5;i>=0;i--)ms.push(new Date(n.getFullYear(),n.getMonth()-i,1));
 const me=m=>iso(new Date(m.getFullYear(),m.getMonth()+1,0));
 bar('x2-chart',ms.map(m=>TM[m.getMonth()]),ms.map(m=>sr(iso(m),me(m),'income')),ms.map(m=>sr(iso(m),me(m),'expense')));
 const w0=new Date(n.getFullYear(),n.getMonth(),n.getDate()-((n.getDay()+6)%7)),wk=[];
 for(let i=7;i>=0;i--){const p=new Date(w0.getFullYear(),w0.getMonth(),w0.getDate()-7*i),q=new Date(p.getFullYear(),p.getMonth(),p.getDate()+6);wk.push([iso(p),iso(q),`${p.getDate()}/${p.getMonth()+1}`])}
 const wd=Array.from({length:7},(_,i)=>iso(new Date(w0.getFullYear(),w0.getMonth(),w0.getDate()+i)));
 bar('x2-cw',['จ.','อ.','พ.','พฤ.','ศ.','ส.','อา.'],wd.map(v=>sr(v,v,'income')),wd.map(v=>sr(v,v,'expense')));
 const mm=(state.selectedMonthFilter&&state.selectedMonthFilter!=='all')?state.selectedMonthFilter:ym,[my,mo]=mm.split('-').map(Number),dn=new Date(my,mo,0).getDate(),ds=Array.from({length:dn},(_,i)=>`${mm}-${String(i+1).padStart(2,'0')}`);
 bar('x2-cd',ds.map((_,i)=>i+1),ds.map(v=>sr(v,v,'income')),ds.map(v=>sr(v,v,'expense')));
 const we=new Date(w0.getFullYear(),w0.getMonth(),w0.getDate()+6),lb=$('x2-wk-label');if(lb)lb.textContent=`(${w0.getDate()} ${TM[w0.getMonth()]} – ${we.getDate()} ${TM[we.getMonth()]})`;
 const wg={};state.transactions.filter(t=>t.type==='expense'&&t.date>=wk[7][0]&&t.date<=wk[7][1]).forEach(t=>wg[t.categoryId]=(wg[t.categoryId]||0)+ +t.amount);
 const wr=Object.entries(wg).map(([id,v])=>{const c=state.categories.find(k=>k.id===id)||{name:'อื่น ๆ',emoji:'📌',color:'#94a3b8'};return{n:`${c.emoji} ${c.name}`,v,c:c.color}}).sort((p,q)=>q.v-p.v),wt=wr.reduce((s,r)=>s+r.v,0);
 if(ch.wd){ch.wd.destroy();ch.wd=null}
 const wc=$('x2-wd');if(wc){wc.parentElement.style.display=wt?'':'none';if(wt)ch.wd=new Chart(wc,{type:'doughnut',data:{labels:wr.map(r=>r.n),datasets:[{data:wr.map(r=>r.v),backgroundColor:wr.map(r=>r.c),borderWidth:2,borderColor:'#fff'}]},options:{responsive:true,maintainAspectRatio:true,cutout:'66%',plugins:{legend:{display:false}}}})}
 const wl=$('x2-wd-leg');if(wl)wl.innerHTML=wt?wr.map(r=>`<div class="flex justify-between text-xs py-0.5"><span class="flex items-center gap-2"><i class="w-2.5 h-2.5 rounded-full inline-block" style="background:${r.c}"></i>${r.n}</span><span class="font-num"><b>${formatTHB(r.v)}</b> <span class="text-slate-400">(${Math.round(r.v/wt*100)}%)</span></span></div>`).join(''):'<p class="text-center text-xs text-slate-400 py-4">ยังไม่มีรายจ่ายในสัปดาห์นี้</p>';
 const w=$('tx-wallet');if(w){const v=w.value;w.innerHTML=x.wallets.map(k=>`<option value="${k.id}">${k.emoji} ${esc(k.name)}</option>`).join('');if(v&&x.wallets.some(k=>k.id===v))w.value=v}}
const oR=window.renderAll;window.renderAll=function(){oR();render()};

/* ประวัติทีละวัน */
let day=getTodayStr();
const addD=(t,n)=>{const d=new Date(t+'T12:00:00');d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
window.x2SetDay=v=>{day=v||getTodayStr();const ym=day.slice(0,7);if(ym!==state.selectedMonthFilter&&state.transactions.some(t=>t.date===day))state.selectedMonthFilter=ym;renderAll()};
window.x2Day=n=>x2SetDay(addD(day,n));
const oH2=window.renderHistoryList;
window.renderHistoryList=function(){oH2();const L=$('transaction-list'),inp=$('x2-day');if(inp)inp.value=day;if(!L)return;
 const want=formatThaiDateShort(day);let inc=0,exp=0,n=0;
 [...L.children].forEach(r=>{const sp=r.querySelectorAll('.text-xs span'),am=r.querySelector('.font-num');if(sp.length<3||!am)return;
  if(sp[2].textContent.trim()!==want){r.remove();return}
  const dl=r.querySelector('button[onclick^="confirmDeleteTx"]'),tid=dl&&(dl.getAttribute('onclick').match(/'(.+?)'/)||[])[1],tr=state.transactions.find(v=>v.id===tid);
  {const pv=dl&&dl.previousElementSibling;if(pv&&pv.textContent==='✏️')pv.onclick=()=>x2Edit(tid)}
  if(tr&&tr.type==='transfer'){am.textContent='⇄ '+formatTHB(tr.amount);am.className='font-num font-bold text-sm text-slate-500 mr-1';sp[0].textContent='โอน '+wn(tr.walletId)+' → '+wn(tr.toWallet);sp[1].style.display='none';sp[2].style.display='none';n++;return}
  const tx=am.textContent,v=parseFloat(tx.replace(/[^0-9.]/g,''))||0;sp[1].style.display='none';sp[2].style.display='none';n++;if(tx.trim().startsWith('-'))exp+=v;else inc+=v});
 const sm=$('x2-daysum');if(sm)sm.innerHTML=`<b>📅 ${want}${day===getTodayStr()?' (วันนี้)':''}</b>`+(n?` • ${n} รายการ${exp?` • <span class="text-rose-600 font-bold">จ่าย ${formatTHB(exp)}</span>`:''}${inc?` • <span class="text-emerald-600 font-bold">รับ ${formatTHB(inc)}</span>`:''}`:' • ไม่มีรายการ');
 $('transaction-empty').classList.toggle('hidden',n>0)};

/* รูปสลิปเก็บใน IndexedDB */
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('wallet_slips',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const idbPut=async(k,v)=>{const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error)})};
const idbGet=async k=>{try{const d=await idb();return await new Promise(res=>{const r=d.transaction('s').objectStore('s').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)})}catch(e){return null}};
let packing=false;
async function packSlips(){if(packing)return;packing=true;let ch=false;
 try{for(const t of state.transactions){const u=t.slipDataUrl;if(u&&u.startsWith('data:')){await idbPut(t.id,u);if(t.slipDataUrl===u){t.slipDataUrl='idb:'+t.id;ch=true}}}}catch(e){}
 packing=false;if(ch)oS()}
window.openSlipViewer=async id=>{const t=state.transactions.find(v=>v.id===id);if(!t||!t.slipDataUrl)return;let u=t.slipDataUrl;if(u.startsWith('idb:'))u=await idbGet(u.slice(4));if(!u){showToast('ไม่พบรูปสลิป','error');return}$('modal-slip-img').src=u;openModal('modal-slip-view')};

/* สำรอง/กู้คืนครบทุกส่วน + CSV มีกระเป๋า */
const dl=(n,c,t)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c],{type:t}));a.download=n;a.click()};
window.exBackup=async()=>{const slips={};for(const t of state.transactions)if(t.slipDataUrl&&t.slipDataUrl.startsWith('idb:')){const u=await idbGet(t.id);if(u)slips[t.id]=u}
 let e1={};try{e1=JSON.parse(localStorage.getItem('wallet_extras_v1')||'{}')}catch(_){}
 dl(`wallet-backup-${getTodayStr()}.json`,JSON.stringify({v:2,monthlyBudget:state.monthlyBudget,categories:state.categories,transactions:state.transactions,extras:e1,extras2:x,slips}),'application/json');
 x.lastBackup=Date.now();save();showToast('สำรองข้อมูลครบทุกส่วนแล้ว')};
window.exRestore=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.transactions)||!Array.isArray(d.categories))throw 0;
 showConfirm('กู้คืนข้อมูล',`จะแทนที่ข้อมูลทั้งหมดด้วยไฟล์สำรอง (${d.transactions.length} รายการ) ยืนยันหรือไม่?`,async()=>{
  for(const k in(d.slips||{}))await idbPut(k,d.slips[k]);
  localStorage.setItem(STORAGE_KEY,JSON.stringify({monthlyBudget:d.monthlyBudget||15000,categories:d.categories,transactions:d.transactions}));
  localStorage.setItem('wallet_extras_v1',JSON.stringify(d.extras||{}));if(d.extras2)localStorage.setItem(K,JSON.stringify(d.extras2));location.reload()})}catch(_){showToast('ไฟล์สำรองไม่ถูกต้อง','error')}};r.readAsText(f);e.target.value=''};
window.exportCSV=()=>{if(!state.transactions.length){showToast('ยังไม่มีรายการให้ส่งออก','error');return}
 const q=v=>`"${String(v==null?'':v).replace(/"/g,'""')}"`,H=['วันที่','เวลา','ประเภท','หมวดหมู่','กระเป๋า','จำนวนเงิน (บาท)','บันทึกเพิ่มเติม'];
 const R=state.transactions.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(t=>{const c=state.categories.find(k=>k.id===t.categoryId),tr=t.type==='transfer';
  return [q(t.date),q(t.time),q(t.type==='income'?'รายรับ':tr?'โอนระหว่างกระเป๋า':'รายจ่าย'),q(c?c.name:'ทั่วไป'),q(tr?wn(t.walletId)+' → '+wn(t.toWallet):x.wallets.some(k=>k.id===t.walletId)?wn(t.walletId):'ไม่ระบุ'),t.amount,q(t.note)].join(',')});
 dl(`expense-report-${getTodayStr()}.csv`,'\uFEFF'+[H.join(','),...R].join('\n'),'text/csv;charset=utf-8;');showToast('ส่งออกไฟล์ CSV เรียบร้อยแล้ว')};
const oE=window.exSaveEdit;window.exSaveEdit=id=>{const t=state.transactions.find(v=>v.id===id),w=$('e-wallet');if(t&&w)t.walletId=w.value;oE(id)};

window.exportWidgetJSON=()=>{const ym=getCurrentMonthStr(),m=state.transactions.filter(t=>(t.date||'').startsWith(ym)),sm=ty=>m.filter(t=>t.type===ty).reduce((s,t)=>s+ +t.amount,0),inc=sm('income'),exp=sm('expense'),bud=+state.monthlyBudget||0,un=unB(),ws=x.wallets.map(w=>({name:w.name,balance:bal(w.id)}));if(un)ws.push({name:'ไม่ระบุ',balance:un});
 dl('expense_widget.json',JSON.stringify({balance:ws.reduce((t,w)=>t+w.balance,0),income:inc,expense:exp,budget:bud,remaining:bud-exp,wallets:ws,updatedAt:new Date().toISOString()},null,2),'application/json');showToast('ดาวน์โหลด expense_widget.json แล้ว')};

/* ตรวจธนาคารจากสลิป -> เลือกกระเป๋าอัตโนมัติ */
const BK=[/scb|s\.c\.b|ไทย ?พาณ|siam commercial/i,/ktb|krungthai|กรุงไทย/i,/kbank|kasikorn|กสิกร|k plus/i,/bbl|bangkok bank|ธนาคารกรุงเทพ/i,/ttb|ทหารไทย|ธนชาต/i,/krungsri|กรุงศรี/i,/gsb|ออมสิน/i,/true ?money|ทรูมันนี่/i];
const senderBank=raw=>{const to=raw.search(/ไปยัง|ผู้รับ|\bto\b/i);let best=-1,bi=1e9;BK.forEach((re,i)=>{const m=re.exec(raw);if(m&&(to<0||m.index<to)&&m.index<bi){bi=m.index;best=i}});return best};
const slipHue=url=>new Promise(res=>{if(!url)return res(null);const im=new Image();im.onerror=()=>res(null);im.onload=()=>{const W=60,H=Math.max(5,Math.round(im.height/im.width*W)),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(im,0,0,W,H);
 const d=g.getImageData(0,0,W,Math.max(1,Math.round(H*.2))).data;let R=0,G=0,B=0,n=0;for(let i=0;i<d.length;i+=4){const mx=Math.max(d[i],d[i+1],d[i+2]),mn=Math.min(d[i],d[i+1],d[i+2]);if(mx-mn>50){R+=d[i];G+=d[i+1];B+=d[i+2];n++}}
 if(n<W*3)return res(null);R/=n;G/=n;B/=n;const mx=Math.max(R,G,B),dl=mx-Math.min(R,G,B);let h=mx===R?((G-B)/dl)%6:mx===G?(B-R)/dl+2:(R-G)/dl+4;res((h*60+360)%360)};im.src=url});
window.x2PW=v=>{const f=$('tx-wallet');if(f)f.value=v};
window.x2RenW=id=>{const w=x.wallets.find(k=>k.id===id);if(!w)return;const n=prompt('ชื่อกระเป๋า',w.name);if(!n||!n.trim())return;w.name=n.trim();
 Object.keys(x.transfers).forEach(k=>{if(x.transfers[k]===id){const c=state.categories.find(v=>v.id===k);if(c)c.name=w.name}});save();saveState();renderAll();x2Wallets()};
const oUp2=window.handleSlipUpload;
window.handleSlipUpload=async function(e,share){await oUp2(e,share);if(!state.currentSlipDataUrl)return;
 const raw=$('ocr-raw-text').textContent||'',b=senderBank(raw),sel=$('tx-wallet');if(!sel)return;let w=b>=0&&x.wallets.find(k=>BK[b].test(k.name)),how='';
 if(!w){const h=await slipHue(state.currentSlipDataUrl);if(h!==null&&h>=245&&h<=300){w=x.wallets.find(k=>BK[0].test(k.name));how=' (ดูจากสีสลิป)'}}
 if(w){sel.value=w.id;showToast(`🏦 ตรวจพบสลิป ${w.name}${how} เลือกกระเป๋าให้แล้ว`)}else if(share)showToast('ไม่แน่ใจว่าสลิปของธนาคารไหน กรุณาเลือกกระเป๋าเอง','error');
 const pa=$('p-amt');if(share&&pa&&!$('p-wallet'))pa.insertAdjacentHTML('afterend',`<select id="p-wallet" class="${I}" onchange="x2PW(this.value)">${x.wallets.map(k=>`<option value="${k.id}" ${k.id===sel.value?'selected':''}>${k.emoji} ${esc(k.name)}</option>`).join('')}</select>`)};

/* แจ้งเวอร์ชันใหม่ */
function upBanner(){if($('x2-up'))return;const b=document.createElement('div');b.id='x2-up';b.style.cssText='position:fixed;left:12px;right:12px;bottom:4.5rem;z-index:60';b.innerHTML='<button class="w-full py-3 rounded-2xl bg-slate-900 text-white font-semibold shadow-lg">🔄 มีเวอร์ชันใหม่ แตะเพื่ออัปเดต</button>';b.onclick=()=>location.reload();document.body.appendChild(b)}
if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller,chk=()=>navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>0);
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)upBanner()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});chk()}

/* หน้าแก้ไขรายการ (มีกระเป๋า + แก้รายการโอนได้) */
window.x2Edit=id=>{const t=state.transactions.find(v=>v.id===id);if(!t)return;const tr=t.type==='transfer';
 const wo=sel=>`<option value="">ไม่ระบุกระเป๋า</option>`+x.wallets.map(w=>`<option value="${w.id}" ${w.id===sel?'selected':''}>${w.emoji} ${esc(w.name)}</option>`).join('');
 open('x2-e',(tr?`<p class="text-xs text-slate-500">รายการโอนระหว่างกระเป๋า</p>`:`<select id="x-ty" class="${I}" onchange="x2ECat()"><option value="expense" ${t.type==='expense'?'selected':''}>รายจ่าย (-)</option><option value="income" ${t.type==='income'?'selected':''}>รายรับ (+)</option></select>`)+
 `<input id="x-am" type="number" step="any" class="${I}" value="${t.amount}"><input id="x-dt" type="date" class="${I}" value="${t.date}">`+
 (tr?`<label class="text-xs text-slate-500">จากกระเป๋า</label><select id="x-wf" class="${I}">${wo(t.walletId)}</select><label class="text-xs text-slate-500">เข้ากระเป๋า</label><select id="x-wt" class="${I}">${wo(t.toWallet)}</select>`:`<select id="x-ct" class="${I}"></select><label class="text-xs text-slate-500">กระเป๋า</label><select id="x-wf" class="${I}">${wo(t.walletId)}</select>`)+
 `<input id="x-nt" class="${I}" value="${esc(t.note)}" placeholder="บันทึกเพิ่มเติม"><button onclick="x2SaveE('${id}')" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold">บันทึกการแก้ไข</button>`);
 if(!tr)x2ECat(t.categoryId)};
window.x2ECat=c=>{const ty=$('x-ty').value;$('x-ct').innerHTML=state.categories.filter(k=>k.type===ty).map(k=>`<option value="${k.id}">${k.emoji} ${k.name}</option>`).join('');if(typeof c==='string')$('x-ct').value=c};
window.x2SaveE=id=>{const t=state.transactions.find(v=>v.id===id),a=parseFloat($('x-am').value),d=$('x-dt').value,wf=$('x-wf').value||undefined;if(!t||!(a>0)||!d){showToast('ข้อมูลไม่ครบ','error');return}
 if(t.type==='transfer'){const wt=$('x-wt').value;if(!wf||!wt||wf===wt){showToast('เลือกกระเป๋าต้นทางและปลายทางที่ต่างกัน','error');return}t.toWallet=wt}else{t.type=$('x-ty').value;t.categoryId=$('x-ct').value}
 t.amount=a;t.date=d;t.note=$('x-nt').value.trim();t.walletId=wf;saveState();closeModal('x2-e');renderAll();showToast('แก้ไขรายการแล้ว')};

addEventListener('DOMContentLoaded',()=>{
 [['x2-e','✏️ แก้ไขรายการ'],['x2-w','👛 กระเป๋า']].forEach(a=>mk(...a));
 const box=document.createElement('section');box.id='x2-box';box.className='bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3';
 document.querySelector('main section').insertAdjacentElement('afterend',box);
 $('chart-legend-list').insertAdjacentHTML('afterend','<div class="pt-3 border-t border-slate-100"><p class="text-xs font-bold text-slate-500 mb-2">🍩 สัดส่วนรายจ่ายรายสัปดาห์ <span id="x2-wk-label" class="font-normal"></span></p><div class="w-48 mx-auto aspect-square"><canvas id="x2-wd"></canvas></div><div id="x2-wd-leg" class="mt-2"></div></div>');
 ($('cat-budget-box')||$('chart-legend-list')).insertAdjacentHTML('afterend','<div class="pt-3 border-t border-slate-100 space-y-5">'+[['x2-cd','📊 รายวัน (เดือนนี้)'],['x2-cw','📊 รายสัปดาห์นี้ จันทร์–อาทิตย์ (รับ/ใช้วันไหนบ้าง)'],['x2-chart','📊 รายเดือน (6 เดือนล่าสุด)']].map(a=>`<div><p class="text-xs font-bold text-slate-500 mb-2">${a[1]}</p><div class="h-44"><canvas id="${a[0]}"></canvas></div></div>`).join('')+'</div>');
 $('tx-note').parentElement.insertAdjacentHTML('beforebegin',`<div><label class="block text-xs font-semibold text-slate-600 mb-1">กระเป๋า</label><select id="tx-wallet" class="${I}"></select></div>`);
 const sb=document.querySelector('#modal-settings .border-t'),ST='w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-left text-sm font-semibold text-slate-700 block';
 if(sb)sb.insertAdjacentHTML('afterbegin',`<button id="x2-pin-btn" onclick="closeModal('modal-settings');x2Pin()" class="${ST}">🔒 ตั้ง PIN</button><button onclick="x2Dark()" class="${ST}">🌙 สลับโหมดมืด</button>`);
 {const h=$('transaction-list').closest('section'),t=h.querySelector('h2'),p=h.querySelector('p');if(t)t.textContent='ประวัติรายวัน';if(p)p.textContent='ดูทีละวัน กดลูกศรหรือเลือกวันที่เพื่อดูย้อนหลัง แตะ ✏️ เพื่อแก้ไข';
  $('transaction-list').insertAdjacentHTML('beforebegin',`<div class="flex items-center gap-2 mb-2"><button onclick="x2Day(-1)" class="${BT}">‹</button><input id="x2-day" type="date" onchange="x2SetDay(this.value)" class="${I} flex-1 text-center"><button onclick="x2Day(1)" class="${BT}">›</button><button onclick="x2SetDay('')" class="${BT}">วันนี้</button></div><p id="x2-daysum" class="text-xs text-slate-600 mb-1"></p>`);
  const fm=$('filter-month');if(fm)fm.style.display='none'}
 new MutationObserver(()=>{const b=$('m-edit-b'),sv=b&&b.querySelector('button[onclick^="exSaveEdit"]');if(!sv||$('e-wallet'))return;
  const id=(sv.getAttribute('onclick').match(/'(.+?)'/)||[])[1],t=state.transactions.find(v=>v.id===id);
  sv.insertAdjacentHTML('beforebegin',`<select id="e-wallet" class="${I}"><option value="">ไม่ระบุกระเป๋า</option>${x.wallets.map(w=>`<option value="${w.id}">${w.emoji} ${esc(w.name)}</option>`).join('')}</select>`);if(t&&t.walletId)$('e-wallet').value=t.walletId}).observe($('m-edit-b'),{childList:true});
 if(!x.lastBackup){x.lastBackup=Date.now();save()}
 if(Date.now()-x.lastBackup>6048e5&&x.nag!==getTodayStr()){x.nag=getTodayStr();save();setTimeout(()=>showToast('⏰ ยังไม่ได้สำรองข้อมูลเกิน 7 วัน ไปที่ ⚙️ → สำรองข้อมูล','error'),1500)}
 packSlips();
 buildPager();lastN=state.transactions.length;renderAll();
 const a=new URLSearchParams(location.search).get('action');
 if(a){history.replaceState(null,'',location.pathname);setTimeout(()=>{if(a==='scan'&&$('slip-file-input'))$('slip-file-input').click();else{$('tx-amount').scrollIntoView({block:'center'});$('tx-amount').focus()}},400)}
});
})();
