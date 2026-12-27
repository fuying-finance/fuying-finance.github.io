/* 賦盈 財務系統 試用版：三個角色＝三區、兩條鏈、科目表可改、單據入帳、月結（折舊＋匯率重估）、範例月報＋今年的帳（分錄 → 三大表）
   先存在瀏覽器，再自動存到雲端（cloud.js）；每位試用者一組代碼。 */
(function(){
const AC={'600020':'進口採購','210103':'應付帳款 USD','110204':'B 銀行 USD','600102':'原料耗用','110701':'原料存貨','510101':'外銷收入','110403':'應收帳款 USD'};
const UN={S:'業務',C:'關務',P:'採購',W:'倉庫／生管',H:'人資',G:'總務／工務',T:'財務出納',A:'會計規則'};
const CHAIN={'600020':'buy','210103':'buy','110701':'buy','600102':'buy','510101':'sell','110403':'sell','110204':'both'};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f1=v=>(Math.round(v*10)/10).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1});
const LINE_URL='';
const QR='';
const CAT=[null,{n:'原材料',u:'原材料採購',line:'① 原材料'},{n:'總工務',u:'總工務採購',line:'② 總工務'},{n:'委外生管',u:'外發加工、生管',line:'③ 外發加工'}];
const MODS=[{"id":"A1","c":1,"n":"進口原料","u":"P","ln":0,"tmp":0,"d":["採購單 PO","進口報單 PIB","進口 Invoice"],"k":["PO、PIB、Invoice 三張金額一致才入帳","缺 PIB 就退回"],"to":"採購鏈第 1 站：入庫＋報單","ac":["600020","210102"]},{"id":"A2","c":1,"n":"本地原料、輔料","u":"P","ln":1,"tmp":0,"d":["廠商請款單（可含多筆帳）","報價單","ERP 應付明細 Excel"],"k":["請款 × 報價 × ERP 三方比對","單價或數量不符就亮紅燈"],"to":"應付帳款，再到採購鏈第 2 站：付款","ac":["600010","210101","610201","610202","610203","610206","600201","110607"]},{"id":"A3","c":1,"n":"包材、模具","u":"P","ln":1,"tmp":0,"d":["廠商請款單","報價單","ERP 應付明細 Excel"],"k":["請款 × 報價 × ERP 三方比對","單價或數量不符就亮紅燈"],"to":"製造費用（包裝、模具）","ac":["610301","610305","610306","610205"]},{"id":"A4","c":1,"n":"進口報關費","u":"C","ln":0,"tmp":0,"d":["報關行帳單","進口報單 PIB","預繳稅單"],"k":["帳單金額和 PIB 稅費一致","預繳稅記到預付稅款"],"to":"進口費用、預付稅款","ac":["600202","620103","620104","110603","110113","610303"]},{"id":"A5","c":1,"n":"入庫、退貨、盤點","u":"W","ln":0,"tmp":0,"d":["入庫單","退貨單","月底盤點表"],"k":["入庫數量和 PO 一致","盤點差異產生調整分錄"],"to":"採購鏈第 1 站入庫、第 4 站盤點","ac":["600900"]},{"id":"B1","c":2,"n":"水電、租金、伙食宿舍","u":"G","ln":1,"tmp":0,"d":["支出單","當期帳單"],"k":["各項加總＝總額","缺帳單就退回","核准沒簽就標紅旗"],"to":"製造費用、管理費用","ac":["610601","610602","620301","620302","620303","620201","630308","630304"]},{"id":"B2","c":2,"n":"維修、修繕","u":"G","ln":1,"tmp":0,"d":["支出單","維修單","每一項的原始收據"],"k":["各項加總＝總額","收據張數要等於項目數","核准沒簽就標紅旗"],"to":"維修費、應付承包商","ac":["610402","610403","610404","610401","620701","620702","210303"]},{"id":"B3","c":2,"n":"辦公、差旅、雜支","u":"G","ln":1,"tmp":0,"d":["支出單","每一項的原始收據"],"k":["各項加總＝總額","收據張數要等於項目數","核准沒簽就標紅旗"],"to":"管理費用","ac":["630301","630302","630303","630306","630402","620401","620402","620501","630305","630401","620101","620102","610308","130101","130102"]},{"id":"B4","c":2,"n":"設備、工程、資產","u":"G","ln":1,"tmp":0,"d":["支出單","合約或報價","驗收單"],"k":["驗收簽名齊全才入資產","各項加總＝總額"],"to":"固定資產，之後每月自動折舊","ac":["120401","120301","130201","120501","120601","120101","120201","120701","110802","710201"]},{"id":"B5","c":2,"n":"顧問、服務、廣告","u":"G","ln":1,"tmp":0,"d":["支出單","服務合約","請款單或收據"],"k":["金額和合約一致","核准沒簽就標紅旗"],"to":"管理費用（顧問、服務）","ac":["630201","630202","630203","620601"]},{"id":"B6","c":2,"n":"薪資、保險","u":"H","ln":0,"tmp":1,"d":["薪資表","BPJS 繳款單","獎金表"],"k":["薪資表合計＝銀行轉帳總額","BPJS 繳款單金額一致"],"to":"直接人工、間接薪資、應付薪資","ac":["110502","210202","210301","210302","610101","610102","630101","630102","630103","630104","630105","630106","630107"]},{"id":"B7","c":2,"n":"銀行、零用金、公司文件","u":"T","ln":0,"tmp":1,"d":["銀行對帳單 PDF 或 Excel","零用金收支單","借款合約、稅單"],"k":["對帳單逐筆對到系統的收付款","零用金餘額不可以是負的"],"to":"兩條鏈最後一站：銀行對帳","ac":["110101","110111","110112","110201","110202","110203","110204","110205","110206","110207","110301","110501","110605","210304","220201","710101","710299","810101","310101","310201","810201"]},{"id":"C1","c":3,"n":"外發加工","u":"P","ln":1,"tmp":0,"d":["支出單","外發加工單","加工廠請款單或收據"],"k":["外發數量 × 單價＝請款金額","缺收據就退回"],"to":"外包加工費","ac":["610207","610302","610304","210203"]},{"id":"C2","c":3,"n":"裁斷、報工","u":"W","ln":1,"tmp":0,"d":["支出單","裁斷報工單或外包裁斷單"],"k":["報工數量 × 單價＝請款金額","缺單據就退回"],"to":"裁斷費","ac":["610204"]},{"id":"C3","c":3,"n":"出貨、出口報關","u":"C","ln":0,"tmp":1,"d":["出貨單","出口報單 PEB","貨代帳單"],"k":["出貨單和 PEB 數量一致"],"to":"銷貨鏈第 1、2 站：出貨、報單","ac":["610307","110114"]},{"id":"C4","c":3,"n":"Invoice、收款","u":"S","ln":0,"tmp":1,"d":["外銷 Invoice","內銷發票","收款單"],"k":["Invoice 金額＝PEB 金額才開票","收款要對到 Invoice"],"to":"銷貨鏈第 2、3 站：開票、收款","ac":["510101","510102","110401","110402","510201","220101","210206","510202"]}];
const INBOX=()=>({src:'範例資料',cases:[
 {amt:318400000,id:'A-1222-002',t:'12-22 10:41',name:'採購甲',unit:'原材料採購',cat:1,st:'完成',light:'🔴',issues:'第 3 筆單價和報價不同',n:6,fin:'待確認'},
 {amt:9800000,id:'B-1222-003',t:'12-22 14:20',name:'總務乙',unit:'總工務採購',cat:2,st:'完成',light:'🔴',issues:'缺原始收據 0/2',n:1,fin:'待確認'},
 {amt:0,id:'C-1222-001',t:'12-22 13:02',name:'外發丙',unit:'外發加工',cat:3,st:'上傳中',light:'',issues:'',n:2,fin:'待確認'},
 {amt:15600000,id:'B-1222-002',t:'12-22 11:32',name:'總務乙',unit:'總工務採購',cat:2,st:'完成',light:'🟡',issues:'核准欄未簽',n:3,fin:'待確認'},
 {amt:248500000,id:'A-1222-001',t:'12-22 09:05',name:'採購甲',unit:'原材料採購',cat:1,st:'完成',light:'🟢',issues:'',n:5,fin:'確認無誤'},
 {amt:23800000,id:'B-1222-001',t:'12-22 08:50',name:'總務乙',unit:'總工務採購',cat:2,st:'完成',light:'🟢',issues:'',n:4,fin:'待確認'},
 {amt:12400000,id:'B-1221-004',t:'12-21 16:10',name:'工務丁',unit:'總工務採購',cat:2,st:'完成',light:'🟢',issues:'',n:2,fin:'已入 ERP'},
 {amt:86200000,id:'C-1221-002',t:'12-21 15:44',name:'外發丙',unit:'外發加工',cat:3,st:'完成',light:'🟢',issues:'',n:3,fin:'待確認'},
 {amt:74200000,id:'A-1221-003',t:'12-21 10:18',name:'採購甲',unit:'原材料採購',cat:1,st:'完成',light:'🟡',issues:'日期看不清',n:6,fin:'待確認'}]});
const CLS={CASH:['現金與銀行','A'],CA:['流動資產','A'],FA:['固定資產','A'],OA:['其他資產','A'],CL:['短期負債','L'],LL:['長期負債','L'],EQ:['資本','E'],RE:['累積盈虧','E'],NI:['本期損益（系統算）','E'],REV:['營收','P'],DC:['直接成本','P'],MF:['製造費用','P'],OP:['營業費用','P'],GA:['管理費用','P'],OT:['營業外收支','P'],TAX:['所得稅','P']};
const clsOf=c=>{c=String(c);const a=c.slice(0,2),b=c.slice(0,4);return /^110[123]$/.test(b)?'CASH':a==='11'?'CA':a==='12'?'FA':a==='13'?'OA':a==='21'?'CL':a==='22'?'LL':a==='31'?'EQ':/^3[234]$/.test(a)?'RE':a==='51'?'REV':a==='60'||b==='6101'?'DC':a==='61'?'MF':a==='62'?'OP':a==='63'?'GA':a==='91'?'TAX':'OT'};
const SEED=()=>({
 receipts:[
  {id:'R1',date:'12/02',po:'PO-2612-011',pib:'PIB-000812',vendor:'皮料供應商 A',item:'皮料 1,200 碼',amt:486.0,st:'待入庫'},
  {id:'R2',date:'12/03',po:'PO-2612-014',pib:'PIB-000820',vendor:'網布供應商 B',item:'網布 2,000 碼',amt:212.5,st:'待入庫'},
  {id:'R3',date:'12/05',po:'PO-2612-019',pib:'PIB-000833',vendor:'發泡供應商 C',item:'EVA 發泡片 900 張',amt:318.4,st:'待入庫'},
  {id:'R4',date:'12/08',po:'PO-2612-023',pib:'PIB-000841',vendor:'鞋帶供應商 D',item:'鞋帶 60,000 雙',amt:74.2,st:'待入庫'},
  {id:'R5',date:'12/10',po:'PO-2612-027',pib:'PIB-000856',vendor:'大底供應商 E',item:'橡膠大底 8,000 雙',amt:529.9,st:'待入庫'}],
 payments:[],
 bank:[
  {id:'B1',date:'12/18',desc:'TT 皮料供應商 A',amt:486.0,match:''},
  {id:'B2',date:'12/18',desc:'TT 網布供應商 B',amt:212.5,match:''},
  {id:'B3',date:'12/20',desc:'TT 發泡供應商 C',amt:318.4,match:''},
  {id:'B4',date:'12/22',desc:'TT 鞋帶供應商 D',amt:74.2,match:''},
  {id:'B5',date:'12/23',desc:'TT 大底供應商 E',amt:529.9,match:''}],
 sales:[
  {id:'S1',date:'12/04',so:'SO-2612-101',dn:'DN-2612-201',peb:'PEB-300101',inv:'INV-2612-001',cust:'品牌客戶 A',item:'跑鞋 6,000 雙',amt:812.0,st:'待出貨'},
  {id:'S2',date:'12/06',so:'SO-2612-104',dn:'DN-2612-207',peb:'PEB-300118',inv:'INV-2612-002',cust:'品牌客戶 B',item:'訓練鞋 4,500 雙',amt:598.5,st:'待出貨'},
  {id:'S3',date:'12/09',so:'SO-2612-109',dn:'DN-2612-215',peb:'PEB-300126',inv:'INV-2612-003',cust:'品牌客戶 A',item:'童鞋 8,000 雙',amt:436.8,st:'待出貨'},
  {id:'S4',date:'12/12',so:'SO-2612-113',dn:'DN-2612-222',peb:'PEB-300139',inv:'INV-2612-004',cust:'品牌客戶 C',item:'休閒鞋 3,200 雙',amt:367.2,st:'待出貨'},
  {id:'S5',date:'12/15',so:'SO-2612-118',dn:'DN-2612-230',peb:'PEB-300147',inv:'INV-2612-005',cust:'品牌客戶 B',item:'足球鞋 2,800 雙',amt:705.6,st:'待出貨'}],
 collects:[],
 bankin:[
  {id:'I1',date:'12/26',desc:'TT IN 品牌客戶 A',amt:812.0,match:''},
  {id:'I2',date:'12/27',desc:'TT IN 品牌客戶 B',amt:598.5,match:''},
  {id:'I3',date:'12/28',desc:'TT IN 品牌客戶 A',amt:436.8,match:''},
  {id:'I4',date:'12/29',desc:'TT IN 品牌客戶 C',amt:367.2,match:''},
  {id:'I5',date:'12/30',desc:'TT IN 品牌客戶 B',amt:705.6,match:''}],
 journal:[],
 count:[{id:'C1',period:'2026-12',open:2400.0,issue:1350.0,actual:'',adj:''}]
});
function mock(){
 const K='fy-ledger1';let db;try{db=JSON.parse(localStorage.getItem(K)||'null')}catch(e){}
 if(!db)db=SEED();db.accounts=db.accounts||[];db.close=db.close||[];
 const keep=()=>{try{localStorage.setItem(K,JSON.stringify(db))}catch(e){}};
 const w=x=>new Promise(r=>setTimeout(()=>r(JSON.parse(JSON.stringify(x))),150));
 return{name:'模擬後端（這個瀏覽器）',
  getAll:()=>w(db),
  upsert:(tab,row)=>{const t=db[tab]=db[tab]||[],i=t.findIndex(x=>x.id===row.id);if(i<0)t.push(row);else t[i]=row;keep();return w(row)},
  reset:()=>{const a=db.accounts,c=db.close;db=SEED();db.accounts=a||[];db.close=c||[];keep();return w(db)},
  remove:(tab,id)=>{db[tab]=(db[tab]||[]).filter(x=>String(x.id)!==String(id));keep();return w(true)},
  putAll:(tab,rows)=>{db[tab]=rows;keep();return w(true)},
  addRows:(tab,rows)=>{(db[tab]=db[tab]||[]).push(...rows);keep();return w(true)},
  removeRows:(tab,ids)=>{const s=new Set(ids.map(String));db[tab]=(db[tab]||[]).filter(x=>!s.has(String(x.id)));keep();return w(true)},
  getInbox:()=>w(INBOX()),
  getReport:()=>Promise.resolve(window.FYD_REPORT||{sheets:[],meta:[]})};
}
function gas(){
 const call=(fn,...a)=>new Promise((res,rej)=>google.script.run.withSuccessHandler(res).withFailureHandler(e=>rej(e))[fn](...a));
 const J=x=>typeof x==='string'?JSON.parse(x):x;
 return{name:'Google Sheet',getAll:()=>call('getAll').then(J),upsert:(t,r)=>call('upsert',t,r),reset:()=>call('resetDemo').then(J),getReport:()=>call('getReport').then(J),getInbox:()=>call('getInbox').then(J),remove:(t,id)=>call('removeRow',t,String(id)),putAll:(t,rows)=>call('putAll',t,rows),addRows:(t,rows)=>call('addRows',t,rows),removeRows:(t,ids)=>call('removeRows',t,ids.map(String))};
}
const CSS=`.lg{display:flex;flex-direction:column;gap:8px;height:100%;min-height:0}.lg>.lgb{flex:1;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:12px;min-height:0}
.lg *{box-sizing:border-box;min-width:0}
.lg .cl{display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden}
.lg .fw{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;flex:none}.lg .fw button[data-s="4"]{display:none}
.lg .fw button{border:1px solid var(--line,#2a2620);border-radius:10px;padding:6px 8px;text-align:left;background:#0f0e0c;color:inherit;font:inherit;cursor:pointer;min-height:44px}
.lg .fw button b{display:block;font:800 13px Inter,sans-serif;color:var(--g1,#f5d27a)}
.lg .fw button span{font-size:12px;font-weight:700}
.lg .fw button i{display:block;font-style:normal;font-size:11px;color:var(--mut,#b9b2a3)}
.lg .fw button.on{border-color:var(--g1,#f5d27a);background:#1d1707;box-shadow:0 0 0 1px var(--g1,#f5d27a) inset}
.lg .pn{flex:1;min-height:0;border:1px solid var(--line,#2a2620);border-radius:12px;background:#121110;padding:8px 10px;display:flex;flex-direction:column;gap:6px;overflow:hidden}
.lg .rw{display:grid;grid-template-columns:3.2em minmax(0,1.3fr) minmax(0,1fr) 4.6em 5.6em;gap:6px;align-items:center;font-size:12.5px;padding:3px 4px;border-bottom:1px solid #1d1b17;min-height:34px}
.lg .rw.h{color:var(--mut,#b9b2a3);font-size:11px;min-height:22px}
.lg .rw .n,.lg .n{font-family:Inter,sans-serif;font-variant-numeric:tabular-nums;text-align:right}
.lg .sm{font-size:11px;color:var(--mut,#b9b2a3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lg .z{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lg .bt{border:1px solid var(--g3,#8a6a2a);border-radius:999px;padding:3px 8px;font:inherit;font-size:12px;color:var(--g1,#f5d27a);background:none;cursor:pointer;min-height:30px;white-space:nowrap}
.lg .bt:hover{background:#1f1909}.lg .bt:disabled{opacity:.4;cursor:default}
.lg .tg{font-size:11px;padding:2px 7px;border-radius:999px;white-space:nowrap;text-align:center}
.lg .t0{background:#ffffff14;color:#cfc8b8}.lg .t1{background:#6fb7ff22;color:#9ccaff}.lg .t2{background:#5fd48a22;color:#7fe0a3}.lg .t3{background:#ff6b5a22;color:#ff9a8c}
.lg .jr{display:grid;grid-template-columns:3em minmax(0,1fr) 5.2em 5.2em;gap:6px;font-size:12px;padding:3px 2px;border-bottom:1px solid #1d1b17;align-items:center}
.lg .jr.h{color:var(--mut,#b9b2a3);font-size:11px}
.lg .jr .dr{color:#9ccaff}.lg .jr .cr{color:#ffb39f}
.lg .jl{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column}
.lg .tot{display:grid;grid-template-columns:3em minmax(0,1fr) 5.2em 5.2em;gap:6px;font-size:12.5px;font-weight:700;padding-top:4px;border-top:1px solid var(--g3,#8a6a2a)}
.lg .bal{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;flex:none}
.lg .bal div{border:1px solid var(--line,#2a2620);border-radius:8px;padding:4px 8px;font-size:11px;color:var(--mut,#b9b2a3)}
.lg .bal b{display:block;font:800 15px Inter,sans-serif;color:var(--ink,#f3efe6)}
.lg .cnt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.lg .cnt label,.lg .cnt div{font-size:12px;color:var(--mut,#b9b2a3);display:flex;flex-direction:column;gap:2px}
.lg .cnt b{font:800 18px Inter,sans-serif;color:var(--ink,#f3efe6)}
.lg .cnt input{background:#0b0a09;border:1px solid var(--g3,#8a6a2a);color:var(--g1,#f5d27a);font:800 18px Inter,sans-serif;border-radius:8px;padding:4px 8px;width:100%}
.lg .vs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.lg .vs div{border:1px solid var(--line,#2a2620);border-radius:10px;padding:6px 10px;background:#0f0e0c}
.lg .vs div.on{border-color:var(--g1,#f5d27a)}
.lg .vs h4{margin:0;font-size:12px;color:var(--g2,#d4a64a)}
.lg .vs b{font:800 clamp(16px,2.2vh,24px) Inter,sans-serif}
.lg .vs p{margin:2px 0 0;font-size:11px;color:var(--mut,#b9b2a3)}
.lg .rs{flex:1;min-height:0;overflow:hidden}.lg .pgr{display:flex;gap:8px;align-items:center;justify-content:flex-end;flex:none}.lg .pgr:empty{display:none}.lg .nt{margin:0;flex:none}
.lg .c4{display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}.lg .cd{display:flex;flex-direction:column;gap:8px}.lg .cd:last-child{flex:1;min-height:0}
.lg .msg{font-size:12px;color:var(--mut,#b9b2a3);flex:none}
.lg .ok{color:#7fe0a3}.lg .bad{color:#ff9a8c}
@media not all and (min-width:900px) and (min-height:600px){.lg .nt{display:none}.lg .c4{flex-direction:row;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory}.lg .cd{flex:0 0 100%;scroll-snap-align:start;overflow:hidden}.lg .cd:last-child{flex:0 0 100%}.lg.jv .bal{display:none}.lg>.lgb{grid-template-columns:1fr}.lg .fw{grid-template-columns:repeat(5,minmax(0,1fr))}.lg .fw button[data-s="4"]{display:block}.lg .cl2{display:none}.lg.jv .cl2{display:flex}.lg.jv .cl1 .pn,.lg.jv .cl1 .msg{display:none}.lg.jv>.lgb{grid-template-rows:auto minmax(0,1fr)}.lg .fw button i{display:none}.lg .fw button{min-height:36px;padding:4px 6px}.lg .fw button span{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}.lg .cnt{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.lg .cnt b,.lg .cnt input{font-size:15px}.lg .vs p{display:none}.lg .bal b{font-size:13px}}
@media (orientation:portrait){.lg>.lgb{grid-template-columns:1fr}.lg .rw{grid-template-columns:3em minmax(0,1fr) 4.4em 5.2em}.lg .rw .hx{display:none}.lg .fw button i{display:none}}
@media (orientation:landscape) and (max-height:500px){.lg .rw.h{display:none}.lg .rw .hx{display:none}.lg .rw{grid-template-columns:3em minmax(0,1fr) 4.4em 5.2em}.lg .pn>p.sm{display:none}.lg .rw{min-height:24px!important;padding:1px 4px}.lg .rw .z br,.lg .rw .z br+.sm{display:none}.lg .pn{padding:4px 8px;gap:2px}.lg .fw button i{display:none}.lg .fw button{min-height:34px;padding:3px 8px}.lg .rw{min-height:28px}.lg .bal{display:none}.lg .vs p{display:none}}
.lg .md{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;flex:none}
.lg .md button{border:1px solid var(--g3,#8a6a2a);border-radius:999px;padding:4px 10px;background:none;color:inherit;font:inherit;cursor:pointer;min-height:36px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lg .md button b{font-size:13px;font-weight:900;color:var(--g1,#f5d27a)}.lg .md button i{font-style:normal;font-size:11px;color:var(--mut,#b9b2a3);margin-left:6px}
.lg .md button.on{background:var(--g1,#f5d27a)}.lg .md button.on b,.lg .md button.on i{color:#120e05}
.lg .fw.rp{display:flex;flex-wrap:wrap;gap:4px}.lg .fw.rp button{min-height:30px;padding:3px 9px;flex:none}.lg .fw.rp button span{font-size:12px;font-weight:700}.lg .fw.rp button[data-r="plan"]{display:none}
.lg .gx{flex:1;min-height:0;overflow-x:auto;overflow-y:hidden}.lg .gt{display:flex;flex-direction:column;height:100%;min-width:max-content}.lg .gt .rs{flex:1;min-height:0;overflow:hidden}
.lg .gr{display:grid;gap:4px;font-size:12px;padding:3px 6px;border-bottom:1px solid #1d1b17;min-height:26px;align-items:center;border-left:3px solid transparent}
.lg .gr span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lg .gr .n{text-align:right;font-family:Inter,sans-serif;font-variant-numeric:tabular-nums}
.lg .gh{color:var(--mut,#b9b2a3);font-size:11px;border-bottom:1px solid var(--g3,#8a6a2a)}
.lg .gr.sT{font-weight:700;color:var(--g1,#f5d27a);background:#15120a}
.lg .gr.sC{border-left-color:#f5d27a}.lg .gr.sD{border-left-color:#5fd48a}.lg .gr.sR{border-left-color:#6fb7ff}.lg .gr.sM{border-left-color:#ffd166}
.lg .gr .sy{color:#f5d27a;font-weight:700}
.lg .cv{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;flex:none}
.lg .cv div{border:1px solid var(--line,#2a2620);border-radius:10px;padding:5px 10px;border-top-width:3px}
.lg .cv b{display:block;font:800 clamp(18px,2.6vh,28px) Inter,sans-serif}.lg .cv span{font-size:11px;color:var(--mut,#b9b2a3)}
.lg .kC{border-top-color:#f5d27a!important;background:#f5d27a}.lg .kD{border-top-color:#5fd48a!important;background:#5fd48a}.lg .kR{border-top-color:#6fb7ff!important;background:#6fb7ff}.lg .kM{border-top-color:#ffd166!important;background:#ffd166}
.lg .cv div{background:#0f0e0c!important}
.lg .bar{display:flex;height:8px;border-radius:4px;overflow:hidden;flex:none;background:#1d1b17}.lg .bar i{display:block;height:100%}
.lg .ph{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.lg .ph b{font-size:14px}
.lg .pl{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:4px}
.lg .pr2{display:grid;grid-template-columns:1.6em minmax(0,1fr) 5em 3.6em;gap:8px;align-items:center;text-align:left;background:none;border:1px solid transparent;border-radius:8px;padding:4px 6px;color:inherit;font:inherit;font-size:12.5px;cursor:pointer;flex:none}
.lg .pr2:hover,.lg .pr2.on{border-color:var(--g3,#8a6a2a);background:#16130a}
.lg .pr2 .no{color:var(--g1,#f5d27a);font-weight:800;text-align:center}
.lg .pr2 .bw{height:8px;background:#1d1b17;border-radius:4px;overflow:hidden}.lg .pr2 .bw i{display:block;height:100%;background:#5fd48a}
@media not all and (min-width:900px) and (min-height:600px){.lg .fw.rp{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}.lg .fw.rp button[data-r="plan"]{display:block;order:-1;border-color:var(--g1,#f5d27a)}.lg .cv div{padding:3px 8px}.lg .cv span{font-size:10px}.lg .md button{min-height:32px}.lg .md button i{display:none}.lg .cv b{font-size:16px}.lg .gr{min-height:24px}}
@media (orientation:landscape) and (max-height:500px){.lg .cv,.lg .bar,.lg .ph .sm,.lg .md button i{display:none}.lg .md button{min-height:28px;padding:2px 8px}.lg .pr2{padding:2px 6px}.lg .pr2 .sm{display:none}.lg .fw.rp button{min-height:28px}}
@media not all and (min-width:900px) and (min-height:600px){.lg .ph .sm,.lg .bar{display:none}}

/* 總表 v3 */
.lg .fw.rp{flex-wrap:wrap!important;overflow:visible!important}.lg .fw.rp button.uv{border-color:var(--g3,#8a6a2a)}
.lg .rq{display:flex;gap:6px;align-items:center;flex:none;flex-wrap:wrap}
.lg .rq .mo{display:flex;align-items:center;gap:4px}.lg .rq .mo b{font:800 15px Inter,sans-serif;color:var(--g1,#f5d27a);min-width:5em;text-align:center}
.lg .bt:disabled{opacity:.3;cursor:default}.lg .bt.ex.on{background:#3a1410;border-color:#ff6b5a;color:#ffc2b8}.lg .bt.up{color:#fff;border-color:var(--g1,#f5d27a);max-width:100%;overflow:hidden;text-overflow:ellipsis}
.lg .lgd{margin-left:auto;font-size:11px;color:var(--mut,#b9b2a3);display:flex;gap:4px;align-items:center}.lg .lgd i{margin-left:6px}
.lg .lp{display:inline-block;width:10px;height:10px;border-radius:50%;flex:none}.lg .lr{background:#ff5a4a;box-shadow:0 0 6px #ff5a4a}.lg .ly{background:#ffc94a}.lg .lg2{background:#3ddc84}.lg .ln{background:#3a342a}
.lg .kp3{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:6px;flex:none}
.lg .kp3 div,.lg .kd div{border:1px solid var(--line,#2a2620);border-radius:10px;padding:4px 10px;background:#0f0e0c;display:flex;flex-direction:column;min-width:0}
.lg .kp3 span,.lg .kd span{font-size:11px;color:var(--mut,#b9b2a3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lg .kp3 b{font:800 17px Inter,sans-serif;color:var(--g1,#f5d27a);text-align:left}
.lg .rs.gcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px;align-content:start}
.lg .gc{display:flex;flex-direction:column;gap:2px;text-align:left;border:1px solid var(--line,#2a2620);border-radius:12px;padding:8px 10px;background:linear-gradient(160deg,#16130c,#0d0c0a);color:inherit;font:inherit;cursor:pointer;min-width:0}
.lg .gc:hover{border-color:var(--g1,#f5d27a)}.lg .gn{font-size:14px;font-weight:900}.lg .go{font-size:10.5px;color:var(--mut,#b9b2a3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:1.2em}
.lg .gc>b{font:800 22px Inter,sans-serif;color:var(--g1,#f5d27a);text-align:left}.lg .neg{color:#ff8a7a!important}
.lg .gl{display:flex;gap:6px;align-items:center;justify-content:space-between}.lg .gf{display:flex;gap:6px;align-items:center;font-size:11px;font-weight:700}
.lg .sb{display:inline-flex;width:56px;height:6px;border-radius:3px;overflow:hidden;background:#1d1b17;flex:none}.lg .sb i{display:block;height:100%}
.lg .ar{display:grid;grid-template-columns:12px minmax(0,1fr) 64px 4.8em 4.6em;gap:8px;align-items:center;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid #1d1b17;color:inherit;font:inherit;font-size:12.5px;padding:4px;min-height:34px;cursor:default}
.lg .ar.hk{cursor:pointer}.lg .ar.hk:hover{background:#16130a}.lg .ar .z{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lg .ar .n{text-align:right;font:700 13px Inter,sans-serif}
.lg .sc{font-size:10px;border:1px solid #3a342a;border-radius:999px;padding:0 6px;margin-left:6px;color:var(--mut,#b9b2a3);background:none!important}.lg .sc.kC{border-color:#f5d27a;color:#f5d27a}.lg .sc.kD{border-color:#5fd48a;color:#5fd48a}.lg .sc.kR{border-color:#6fb7ff;color:#6fb7ff}.lg .sc.kM{border-color:#ffd166;color:#ffd166}
.lg .dl{font:700 11px Inter,sans-serif;color:var(--mut,#b9b2a3);white-space:nowrap;text-align:right}.lg .dl.up{color:#ffd27a}.lg .dl.dn{color:#7fb8ff}
.lg .sp{flex:none;display:block}
.lg .kd{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;flex:none}.lg .kd b{font:800 clamp(18px,2.6vh,26px) Inter,sans-serif;color:var(--g1,#f5d27a);text-align:left}
.lg .pr2{grid-template-columns:12px minmax(0,1fr) auto 4.4em!important}
.lg .cvl{display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--mut,#b9b2a3);flex:none}.lg .cvl i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px}
@media (orientation:portrait),(max-width:560px){.lg .ar{grid-template-columns:12px minmax(0,1fr) 4.6em 4.2em}.lg .ar .sp{display:none}.lg .lgd{display:none}.lg .rs.gcs{grid-template-columns:repeat(2,minmax(0,1fr))}.lg .gc>b{font-size:19px}.lg .ar .z .sm,.lg .ar .z .sc{display:none}.lg .fw.rp button{min-height:28px;padding:2px 7px}.lg .fw.rp button span{font-size:11.5px}}
@media (orientation:landscape) and (max-height:500px){.lg .lgd,.lg .go,.lg .kp3 span{display:none}.lg .kp3 b{font-size:14px}.lg .rs.gcs{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:5px}.lg .gc{padding:4px 8px}.lg .gc>b{font-size:17px}.lg .gc .sp{display:none}.lg .ar{min-height:26px;padding:1px 4px}.lg .kd b{font-size:16px}.lg .fw.rp button{min-height:26px;padding:1px 7px}.lg .rq .mo b{font-size:13px}}

.lg .gc{display:flex;flex-direction:column;gap:2px;padding:6px 10px}
.lg .gc .g1{display:flex;align-items:center;gap:6px;min-width:0}.lg .gc .gn{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13.5px}
.lg .gc .bd{display:flex;align-items:center;gap:3px;font:800 11px Inter,sans-serif;color:#ffb3a8}
.lg .gc .g2{display:flex;align-items:center;gap:8px}.lg .gc .g2 b{font:800 20px Inter,sans-serif;color:var(--g1,#f5d27a);margin-right:auto}
.lg .kp3 div{flex-direction:row;align-items:baseline;gap:8px;padding:3px 10px}.lg .kp3 b{font-size:15px}
.lg .kd div{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;column-gap:6px;padding:4px 10px}.lg .kd div>span:first-child{grid-column:1/3}.lg .kd .gl{grid-column:1/3}
.lg .ar{min-height:30px;padding:2px 4px}
@media not all and (min-width:900px) and (min-height:600px){.lg .kd .sp,.lg .cvl{display:none}.lg .kd b{font-size:17px}.lg .kd div{padding:2px 8px}.lg .kd .gl{justify-content:flex-start}}
@media (orientation:portrait),(max-width:560px){.lg .gc .g2 .sp,.lg .gc .sb{display:none}.lg .gc .g2 b{font-size:17px}.lg .kp3 div{flex-direction:column;gap:0}}

@media (orientation:landscape) and (max-height:500px){.lg .fw.rp{flex-wrap:nowrap!important;gap:3px}.lg .fw.rp button{flex:1 1 auto;min-width:0;padding:1px 4px;min-height:24px}.lg .fw.rp button span{font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}.lg .kp3,.lg .nt{display:none}.lg .rq{gap:4px}.lg .rq .bt{min-height:24px;padding:1px 7px}.lg .gc{padding:3px 8px}.lg .gc .g2 b{font-size:15px}.lg .gc .gn{font-size:12px}.lg .gc .sp{display:none}}

.lg .rq .pgr.pin{margin-left:auto}.lg .rq .lgd+.pgr.pin{margin-left:6px}.lg .rq .pgr.pin .bt{min-height:26px;padding:1px 8px}
@media not all and (min-width:900px) and (min-height:600px){.lg.rpm .msg{display:none}}

@media (orientation:landscape) and (max-height:500px){.lg .kd{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.lg .kd div{padding:1px 6px}.lg .kd b{font-size:14px}.lg .kd .gl,.lg .kd i.sm{display:none}.lg .pr2{min-height:26px}}

@media not all and (min-width:900px) and (min-height:600px){.lg .kd{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.lg .kd div{padding:2px 6px}.lg .kd b{font-size:15px}.lg .kd .gl,.lg .kd i.sm{display:none}.lg .kd span{font-size:10.5px}}

.lg .gc .g2 b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lg .gc .g3{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:14px}.lg .gc .sb{width:48px}
@media (orientation:landscape) and (max-height:500px){.lg .gc .g3{display:none}}

/* 兩條鏈 v3 */
.lg .fw.fw5{grid-template-columns:repeat(5,minmax(0,1fr))}.lg .fw .fo b{color:#3ddc84}
.lg .flo{flex:1;min-height:0;display:flex;align-items:stretch;gap:4px}
.lg .sar{align-self:center;color:var(--g3,#8a6a2a);font:900 20px Inter,sans-serif;flex:none}
.lg .stg{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;border:1px solid var(--line,#2a2620);border-radius:12px;background:#0f0e0c;color:inherit;font:inherit;cursor:pointer;padding:8px 4px}
.lg .stg:hover{border-color:var(--g1,#f5d27a)}.lg .fn{font-size:13px;font-weight:900;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.lg .fu{font-size:10.5px;color:var(--mut,#b9b2a3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.lg .fb{flex:1;min-height:24px;width:70%;max-width:90px;position:relative;border-radius:8px;background:#1a1814;overflow:hidden;display:flex;align-items:flex-start;justify-content:center}
.lg .fb i{position:absolute;left:0;right:0;bottom:0;border-radius:8px 8px 0 0;transition:height .4s}
.lg .fb b{position:relative;font:900 clamp(18px,3.4vh,34px) Inter,sans-serif;margin-top:4px;text-shadow:0 1px 3px #000}
.lg .fv{font:800 13px Inter,sans-serif;color:var(--g1,#f5d27a)}
.lg .stg.qa .fb i{background:linear-gradient(#ffc94a,#b8862a)}.lg .stg.qw .fb i{background:linear-gradient(#ff6b5a,#a3301f)}.lg .stg.qw{border-color:#ff6b5a;box-shadow:0 0 12px #ff5a4a55}.lg .stg.qd .fb i{background:linear-gradient(#3ddc84,#1f7a48)}.lg .stg.qz{opacity:.55}
.lg .kfs{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:6px;flex:none}
.lg .kf{border:1px solid var(--line,#2a2620);border-radius:10px;padding:4px 10px;background:#0f0e0c;display:flex;align-items:center;gap:8px;min-width:0;color:inherit;font:inherit;text-align:left}
.lg button.kf{cursor:pointer}.lg .kf span{font-size:11px;color:var(--mut,#b9b2a3);flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lg .kf b{font:800 16px Inter,sans-serif;color:var(--g1,#f5d27a);white-space:nowrap}
.lg .rg{width:22px;height:22px;border-radius:50%;flex:none;background:conic-gradient(#3ddc84 calc(var(--p)*1%),#2a2620 0)}
.lg .dv{gap:6px}.lg .sbar{display:flex;height:22px;border-radius:6px;overflow:hidden;background:#1d1b17;flex:none}.lg .sbar i{display:block;height:100%}
.lg .dvb{display:flex;flex-direction:column;gap:5px;flex:none}.lg .dr2{display:grid;grid-template-columns:7.5em minmax(0,1fr) 5.6em;gap:8px;align-items:center;font-size:12px}.lg .dr2 .z{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lg .dr2 .n{text-align:right;font:700 12px Inter,sans-serif}
.lg .dt{position:relative;height:12px;background:#1a1814;border-radius:6px}.lg .dt em{position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:#5a5040}.lg .dt i{position:absolute;top:0;bottom:0;border-radius:6px}.lg .dt i.pos{background:#f5d27a}.lg .dt i.ngv{background:#6fb7ff}
.lg .jr2{display:grid;grid-template-columns:3em minmax(0,1fr) 4.4em;gap:6px;font-size:12px;padding:3px 0;border-bottom:1px solid #1d1b17}.lg .jr2 .z{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lg .jr2 .n{text-align:right;font-family:Inter,sans-serif}
.lg .dv .jl{flex:1;min-height:0;overflow:hidden}
@media not all and (min-width:900px) and (min-height:600px){.lg .fw.fw5{grid-template-columns:repeat(6,minmax(0,1fr))}.lg .fw .fo i{display:none}}
@media (orientation:portrait){.lg .fb i{height:auto!important}.lg .flo{flex-direction:column;gap:3px}.lg .sar{display:none}.lg .stg{flex-direction:row;padding:4px 10px;gap:8px}.lg .fn{flex:0 0 6.5em;text-align:left}.lg .fu{display:none}.lg .fb{width:auto;max-width:none;height:auto;min-height:0;align-self:stretch;align-items:center;justify-content:flex-start}.lg .fb i{top:0;bottom:0;right:auto;width:var(--w,0);border-radius:6px}.lg .fb b{font-size:16px;margin:0 0 0 8px}.lg .fv{flex:0 0 4.2em;text-align:right}.lg .kfs{grid-template-columns:repeat(2,minmax(0,1fr))}.lg .kf{padding:2px 8px}.lg .kf b{font-size:14px}}
@media (orientation:landscape) and (max-height:500px){.lg .stg{padding:3px 2px;gap:1px}.lg .fu{display:none}.lg .fb b{font-size:16px}.lg .fn{font-size:11.5px}.lg .kf{padding:1px 6px}.lg .kf b{font-size:13px}.lg .kf span{font-size:10px}.lg .rg{width:16px;height:16px}}

@media not all and (min-width:900px) and (min-height:600px){.lg.ovm .msg{display:none}.lg .dv .ph .sm,.lg .dv .cvl{display:none}.lg .dr2{font-size:11px}.lg .dvb{gap:3px}.lg .dv{gap:4px}}
@media (orientation:portrait){.lg .stg{min-height:0;padding:2px 10px}.lg .flo{gap:2px}.lg .kfs .kf:nth-child(n+3){display:none}.lg .flo+.kfs+.nt{display:none}}
@media (orientation:landscape) and (max-height:500px){.lg .dv .p1,.lg .dv .sbar{display:none}.lg .dr2 .dt{height:8px}}
@media (max-height:660px) and (orientation:portrait){.lg .stg .fn{font-size:12px}.lg .stg .fb b{font-size:14px}.lg .kfs{display:none}}

@media (orientation:landscape) and (max-height:500px){.lg .dvb{display:grid;grid-template-columns:1fr 1fr;column-gap:10px}.lg .dr2{grid-template-columns:5.5em minmax(0,1fr) 5em}}
@media (max-height:660px) and (orientation:portrait){.lg .dv .p1,.lg .dv .sbar{display:none}}

/* v5 2026 帳：年度切換、科目表、入帳 */
.lg .yrs{display:inline-flex;border:1px solid var(--g3,#8a6a2a);border-radius:999px;overflow:hidden;flex:none}
.lg .yrs button{border:0!important;border-radius:0!important;background:none;color:var(--mut,#b9b2a3);font:inherit;font-size:12px;font-weight:700;padding:2px 9px!important;min-height:26px!important;cursor:pointer;white-space:nowrap;box-shadow:none!important;flex:none!important}
.lg .yrs button[aria-pressed=true]{background:var(--g1,#f5d27a)!important;color:#120e05}
.lg .fw.rp .yrs{margin-right:4px}
.lg .sc.ky{color:#ffd98a;border-color:#8a6a2a}.lg .sc.kr{color:#ffb3a8;border-color:#ff6b5a}
.lg .fw.fac{grid-template-columns:repeat(5,minmax(0,1fr))}.lg .fw.fpo{grid-template-columns:repeat(2,minmax(0,1fr))}
.lg .fw.fac button,.lg .fw.fpo button{min-height:34px;text-align:center;font-weight:800;font-size:13px}
.lg .fw.fac button[data-s="4"],.lg .fw.fpo{display:none}
.lg .ar.acr{grid-template-columns:12px minmax(0,1fr) 7.6em 6em;cursor:pointer;min-height:34px!important}
.lg .fm{gap:8px}.lg .fm [data-bk]{display:none}.lg .fm .ph{align-items:center}
.lg .fg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px;flex:none}
.lg .fg label{display:flex;flex-direction:column;gap:2px;font-size:11.5px;color:var(--mut,#b9b2a3)}.lg .fg .w2{grid-column:1/-1}
.lg .fg input,.lg .fg select{background:#0b0a09;border:1px solid #3a342a;color:var(--ink,#f3efe6);font:600 14px Inter,"Noto Sans TC",sans-serif;border-radius:8px;padding:4px 8px;width:100%;min-height:34px}
.lg .fg input:focus,.lg .fg select:focus{outline:none;border-color:var(--g1,#f5d27a)}.lg .fg input:disabled,.lg .fg select:disabled{opacity:.55}
.lg .fg .ck{flex-direction:row;align-items:center;gap:8px;font-size:13px;color:var(--ink,#f3efe6)}.lg .fg .ck input{width:20px;min-height:20px;height:20px;flex:none;accent-color:#f5d27a}
.lg .fbt{display:flex;gap:8px;align-items:center;flex-wrap:wrap;flex:none}.lg .fbt .sm{flex:1;min-width:0}
.lg .bt.pri{background:var(--g1,#f5d27a);color:#120e05;font-weight:800;border-color:var(--g1,#f5d27a);padding:3px 18px;min-height:34px}
.lg .bt:disabled{opacity:.4;cursor:not-allowed}
.lg .zn>header .yrs{margin-left:auto}.lg .zn>header h3{flex:0 1 auto}
@media not all and (min-width:900px) and (min-height:600px){.lg .fw.fac button[data-s="4"]{display:block}.lg .fw.fpo{display:grid}.lg .fw.fac{grid-template-columns:repeat(6,minmax(0,1fr))}.lg .fw.fac button,.lg .fw.fpo button{min-height:30px;padding:2px;font-size:12px}.lg.jv .fm [data-bk]{display:inline-flex}}
@media (orientation:landscape) and (max-height:500px){.lg .fg{grid-template-columns:repeat(4,minmax(0,1fr));gap:3px 8px}.lg .fg input,.lg .fg select{min-height:26px;padding:1px 6px;font-size:13px}.lg .fg label{font-size:11px;gap:0}.lg .fg .ck{grid-column:3/5}.lg .fg .w2:not(.ck){grid-column:1/3}.lg .fm{gap:3px}.lg .fm .ajh,.lg .fm #lgaj{display:none}.lg .bt.pri{min-height:26px}.lg .fw.fac button,.lg .fw.fpo button{min-height:24px}}
@media (orientation:portrait){.lg .ar.acr{grid-template-columns:12px minmax(0,1fr) auto 5.4em}.lg .ar.acr .sm.n{display:none}.lg .rq .sc.ky{display:none}.lg .fg.fa{grid-template-columns:repeat(6,minmax(0,1fr));gap:5px 6px}.lg .fg.fa>label{grid-column:span 2}.lg .fg.fa>label:nth-child(2){grid-column:span 4}.lg .fg.fa input,.lg .fg.fa select{font-size:13px;padding:2px 5px}.lg .fg .ck{align-self:end;min-height:34px}.lg .fg .ckx{display:none}.lg .fm .ajh,.lg .fm #lgaj{display:none}}
@media (orientation:portrait) and (max-height:660px){.lg .fg input,.lg .fg select{min-height:30px;padding:2px 6px}.lg .fg{gap:4px 8px}.lg .fg label{font-size:11px;gap:1px}.lg .fm{gap:4px}.lg .fm .pis{display:none}.lg .bt.pri{min-height:30px}}

/* 試用版：自己用 LINE 傳的單據，左邊一條金線 */
.lg .ar.acr.own{border-left:3px solid var(--g1,#f5d27a);padding-left:1px}
.lg .ar.acr.own .n i{font-size:12px}
/* 試用版：沒有 LINE 條碼，不留空位 */
.lg .mdv .mk{padding-right:0!important;min-height:0!important}
/* v6 月結：折舊＋匯率重估 */
.lg .fw.fcl{grid-template-columns:repeat(2,minmax(0,1fr))}.lg .fw.fcl button{min-height:34px;text-align:center;font-weight:800;font-size:13px}.lg .fw.fcl button[data-s="4"]{display:none}
.lg .cms{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:3px;flex:none}
.lg .cms button{border:1px solid var(--line,#2a2620);border-radius:7px;background:#0f0e0c;color:var(--mut,#b9b2a3);font:800 12px Inter,sans-serif;min-height:26px;padding:0;cursor:pointer}
.lg .cms button.d1{border-color:#8a6a2a;color:#ffd98a;background:linear-gradient(180deg,#0f0e0c 55%,#4a3812 55%)}
.lg .cms button.d2{border-color:#2f8f5b;color:#8ff0b8;background:#10281b}
.lg .cms button[aria-pressed=true]{outline:2px solid var(--g1,#f5d27a);outline-offset:-2px;color:var(--ink,#f3efe6)}
.lg .rq.cq{gap:5px 8px}.lg .rq.cq .cva{font:800 16px Inter,"Noto Sans TC",sans-serif;color:var(--g1,#f5d27a);white-space:nowrap}
.lg .rt{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:var(--mut,#b9b2a3);white-space:nowrap}
.lg .rt input{width:5.4em;background:#0b0a09;border:1px solid #3a342a;color:var(--ink,#f3efe6);font:700 14px Inter,sans-serif;border-radius:8px;padding:2px 6px;min-height:28px;text-align:right}
.lg .rt input:focus{outline:none;border-color:var(--g1,#f5d27a)}.lg .rt input:disabled{opacity:.55}
.lg .ar.acr .n i{font-style:normal;font-size:11.5px;color:#ffd98a}
.lg .cmk{grid-template-columns:7em minmax(0,1fr)}
.lg .ar.acr.clr{grid-template-columns:12px minmax(0,1fr) 9.8em 6.4em}
@media (min-width:900px) and (min-height:600px){.lg .ar.clr .z{white-space:nowrap}.lg .ar.clr .z b,.lg .ar.clr .z .sm{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}.lg .rq.cq .tg{flex:0 0 auto;width:auto}.lg .rq.cq>.sm{flex:0 0 auto}
@media not all and (min-width:900px) and (min-height:600px){.lg .cmk .kq3{display:none}.lg .fw.fcl button[data-s="4"]{display:block}.lg .fw.fcl{grid-template-columns:repeat(3,minmax(0,1fr))}.lg .fw.fcl button{min-height:30px;padding:2px;font-size:12px}}
@media (orientation:landscape) and (max-height:500px){.lg .fw.fcl button{min-height:24px}.lg .cms button{min-height:20px;font-size:11px}.lg .rt input{min-height:24px;font-size:13px}.lg .rq.cq .cva{font-size:14px}.lg .cmk .kq2{display:none}}
@media (orientation:portrait),(max-width:560px){.lg .ar.clr:not(.fxr) .z .sm{display:inline}}
@media (orientation:portrait){.lg .ar.acr.clr{grid-template-columns:12px minmax(0,1fr) auto 5.6em}.lg .rq.cq .rp0{display:none}.lg .fg.fc{grid-template-columns:repeat(6,minmax(0,1fr));gap:5px 6px}.lg .fg.fc>label{grid-column:span 3}.lg .fg.fc>label:nth-child(1),.lg .fg.fc>label.nt{grid-column:span 4}.lg .fg.fc>label:nth-child(2),.lg .fg.fc>label.ck{grid-column:span 2}.lg .fg.fc input,.lg .fg.fc select{font-size:13px;padding:2px 5px}}
@media (orientation:portrait) and (max-height:660px){.lg .cmk .kq2{display:none}}

/* v4 三區（2-3-1） */
.lg .md{display:flex;gap:6px}.lg .md button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:2px 8px;min-height:40px;border-radius:12px}
.lg .md button i{margin:0;font-size:10.5px;order:-1;display:block}.lg .md button b{font-size:14px}.lg .md button[data-m=home]{flex:0 0 auto;min-width:64px}
.lg.nonav>.md{display:none}.lg.ext .msg{display:none}
.lg.hm>.lgb{display:none}.lg:not(.hm)>.hz{display:none}
.lg .hz{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.lg .zt{display:none}
.lg .zn{min-height:0;display:flex;flex-direction:column;gap:6px;border:1px solid var(--line,#2a2620);border-radius:14px;background:#121110;padding:8px 10px;overflow:hidden}
.lg .zn>header{display:flex;align-items:center;gap:8px;flex:none}.lg .zn h3{margin:0;font-size:16px;font-weight:900;flex:1}
.lg .rb{font-style:normal;font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:var(--g1,#f5d27a);color:#120e05;white-space:nowrap}
.lg .z3{border-top:3px solid #5fd48a}.lg .z4{border-top:3px solid #f5d27a}.lg .z5{border-top:3px solid #6fb7ff}
.lg .z3 .rb{background:#5fd48a}.lg .z5 .rb{background:#6fb7ff}
.lg .crs{display:flex;flex-direction:column;gap:4px;flex:none}
.lg .cr{display:grid;grid-template-columns:4.6em minmax(0,1fr) auto 2em;gap:8px;align-items:center;border:1px solid var(--line,#2a2620);border-radius:10px;background:#0f0e0c;color:inherit;font:inherit;cursor:pointer;padding:5px 10px;min-height:38px;text-align:left}
.lg .cr:hover,.lg .fr:hover{border-color:var(--g1,#f5d27a)}.lg .cr b{font-size:14px;font-weight:900;white-space:nowrap}.lg .cr>.n{font:800 17px Inter,sans-serif;color:var(--g1,#f5d27a)}
.lg .lps{display:inline-flex;gap:3px;align-items:center;font:700 12px Inter,sans-serif;white-space:nowrap}.lg .lps .lp{margin-left:4px}
.lg .zl{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column}
.lg .cs{display:grid;grid-template-columns:12px minmax(0,1fr) auto 6.6em;gap:8px;align-items:center;font-size:12.5px;padding:4px 2px;border-bottom:1px solid #1d1b17;min-height:30px;flex:none;color:inherit;text-decoration:none}
.lg a.cs:hover{background:#16130a}
.lg .zn>footer{display:flex;gap:8px;align-items:center;flex:none}.lg .zn>footer .sm{flex:1;min-width:0}
.lg .bt.ln{border-color:#3ddc84;color:#8ff0b8;display:inline-flex;align-items:center;text-decoration:none;flex:none}
.lg .fr{display:flex;flex-direction:column;gap:4px;border:1px solid var(--line,#2a2620);border-radius:10px;background:#0f0e0c;color:inherit;font:inherit;cursor:pointer;padding:6px 10px;text-align:left;flex:none}
.lg .fh{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.lg .fh b{font-size:14px;font-weight:900}
.lg .chs{display:flex;align-items:center;gap:4px}.lg .chs u{text-decoration:none;color:var(--g3,#8a6a2a);font-weight:900}
.lg .ch{flex:1;font-style:normal;text-align:center;font:800 15px Inter,sans-serif;border-radius:8px;padding:3px 0;background:#1a1814;color:#8d8678}
.lg .ch.a{background:#3a2e10;color:#ffd27a}.lg .ch.w{background:#4a1a14;color:#ffb3a8;box-shadow:0 0 0 1px #ff6b5a inset}.lg .ch.d{background:#143a25;color:#8ff0b8}
.lg .fx b{color:var(--g1,#f5d27a);margin-left:6px}.lg .zn .kf{flex:none;cursor:pointer}
.lg .mk{display:grid;grid-template-columns:5.6em minmax(0,1fr);gap:4px 10px;font-size:12.5px;margin:0;flex:none}.lg .mk dt{color:var(--mut,#b9b2a3)}.lg .mk dd{margin:0}
.lg .chp{display:flex;flex-wrap:wrap;gap:4px}.lg .chp i{font-style:normal;font-size:12px;border:1px solid #3a342a;border-radius:999px;padding:0 8px;white-space:nowrap}
.lg .sm2{margin-top:3px}.lg .sm2 i{font-size:11px;color:var(--mut,#b9b2a3)}
.lg .ar.mr{grid-template-columns:12px minmax(0,1fr) 4.6em 4.6em;cursor:pointer}.lg .ar.mr.on{background:#1d1707;box-shadow:0 0 0 1px var(--g3,#8a6a2a) inset;border-radius:8px}
.lg .fw.fin{grid-template-columns:repeat(3,minmax(0,1fr))}
.lg .mr .dd{display:none}
.lg .qr{display:none}.lg .mdv{position:relative}
@media (min-width:900px) and (min-height:600px){.lg .qr{display:flex;flex-direction:column;align-items:center;gap:4px;position:absolute;right:12px;top:40px;font-size:11px;color:var(--mut,#b9b2a3);text-align:center;text-decoration:none;line-height:1.3}.lg .qr svg{width:92px;height:92px;border-radius:8px}.lg .qr b{color:#8ff0b8}.lg .mdv .mk{padding-right:116px;min-height:128px;align-content:start}.lg .ar.mr{min-height:50px}.lg .mr .dd{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lg .mr .z{white-space:normal}}
.lg .mdv{gap:6px}.lg .mdv [data-bk]{display:none}.lg .mdv .ph{align-items:center}
.lg .t4{background:#ffd16622;color:#ffd98a}
.lg .rq .ct{font-size:15px;font-weight:900;color:var(--g1,#f5d27a)}.lg .rq .bt.ln{margin-left:auto}
.lg .z5 .kd{grid-template-columns:repeat(2,minmax(0,1fr))}
.lg .pr2.sk{grid-template-columns:12px minmax(0,1fr) auto 4.6em}.lg .z4h{flex:none}
.lg .zn.t1 .z4h,.lg .zn.t1 #lgz4,.lg .zn.t1 .cr .sm{display:none}.lg .zn.t2 .fx,.lg .zn.t2 .kd .gl{display:none}.lg .zn.t2 .fr{padding:4px 10px}
@media not all and (min-width:900px) and (min-height:600px){
.lg .hz{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr);gap:6px}
.lg .zt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.lg .zt button{border:1px solid var(--line,#2a2620);border-radius:10px;background:#0f0e0c;color:inherit;font:inherit;font-weight:900;font-size:15px;min-height:36px;cursor:pointer}
.lg .zt button[aria-pressed=true]{background:var(--g1,#f5d27a);color:#120e05;border-color:var(--g1,#f5d27a)}
.lg .hz[data-z="3"] .zn:not(.z3),.lg .hz[data-z="4"] .zn:not(.z4),.lg .hz[data-z="5"] .zn:not(.z5){display:none}
.lg .zn{grid-row:2}
.lg .md button{min-height:34px;padding:1px 4px}.lg .md button b{font-size:13px}.lg .md button[data-m=home]{min-width:44px}
.lg .fw.fin{grid-template-columns:repeat(4,minmax(0,1fr))}
.lg.jv .mdv [data-bk]{display:inline-flex}
.lg .z5 .kd{grid-template-columns:repeat(4,minmax(0,1fr))}
}
@media (orientation:portrait){.lg .z5 .kd{grid-template-columns:repeat(2,minmax(0,1fr))}.lg .z5 .kd .gl{display:flex}.lg .cs{grid-template-columns:12px minmax(0,1fr) auto}.lg .cs>.n{display:none}}
@media (orientation:landscape) and (max-height:500px){
.lg .md button i{display:none}.lg .md button{min-height:26px}
.lg .zt button{min-height:26px;font-size:13px}
.lg .zn{padding:4px 8px;gap:3px}.lg .zn h3{font-size:13px}
.lg .crs{flex-direction:row}.lg .cr{flex:1;grid-template-columns:minmax(0,1fr) auto;min-height:28px;padding:2px 8px}.lg .cr .sm,.lg .cr .lps{display:none}
.lg .z4{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto auto auto auto minmax(0,1fr)}.lg .z4>header,.lg .z4h,.lg #lgz4{grid-column:1/3}.lg .pr2.sk{min-height:22px;padding:0 6px}
.lg .fr{padding:3px 8px;gap:2px}.lg .ch{font-size:13px;padding:1px 0}
.lg .cs{min-height:24px;padding:1px 2px}.lg .mk{font-size:11.5px;gap:1px 8px}
}
`;
function mount(el,api,opt){
 opt=opt||{};
 if(!document.getElementById('lg-css')){const s=document.createElement('style');s.id='lg-css';s.textContent=CSS;document.head.appendChild(s)}
 let yr=2025;try{yr=+localStorage.getItem('fy-yr')===2026?2026:2025}catch(e){}
 let R22=null;
 let S=null,R=null,mode=opt.mode||'home',step=0,busy=false,msg='',ri=0,uf='';
 const MODES=[['home','◎','三區'],['in','單據','輸入者'],['buy','採購鏈','管理者'],['sell','銷貨鏈','管理者'],['rep','月報','老闆']];
 const STEPS={buy:[['1','入庫＋報單','驗收入庫·關務 PIB'],['2','付款','財務付供應商'],['3','銀行對帳','對帳單逐筆勾'],['4','月底盤點','系統帳 vs 調整帳'],['借貸','分錄','借方與貸方']],
  sell:[['1','訂單＋出貨','業務 SO→出貨單'],['2','報單＋Invoice','關務 PEB·開票'],['3','收款','財務收款'],['4','銀行對帳','入帳逐筆勾'],['借貸','分錄','借方與貸方']]};
 el.innerHTML=`<div class="lg${opt.nav===false?' nonav':''}${opt.onState?' ext':''}"><div class="md" role="tablist">${MODES.map(m=>`<button role="tab" data-m="${m[0]}"><b>${m[1]}</b><i>${m[2]}</i></button>`).join('')}</div><div class="hz" id="lgh"></div><div class="lgb"><div class="cl cl1"><div class="fw" id="lgf" role="tablist"></div><div class="pn" id="lgp"></div><div class="msg" id="lgm" aria-live="polite"></div></div><div class="cl cl2" id="lgr"></div></div></div>`;
 const $=s=>el.querySelector(s);
 el.querySelectorAll('.md button').forEach(b=>b.onclick=()=>nav(b.dataset.m));
 const say=t=>{msg=t;const m=$('#lgm');if(m)m.textContent=t};
 async function load(){try{const d=await api.getAll();if(!d||!d.receipts)throw new Error('回傳是空的');['sales','collects','bankin'].forEach(k=>{if(!d[k])d[k]=SEED()[k]});d.accounts=(d.accounts||[]).map(a=>({...a,id:String(a.id)}));d.close=d.close||[];S=d;await ensureAccounts();await ensureClose();say(opt.onState?'':'資料來源：'+api.name+' · 已讀取')}catch(e){say('讀不到資料：'+(e.message||e))}draw();loadIn()}
 let rb_=false;async function loadRep(){if(R22||rb_)return;rb_=true;try{R22=await api.getReport();if(!R22||!R22.sheets)throw new Error('月報是空的')}catch(e){R22={sheets:[],meta:[],err:String(e.message||e)}}await ensureAccounts();await ensureClose();rb_=false;draw()}
 const nid=(p,arr)=>p+(arr.length+1)+'-'+Date.now().toString(36).slice(-4);
 const acn=c=>{if(AC[c])return AC[c];const a=(S&&S.accounts||[]).find(x=>String(x.id)===String(c));return a?a.zh:''};
 async function jr(date,src,ref,dr,cr,amt){const r={id:nid('J',S.journal),date,src,ref,dr,cr,amt:+amt};S.journal.push(r);await api.upsert('journal',r);return r}
 async function act(fn){if(busy)return;busy=true;try{await fn()}catch(e){say('寫入失敗：'+(e.message||e))}busy=false;draw()}
 const sys=()=>{const c=S.count[0],buy=S.receipts.filter(r=>r.st!=='待入庫').reduce((a,r)=>a+(+r.amt),0);return{c,buy,end:+c.open+buy-+c.issue}};
 let pgx={};
 function paged(p,key,head,rows,note,bind,grid,cls){
  p.innerHTML=(grid?`<div class="gx"><div class="gt">${head}<div class="rs"></div></div></div>`:head+`<div class="rs"></div>`)+`<div class="pgr"></div>`+(note?`<p class="sm nt">${note}</p>`:'');
  const rs=p.querySelector('.rs'),pr=p.querySelector('.pgr');if(cls)rs.classList.add(cls);const rq=p.querySelector('.rq');if(rq){rq.appendChild(pr);pr.classList.add('pin')}
  rs.innerHTML=rows.join('');pr.innerHTML='<button class="bt">‹</button>';let per=0;const top=rs.getBoundingClientRect().top,lim=rs.clientHeight+1;
  for(const ch of rs.children){if(ch.getBoundingClientRect().bottom-top<=lim)per++;else break}
  per=Math.max(1,per);
  const pages=Math.ceil(rows.length/per)||1;let i=Math.min(pgx[key]||0,pages-1);
  const show=()=>{pgx[key]=i;rs.innerHTML=rows.slice(i*per,i*per+per).join('');pr.innerHTML=pages>1?`<button class="bt" data-g="-1" aria-label="上一頁">‹</button><span class="sm">${i+1} / ${pages}</span><button class="bt" data-g="1" aria-label="下一頁">›</button>`:'';pr.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{i=Math.max(0,Math.min(pages-1,i+ +b.dataset.g));show()});bind&&bind(rs)};
  show();
 }
 const H5=(a,b,c,d)=>`<div class="rw h"><span>${a}</span><span>${b}</span><span class="hx">${c}</span><span class="n">${d}</span><span></span></div>`;
 const tag=(t,c)=>`<span class="tg ${c}">${esc(t)}</span>`;
 function bankMatch(p,key,lines,pays,tab,label){
  const m=lines.filter(b=>b.match).length;
  paged(p,key,H5('日期','銀行對帳單','系統'+label,'百萬盾'),lines.map(b=>{const pd=pays.find(x=>Math.abs(x.amt-b.amt)<0.05&&!lines.some(y=>y!==b&&y.match===x.id));const st=b.match?tag('已對上','t2'):pd?`<button class="bt" data-b="${b.id}" data-x="${pd.id}">對帳</button>`:tag('系統沒有','t3');return `<div class="rw"><span class="sm">${esc(b.date)}</span><span class="z">${esc(b.desc)}</span><span class="sm hx">${b.match?esc(b.match):pd?'建議 '+esc(pd.id):'—'}</span><span class="n">${f1(b.amt)}</span>${st}</div>`}),`已對上 <b class="${m===lines.length?'ok':''}">${m}</b> / ${lines.length} 筆。「系統沒有」＝銀行有這筆，但系統還沒有${label}紀錄，要追。`,rs=>rs.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>act(async()=>{const r=lines.find(x=>x.id===b.dataset.b);r.match=b.dataset.x;await api.upsert(tab,r);say(`${r.desc} 已和系統${label}對上`)})));
 }
 function panelBuy(p){
  if(step===0){
   paged(p,'r',H5('日期','品項／廠商','PO · 進口報單','百萬盾'),S.receipts.map(r=>`<div class="rw"><span class="sm">${esc(r.date)}</span><span class="z">${esc(r.item)}<br><span class="sm">${esc(r.vendor)}</span></span><span class="sm hx">${esc(r.po)}<br>${esc(r.pib)}</span><span class="n">${f1(r.amt)}</span>${r.st==='待入庫'?`<button class="bt" data-r="${r.id}">驗收入庫</button>`:tag(r.st,r.st==='已入庫'?'t1':'t2')}</div>`),'入庫時一起對關務的進口報單 PIB；按下後產生分錄：借 600020 進口採購／貸 210103 應付帳款。',rs=>rs.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>act(async()=>{const r=S.receipts.find(x=>x.id===b.dataset.r);r.st='已入庫';await api.upsert('receipts',r);await jr(r.date,'入庫',r.po+' / '+r.pib,'600020','210103',r.amt);say(`${r.po} 入庫：借 進口採購 ${f1(r.amt)}／貸 應付帳款 ${f1(r.amt)}`)})));
  }else if(step===1){
   const L=S.receipts.filter(r=>r.st!=='待入庫');
   paged(p,'p',H5('日期','供應商','對應入庫','百萬盾'),L.length?L.map(r=>{const pd=S.payments.find(x=>x.rid===r.id);return `<div class="rw"><span class="sm">${pd?esc(pd.date):'—'}</span><span class="z">${esc(r.vendor)}</span><span class="sm hx">${esc(r.po)}</span><span class="n">${f1(r.amt)}</span>${pd?tag('已付款','t2'):`<button class="bt" data-p="${r.id}">付款</button>`}</div>`}):['<p class="sm">還沒有入庫的單據。先到 1 按「驗收入庫」。</p>'],'付款分錄：借 210103 應付帳款／貸 110204 B 銀行 USD。',rs=>rs.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>act(async()=>{const r=S.receipts.find(x=>x.id===b.dataset.p),bk=S.bank.find(x=>x.desc.includes(r.vendor));const pay={id:nid('P',S.payments),rid:r.id,date:bk?bk.date:'12/24',amt:r.amt,bank:'110204'};S.payments.push(pay);await api.upsert('payments',pay);r.st='已付款';await api.upsert('receipts',r);await jr(pay.date,'付款',r.vendor,'210103','110204',r.amt);say(`付款 ${r.vendor}：借 應付帳款 ${f1(r.amt)}／貸 銀行 ${f1(r.amt)}`)})));
  }else if(step===2){bankMatch(p,'b',S.bank,S.payments,'bank','付款')}
  else{
   const {c,buy,end}=sys(),a2=c.actual===''?null:+c.actual,diff=a2==null?null:end-a2;
   const useSys=+c.open+buy-end,useAdj=a2==null?null:+c.open+buy-a2;
   p.innerHTML=`<div class="c4"><div class="cd"><div class="cnt"><div>期初存貨<b class="n" style="text-align:left">${f1(c.open)}</b></div><div>本月入庫（從 1 自動加總）<b class="n" style="text-align:left">${f1(buy)}</b></div><div>系統領料<b class="n" style="text-align:left">${f1(c.issue)}</b></div><div>系統算出的期末<b class="n" style="text-align:left;color:var(--g1,#f5d27a)">${f1(end)}</b></div><label style="grid-column:1/-1">實際盤點的期末（你輸入）<input id="lga" inputmode="decimal" value="${c.actual===''?'':esc(c.actual)}" placeholder="例如 ${f1(end-38)}"></label></div></div>
   <div class="cd"><div class="vs"><div class="${c.adj?'':'on'}"><h4>系統帳</h4><b class="n" style="text-align:left">${f1(useSys)}</b><p>原料耗用＝期初＋入庫－系統期末</p></div><div class="${c.adj?'on':''}"><h4>調整帳</h4><b class="n" style="text-align:left">${useAdj==null?'—':f1(useAdj)}</b><p>${diff==null?'輸入實盤後算出':(diff>0?'盤虧 ':'盤盈 ')+f1(Math.abs(diff))+'，耗用改用實盤'}</p></div></div>
   <div style="display:flex;gap:8px;align-items:center;margin-top:auto;flex-wrap:wrap"><button class="bt" id="lgs">存實盤數</button><button class="bt" id="lgadj" ${diff==null||c.adj||Math.abs(diff)<0.05?'disabled':''}>產生調整分錄</button><span class="sm">${c.adj?'已產生調整分錄 '+esc(c.adj):''}</span></div></div></div>`;
   $('#lgs').onclick=()=>act(async()=>{const v=$('#lga').value.trim().replace(/,/g,'');if(v!==''&&!isFinite(+v)){say('實盤要填數字');return}c.actual=v===''?'':+v;await api.upsert('count',c);say('實盤數已存')});
   $('#lgadj').onclick=()=>act(async()=>{if(diff==null)return;const j=diff>0?await jr('12/31','盤點調整','2026-12 盤虧','600102','110701',diff):await jr('12/31','盤點調整','2026-12 盤盈','110701','600102',-diff);c.adj=j.id;await api.upsert('count',c);say((diff>0?'盤虧':'盤盈')+' 調整分錄已產生')});
  }
 }
 function panelSell(p){
  const L=S.sales;
  if(step===0){
   paged(p,'s0',H5('日期','品項／客戶','訂單 · 出貨單','百萬盾'),L.map(r=>`<div class="rw"><span class="sm">${esc(r.date)}</span><span class="z">${esc(r.item)}<br><span class="sm">${esc(r.cust)}</span></span><span class="sm hx">${esc(r.so)}<br>${esc(r.dn)}</span><span class="n">${f1(r.amt)}</span>${r.st==='待出貨'?`<button class="bt" data-s0="${r.id}">出貨</button>`:tag(r.st,r.st==='已出貨'?'t0':r.st==='已開票'?'t1':'t2')}</div>`),'出貨只留紀錄、不入帳；同一個訂單號一路串到出貨單、報單、Invoice 和收款。',rs=>rs.querySelectorAll('[data-s0]').forEach(b=>b.onclick=()=>act(async()=>{const r=L.find(x=>x.id===b.dataset.s0);r.st='已出貨';await api.upsert('sales',r);say(`${r.so} 已出貨（${r.dn}），等關務報單與 Invoice`)})));
  }else if(step===1){
   const M=L.filter(r=>r.st!=='待出貨');
   paged(p,'s1',H5('日期','客戶','出口報單 · Invoice','百萬盾'),M.length?M.map(r=>`<div class="rw"><span class="sm">${esc(r.date)}</span><span class="z">${esc(r.cust)}</span><span class="sm hx">${esc(r.peb)}<br>${esc(r.inv)}</span><span class="n">${f1(r.amt)}</span>${r.st==='已出貨'?`<button class="bt" data-s1="${r.id}">開 Invoice</button>`:tag(r.st,r.st==='已開票'?'t1':'t2')}</div>`):['<p class="sm">還沒有出貨的訂單。先到 1 按「出貨」。</p>'],'報單 PEB 和 Invoice 金額一致才開票；分錄：借 110403 應收帳款／貸 510101 外銷收入。',rs=>rs.querySelectorAll('[data-s1]').forEach(b=>b.onclick=()=>act(async()=>{const r=L.find(x=>x.id===b.dataset.s1);r.st='已開票';await api.upsert('sales',r);await jr(r.date,'開票',r.inv+' / '+r.peb,'110403','510101',r.amt);say(`${r.inv} 開票：借 應收帳款 ${f1(r.amt)}／貸 外銷收入 ${f1(r.amt)}`)})));
  }else if(step===2){
   const M=L.filter(r=>r.st==='已開票'||r.st==='已收款');
   paged(p,'s2',H5('日期','客戶','Invoice','百萬盾'),M.length?M.map(r=>{const cl=S.collects.find(x=>x.sid===r.id);return `<div class="rw"><span class="sm">${cl?esc(cl.date):'—'}</span><span class="z">${esc(r.cust)}</span><span class="sm hx">${esc(r.inv)}</span><span class="n">${f1(r.amt)}</span>${cl?tag('已收款','t2'):`<button class="bt" data-s2="${r.id}">收款</button>`}</div>`}):['<p class="sm">還沒有開票的訂單。先到 2 按「開 Invoice」。</p>'],'收款分錄：借 110204 B 銀行 USD／貸 110403 應收帳款。',rs=>rs.querySelectorAll('[data-s2]').forEach(b=>b.onclick=()=>act(async()=>{const r=L.find(x=>x.id===b.dataset.s2),bk=S.bankin.find(x=>Math.abs(x.amt-r.amt)<0.05);const c={id:nid('C',S.collects),sid:r.id,date:bk?bk.date:'12/31',amt:r.amt,bank:'110204'};S.collects.push(c);await api.upsert('collects',c);r.st='已收款';await api.upsert('sales',r);await jr(c.date,'收款',r.inv,'110204','110403',r.amt);say(`收款 ${r.cust}：借 銀行 ${f1(r.amt)}／貸 應收帳款 ${f1(r.amt)}`)})));
  }else{bankMatch(p,'s3',S.bankin,S.collects,'bankin','收款')}
 }
 function ledger(){
  const J=S.journal.filter(j=>j.src!=='折舊'&&j.src!=='重估'),dt=J.reduce((a,j)=>a+ +j.amt,0);
  const bal={};J.forEach(j=>{bal[j.dr]=(bal[j.dr]||0)+ +j.amt;bal[j.cr]=(bal[j.cr]||0)- +j.amt});
  const ks=mode==='sell'?['510101','110403','110204']:['600020','210103','110204','110701'];
  $('#lgr').innerHTML=`<div class="bal">${ks.map(k=>{const v=bal[k]||0;return `<div>${k} ${AC[k]}<b class="n" style="text-align:left">${v>=0?'借 ':'貸 '}${f1(Math.abs(v))}</b></div>`}).join('')}</div><div class="pn"><div class="jr h"><span>日期</span><span>分錄（借／貸）</span><span class="n">借方</span><span class="n">貸方</span></div><div class="jl" id="lgj"></div><div class="tot"><span></span><span>合計 ${J.length} 筆 <span class="ok">借貸平衡 ✓</span></span><span class="n dr">${f1(dt)}</span><span class="n cr">${f1(dt)}</span></div></div>`;
  const rows=J.slice(-40).map(j=>`<div class="jr"><span class="sm">${esc(j.date)}</span><span class="z"><span class="dr">借 ${j.dr} ${esc(acn(j.dr))}</span><br><span class="cr">　貸 ${j.cr} ${esc(acn(j.cr))}</span></span><span class="n dr">${f1(j.amt)}</span><span class="n cr">${f1(j.amt)}</span></div>`).join('');
  const jl=$('#lgj');jl.innerHTML=rows||'<p class="sm">還沒有分錄。按左邊的按鈕，這裡會出現借方與貸方。</p>';
  while(jl.scrollHeight>jl.clientHeight+1&&jl.children.length>1)jl.removeChild(jl.firstElementChild);
 }
 /* ---- 總表 v3（2026-12-20）：一次看一個月、先看大項、點了才看科目、燈號代替數字、可改用單位看 ---- */
 const isCode=v=>/^\d{6}$/.test(String(v));
 function metaMap(){const m={};(R.meta||[]).forEach(r=>{m[String(r[0])]={zh:r[1],u:r[2],doc:r[3],m:r[4],chk:r[5]}});return m}
 const stOf=(c,M)=>CHAIN[c]?'C':M[c]?M[c].m:'';
 const SL={C:'鏈自動',D:'拍照上傳',R:'規則計算',M:'月結調整'};
 const ZH=[[/total aset lancar/i,'流動資產'],[/total aset tetap/i,'固定資產'],[/total aset lainnya/i,'其他資產'],[/total aset$/i,'資產總計'],[/utang jangka pendek/i,'短期負債'],[/kewajiban & ekuitas/i,'負債＋權益'],[/total kewajiban$/i,'負債總計'],[/ekuitas/i,'權益'],[/total pendapatan &/i,'營業外收支'],[/total pendapatan/i,'營收'],[/harga pokok/i,'直接成本'],[/total biaya produksi/i,'製造費用'],[/laba kotor/i,'毛利'],[/biaya umum/i,'管理費用'],[/total biaya operasional/i,'營業費用'],[/setelah operasional/i,'營業損益'],[/sebelum pajak/i,'稅前損益'],[/setelah pajak/i,'稅後損益'],[/rugi\) bersih|laba \/ \(rugi\)/i,'本期損益'],[/adjustment laba/i,'保留盈餘調整'],[/aktivitas operasi/i,'營業現金流'],[/aktivitas investasi/i,'投資現金流'],[/aktivitas pendanaan/i,'籌資現金流'],[/kas dan setara kas - akhir/i,'期末現金'],[/kas dan setara kas - awal/i,'期初現金'],[/kenaikan \( penurunan \)/i,'現金增減'],[/penyesuaian/i,'折舊調整'],[/aset lancar/i,'流動資產變動'],[/kewajiban/i,'負債變動'],[/jumlah koreksi/i,'稅務調整合計'],[/laba neto pembulatan/i,'課稅所得（取整）'],[/laba neto/i,'課稅所得'],[/jumlah pajak/i,'應納所得稅'],[/29\/28/i,'應補（退）稅'],[/laba sebelum koreksi/i,'調整前損益']];
 const zhOf=t=>{for(const z of ZH)if(z[0].test(t))return z[1];return ''};
 const SHORT=['資產負債','損益 系統','損益 生產','現金流','稅務調整','所得稅','匯差'];
 const COLZH={KOMERSIAL:'帳上',KOREKSI:'調整',FISKAL:'稅上',UTANG:'應付',PIUTANG:'應收',OS:'淨額'};
 const num=x=>{if(typeof x==='number')return x;const s=String(x==null?'':x).trim();return s&&/^-?[\d.,]+(e[+-]?\d+)?$/i.test(s)?+s.replace(/,/g,''):null};
 const isTitle=r=>r.some(x=>/^PT |Statement|Tahun 20\d\d$|Balance Sheet|Arus Kas \(|Untuk bulan|PERHITUNGAN|UNTUK PERIODE|DALAM RUPIAH/i.test(String(x)));
 const isMon=x=>/^\d{4}-\d{2}$/.test(String(x).trim());
 let TREE={},mo='',ex=false,gi=-1,pa='',uu='';
 function tree(i){
  if(R.pre)return R.pre[i];
  if(TREE[i])return TREE[i];
  const rows=R.sheets[i].rows;let hi=rows.findIndex(r=>r.filter(isMon).length>=3),cols=[],labs=[];
  if(hi>=0)rows[hi].forEach((x,k)=>{const s=String(x).trim();if(k>=2&&/^\d{4}(-\d{2})?$/.test(s)){cols.push(k);labs.push(isMon(s)?s:'全年')}});
  else{hi=rows.findIndex(r=>!isTitle(r)&&r.slice(1).filter(x=>typeof x==='string'&&/[A-Za-z]{2}/.test(x)&&!/^Rp$/.test(x.trim())).length>=2);
   if(hi>=0)rows[hi].forEach((x,k)=>{const s=String(x).replace(/\s+/g,' ').trim();if(k>=1&&s&&!/keterangan/i.test(s)){cols.push(k);const w=s.split(' ')[0].toUpperCase();labs.push(COLZH[w]||s)}});else hi=-1}
  const mon=labs.filter(isMon).length>=3,items=[];let bucket=[],head='';
  for(let k=hi+1;k<rows.length;k++){const r=rows[k];if(isTitle(r)||r.filter(isMon).length>=3)continue;
   const code=isCode(r[0])?String(r[0]):'';const c0=String(r[0]).trim();
   const lab=String(code?r[1]:(c0&&num(r[0])==null?r[0]:r[1])).trim();
   let vals=cols.length?cols.map(c=>num(r[c])):[(()=>{const ns=r.slice(1).map(num).filter(v=>v!=null);return ns.length?ns[ns.length-1]:null})()];
   if(!vals.some(v=>v!=null)){if(lab&&!/^rp$/i.test(lab))head=lab;continue}
   vals=vals.map(v=>v==null?0:v);
   if(/^cek$/i.test(lab)||(!lab&&vals.every(v=>!v)))continue;
   const tot=!code&&(/^(total|jumlah|laba|kas dan setara|kenaikan \( penurunan|adjustment|pph pasal 29)/i.test(lab)||!lab);
   if(tot){const nm=lab||head+' 小計';let zh=zhOf(nm)||(lab?'':(zhOf(head)||head)+' 小計');if(zh&&items.some(o=>o.zh===zh))zh+=' 合計';items.push({name:nm,zh,vals,kids:nest(bucket)});bucket=[]}
   else bucket.push({code,name:lab,vals});
  }
  if(bucket.length){const vs=bucket[0].vals.map((_,j)=>bucket.reduce((a,b)=>a+b.vals[j],0));items.push({name:R.sheets[i].name,zh:R.sheets[i].name,vals:vs,kids:nest(bucket),sum:1})}
  return TREE[i]={labs,mon,items,mi:labs.map((l,j)=>isMon(l)?j:-1).filter(j=>j>=0),kc:labs.findIndex(l=>l==='調整')};
 }
 function nest(b){const out=[];let par=null;b.forEach(x=>{if(x.code&&/00$/.test(x.code)){par={...x,kids:[]};out.push(par)}else if(x.code&&par&&x.code.slice(0,4)===par.code.slice(0,4))par.kids.push(x);else{par=null;out.push({...x,kids:[]})}});return out}
 const M_=()=>metaMap();
 function col(T){let j=T.labs.indexOf(mo);if(j<0)j=T.mon?T.mi[T.mi.length-1]:0;return j}
 function prevCol(T,j){if(!T.mon)return -1;const k=T.mi.indexOf(j);return k>0?T.mi[k-1]:-1}
 function lamp(T,x,j){
  if(T.kc>=0)return Math.abs(x.vals[T.kc])>=1?'r':'g2';
  const p=prevCol(T,j);if(p<0)return 'n';const c=x.vals[j],v=x.vals[p],d=Math.abs(c-v),b=Math.max(Math.abs(v),1);
  if(d>=1e8&&(d/b>=.5||(Math.sign(c)!==Math.sign(v)&&Math.abs(c)>=1e8&&v!==0)))return 'r';
  if(d>=5e7&&d/b>=.25)return 'y';return Math.abs(c)<1?'n':'g2';
 }
 const lows=x=>x.kids&&x.kids.length?x.kids.flatMap(k=>k.kids&&k.kids.length?k.kids:[k]):[x];
 function bad(T,x,j){return lows(x).filter(l=>/[ry]/.test(lamp(T,l,j))).length}
 function spark(T,x,j,w,h){if(!T.mon)return '';const ys=T.mi.map(k=>x.vals[k]);const mn=Math.min(...ys,0),mx=Math.max(...ys,0),rg=mx-mn||1;const P=ys.map((y,k)=>[(k/(ys.length-1||1))*(w-4)+2,h-2-(y-mn)/rg*(h-4)]);const ci=T.mi.indexOf(j),z=h-2-(0-mn)/rg*(h-4);
  return `<svg class="sp" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><line x1="2" x2="${w-2}" y1="${z}" y2="${z}" stroke="#3a342a" stroke-width="1"/><polyline fill="none" stroke="#d4a64a" stroke-width="1.6" points="${P.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}"/>${ci>=0?`<circle cx="${P[ci][0].toFixed(1)}" cy="${P[ci][1].toFixed(1)}" r="2.6" fill="#f5d27a"/>`:''}</svg>`}
 const yi=v=>f1(v/1e8);
 function dlt(T,x,j){const p=prevCol(T,j);if(p<0)return '';const d=x.vals[j]-x.vals[p];if(Math.abs(d)<5e6)return '<span class="dl">＝</span>';return `<span class="dl ${d>0?'up':'dn'}">${d>0?'▲':'▼'} ${f1(Math.abs(d)/1e8)}</span>`}
 function srcBar(cs,M){const c={C:0,D:0,R:0,M:0};cs.forEach(k=>{const s=stOf(k,M);if(s)c[s]++});const t=c.C+c.D+c.R+c.M;if(!t)return '';return `<span class="sb" title="鏈自動 ${c.C}・拍照 ${c.D}・規則 ${c.R}・月結 ${c.M}">${['C','D','R','M'].map(k=>c[k]?`<i class="k${k}" style="flex:${c[k]}"></i>`:'').join('')}</span>`}
 function toolbar(T,j,crumb){
  const ms=T.mon?T.mi:T.labs.map((_,k)=>k),k=ms.indexOf(j),lab=T.labs[j]||'—';
  return `<div class="rq"><span class="mo"><button class="bt" data-mo="-1" ${k<=0?'disabled':''} aria-label="上個月">‹</button><b>${esc(lab)}</b><button class="bt" data-mo="1" ${k>=ms.length-1?'disabled':''} aria-label="下個月">›</button></span>${T.mon||T.kc>=0?`<button class="bt ex${ex?' on':''}" data-ex>● 只看異常</button>`:''}${crumb||''}${R&&R.yr===2026?`<span class="sc ky">期初＝2025 年底（範例）</span>${R.unk.length?`<span class="sc kr">有分錄用到不在科目表的代碼：${esc(R.unk.join('、'))}</span>`:''}`:''}<span class="lgd"><i class="lp lr"></i>大變動<i class="lp ly"></i>注意<i class="lp lg2"></i>正常</span></div>`}
 function bindTool(p,T,j){const ms=T.mon?T.mi:T.labs.map((_,k)=>k);p.querySelectorAll('[data-mo]').forEach(b=>b.onclick=()=>{const k=ms.indexOf(j)+ +b.dataset.mo;if(ms[k]!=null){mo=T.labs[ms[k]];draw()}});const e=p.querySelector('[data-ex]');if(e)e.onclick=()=>{ex=!ex;draw()};p.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{if(pa)pa='';else{gi=-1;uu=''}draw()})}
 function rowHtml(T,x,j,M,extra){const l=lamp(T,x,j),nm=x.code&&M[x.code]?M[x.code].zh:x.name,st=x.code?stOf(x.code,M):'',kn=x.kids&&x.kids.length;
  return `<button class="ar${kn?' hk':''}" ${kn?`data-pa="${x.code}"`:x.code?`data-cd="${x.code}"`:''}><i class="lp l${l}"></i><span class="z"><b>${esc(nm)}</b>${x.code?`<span class="sm"> ${x.code}</span>`:''}${extra||''}${st?`<span class="sc k${st}">${SL[st]}</span>`:''}${kn?`<span class="sm"> · ${kn} 項 ›</span>`:''}</span>${spark(T,x,j,64,18)}<span class="n">${yi(x.vals[j])}</span>${dlt(T,x,j)}</button>`}
 function panelRep(p){
  if(!R){p.innerHTML='<p class="sm">讀取月報中…</p>';loadRep();return}
  if(R.err){p.innerHTML=`<p class="sm bad">讀不到月報：${esc(R.err)}</p>`;return}
  if(ri<0)return panelUnit(p);
  if(!R.sheets[ri]){p.innerHTML='<p class="sm">沒有月報資料。</p>';return}
  const T=tree(ri),j=col(T),M=M_();
  if(gi>=0&&T.items[gi]){
   const g=T.items[gi];let list=g.kids,crumb=`<button class="bt up" data-up>← ${esc(g.zh||g.name)}${pa?' › '+esc((M[pa]&&M[pa].zh)||(g.kids.find(k=>k.code===pa)||{}).name||pa):''}</button>`;
   if(pa){const pr=g.kids.find(k=>k.code===pa);list=pr?pr.kids:[]}
   if(ex)list=list.filter(x=>bad(T,x,j)>0||/[ry]/.test(lamp(T,x,j)));
   paged(p,'a'+ri+gi+pa+ex+j,toolbar(T,j,crumb),list.length?list.map(x=>rowHtml(T,x,j,M)):['<p class="sm">這一層這個月沒有異常。</p>'],'單位：億印尼盾 · ▲▼＝和上個月比'+YN(),rs=>rs.querySelectorAll('[data-pa]').forEach(b=>b.onclick=()=>{pa=b.dataset.pa;draw()}));
   bindTool(p,T,j);return;
  }
  let gs=T.items.map((g,k)=>({g,k})).filter(o=>o.g.kids.length);const kp=T.items.filter(g=>!g.kids.length).slice(0,4);
  if(ex)gs=gs.filter(o=>bad(T,o.g,j)>0);
  const kpi=kp.length?`<div class="kp3">${kp.map(g=>`<div title="${esc(g.name)}"><span>${esc(g.zh||g.name)}</span><b class="n ${g.vals[j]<0?'neg':''}">${yi(g.vals[j])}</b>${dlt(T,g,j)}</div>`).join('')}</div>`:'';
  const cards=gs.map(({g,k})=>{const b=bad(T,g,j),cs=lows(g).map(x=>x.code).filter(Boolean);return `<button class="gc" data-gi="${k}" title="${esc(g.name)} · ${lows(g).length} 項"><span class="g1"><span class="gn">${esc(g.zh||g.name)}</span>${b?`<span class="bd"><i class="lp lr"></i>${b}</span>`:'<i class="lp lg2"></i>'}</span><span class="g2"><b class="n ${g.vals[j]<0?'neg':''}">${yi(g.vals[j])}</b>${spark(T,g,j,56,18)}</span><span class="g3">${dlt(T,g,j)||'<span></span>'}${srcBar(cs,M)}</span></button>`});
  paged(p,'c'+ri+ex+j,toolbar(T,j)+kpi,cards.length?cards:['<p class="sm">這個月沒有異常的大項。</p>'],'點一個大項看裡面的科目 · 單位：億印尼盾'+YN(),rs=>rs.querySelectorAll('[data-gi]').forEach(b=>b.onclick=()=>{gi=+b.dataset.gi;pa='';draw()}),false,'gcs');
  bindTool(p,T,j);
 }
 function unitRows(){const M=M_(),out={};[0,1].forEach(si=>{if(!R.sheets[si])return;const T=tree(si);T.items.forEach(g=>lows(g).forEach(x=>{if(x.code&&M[x.code]&&!out[x.code])out[x.code]={x,T,si}}))});return out}
 function panelUnit(p){
  const M=M_(),U=unitRows(),T0=tree(0),j0=col(T0);
  const lj=o=>col(o.T),lmp=o=>lamp(o.T,o.x,lj(o));
  if(uu){let L=Object.values(U).filter(o=>M[o.x.code].u===uu);if(ex)L=L.filter(o=>/[ry]/.test(lmp(o)));
   paged(p,'u'+uu+ex+j0,toolbar(T0,j0,`<button class="bt up" data-up>← ${esc(UN[uu])}</button>`),L.length?L.map(o=>rowHtml(o.T,o.x,lj(o),M,`<span class="sc">${o.si?'損益':'資產負債'}</span>`)):['<p class="sm">這個單位這個月沒有異常。</p>'],'這個單位負責的科目 · 單位：億印尼盾');bindTool(p,T0,j0);return}
  const by={};Object.values(U).forEach(o=>{const u=M[o.x.code].u;(by[u]=by[u]||[]).push(o)});
  let us=Object.keys(UN).filter(u=>by[u]);if(ex)us=us.filter(u=>by[u].some(o=>/[ry]/.test(lmp(o))));
  const cards=us.map(u=>{const L=by[u],b=L.filter(o=>/[ry]/.test(lmp(o))).length,s=L.reduce((a,o)=>a+Math.abs(o.x.vals[lj(o)]),0);return `<button class="gc" data-uu="${u}" title="本月金額合計（絕對值）"><span class="g1"><span class="gn">${esc(UN[u])}</span>${b?`<span class="bd"><i class="lp lr"></i>${b}</span>`:'<i class="lp lg2"></i>'}</span><span class="g2"><b class="n">${f1(s/1e8)}</b></span><span class="g3"><span class="sm">${L.length} 科目</span>${srcBar(L.map(o=>o.x.code),M)}</span></button>`});
  paged(p,'U'+ex+j0,toolbar(T0,j0),cards,'依 8 個源頭單位看：誰負責的數字這個月有大變動',rs=>rs.querySelectorAll('[data-uu]').forEach(b=>b.onclick=()=>{uu=b.dataset.uu;draw()}),false,'gcs');
  bindTool(p,T0,j0);
 }
 function planRep(){
  const box=$('#lgr');
  if(!R||R.err||!R.sheets.length){box.innerHTML='';return}
  const M=M_(),T1=tree(1),T3=R.sheets[R.cfi||3]?tree(R.cfi||3):null,j1=col(T1);
  const pick=(T,re)=>T&&T.items.find(g=>re.test(g.name));
  const ks=[[T1,pick(T1,/^total pendapatan$/i),'營收'],[T1,pick(T1,/laba kotor/i),'毛利'],[T1,pick(T1,/setelah pajak/i),'稅後損益'],[T3,pick(T3,/kas dan setara kas - akhir/i),'期末現金']].filter(k=>k[1]);
  const U=unitRows(),bads=Object.values(U).map(o=>{const j=col(o.T),l=lamp(o.T,o.x,j),p=prevCol(o.T,j);return{o,l,d:p<0?0:Math.abs(o.x.vals[j]-o.x.vals[p])}}).filter(b=>b.l==='r'||b.l==='y').sort((a,b)=>(a.l===b.l?0:a.l==='r'?-1:1)||b.d-a.d);
  const cnt={C:0,D:0,R:0,M:0};Object.keys(M).forEach(c=>{const s=stOf(c,M);if(s)cnt[s]++});const tot=Object.keys(M).length||1;
  box.innerHTML=`<div class="kd">${ks.map(([T,g,n])=>{const j=col(T);return `<div><span>${n} <i class="sm">${esc(T.labs[j]||'')}</i></span><b class="n ${g.vals[j]<0?'neg':''}">${yi(g.vals[j])}</b><span class="gl">${dlt(T,g,j)}${spark(T,g,j,80,20)}</span></div>`}).join('')}</div>
  <div class="pn"><div class="ph"><b>這個月要看的 ${bads.length} 項</b><span class="sm">紅＝變動超過一半</span></div><div class="pl">${bads.map(b=>{const j=col(b.o.T);return `<button class="pr2" data-si="${b.o.si}" data-cd="${b.o.x.code}"><i class="lp l${b.l}"></i><span class="z"><b>${esc(M[b.o.x.code].zh)}</b><br><span class="sm">${esc(UN[M[b.o.x.code].u]||'')} · ${b.o.si?'損益':'資產負債'}</span></span>${dlt(b.o.T,b.o.x,j)}<span class="n">${yi(b.o.x.vals[j])}</span></button>`}).join('')||'<p class="sm">這個月沒有大變動。</p>'}</div></div>
  <div class="bar" title="資料來源">${['C','D','R','M'].map(k=>`<i class="k${k}" style="width:${cnt[k]/tot*100}%"></i>`).join('')}</div><div class="cvl">${['C','D','R','M'].map(k=>`<span><i class="k${k}"></i>${SL[k]} ${cnt[k]}</span>`).join('')}</div>`;
  box.querySelectorAll('.pr2').forEach(b=>b.onclick=()=>{const si=+b.dataset.si,cd=b.dataset.cd,T=tree(si);ri=si;ex=false;gi=T.items.findIndex(g=>g.kids.some(k=>k.code===cd||k.kids.some(c=>c.code===cd)));const g=T.items[gi];const par=g&&g.kids.find(k=>k.kids.some(c=>c.code===cd));pa=par?par.code:'';step=0;draw()});
  const pl=box.querySelector('.pl'),all=[...pl.children],top=pl.getBoundingClientRect().top;let per=0;for(const ch of all){if(ch.getBoundingClientRect().bottom-top<=pl.clientHeight+1)per++;else break}per=Math.max(1,per);
  const pages=Math.ceil(all.length/per);if(pages>1){let i=0;const ph=box.querySelector('.ph');ph.insertAdjacentHTML('beforeend','<span class="pgr" style="margin-left:auto"><button class="bt" data-g="-1" aria-label="上一頁">‹</button><span class="sm" id="lgpn"></span><button class="bt" data-g="1" aria-label="下一頁">›</button></span>');const show=()=>{all.forEach((c,k)=>c.style.display=(k>=i*per&&k<i*per+per)?'':'none');box.querySelector('#lgpn').textContent=(i+1)+' / '+pages};ph.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{i=Math.max(0,Math.min(pages-1,i+ +b.dataset.g));show()});show()}
 }
 /* ---- 兩條鏈 v3（2026-12-20）：總覽＝流程圖（老闆看），點一站才進去處理（管理者） ---- */
 let ov=true;
 function stages(m){
  if((m||mode)==='buy'){const L=S.receipts,pd=id=>S.payments.find(x=>x.rid===id),ok=p=>S.bank.some(b=>b.match===p.id);
   return [{n:'待驗收入庫',u:'倉庫＋關務',L:L.filter(r=>r.st==='待入庫'),s:0},{n:'待付款',u:'財務',L:L.filter(r=>r.st!=='待入庫'&&!pd(r.id)),s:1},{n:'待銀行對帳',u:'財務',L:L.filter(r=>{const p=pd(r.id);return p&&!ok(p)}),s:2},{n:'完成',u:'',L:L.filter(r=>{const p=pd(r.id);return p&&ok(p)}),s:2,done:1}]}
  const L=S.sales,cl=id=>S.collects.find(x=>x.sid===id),ok=c=>S.bankin.some(b=>b.match===c.id);
  return [{n:'待出貨',u:'業務＋倉庫',L:L.filter(r=>r.st==='待出貨'),s:0},{n:'待報單＋開票',u:'關務＋業務',L:L.filter(r=>r.st==='已出貨'),s:1},{n:'待收款',u:'財務',L:L.filter(r=>r.st==='已開票'),s:2},{n:'待銀行對帳',u:'財務',L:L.filter(r=>{const c=cl(r.id);return c&&!ok(c)}),s:3},{n:'完成',u:'',L:L.filter(r=>{const c=cl(r.id);return c&&ok(c)}),s:3,done:1}]}
 const sumA=L=>L.reduce((a,r)=>a+ +r.amt,0);
 function panelFlow(p){
  const st=stages(),tot=sumA(mode==='buy'?S.receipts:S.sales)||1,mx=Math.max(...st.map(x=>sumA(x.L)),1),dn=st[st.length-1],pct=Math.round(sumA(dn.L)/tot*100),stuck=tot-sumA(dn.L);
  const worst=st.filter(x=>!x.done).sort((a,b)=>sumA(b.L)-sumA(a.L))[0];
  let inv='';if(mode==='buy'){const {c,end}=sys(),a2=c.actual===''?null:+c.actual,d=a2==null?null:end-a2;inv=`<button class="kf" data-go="3"><span>盤點 系統帳 vs 實盤</span><b class="n">${a2==null?'未盤':(d>0?'差 −':'差 +')+f1(Math.abs(d))}</b><i class="lp ${a2==null?'ly':Math.abs(d)>=50?'lr':Math.abs(d)>0.05?'ly':'lg2'}"></i></button>`}
  p.innerHTML=`<div class="flo">${st.map((x,i)=>{const a=sumA(x.L),h=Math.max(a/mx*100,a?6:0),c=x.done?'d':a?(x===worst?'w':'a'):'z';return `${i?'<span class="sar">›</span>':''}<button class="stg q${c}" data-go="${x.s}" aria-label="${x.n} ${x.L.length} 筆"><span class="fn">${x.n}</span><span class="fu">${x.u||'✓'}</span><span class="fb"><i style="height:${h}%;--w:${h}%"></i><b class="n">${x.L.length}</b></span><span class="fv n">${f1(a)}</span></button>`}).join('')}</div>
  <div class="kfs"><div class="kf"><span>完成</span><b class="n">${pct}%</b><i class="rg" style="--p:${pct}"></i></div><div class="kf"><span>還卡在流程裡</span><b class="n ${stuck>0?'neg':''}">${f1(stuck)}</b></div><div class="kf"><span>最多錢卡在</span><b>${worst&&sumA(worst.L)?esc(worst.n):'—'}</b></div>${inv}</div>
  <p class="sm nt">單位：百萬盾 · 柱子越高＝這一站卡越多錢 · 點一站進去處理</p>`;
  p.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{ov=false;step=+b.dataset.go;draw()});
 }
 function dash(){
  const J=S.journal,dt=J.reduce((a,j)=>a+ +j.amt,0),bal={};J.forEach(j=>{bal[j.dr]=(bal[j.dr]||0)+ +j.amt;bal[j.cr]=(bal[j.cr]||0)- +j.amt});
  const ks=mode==='sell'?['510101','110403','110204']:['600020','210103','110204','110701','600102'],mx=Math.max(...ks.map(k=>Math.abs(bal[k]||0)),1);
  const st=stages(),tot=st.reduce((a,x)=>a+sumA(x.L),0)||1,col=['#ff8a4a','#ffc94a','#6fb7ff','#b48cff','#3ddc84'];
  $('#lgr').innerHTML=`<div class="pn dv"><div class="ph p1"><b>錢卡在哪一站</b></div><div class="sbar">${st.map((x,i)=>{const a=sumA(x.L);return a?`<i style="flex:${a};background:${x.done?'#3ddc84':col[i]}" title="${x.n} ${f1(a)}"></i>`:''}).join('')}</div><div class="cvl">${st.map((x,i)=>`<span><i style="background:${x.done?'#3ddc84':col[i]}"></i>${x.n} ${Math.round(sumA(x.L)/tot*100)}%</span>`).join('')}</div>
  <div class="ph"><b>科目餘額</b><span class="sm">往右＝借方、往左＝貸方</span></div><div class="dvb">${ks.map(k=>{const v=bal[k]||0,w=Math.abs(v)/mx*50;return `<div class="dr2"><span class="z">${esc(AC[k])}</span><span class="dt"><i class="${v>=0?'pos':'ngv'}" style="width:${w}%;${v>=0?'left:50%':'right:50%'}"></i><em></em></span><span class="n ${v<0?'cr':'dr'}">${v>=0?'借':'貸'} ${f1(Math.abs(v))}</span></div>`}).join('')}</div>
  <div class="ph"><b>分錄 ${J.length} 筆</b><span class="ok">借貸平衡 ✓ ${f1(dt)}</span></div><div class="jl" id="lgj"></div></div>`;
  const jl=$('#lgj');jl.innerHTML=J.slice(-30).reverse().map(j=>`<div class="jr2"><span class="sm">${esc(j.date)}</span><span class="z"><span class="dr">借 ${esc(acn(j.dr)||j.dr)}</span> → <span class="cr">貸 ${esc(acn(j.cr)||j.cr)}</span></span><span class="n">${f1(j.amt)}</span></div>`).join('')||'<p class="sm">還沒有分錄。處理任一站，這裡就會出現。</p>';
  while(jl.scrollHeight>jl.clientHeight+1&&jl.children.length>1)jl.removeChild(jl.lastElementChild);
 }
 /* ---- v4（2026-12-23）：三個角色＝三區（2-3-1）。輸入：LINE 單據＋模塊｜管理：兩條鏈｜老闆：月報 ---- */
 let IN=null,icat=1,imod='',hz=4;
 const BIG='(min-width:900px) and (min-height:600px)',LINE=opt.line||LINE_URL;
 const LMP={'🔴':'r','🟡':'y','🟢':'g'};
 const catOf=t=>{t=String(t||'');return /原材料/.test(t)?1:/總工務/.test(t)?2:/外發|委外/.test(t)?3:0};
 function normIn(d){d=d||{};const cs=(d.cases||[]).map(c=>{const st=String(c.st||''),fin=String(c.fin||''),l=LMP[c.light]||'';
   const b=/取消/.test(st)?'x':/退回/.test(fin)?'bk':/確認無誤|已入/.test(fin)?'ok':st!=='完成'?'up':l||'y';
   return{id:String(c.id||''),t:String(c.t||''),name:String(c.name||''),unit:String(c.unit||''),cat:+c.cat>0?+c.cat:catOf(c.cat),st,fin,b,n:+c.n||0,amt:+c.amt||0,iss:String(c.issues||''),url:'',own:+c.own||0,img:+c.img||0,sd:String(c.sd||'')}});
  return{cases:cs,err:String(d.err||''),src:String(d.src||'')}}
 async function loadIn(){try{IN=normIn(await api.getInbox())}catch(e){const m=String(e.message||e);IN={cases:[],err:/not a function/.test(m)?'頁面是舊的，請重新整理':m,src:''}}draw()}
 const inOf=c=>IN?IN.cases.filter(x=>x.b!=='x'&&(!c||x.cat===c)):[];
 const cnt3=L=>{const k={r:0,y:0,g:0,up:0,ok:0,bk:0};L.forEach(x=>k[x.b]++);return k};
 const BL={r:'要退回',y:'要看',g:'待確認',up:'上傳中',ok:'已確認',bk:'已退回'},BC={r:'lr',y:'ly',g:'lg2',up:'ln',ok:'lg2',bk:'ln'},BT={r:'t3',y:'t4',g:'t1',up:'t0',ok:'t2',bk:'t0'};
 const lps=k=>`<span class="lps">${k.r?`<i class="lp lr"></i>${k.r}`:''}${k.y?`<i class="lp ly"></i>${k.y}`:''}${k.g?`<i class="lp lg2"></i>${k.g}`:''}${!k.r&&!k.y&&!k.g?'<i class="lp ln"></i>0':''}</span>`;
 const modsOf=c=>MODS.filter(m=>m.c===c);
 const srcNote=()=>!IN?'讀取中…':IN.err?'讀不到 LINE 單據：'+IN.err:IN.src;
 function fit(box,keep){if(!box)return;while(box.scrollHeight>box.clientHeight+1&&box.children.length>(keep||0))box.removeChild(box.lastElementChild)}
 const caseRow=x=>{const inner=`<i class="lp ${BC[x.b]}"></i><span class="z"><b>${esc(x.id)}</b> <span class="sm">${esc([x.name,x.unit].filter(Boolean).join(' · '))}</span></span><span class="tg ${BT[x.b]}">${BL[x.b]}</span><span class="sm n">${esc(x.t)}</span>`;
  return x.url?`<a class="cs" href="${esc(x.url)}" target="_blank" rel="noopener" title="${esc(x.iss)}">${inner}</a>`:`<div class="cs" title="${esc(x.iss)}">${inner}</div>`};
 const fire=()=>{opt.onNav&&opt.onNav(mode,mode==='in'?icat:mode==='rep'?(step===4||ex?'key':ri):'')};
 function nav(m,a){mode=m;step=0;ov=true;msg='';if(m==='in'){if(a)icat=+a;imod=''}fire();draw()}
 function repSum(){const T1=tree(1),T3=R.sheets[R.cfi||3]?tree(R.cfi||3):null,pick=(T,re)=>T&&T.items.find(g=>re.test(g.name));
  const ks=[[T1,pick(T1,/^total pendapatan$/i),'營收'],[T1,pick(T1,/laba kotor/i),'毛利'],[T1,pick(T1,/setelah pajak/i),'稅後損益'],[T3,pick(T3,/kas dan setara kas - akhir/i),'期末現金']].filter(k=>k[1]);
  const U=unitRows(),bads=Object.values(U).map(o=>{const j=col(o.T),l=lamp(o.T,o.x,j),p=prevCol(o.T,j);return{o,l,d:p<0?0:Math.abs(o.x.vals[j]-o.x.vals[p])}}).filter(b=>b.l==='r'||b.l==='y').sort((a,b)=>(a.l===b.l?0:a.l==='r'?-1:1)||b.d-a.d);
  return{ks,bads,M:metaMap()}}
 function jump(si,cd){const T=tree(si);ri=si;ex=false;gi=T.items.findIndex(g=>g.kids.some(k=>k.code===cd||k.kids.some(c=>c.code===cd)));const g=T.items[gi],par=g&&g.kids.find(k=>k.kids.some(c=>c.code===cd));pa=par?par.code:'';mode='rep';step=0;fire();draw()}
 function home(){
  const h=$('#lgh');
  if(!S){h.innerHTML='<p class="sm">讀取中…</p>';return}
  const z3=[1,2,3].map(c=>{const L=inOf(c),ms=modsOf(c);return `<button class="cr" data-cat="${c}"><b>${CAT[c].n}</b><span class="sm">${ms.length} 模塊 · LINE 已接 ${ms.filter(m=>m.ln).length}</span>${lps(cnt3(L))}<span class="n">${L.length}</span></button>`}).join('');
  const last=inOf(0).slice(0,12).map(caseRow).join('')||`<p class="sm">${IN&&!IN.err?'還沒有單據從 LINE 進來。':''}</p>`;
  const fl=m=>{const st=stages(m),w=st.filter(x=>!x.done).sort((a,b)=>sumA(b.L)-sumA(a.L))[0],tot=st.reduce((a,x)=>a+sumA(x.L),0)||1,dn=st[st.length-1];
   return `<button class="fr" data-go="${m}"><span class="fh"><b>${m==='buy'?'採購鏈':'銷貨鏈'}</b><span class="sm">完成 ${Math.round(sumA(dn.L)/tot*100)}%</span></span><span class="chs">${st.map((x,i)=>`${i?'<u>›</u>':''}<i class="ch ${x.done?'d':x.L.length?(x===w?'w':'a'):'z'}" title="${esc(x.n)}">${x.L.length}</i>`).join('')}</span><span class="sm fx">${w&&sumA(w.L)?`最多錢卡在「${esc(w.n)}」<b class="n">${f1(sumA(w.L))}</b>`:'沒有卡住的單'}</span></button>`};
  const {c,end}=sys(),a2=c.actual===''?null:+c.actual,dv=a2==null?null:end-a2,k0=cnt3(inOf(0));
  const stuck=[];['buy','sell'].forEach(m=>stages(m).filter(x=>!x.done).forEach(x=>x.L.forEach(r=>stuck.push({m,s:x.s,n:x.n,r}))));stuck.sort((p,q)=>q.r.amt-p.r.amt);stuck.splice(12);
  let z5='<p class="sm">讀取月報中…</p>';
  if(R&&R.err)z5=`<p class="sm bad">讀不到月報：${esc(R.err)}</p>`;
  else if(R&&R.sheets.length){const {ks,bads,M}=repSum();
   z5=`<div class="kd">${ks.map(([T,g,n])=>{const j=col(T);return `<div><span>${n} <i class="sm">${esc(T.labs[j]||'')}</i></span><b class="n ${g.vals[j]<0?'neg':''}">${yi(g.vals[j])}</b><span class="gl">${dlt(T,g,j)}${spark(T,g,j,72,18)}</span></div>`}).join('')}</div><div class="ph"><b>要看的 ${bads.length} 項</b><span class="sm">紅＝變動超過一半 · 單位：億</span></div><div class="zl" id="lgz5">${bads.slice(0,12).map(b=>{const j=col(b.o.T);return `<button class="pr2" data-si="${b.o.si}" data-cd="${b.o.x.code}"><i class="lp l${b.l}"></i><span class="z"><b>${esc(M[b.o.x.code].zh)}</b> <span class="sm">${esc(UN[M[b.o.x.code].u]||'')}</span></span>${dlt(b.o.T,b.o.x,j)}<span class="n">${yi(b.o.x.vals[j])}</span></button>`}).join('')||'<p class="sm">這個月沒有大變動。</p>'}</div>`}
  else if(!R)loadRep();
  h.dataset.z=hz;
  h.innerHTML=`<div class="zt" role="group" aria-label="換區">${[[3,'輸入'],[4,'管理'],[5,'老闆']].map(z=>`<button type="button" data-z="${z[0]}" aria-pressed="${hz===z[0]}">${z[1]}</button>`).join('')}</div>
  <section class="zn z3"><header><i class="rb">輸入者</i><h3>單據進來</h3><button class="bt" data-go="in">模塊 ›</button></header><div class="crs">${z3}</div><div class="zl" id="lgz3">${last}</div><footer><button class="bt ln" data-fyc="line">＋ 用 LINE 上傳</button><span class="sm">${esc(srcNote())}</span></footer></section>
  <section class="zn z4"><header><i class="rb">管理者</i><h3>卡在哪</h3></header>${fl('buy')}${fl('sell')}<button class="kf" data-go="post"><span>LINE 單據 可入帳</span>${lps(k0)}<b class="n">${inOf(0).filter(x=>pst(x)==='ready').length}</b></button>${(()=>{let d=0,f=0;for(let k=1;k<=12;k++){if(cDone(k,'折舊'))d++;if(cDone(k,'重估'))f++}return `<button class="kf" data-go="close"><span>月結 已入帳月數（折舊｜重估）</span><b class="n">${d}｜${f}</b><i class="lp ${d>=nowM()-1?'lg2':'ly'}"></i></button>`})()}<button class="kf" data-go="buy" data-st="3"><span>盤點 系統帳 vs 實盤</span><b class="n">${a2==null?'未盤':(dv>0?'差 −':'差 +')+f1(Math.abs(dv))}</b><i class="lp ${a2==null?'ly':Math.abs(dv)>=50?'lr':Math.abs(dv)>0.05?'ly':'lg2'}"></i></button><div class="ph z4h"><b>卡最多錢的單</b><span class="sm">單位：百萬盾</span></div><div class="zl" id="lgz4">${stuck.map(x=>`<button class="pr2 sk" data-m="${x.m}" data-s="${x.s}"><i class="lp ${x.s?'ly':'lr'}"></i><span class="z"><b>${esc(x.r.po||x.r.so||x.r.id)}</b> <span class="sm">${esc(x.r.vendor||x.r.cust||x.r.customer||'')}</span></span><span class="tg t4">${esc(x.n)}</span><span class="n">${f1(+x.r.amt)}</span></button>`).join('')||'<p class="sm">沒有卡住的單。</p>'}</div></section>
  <section class="zn z5"><header><i class="rb">老闆</i><h3>這個月</h3>${yrBtns()}<button class="bt" data-go="rep">月報 ›</button></header>${z5}</section>`;
  bindYr(h);h.querySelectorAll('.zt button').forEach(b=>b.onclick=()=>{hz=+b.dataset.z;draw()});
  h.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>nav('in',b.dataset.cat));
  h.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{if(b.dataset.st){mode=b.dataset.go;ov=false;step=+b.dataset.st;fire();draw()}else nav(b.dataset.go)});
  h.querySelectorAll('.pr2:not(.sk)').forEach(b=>b.onclick=()=>jump(+b.dataset.si,b.dataset.cd));
  h.querySelectorAll('.pr2.sk').forEach(b=>b.onclick=()=>{mode=b.dataset.m;ov=false;step=+b.dataset.s;fire();draw()});
  fit($('#lgz3'));fit($('#lgz4'));fit($('#lgz5'));
  h.querySelectorAll('.zn').forEach(z=>{if(getComputedStyle(z).display==='none')return;for(const c of ['t1','t2']){if(z.scrollHeight<=z.clientHeight+1)break;z.classList.add(c)}});
 }
 function panelIn(p){
  const ms=modsOf(icat),U=R&&!R.err&&R.sheets.length?unitRows():null;if(!R)loadRep();
  if(!ms.find(m=>m.id===imod))imod=ms[0].id;
  const amt=m=>U?m.ac.reduce((a,c)=>a+(U[c]?Math.abs(U[c].x.vals[col(U[c].T)]):0),0):null;
  paged(p,'in'+icat,`<div class="rq"><b class="ct">${CAT[icat].n}</b><span class="sm">${ms.length} 模塊 · LINE 已接 ${ms.filter(m=>m.ln).length}</span></div>`,
   ms.map(m=>{const a=amt(m);return `<button class="ar hk mr${m.id===imod?' on':''}" data-mod="${m.id}" aria-pressed="${m.id===imod}"><i class="lp ${m.ln?'lg2':'ln'}"></i><span class="z"><b>${m.id} ${esc(m.n)}</b><span class="sm"> ${esc(UN[m.u])}${m.tmp?' · 暫放':''}</span><span class="dd sm">要傳：${m.d.map(esc).join('、')}</span></span><span class="sm n">${m.ac.length} 科目</span><span class="n">${a==null?'':f1(a/1e8)}</span></button>`}),
   '綠燈＝可以用 LINE 傳；灰燈＝模塊排好了，LINE 還沒接 · 金額：這些科目本月合計（億），資產類是月底餘額',
   rs=>rs.querySelectorAll('[data-mod]').forEach(b=>b.onclick=()=>{imod=b.dataset.mod;if(!matchMedia(BIG).matches)step=4;draw()}));
 }
 function sideIn(){
  const box=$('#lgr'),m=MODS.find(x=>x.id===imod)||modsOf(icat)[0],M=R&&!R.err?metaMap():{},L=inOf(icat);
  const acs=m.ac.map(c=>`<i>${esc((M[c]&&M[c].zh)||AC[c]||c)}</i>`);
  box.innerHTML=`<div class="pn mdv"><div class="ph"><button class="bt up" data-bk aria-label="回模塊清單">←</button><b>${m.id} ${esc(m.n)}</b><span class="sc ${m.ln?'kD':''}">${m.ln?'LINE 已接':'LINE 待接'}</span><span class="sm">${esc(UN[m.u])} · ${m.ac.length} 科目${m.tmp?' · 暫放在這一類':''}</span></div>
  <dl class="mk"><dt>要傳</dt><dd class="chp">${m.d.map(x=>`<i>${esc(x)}</i>`).join('')}</dd><dt>系統檢查</dt><dd>${m.k.map(esc).join('；')}</dd><dt>進到</dt><dd>${esc(m.to)}<span class="chp sm2">${acs.slice(0,4).join('')}${acs.length>4?`<i>＋${acs.length-4}</i>`:''}</span></dd><dt>LINE 怎麼傳</dt><dd>${m.ln?`加好友 → 傳試用代碼 → 傳單據照片 → 選「${CAT[m.c].n}」`:'還不能傳；等 LINE 加上「選模塊」這一步'}</dd></dl>
  
  <div class="ph"><b>${CAT[icat].n} 進來的單據 ${L.length}</b>${lps(cnt3(L))}<span class="sm">${esc(srcNote())}</span></div><div class="zl" id="lgc">${L.map(caseRow).join('')||'<p class="sm">這一類還沒有單據。</p>'}</div></div>`;
  box.querySelector('[data-bk]').onclick=()=>{step=0;draw()};
  fit($('#lgc'));
 }
 const HINT={home:'輸入的人傳單據，管理的人看卡在哪，老闆看這個月',in:'選一個模塊，看要傳什麼、系統怎麼檢查',buy:'柱子越高，卡在那一站的錢越多；點一站進去處理',sell:'柱子越高，卡在那一站的錢越多；點一站進去處理',rep:'一次看一個月；紅燈＝和上個月比變動超過一半',acc:'科目可以新增、修改、刪除；黃燈＝不確定',post:'確認過的單據，選好科目就入帳，三大表馬上更新',close:'每個月底兩件事：折舊照年限算，美元科目照月底匯率重估；按了才入帳，可以取消'};
 function state(){
  if(!opt.onState)return;let c=null;
  if(!S)c=null;
  else if(mode==='home'){const k=cnt3(inOf(0));
   if(k.r)c=[`${k.r} 張單據要退回，去看`,()=>nav('in',(inOf(0).find(x=>x.b==='r')||{}).cat||1)];
   else{const w=['buy','sell'].map(m=>({m,w:stages(m).filter(x=>!x.done).sort((a,b)=>sumA(b.L)-sumA(a.L))[0]})).sort((a,b)=>sumA(b.w.L)-sumA(a.w.L))[0];
    c=w&&sumA(w.w.L)?[`去處理「${w.w.n}」`,()=>{mode=w.m;ov=false;step=w.w.s;fire();draw()}]:['看這個月的重點',()=>nav('rep')]}}
  else if(mode==='in')c=['看單據怎麼入帳',()=>nav('post')];
  else if(mode==='acc')c=['＋ 新增科目',()=>{anew=true;amsg='';if(!matchMedia(BIG).matches)step=4;draw()}];
  else if(mode==='post'){const n=inOf(0).filter(x=>pst(x)==='ready').length;c=[n?`有 ${n} 張可入帳`:'看 2026 月報',()=>{if(n){psel=inOf(0).find(x=>pst(x)==='ready').id;if(!matchMedia(BIG).matches)step=4;draw()}else{yr=2026;nav('rep')}}]}
  else if(mode==='close')c=['看 2026 損益表',()=>{yr=2026;try{localStorage.setItem('fy-yr',2026)}catch(e){}ri=1;gi=-1;pa='';uu='';ex=false;TREE={};mo='2026-'+M2(cm||1);nav('rep')}];
  else if(mode==='rep')c=[ex?'顯示全部':'只看異常',()=>{ex=!ex;if(step===4)step=0;draw()}];
  else c=ov?['回三區',()=>nav('home')]:['回流程圖',()=>{ov=true;step=0;draw()}];
  opt.onState({msg,hint:HINT[mode]||'',cta:c&&{label:c[0],run:c[1],href:c[2]||''},mode});
 }
 /* ---- v5（2026-12-23）：2026 帳＝科目表（可新增、修改、刪除）＋分錄 → 資產負債表、損益表、現金流量表；兩年可切換 ---- */
 const CRN={CL:1,LL:1,EQ:1,RE:1,NI:1,REV:1},BSC={CASH:1,CA:1,FA:1,OA:1,CL:1,LL:1,EQ:1,RE:1,NI:1};
 const accs=()=>(S&&S.accounts||[]).map(a=>({...a,id:String(a.id),open:+a.open||0,sure:+a.sure?1:0}));
 const mOf=d=>{const m=parseInt(String(d||'').slice(0,2),10);return m>=1&&m<=12?m:12};
 const cfOf=a=>a.cf||(a.cls==='CASH'?'cash':a.cls==='CA'||a.cls==='CL'?'op':a.cls==='FA'||a.cls==='OA'?'inv':'fin');
 function seedAccounts(){
  const keepR=R,keepT=TREE;R=R22;TREE={};const T=tree(0),last=T.mi[T.mi.length-1],bal={};
  T.items.forEach(g=>lows(g).forEach(x=>{if(x.code)bal[x.code]=x.vals[last]/1e6}));R=keepR;TREE=keepT;
  const UNS={'210304':['fin','股東借款：當成籌資，不確定'],'220101':['op','預收款：當成營業，不確定'],'110802':['','在建廠房放在流動資產，不確定'],'130201':['','未完工資產的分類不確定'],'710202':['','出售資產帳面價值的算法不確定'],'810301':['','匯率重估規則還沒定，不確定']};
  const rows=(R22.meta||[]).map(r=>{const id=String(r[0]);if(id==='340101')return null;const cls=id==='330101'?'NI':id==='320101'?'RE':clsOf(id),u=UNS[id];
   return{id,zh:String(r[1]),cls,cf:u?u[0]:'',u:r[2]||'A',sure:u||cls==='NI'||cls==='RE'?0:1,open:BSC[cls]&&cls!=='NI'?Math.round((bal[id]||0)*1e3)/1e3:0,note:u?u[1]:cls==='NI'?'系統自己算：今年到這個月的損益':''}}).filter(Boolean);
  const sum=f=>rows.filter(f).reduce((a,r)=>a+r.open,0),re=rows.find(r=>r.cls==='RE');
  if(re){re.open=Math.round((sum(r=>CLS[r.cls][1]==='A')-sum(r=>CLS[r.cls][1]==='L')-sum(r=>r.cls==='EQ'))*1e3)/1e3;re.note='期初＝資產−負債−資本，用來讓兩邊平衡，不確定'}
  return rows}
 let seeding=false;
 async function ensureAccounts(){if(seeding||!S||!R22||R22.err||!(R22.meta||[]).length||(S.accounts&&S.accounts.length))return;seeding=true;try{const rows=seedAccounts();S.accounts=rows;await api.putAll('accounts',rows)}catch(e){say('科目表寫不進去：'+(e.message||e))}seeding=false}
 function build26(){
  const A=accs(),by={};A.forEach(a=>by[a.id]=a);const mv={},unk={};let unkAmt=0;
  (S.journal||[]).forEach(j=>{const m=mOf(j.date),a=+j.amt||0;[[j.dr,1],[j.cr,-1]].forEach(([c,s])=>{c=String(c);if(!by[c]){unk[c]=1;return}(mv[c]=mv[c]||Array(13).fill(0))[m]+=s*a})});
  const z13=()=>Array(13).fill(0),bal={},pl={};
  A.forEach(a=>{const v=mv[a.id]||z13(),s=CRN[a.cls]?-1:1;if(BSC[a.cls]){const b=z13();b[0]=a.open;for(let k=1;k<=12;k++)b[k]=b[k-1]+s*v[k];bal[a.id]=b}else{const p=z13();for(let k=1;k<=12;k++)p[k]=s*v[k];pl[a.id]=p}});
  const sumM=(cls,src)=>{const o=z13();A.filter(a=>cls.includes(a.cls)).forEach(a=>{const v=src[a.id];if(v)for(let k=0;k<=12;k++)o[k]+=v[k]});return o};
  const sub=(a,b)=>a.map((v,k)=>v-b[k]),add=(...xs)=>xs[0].map((_,k)=>xs.reduce((s,x)=>s+x[k],0));
  const rev=sumM(['REV'],pl),dc=sumM(['DC'],pl),mf=sumM(['MF'],pl),op=sumM(['OP'],pl),ga=sumM(['GA'],pl),ot=sumM(['OT'],pl),tax=sumM(['TAX'],pl);
  const gp=sub(rev,add(dc,mf)),oi=sub(gp,add(op,ga)),pbt=sub(oi,ot),ni=sub(pbt,tax);
  const niA=A.find(a=>a.cls==='NI'),cum=z13();if(niA)cum[0]=niA.open;for(let k=1;k<=12;k++)cum[k]=cum[k-1]+ni[k];if(niA)bal[niA.id]=cum;
  const X=v=>v.map(x=>Math.round(x*1e6)||0),kid=(a,src)=>({code:a.id,name:a.zh,vals:X(src[a.id]||z13()),kids:[]});
  const grp=(name,zh,cls,src,tot)=>({name,zh,vals:X(tot||sumM(cls,src)),kids:A.filter(a=>cls.includes(a.cls)).map(a=>kid(a,src))}),one=(name,zh,v)=>({name,zh,vals:X(v),kids:[]});
  const ca=sumM(['CASH','CA'],bal),fa=sumM(['FA'],bal),oa=sumM(['OA'],bal),ta=add(ca,fa,oa),cl=sumM(['CL'],bal),ll=sumM(['LL'],bal),tl=add(cl,ll),eq=add(sumM(['EQ','RE'],bal),niA?[...cum]:z13()),tle=add(tl,eq);
  const labB=['2025-12',...Array.from({length:12},(_,k)=>'2026-'+String(k+1).padStart(2,'0'))],labM=labB.slice(1),cut=o=>({...o,vals:o.vals.slice(1),kids:o.kids.map(k=>({...k,vals:k.vals.slice(1)}))});
  const T0={labs:labB,mon:true,kc:-1,mi:labB.map((_,k)=>k),items:[grp('Total Aset lancar','流動資產',['CASH','CA'],bal),grp('Total Aset Tetap','固定資產',['FA'],bal),grp('Total Aset Lainnya','其他資產',['OA'],bal),one('Total Aset','資產總計',ta),grp('Total Utang Jangka Pendek','短期負債',['CL'],bal),grp('Total Utang Jangka Panjang','長期負債',['LL'],bal),one('Total KEWAJIBAN','負債總計',tl),grp('Total EKUITAS','權益',['EQ','RE','NI'],bal,eq),one('Total KEWAJIBAN & EKUITAS','負債＋權益',tle),one('Selisih','借貸差',sub(ta,tle))]};
  const T1={labs:labM,mon:true,kc:-1,mi:labM.map((_,k)=>k),items:[grp('Total Pendapatan','營收',['REV'],pl),grp('Total Harga Pokok','直接成本',['DC'],pl),grp('Total Biaya Produksi','製造費用',['MF'],pl),one('Laba Kotor','毛利',gp),grp('Total Biaya Operasional','營業費用',['OP'],pl),grp('Biaya Umum','管理費用',['GA'],pl),one('Laba Setelah Operasional','營業損益',oi),grp('Total Pendapatan & Biaya Lainnya','營業外收支',['OT'],pl),grp('Pajak','所得稅',['TAX'],pl),one('Laba Setelah Pajak','稅後損益',ni)].map(cut)};
  const dl=(a)=>{const b=bal[a.id],s=CRN[a.cls]?1:-1,o=z13();for(let k=1;k<=12;k++)o[k]=s*(b[k]-b[k-1]);return o},nz=v=>v.some(x=>Math.abs(x)>1e-9);
  const DA={};(S.close||[]).forEach(r=>{if(r.kind==='dep')DA[String(r.b)]=1});const cfK=a=>a.cf||(DA[a.id]?'op':cfOf(a));
  const cfg=(name,zh,key,extra)=>{const ks=A.filter(a=>BSC[a.cls]&&a.cls!=='CASH'&&a.cls!=='NI'&&cfK(a)===key).map(a=>({a,v:dl(a)})).filter(o=>nz(o.v));const tot=z13();(extra||[]).forEach(e=>e.v.forEach((x,k)=>tot[k]+=x));ks.forEach(o=>o.v.forEach((x,k)=>tot[k]+=x));
   const kids=[...(extra||[]).map(e=>({code:'',name:e.n,vals:X(e.v),kids:[]})),...ks.map(o=>({code:o.a.id,name:o.a.zh,vals:X(o.v),kids:[]}))];if(!kids.length)kids.push({code:'',name:'今年還沒有變動',vals:X(z13()),kids:[]});return{it:{name,zh,vals:X(tot),kids},tot}};
  const niM=z13();for(let k=1;k<=12;k++)niM[k]=ni[k];
  const fxc=z13(),fxk={};(S.journal||[]).forEach(j=>{if(j.src!=='重估')return;const m=mOf(j.date),v=+j.amt||0;[[j.dr,1],[j.cr,-1]].forEach(([c,sg])=>{const a=by[String(c)];if(a&&a.cls==='CASH'){fxc[m]+=sg*v;(fxk[a.id]=fxk[a.id]||z13())[m]+=sg*v}})});const hasFx=nz(fxc);
  const c1=cfg('Arus Kas dari Aktivitas Operasi','營業現金流','op',[{n:'本期損益',v:niM},...(hasFx?[{n:'現金的匯率重估（移到下面）',v:fxc.map(x=>-x)}]:[])]),c2=cfg('Arus Kas dari Aktivitas Investasi','投資現金流','inv'),c3=cfg('Arus Kas dari Aktivitas Pendanaan','籌資現金流','fin');
  const chg=add(c1.tot,c2.tot,c3.tot,fxc),cash=sumM(['CASH'],bal),beg=z13(),end=z13();for(let k=1;k<=12;k++){beg[k]=cash[k-1];end[k]=beg[k]+chg[k]}
  const T2={labs:labM,mon:true,kc:-1,mi:labM.map((_,k)=>k),items:[c1.it,c2.it,c3.it,...(hasFx?[{name:'Pengaruh perubahan kurs',zh:'匯率影響現金',vals:X(fxc),kids:A.filter(a=>fxk[a.id]).map(a=>({code:a.id,name:a.zh,vals:X(fxk[a.id]),kids:[]}))}]:[]),one('Kenaikan ( Penurunan ) kas','現金增減',chg),one('Kas dan setara kas - Awal','期初現金',beg),one('Kas dan setara kas - Akhir','期末現金',end),one('Selisih kas','對帳差',sub(end,cash))].map(cut)};
  const m22={};(R22.meta||[]).forEach(r=>m22[String(r[0])]=r);
  const cur={};A.forEach(a=>{cur[a.id]=BSC[a.cls]?bal[a.id][12]:(pl[a.id]||z13()).reduce((s,x)=>s+x,0)});
  return{yr:2026,sheets:[{name:'資產負債表'},{name:'損益表'},{name:'現金流量表'}],short:['資產負債','損益','現金流'],cfi:2,pre:[T0,T1,T2],meta:A.map(a=>{const o=m22[a.id];return[a.id,a.zh,a.u,o?o[3]:'',o?o[4]:a.cls==='NI'?'R':'D',a.note||(o?o[5]:'')]}),cur,bal,unk:Object.keys(unk),diff:Math.abs(ta[12]-tle[12])}}
 const YN=()=>R&&R.yr===2026?' · 2026＝期初（2025 年底）＋分錄'+((S.journal||[]).length?'':'；還沒有分錄，到採購鏈、銷貨鏈、入帳或月結處理一筆就會動'):'';
 function pickR(){R=yr===2026?(R22&&R22.err?R22:R22&&S&&S.accounts&&S.accounts.length?build26():null):R22}
 function setYr(y){yr=+y===2026?2026:2025;try{localStorage.setItem('fy-yr',yr)}catch(e){}ri=yr===2026&&ri>2?0:ri;gi=-1;pa='';uu='';mo='';TREE={};draw()}
 const yrBtns=()=>`<span class="yrs" role="group" aria-label="年度"><button type="button" data-y="2025" aria-pressed="${yr===2025}">2025 範例</button><button type="button" data-y="2026" aria-pressed="${yr===2026}">2026 帳</button></span>`;
 const bindYr=box=>box.querySelectorAll('[data-y]').forEach(b=>b.onclick=e=>{e.stopPropagation();setYr(b.dataset.y)});
 /* 科目表 */
 let af='all',asel='',anew=false,amsg='';
 const AF=[['all','全部'],['A','資產'],['LE','負債權益'],['P','損益'],['unsure','不確定']];
 const afOk=a=>af==='all'||(af==='unsure'?!a.sure:af==='LE'?/[LE]/.test(CLS[a.cls][1]):CLS[a.cls][1]===af);
 const usedIn=id=>(S.journal||[]).filter(j=>String(j.dr)===id||String(j.cr)===id);
 function panelAcc(p){
  const A=accs().sort((a,b)=>a.id<b.id?-1:1),L=A.filter(afOk),B=R22&&!R22.err&&A.length?build26():null;
  if(!R22)loadRep();
  if(!A.length){p.innerHTML='<p class="sm">科目表建立中…（要先讀到範例月報）</p>';return}
  if(!anew&&!L.find(a=>a.id===asel))asel=L[0]?L[0].id:A[0].id;
  paged(p,'ac'+af,`<div class="rq"><b class="ct">科目表</b><span class="sm">${A.length} 個 · 不確定 ${A.filter(a=>!a.sure).length}</span><button class="bt ln" data-new>＋ 新增科目</button></div>`,
   L.length?L.map(a=>`<button class="ar hk mr acr${!anew&&a.id===asel?' on':''}" data-ac="${a.id}" aria-pressed="${!anew&&a.id===asel}"><i class="lp ${a.sure?'lg2':'ly'}"></i><span class="z"><b>${a.id} ${esc(a.zh)}</b><span class="sm"> ${CLS[a.cls][0]}${a.sure?'':' · 不確定'}</span></span><span class="sm n">${BSC[a.cls]&&a.cls!=='NI'?'期初 '+f1(a.open):''}</span><span class="n">${B?f1(B.cur[a.id]||0):''}</span></button>`):['<p class="sm">這一類沒有科目。</p>'],
   '黃燈＝不確定，導入時要確認 · 右邊＝2026 目前金額（百萬盾）· 期初＝2025 年底',
   rs=>rs.querySelectorAll('[data-ac]').forEach(b=>b.onclick=()=>{asel=b.dataset.ac;anew=false;amsg='';if(!matchMedia(BIG).matches)step=4;draw()}));
  p.querySelector('[data-new]').onclick=()=>{anew=true;amsg='';if(!matchMedia(BIG).matches)step=4;draw()};
 }
 function sideAcc(){
  const box=$('#lgr'),A=accs(),a=anew?{id:'',zh:'',cls:'GA',cf:'',u:'G',sure:0,open:0,note:''}:A.find(x=>x.id===asel);
  if(!a){box.innerHTML='';return}
  const used=anew?[]:usedIn(a.id),ru=anew?[]:ruleUse(a.id),bs=BSC[a.cls]&&a.cls!=='NI';
  box.innerHTML=`<div class="pn fm"><div class="ph"><button class="bt up" data-bk aria-label="回科目清單">←</button><b>${anew?'新增科目':a.id+' '+esc(a.zh)}</b><span class="sc ${a.sure?'kD':''}">${anew?'新的':a.sure?'已確認':'不確定'}</span></div>
  <div class="fg fa"><label>代碼（6 碼）<input id="fa_id" inputmode="numeric" maxlength="6" value="${esc(a.id)}" ${anew?'':'disabled'}></label><label>名稱<input id="fa_zh" maxlength="40" value="${esc(a.zh)}"></label>
  <label>類別<select id="fa_cls" ${a.cls==='NI'?'disabled':''}>${Object.keys(CLS).filter(k=>k!=='NI'||a.cls==='NI').map(k=>`<option value="${k}"${k===a.cls?' selected':''}>${CLS[k][0]}</option>`).join('')}</select></label>
  <label>源頭單位<select id="fa_u">${Object.keys(UN).map(k=>`<option value="${k}"${k===a.u?' selected':''}>${UN[k]}</option>`).join('')}</select></label>
  <label>現金流量表放哪<select id="fa_cf">${[['','自動'],['op','營業'],['inv','投資'],['fin','籌資']].map(o=>`<option value="${o[0]}"${o[0]===(a.cf||'')?' selected':''}>${o[1]}</option>`).join('')}</select></label>
  <label>期初（百萬盾）<input id="fa_open" inputmode="decimal" value="${bs?a.open:''}" ${bs?'':'disabled placeholder="損益沒有期初"'}></label>
  <label class="w2 nt">備註<input id="fa_note" maxlength="80" value="${esc(a.note||'')}"></label>
  <label class="ck w2"><input type="checkbox" id="fa_sure" ${a.sure?'checked':''}>已確認<span class="sm ckx">　已和財務對過；不勾＝不確定</span></label></div>
  <div class="fbt"><button class="bt pri" data-save>儲存</button>${anew?'<button class="bt" data-cancel>取消</button>':`<button class="bt" data-del ${used.length||ru.length||a.cls==='NI'?'disabled':''}>刪除</button>`}<span class="sm" id="fa_msg" aria-live="polite">${esc(amsg)||(used.length?`有 ${used.length} 筆分錄用到，不能刪`:ru.length?'月結規則用到，不能刪':'')}</span></div>
  ${anew?'':`<div class="ph ajh"><b>用到這個科目的分錄 ${used.length}</b><span class="sm">單位：百萬盾</span></div><div class="zl" id="lgaj">${used.map(j=>`<div class="cs"><i class="lp ${String(j.dr)===a.id?'ly':'ln'}"></i><span class="z"><b>${String(j.dr)===a.id?'借':'貸'}</b> <span class="sm">${esc(j.src)} ${esc(j.ref)}</span></span><span class="tg t0">${esc(j.date)}</span><span class="n">${f1(+j.amt)}</span></div>`).join('')||'<p class="sm">還沒有分錄用到。</p>'}</div>`}</div>`;
  const q=s=>box.querySelector(s),msg=t=>{amsg=t;q('#fa_msg').textContent=t};
  q('[data-bk]').onclick=()=>{step=0;anew=false;draw()};
  if(q('[data-cancel]'))q('[data-cancel]').onclick=()=>{anew=false;amsg='';step=0;draw()};
  q('[data-save]').onclick=()=>{const id=q('#fa_id').value.trim(),zh=q('#fa_zh').value.trim(),cls=q('#fa_cls').value,op=q('#fa_open').value.trim();
   if(!/^\d{6}$/.test(id))return msg('代碼要 6 個數字');if(anew&&A.find(x=>x.id===id))return msg('這個代碼已經有了');if(!zh)return msg('名稱不能空白');if(op&&isNaN(+op.replace(/,/g,'')))return msg('期初要是數字');
   const row={id,zh,cls,cf:q('#fa_cf').value,u:q('#fa_u').value,sure:q('#fa_sure').checked?1:0,open:BSC[cls]&&cls!=='NI'?+(op.replace(/,/g,''))||0:0,note:q('#fa_note').value.trim()};
   act(async()=>{const i=S.accounts.findIndex(x=>String(x.id)===id);if(i<0)S.accounts.push(row);else S.accounts[i]=row;await api.upsert('accounts',row);asel=id;anew=false;amsg='已儲存 '+id;say('科目 '+id+' 已儲存')})};
  if(q('[data-del]'))q('[data-del]').onclick=()=>{if(used.length||ru.length)return;act(async()=>{S.accounts=S.accounts.filter(x=>String(x.id)!==a.id);await api.remove('accounts',a.id);asel='';amsg='';step=0;say('科目 '+a.id+' 已刪除')})};
  fit($('#lgaj'));
 }
 /* LINE 單據入帳：財務確認過的單據 → 選模塊、科目 → 一筆借貸分錄 */
 let psel='',pmod='';
 const postOf=id=>(S.journal||[]).find(j=>j.src==='LINE'&&String(j.ref)===id);
 const pst=x=>postOf(x.id)?'done':/確認無誤|已入/.test(x.fin)?'ready':'wait';
 const PSL={done:['已入帳','t2'],ready:['可入帳','t4'],wait:['待你確認','t0']};
 function panelPost(p){
  if(!R22)loadRep();
  const L=inOf(0).slice().sort((a,b)=>(b.own?1:0)-(a.own?1:0)||'ready,wait,done'.indexOf(pst(a))-'ready,wait,done'.indexOf(pst(b)));
  if(!L.find(x=>x.id===psel)){psel=L[0]?L[0].id:'';pmod=''}
  const k={done:0,ready:0,wait:0};L.forEach(x=>k[pst(x)]++);
  paged(p,'po',`<div class="rq"><b class="ct">LINE 單據入帳</b><span class="sm">可入帳 ${k.ready} · 已入帳 ${k.done} · 待確認 ${k.wait}</span></div>`,
   L.length?L.map(x=>{const s=PSL[pst(x)];return `<button class="ar hk mr acr${x.own?' own':''}${x.id===psel?' on':''}" data-po="${esc(x.id)}" aria-pressed="${x.id===psel}"><i class="lp ${BC[x.b]}"></i><span class="z"><b>${esc(x.id)}</b><span class="sm"> ${esc(x.name)} · ${x.cat?CAT[x.cat].n:'未分類'}</span></span><span class="tg ${s[1]}">${s[0]}</span><span class="n">${x.amt?(x.own&&x.amt<1e6?'<i>'+Number(x.amt).toLocaleString('en-US')+'</i>':f1(x.amt/1e6)):'—'}</span></button>`}):[`<p class="sm">${IN&&IN.err?'讀不到 LINE 單據：'+esc(IN.err):'還沒有單據從 LINE 進來。'}</p>`],
   '先按「確認無誤」才能入帳 · 金額：百萬盾，金字＝不到百萬的原金額 · '+esc(srcNote()),
   rs=>rs.querySelectorAll('[data-po]').forEach(b=>b.onclick=()=>{psel=b.dataset.po;pmod='';if(!matchMedia(BIG).matches)step=4;draw()}));
 }
 function sidePost(){
  const box=$('#lgr'),x=inOf(0).find(c=>c.id===psel),A=accs().sort((a,b)=>a.id<b.id?-1:1);
  if(!x){box.innerHTML='<div class="pn"><p class="sm">選一張單據。</p></div>';return}
  const st=pst(x),j=postOf(x.id),ms=MODS.filter(m=>!x.cat||m.c===x.cat);if(!ms.find(m=>m.id===pmod))pmod=(ms.find(m=>m.ln)||ms[0]).id;
  const m=ms.find(q=>q.id===pmod),nm=id=>{const a=A.find(q=>q.id===String(id));return a?a.id+' '+a.zh:String(id)+'（科目已刪）'};
  const drL=A.filter(a=>m.ac.includes(a.id)&&!/^(CL|LL|EQ|RE|NI)$/.test(a.cls)),drs=(drL.length?drL:A.filter(a=>CLS[a.cls][1]==='P')).sort((p,q)=>(CLS[p.cls][1]==='P'?0:1)-(CLS[q.cls][1]==='P'?0:1)),crs=A.filter(a=>a.cls==='CL'||a.cls==='CASH'),crD=crs.find(a=>a.id==='210101')||crs[0];
  const dt=/^\d\d\/\d\d$/.test(x.sd||'')?x.sd:String(x.t||'').slice(0,5).replace('-','/');
  box.innerHTML=`<div class="pn fm"><div class="ph"><button class="bt up" data-bk aria-label="回單據清單">←</button><b>${esc(x.id)}</b><span class="sc ${st==='done'?'kD':st==='ready'?'ky':''}">${PSL[st][0]}</span><span class="sm">${esc([x.name,x.unit,x.cat?CAT[x.cat].n:''].filter(Boolean).join(' · '))}</span></div>
  ${j?`<dl class="mk"><dt>借</dt><dd>${esc(nm(j.dr))}</dd><dt>貸</dt><dd>${esc(nm(j.cr))}</dd><dt>金額</dt><dd class="n">${f1(+j.amt)} 百萬盾 · ${esc(j.date)}</dd></dl><div class="fbt"><button class="bt" data-undo>取消入帳</button><span class="sm">取消後三大表會馬上扣回</span></div>`
  :`<div class="fg"><label class="w2">模塊（LINE 只選到大類，模塊在這裡選）<select id="fp_mod">${ms.map(q=>`<option value="${q.id}"${q.id===pmod?' selected':''}>${q.id} ${esc(q.n)}${q.tmp?'（暫放）':''}</option>`).join('')}</select></label>
  <label>借方科目<select id="fp_dr">${drs.map(a=>`<option value="${a.id}">${a.id} ${esc(a.zh)}</option>`).join('')}</select></label><label>貸方科目<select id="fp_cr">${crs.map(a=>`<option value="${a.id}"${crD&&a.id===crD.id?' selected':''}>${a.id} ${esc(a.zh)}</option>`).join('')}</select></label>
  <label>金額（百萬盾${x.own&&x.amt?'；單據 '+Number(x.amt).toLocaleString('en-US'):''}）<input id="fp_amt" inputmode="decimal" value="${x.amt?Math.round(x.amt)/1e6:''}" placeholder="單據總額 ÷ 1,000,000"></label><label>日期（月/日）<input id="fp_dt" maxlength="5" value="${esc(dt)}"></label></div>
  <div class="fbt">${st==='ready'?`<button class="bt pri" data-post>入帳</button><button class="bt" data-fin="待確認">改回待確認</button>`:x.st==='完成'?`<button class="bt pri" data-fin="確認無誤">確認無誤</button><button class="bt" data-fin="退回">退回</button>`:`<button class="bt pri" disabled>入帳</button>`}<span class="sm" id="fp_msg" aria-live="polite">${st==='ready'?'借貸各一筆，三大表馬上更新':x.st==='完成'?'試用版你就是財務：先確認，再入帳':'單據還在上傳，先不能入帳'}</span></div>`}
  ${x.iss?`<p class="sm pis">檢查結果：${esc(x.iss).slice(0,120)}</p>`:''}${x.img?`<button class="bt ln" style="align-self:flex-start" data-img>看照片</button>`:''}</div>`;
  const q=s=>box.querySelector(s);q('[data-bk]').onclick=()=>{step=0;draw()};
  if(q('#fp_mod'))q('#fp_mod').onchange=e=>{pmod=e.target.value;draw()};
  if(q('[data-post]'))q('[data-post]').onclick=()=>{const amt=+String(q('#fp_amt').value).replace(/,/g,''),d=q('#fp_dt').value.trim();if(!(amt>0))return q('#fp_msg').textContent='金額要大於 0';if(!/^\d{2}\/\d{2}$/.test(d))return q('#fp_msg').textContent='日期寫成 12/22 這樣';
   const dr=q('#fp_dr').value,cr=q('#fp_cr').value;act(async()=>{await jr(d,'LINE',x.id,dr,cr,amt);say(x.id+' 已入帳：借 '+dr+'／貸 '+cr)})};
  if(q('[data-img]'))q('[data-img]').onclick=()=>window.FYC&&FYC.photo(x.id);
  box.querySelectorAll('[data-fin]').forEach(b=>b.onclick=()=>act(async()=>{await api.setFin(x.id,b.dataset.fin);IN=normIn(await api.getInbox());say(x.id+(b.dataset.fin==='確認無誤'?' 已確認，可以入帳':b.dataset.fin==='退回'?' 已退回':' 改回待確認'))}));
  if(q('[data-undo]'))q('[data-undo]').onclick=()=>act(async()=>{S.journal=S.journal.filter(r=>r.id!==j.id);await api.remove('journal',j.id);say(x.id+' 已取消入帳')});
 }
 /* ---- v6（2026-12-23）：月結＝折舊＋匯率重估。規則、月底匯率、實際外幣餘額放在 close 分頁；按了才產生分錄，可以取消 ---- */
 const R6=x=>Math.round(x*1e6)/1e6,M2=m=>String(m).padStart(2,'0'),CREF=m=>'2026M'+M2(m),MEND=m=>M2(m)+'/'+[31,28,31,30,31,30,31,31,30,31,30,31][m-1];
 const f0=v=>Math.round(v).toLocaleString('en-US'),sgn=v=>(v>0?'+':v<0?'−':'')+f1(Math.abs(v));
 const nmb=s=>{s=String(s==null?'':s).trim().replace(/\s/g,'');if(!s)return NaN;if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d+,\d{1,2}$/.test(s))s=s.replace(',','.');else s=s.replace(/,/g,'');return +s};
 const clo=()=>(S&&S.close||[]).map(r=>({...r,id:String(r.id),kind:String(r.kind||''),m:+r.m||0,key:String(r.key==null?'':r.key),a:String(r.a==null?'':r.a),b:String(r.b==null?'':r.b),val:r.val===''||r.val==null||isNaN(+r.val)?null:+r.val,sure:+r.sure?1:0,note:String(r.note||'')}));
 const refM=j=>+String(j.ref||'').slice(5,7)||0;
 const cDone=(m,src)=>(S.journal||[]).some(j=>j.src===src&&String(j.ref).startsWith(CREF(m)));
 const ruleUse=id=>clo().filter(r=>(r.kind==='dep'&&(r.key===id||r.a===id||r.b===id))||(r.kind==='fx'&&(r.key===id||r.b===id)));
 const putC=row=>{S.close=S.close||[];const i=S.close.findIndex(x=>String(x.id)===row.id);if(i<0)S.close.push(row);else S.close[i]=row};
 function seedClose(){
  const has=id=>accs().some(a=>a.id===id),o=[];
  [['120301',20,'610501','120302',1,'範例年限'],['120401',8,'610502','120402',0,'範例年限，導入時要確認'],['120501',5,'610503','120502',0,'範例年限，導入時要確認'],['120601',4,'620801','120602',0,'範例年限，導入時要確認'],['120701',8,'620802','120702',0,'範例年限，導入時要確認']]
   .forEach(r=>{if(has(r[0])&&has(r[2])&&has(r[3]))o.push({id:'D'+r[0],kind:'dep',m:'',key:r[0],val:r[1],a:r[2],b:r[3],sure:r[4],note:r[5]})});
  [['110403',1,'美元應收，月底重估'],['210103',1,'美元應付，月底重估'],['110204',0,'銀行美元戶要不要重估，導入時要確認'],['110202',0,'銀行美元戶要不要重估，導入時要確認'],['110207',0,'銀行美元戶要不要重估，導入時要確認'],['110102',0,'零用金美元要不要重估，導入時要確認']]
   .forEach(r=>{if(has(r[0])&&has('810301'))o.push({id:'F'+r[0],kind:'fx',m:'',key:r[0],val:'',a:'USD',b:'810301',sure:r[1],note:r[2]})});
  o.push({id:'R0USD',kind:'rate',m:0,key:'USD',val:16000,a:'',b:'',sure:0,note:'期初匯率（範例）'});
  return o}
 let seedC=false;
 async function ensureClose(){if(seedC||!S||!accs().length||(S.close&&S.close.length))return;seedC=true;try{const rows=seedClose();S.close=rows;await api.putAll('close',rows)}catch(e){say('月結設定寫不進去：'+(e.message||e))}seedC=false}
 function closeCalc(m,B){
  const C=clo(),A=accs(),by={};A.forEach(a=>by[a.id]=a);const J=S.journal||[],ref=CREF(m),z=id=>B.bal[id]||Array(13).fill(0);
  const eff=(j,a)=>{const s=CRN[a.cls]?-1:1,v=+j.amt||0;return (String(j.dr)===a.id?s*v:0)-(String(j.cr)===a.id?s*v:0)};
  const DR=C.filter(r=>r.kind==='dep'),daN={};DR.forEach(r=>daN[r.b]=(daN[r.b]||0)+1);
  const dep=DR.map(r=>{const a=by[r.key],x=by[r.a],d=by[r.b],pj=J.find(j=>j.src==='折舊'&&String(j.ref)===ref+'-'+r.key),life=r.val||0;
   const cost=a?z(a.id)[m-1]:0,accu=d?-z(d.id)[m-1]:0,left=daN[r.b]===1?Math.max(0,cost-accu):Infinity,amt=life>0&&cost>0?R6(Math.min(cost/(life*12),left)):0;
   const why=!a?'資產科目已刪':!x?'費用科目已刪':!d?'累計科目已刪':!(life>0)?'年限沒填':cost<=0?'沒有成本':amt<=0?'已提完':'';
   return{r,a,x,d,life,cost,accu,amt:why?0:amt,why,pj}});
  let lastM=0;J.forEach(j=>{if(j.src==='重估'){const q=refM(j);if(q<m&&q>lastM)lastM=q}});
  const later=J.some(j=>j.src==='重估'&&refM(j)>m),FR=C.filter(r=>r.kind==='fx');
  const rt=(mm,cur)=>{const r=C.find(x=>x.kind==='rate'&&x.m===mm&&x.key===cur);return r&&r.val>0?r.val:0};
  const fx=FR.map(r=>{const a=by[r.key],g=by[r.b],cur=r.a||'USD',pj=J.filter(j=>j.src==='重估'&&String(j.ref)===ref+'-'+r.key);
   const pe=a?pj.reduce((s,j)=>s+eff(j,a),0):0,book=a?z(a.id)[m]-pe:0,rate=rt(m,cur),prev=rt(lastM,cur),bl=C.find(x=>x.kind==='bal'&&x.m===m&&x.key===r.key),has=!!(bl&&bl.val!=null);
   const fb=has?bl.val:prev?book*1e6/prev:null,target=fb!=null&&rate?fb*rate/1e6:null,why=!a?'科目已刪':!g?'損益科目已刪':!rate?'先填匯率':fb==null?'填實際餘額':'';
   const diff=why?null:R6(target-book),sg=a&&CRN[a.cls]?-1:1;
   return{r,a,g,cur,book,rate,prev,fb,est:!has,target,diff,gain:diff==null?null:sg*diff,pe,pgain:sg*pe,pj,why}});
  return{dep,fx,lastM,later,rt,curs:[...new Set(FR.map(r=>r.a||'USD'))],depDone:cDone(m,'折舊'),fxDone:cDone(m,'重估')}}
 const mkJ=(date,src,ref,dr,cr,amt)=>{const r={id:nid('J',S.journal),date,src,ref,dr,cr,amt:+amt};S.journal.push(r);return r};
 const addJ=async rows=>{if(api.addRows)await api.addRows('journal',rows);else for(const r of rows)await api.upsert('journal',r)};
 const delJ=async ids=>{S.journal=S.journal.filter(j=>!ids.includes(j.id));if(!ids.length)return;if(api.removeRows)await api.removeRows('journal',ids);else for(const id of ids)await api.remove('journal',id)};
 const postDep=ms=>act(async()=>{const rows=[];for(const m of ms){if(cDone(m,'折舊'))continue;closeCalc(m,build26()).dep.forEach(o=>{if(o.amt>0)rows.push(mkJ(MEND(m),'折舊',CREF(m)+'-'+o.r.key,o.x.id,o.d.id,o.amt))})}
  if(!rows.length){say('沒有可以入帳的折舊');return}await addJ(rows);say(`折舊已入帳：${rows.length} 筆，合計 ${f1(rows.reduce((s,r)=>s+r.amt,0))} 百萬盾`)});
 const postFx=m=>act(async()=>{const K=closeCalc(m,build26());if(K.fxDone||K.later)return;const rows=[];
  K.fx.forEach(o=>{if(o.diff==null||Math.abs(o.diff)<1e-6)return;const up=o.diff>0,da=CRN[o.a.cls]?!up:up;rows.push(mkJ(MEND(m),'重估',CREF(m)+'-'+o.r.key,da?o.a.id:o.g.id,da?o.g.id:o.a.id,Math.abs(o.diff)))});
  if(!rows.length){say('沒有差額，不用入帳');return}await addJ(rows);const g=K.fx.reduce((s,o)=>s+(o.gain||0),0);say(`匯率重估已入帳：${rows.length} 筆，匯兌${g>=0?'利益':'損失'} ${f1(Math.abs(g))} 百萬盾`)});
 const cancelClose=(src,m)=>act(async()=>{const ids=(S.journal||[]).filter(j=>j.src===src&&String(j.ref).startsWith(CREF(m))).map(j=>j.id);await delJ(ids);say(`2026-${M2(m)} 的${src}已取消（${ids.length} 筆），三大表已扣回`)});
 /* 月結頁 */
 let ctab='dep',cm=0,csel='',cnew=false,cmsg='';
 const nowM=()=>{const d=new Date();return d.getFullYear()===2026?d.getMonth()+1:12},cNm=a=>a?a.id+' '+a.zh:'（科目已刪）';
 function cGet(){if(!cm){cm=1;for(let k=1;k<=nowM();k++){cm=k;if(!cDone(k,'折舊'))break}}return closeCalc(cm,build26())}
 function panelClose(p){
  if(!R22)loadRep();
  if(!accs().length||!R22){p.innerHTML='<p class="sm">月結準備中…（要先有科目表）</p>';return}
  const K=cGet(),dep=ctab==='dep',L=dep?K.dep:K.fx,done=dep?K.depDone:K.fxDone;
  if(!cnew&&!L.find(o=>o.r.id===csel))csel=L[0]?L[0].r.id:'';
  const strip=`<div class="cms" role="group" aria-label="月份">${Array.from({length:12},(_,i)=>{const k=i+1,d=cDone(k,'折舊'),f=cDone(k,'重估');return `<button type="button" data-cm="${k}" class="${d&&f?'d2':d||f?'d1':''}" aria-pressed="${k===cm}" aria-label="${k} 月：折舊${d?'已入帳':'未入帳'}，重估${f?'已入帳':'未入帳'}">${k}</button>`}).join('')}</div>`;
  let bar;
  if(dep){const tot=L.reduce((s,o)=>s+(o.pj?+o.pj.amt:o.amt),0);let gap=0;for(let k=1;k<cm;k++)if(!cDone(k,'折舊'))gap++;
   bar=`<div class="rq cq"><span class="sm">${cm} 月折舊</span><b class="n cva">${f1(tot)}</b>${done?'<span class="tg t2">已入帳</span><button class="bt" data-cx>取消</button>':`<button class="bt pri" data-cp ${tot>0?'':'disabled'}>入帳</button>${gap?`<button class="bt" data-ca>補齊 1–${cm} 月</button>`:''}`}</div>`}
  else{const g=L.reduce((s,o)=>s+(o.pj.length?o.pgain:o.gain||0),0),can=L.some(o=>o.diff!=null&&Math.abs(o.diff)>=1e-6);
   bar=`<div class="rq cq">${K.curs.map(c=>`${K.lastM?`<span class="sm rp0">上次（${K.lastM} 月）${f0(K.rt(K.lastM,c))}</span>`:`<label class="rt">期初 <input data-rt="0" data-cur="${esc(c)}" inputmode="decimal" value="${K.rt(0,c)||''}" ${done?'disabled':''} aria-label="${esc(c)} 期初匯率"></label>`}<label class="rt">${cm} 月底 <input data-rt="${cm}" data-cur="${esc(c)}" inputmode="decimal" value="${K.rt(cm,c)||''}" placeholder="${esc(c)} 匯率" ${done?'disabled':''} aria-label="${esc(c)} ${cm} 月底匯率"></label>`).join('')}<b class="n cva ${g<0?'neg':''}">${g<0?'損失 ':'利益 '}${f1(Math.abs(g))}</b>${done?`<span class="tg t2">已入帳</span><button class="bt" data-cx ${K.later?'disabled':''}>取消</button>`:`<button class="bt pri" data-cp ${can&&!K.later?'':'disabled'}>入帳</button>`}</div>`}
  const rows=L.map(o=>{const on=!cnew&&o.r.id===csel,hd=`<button class="ar hk mr acr clr${dep?'':' fxr'}${on?' on':''}" data-cr="${esc(o.r.id)}" aria-pressed="${on}"><i class="lp ${o.r.sure?'lg2':'ly'}"></i><span class="z"><b>${esc(cNm(o.a))}</b><span class="sm"> `;
   if(dep)return hd+`${o.life||'?'} 年${o.life>0?' · '+(100/o.life).toFixed(1)+'%／年':''}${o.r.sure?'':' · 不確定'}</span></span><span class="sm n">成本 ${f1(o.cost)}</span><span class="n">${o.pj?f1(+o.pj.amt):o.why?`<i>${o.why}</i>`:f1(o.amt)}</span></button>`;
   const po=o.pj.length>0;return hd+`${o.fb!=null?esc(o.cur)+' '+f0(o.fb)+(o.est?'（估）':''):esc(o.cur)}${o.r.sure?'':' · 不確定'}</span></span><span class="sm n">帳上 ${f1(o.book)}</span><span class="n ${(po?o.pgain:o.gain)<0?'neg':''}">${po?sgn(o.pe):o.why?`<i>${o.why}</i>`:sgn(o.diff)}</span></button>`});
  paged(p,'cl'+ctab+cm,strip+bar,rows.length?rows:['<p class="sm">還沒有規則。到「明細」按「＋ 新增」。</p>'],
   dep?'折舊＝上月底成本 ÷（年限 × 12），按「入帳」才產生分錄 · 黃燈＝不確定 · 單位：百萬盾':'差額＝外幣餘額 × 月底匯率 − 帳上 ·（估）＝帳上 ÷ 上次匯率；有對帳單就填實際餘額 · 單位：百萬盾',
   rs=>rs.querySelectorAll('[data-cr]').forEach(b=>b.onclick=()=>{csel=b.dataset.cr;cnew=false;cmsg='';if(!matchMedia(BIG).matches)step=4;draw()}));
  p.querySelectorAll('[data-cm]').forEach(b=>b.onclick=()=>{cm=+b.dataset.cm;cmsg='';draw()});
  const q=s=>p.querySelector(s);
  if(q('[data-cp]'))q('[data-cp]').onclick=()=>dep?postDep([cm]):postFx(cm);
  if(q('[data-ca]'))q('[data-ca]').onclick=()=>postDep(Array.from({length:cm},(_,i)=>i+1));
  if(q('[data-cx]'))q('[data-cx]').onclick=()=>cancelClose(dep?'折舊':'重估',cm);
  p.querySelectorAll('[data-rt]').forEach(i=>i.onchange=()=>{const v=nmb(i.value),mm=+i.dataset.rt,cur=i.dataset.cur,rid='R'+mm+cur;
   if(!String(i.value).trim()){if(!(S.close||[]).some(x=>String(x.id)===rid))return;act(async()=>{S.close=S.close.filter(x=>String(x.id)!==rid);await api.remove('close',rid);say(`${mm?mm+' 月底':'期初'} ${cur} 匯率已清掉`)});return}
   if(!(v>0)){say('匯率要大於 0');return}
   act(async()=>{const row={id:rid,kind:'rate',m:mm,key:cur,val:v,a:'',b:'',sure:mm?1:0,note:mm?'':'期初匯率'};putC(row);await api.upsert('close',row);say(`${mm?mm+' 月底':'期初'} ${cur} 匯率已存：${f0(v)}`)})});
 }
 function sideClose(){
  const box=$('#lgr');if(!accs().length||!R22){box.innerHTML='';return}
  const K=cGet(),dep=ctab==='dep',L=dep?K.dep:K.fx,done=dep?K.depDone:K.fxDone,A=accs().sort((a,b)=>a.id<b.id?-1:1),o=cnew?null:L.find(x=>x.r.id===csel)||L[0]||null;
  if(!o&&!cnew){box.innerHTML=`<div class="pn fm"><div class="ph"><button class="bt up" data-bk aria-label="回清單">←</button><b>還沒有${dep?'折舊':'重估'}規則</b></div><div class="fbt"><button class="bt pri" data-new>＋ 新增</button></div></div>`;box.querySelector('[data-new]').onclick=()=>{cnew=true;cmsg='';draw()};box.querySelector('[data-bk]').onclick=()=>{step=0;draw()};return}
  const r=o?o.r:{id:'',key:'',val:dep?8:null,a:dep?'':'USD',b:dep?'':'810301',sure:0,note:''},C=clo(),used=new Set(C.filter(x=>x.kind===(dep?'dep':'fx')).map(x=>x.key)),das=new Set(C.filter(x=>x.kind==='dep').map(x=>x.b));
  const opts=(list,sel)=>list.map(a=>`<option value="${a.id}"${a.id===sel?' selected':''}>${a.id} ${esc(a.zh)}</option>`).join('');
  const keyL=cnew?A.filter(a=>!used.has(a.id)&&(dep?a.cls==='FA'&&!das.has(a.id):BSC[a.cls]&&!/^(NI|EQ|RE)$/.test(a.cls))):A.filter(a=>a.id===r.key),PL=A.filter(a=>CLS[a.cls][1]==='P');
  let mk='';
  if(o&&dep)mk=`<dl class="mk cmk"><dt class="kq3">上月底成本</dt><dd class="n kq3">${f1(o.cost)}</dd><dt class="kq3">已提折舊</dt><dd class="n kq3">${f1(o.accu)} <span class="sm">還剩 ${f1(o.cost-o.accu)}</span></dd><dt>${cm} 月折舊</dt><dd class="n">${o.pj?`<b>${f1(+o.pj.amt)}</b> <span class="sm">已入帳 ${esc(o.pj.date)}</span>`:o.why?esc(o.why):`${f1(o.cost)} ÷（${o.life} 年 × 12）＝ <b>${f1(o.amt)}</b>`}</dd><dt class="kq2">分錄</dt><dd class="kq2">借 ${esc(cNm(o.x))}／貸 ${esc(cNm(o.d))}</dd></dl>`;
  else if(o){const po=o.pj.length>0,v=po?o.pe:o.diff,gn=po?o.pgain:o.gain,da=o.a&&(CRN[o.a.cls]?!(v>0):v>0);
   mk=`<dl class="mk cmk"><dt class="kq3">重估前帳上</dt><dd class="n kq3">${f1(o.book)}</dd><dt class="kq3">${esc(o.cur)} 餘額</dt><dd class="n kq3">${o.fb==null?'—':f0(o.fb)} <span class="sm">${o.fb==null?'沒有上次匯率，請填實際餘額':o.est?`系統估＝帳上 ÷ ${f0(o.prev)}`:'你填的實際餘額'}</span></dd><dt class="kq2">重估後</dt><dd class="n kq2">${o.target==null?esc(o.why||'—'):`${f0(o.fb)} × ${f0(o.rate)} ＝ <b>${f1(o.target)}</b>`}</dd><dt>差額</dt><dd class="n">${v==null||!o.a||!o.g?'—':`<b class="${gn<0?'neg':''}">${sgn(v)}</b> <span class="sm">${po?'已入帳 · ':''}${Math.abs(v)<1e-6?'不用分錄':`借 ${esc(da?o.a.zh:o.g.zh)}／貸 ${esc(da?o.g.zh:o.a.zh)}`}</span>`}</dd></dl>`}
  const bl=!dep&&o?C.find(x=>x.kind==='bal'&&x.m===cm&&x.key===r.key):null;
  const form=dep?`<label>資產科目<select id="c_key" ${cnew?'':'disabled'}>${opts(keyL,r.key)}</select></label><label>年限（年）<input id="c_life" inputmode="decimal" value="${r.val==null?'':r.val}"></label><label>折舊費用科目<select id="c_a">${opts(PL,r.a||'610501')}</select></label><label>累計折舊科目<select id="c_b">${opts(A.filter(a=>a.cls==='FA'),r.b)}</select></label>`
   :`<label>要重估的科目<select id="c_key" ${cnew?'':'disabled'}>${opts(keyL,r.key)}</select></label><label>幣別<input id="c_cur" maxlength="3" value="${esc(r.a||'USD')}"></label><label>${cm} 月底實際餘額（外幣）<input id="c_bal" inputmode="decimal" value="${bl&&bl.val!=null?bl.val:''}" placeholder="不填＝用系統估" ${done?'disabled':''}></label><label>匯兌損益科目<select id="c_b">${opts(PL.slice().sort((p,q)=>(p.cls==='OT'?0:1)-(q.cls==='OT'?0:1)),r.b||'810301')}</select></label>`;
  box.innerHTML=`<div class="pn fm"><div class="ph"><button class="bt up" data-bk aria-label="回清單">←</button><b>${cnew?(dep?'新增折舊規則':'新增要重估的科目'):esc(cNm(o.a))}</b><span class="sc ${cnew?'':r.sure?'kD':''}">${cnew?'新的':r.sure?'已確認':'不確定'}</span><span class="sm">2026-${M2(cm)} · 百萬盾</span></div>${mk}
  <div class="fg fc">${form}<label class="w2 nt">備註<input id="c_note" maxlength="80" value="${esc(r.note||'')}"></label><label class="ck w2"><input type="checkbox" id="c_sure" ${r.sure?'checked':''}>已確認<span class="sm ckx">　已和財務對過；不勾＝不確定</span></label></div>
  <div class="fbt"><button class="bt pri" data-save>儲存</button>${cnew?'<button class="bt" data-cancel>取消</button>':'<button class="bt" data-del>刪除規則</button><button class="bt" data-new>＋ 新增</button>'}<span class="sm" id="c_msg" aria-live="polite">${esc(cmsg)||(done&&!cnew?'這個月已入帳；改了規則，要取消再入帳才會重算':'')}</span></div></div>`;
  const q=s=>box.querySelector(s),msg=t=>{cmsg=t;q('#c_msg').textContent=t};
  q('[data-bk]').onclick=()=>{step=0;cnew=false;draw()};
  if(q('[data-cancel]'))q('[data-cancel]').onclick=()=>{cnew=false;cmsg='';step=0;draw()};
  if(q('[data-new]'))q('[data-new]').onclick=()=>{cnew=true;cmsg='';draw()};
  if(q('[data-del]'))q('[data-del]').onclick=()=>act(async()=>{S.close=(S.close||[]).filter(x=>String(x.id)!==r.id);await api.remove('close',r.id);csel='';cmsg='';step=0;say((dep?'折舊':'重估')+'規則 '+r.key+' 已刪除')});
  q('[data-save]').onclick=()=>{const key=q('#c_key').value,b=q('#c_b').value,sure=q('#c_sure').checked?1:0,note=q('#c_note').value.trim();
   if(!key)return msg(dep?'沒有可以加的固定資產科目':'沒有可以加的科目');
   if(dep){const life=nmb(q('#c_life').value),a=q('#c_a').value;if(!(life>0))return msg('年限要大於 0');if(!b||a===key||b===key||a===b)return msg('三個科目要不一樣');
    const row={id:'D'+key,kind:'dep',m:'',key,val:life,a,b,sure,note};act(async()=>{putC(row);await api.upsert('close',row);csel=row.id;cnew=false;cmsg='已儲存';say('折舊規則 '+key+' 已儲存')});return}
   const cur=q('#c_cur').value.trim().toUpperCase()||'USD',bs=q('#c_bal').value.trim(),bv=bs===''?null:nmb(bs),bid='B'+cm+'-'+key;
   if(!/^[A-Z]{3}$/.test(cur))return msg('幣別寫 3 個英文字母，例 USD');if(bs!==''&&isNaN(bv))return msg('餘額要是數字');if(b===key)return msg('損益科目不能和重估的科目一樣');
   const row={id:'F'+key,kind:'fx',m:'',key,val:'',a:cur,b,sure,note};
   act(async()=>{putC(row);await api.upsert('close',row);
    if(!done){const had=(S.close||[]).some(x=>String(x.id)===bid);if(bv==null){if(had){S.close=S.close.filter(x=>String(x.id)!==bid);await api.remove('close',bid)}}else{const br={id:bid,kind:'bal',m:cm,key,val:bv,a:cur,b:'',sure:1,note:''};putC(br);await api.upsert('close',br)}}
    csel=row.id;cnew=false;cmsg='已儲存';say('重估規則 '+key+' 已儲存'+(bv!=null&&!done?`；${cm} 月底餘額 ${cur} ${f0(bv)}`:''))})};
 }
 function draw(){
  pickR();
  const big=matchMedia(BIG).matches,root=el.querySelector('.lg');
  el.querySelectorAll('.md button').forEach(b=>{b.classList.toggle('on',b.dataset.m===mode);b.setAttribute('aria-selected',b.dataset.m===mode)});
  root.classList.toggle('hm',mode==='home');
  if(mode==='home'){root.classList.remove('jv','rpm','ovm');home();state();return}
  const fw=$('#lgf');
  if(mode==='rep'){
   if(!R)loadRep();
   const tabs=(R&&R.sheets||[]).map((s,i)=>[String(i),(R.short||SHORT)[i]||s.name]);tabs.push(['-1','依單位'],['plan','重點']);
   fw.className='fw rp';fw.innerHTML=yrBtns()+tabs.map(t=>`<button data-r="${t[0]}"${t[0]==='-1'?' class="uv"':''}><span>${esc(t[1])}</span></button>`).join('');
   bindYr(fw);fw.querySelectorAll('button[data-r]').forEach(b=>{const on=b.dataset.r==='plan'?step===4:(step!==4&&+b.dataset.r===ri);b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.onclick=()=>{if(b.dataset.r==='plan')step=4;else{ri=+b.dataset.r;gi=-1;pa='';uu='';step=0}fire();draw()}});
  }else if(mode==='acc'){
   fw.className='fw fac';fw.innerHTML=AF.map(f=>`<button role="tab" data-f="${f[0]}"><span>${f[1]}</span></button>`).join('')+`<button role="tab" data-s="4"><span>編輯</span></button>`;
   fw.querySelectorAll('button').forEach(b=>{const on=b.dataset.s?step===4:(step!==4&&b.dataset.f===af);b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.onclick=()=>{if(b.dataset.s)step=4;else{af=b.dataset.f;step=0;anew=false}draw()}});
  }else if(mode==='post'){
   fw.className='fw fpo';fw.innerHTML=`<button role="tab" data-s="0"><span>單據清單</span></button><button role="tab" data-s="4"><span>入帳</span></button>`;
   fw.querySelectorAll('button').forEach(b=>{const on=(+b.dataset.s===4)===(step===4);b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.onclick=()=>{step=+b.dataset.s;draw()}});
  }else if(mode==='close'){
   fw.className='fw fcl';fw.innerHTML=`<button role="tab" data-t="dep"><span>折舊</span></button><button role="tab" data-t="fx"><span>匯率重估</span></button><button role="tab" data-s="4"><span>明細</span></button>`;
   fw.querySelectorAll('button').forEach(b=>{const on=b.dataset.s?step===4:(step!==4&&b.dataset.t===ctab);b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.onclick=()=>{if(b.dataset.s)step=4;else{ctab=b.dataset.t;step=0;cnew=false;csel='';cmsg=''}draw()}});
  }else if(mode==='in'){
   fw.className='fw fin';fw.innerHTML=[1,2,3].map(c=>`<button role="tab" data-c="${c}"><b>${'①②③'[c-1]}</b><span>${CAT[c].n}</span><i>${CAT[c].u}</i></button>`).join('')+`<button role="tab" data-s="4"><b>單</b><span>單據</span><i></i></button>`;
   fw.querySelectorAll('button').forEach(b=>{const on=b.dataset.s?step===4:(step!==4&&+b.dataset.c===icat);b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.onclick=()=>{if(b.dataset.s)step=4;else{icat=+b.dataset.c;imod='';step=0;fire()}draw()}});
  }else{
   fw.className='fw fw5';fw.innerHTML=`<button role="tab" data-s="ov" class="fo"><b>◎</b><span>總覽</span><i>流程圖</i></button>`+STEPS[mode].map((s,i)=>`<button role="tab" data-s="${i}"><b>${s[0]}</b><span>${s[1]}</span><i>${s[2]}</i></button>`).join('');
   fw.querySelectorAll('button').forEach(b=>{const on=b.dataset.s==='ov'?ov&&step!==4:(!ov||+b.dataset.s===4)&&+b.dataset.s===step;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.onclick=()=>{if(b.dataset.s==='ov'){ov=true;step=0}else{ov=+b.dataset.s===4?ov:false;step=+b.dataset.s}draw()}});
  }
  if(step===4&&big)step=0;
  root.classList.toggle('jv',step===4);root.classList.toggle('rpm',mode==='rep');root.classList.toggle('ovm',(mode==='buy'||mode==='sell')&&ov&&step!==4);
  if(!S){$('#lgp').innerHTML='<p class="sm">讀取中…</p>';state();return}
  if(step<4){const p=$('#lgp');mode==='rep'?panelRep(p):mode==='in'?panelIn(p):mode==='acc'?panelAcc(p):mode==='post'?panelPost(p):mode==='close'?panelClose(p):ov?panelFlow(p):mode==='buy'?panelBuy(p):panelSell(p)}
  if(mode==='rep')planRep();else if(mode==='in')sideIn();else if(mode==='acc')sideAcc();else if(mode==='post')sidePost();else if(mode==='close')sideClose();else dash();
  say(msg);state();
 }
 load();
 return{reload:()=>{R=null;R22=null;TREE={};IN=null;load()},reset:()=>act(async()=>{const d=await api.reset();if(d&&d.receipts)S=d;say('已重設成範例資料')}),redraw:()=>draw(),
  go:(m,a)=>{mode=m;step=0;ov=true;msg='';if(m==='in'){icat=+a||icat;imod=''}if(m==='close'){ctab=a==='fx'?'fx':'dep';cnew=false}if(m==='rep'){gi=-1;pa='';uu='';ex=a==='key';if(a==='key'){ri=1;step=matchMedia(BIG).matches?0:4}else if(a==='unit')ri=-1;else if(a!=null&&a!=='')ri=+a||0}draw()},
  get mode(){return mode},get year(){return yr},setYear:setYr,
  cover:()=>R22&&R22.meta&&R22.meta.length?coverage(R22.meta.map(x=>({c:String(x[0]),m:x[4]}))):null,
  summary:()=>{if(!S)return null;const f=m=>{const st=stages(m),tot=st.reduce((a,x)=>a+sumA(x.L),0)||1,dn=st[st.length-1],w=st.filter(x=>!x.done).sort((a,b)=>sumA(b.L)-sumA(a.L))[0];return{pct:Math.round(sumA(dn.L)/tot*100),stuck:tot-sumA(dn.L),n:st.filter(x=>!x.done).reduce((a,x)=>a+x.L.length,0),worst:w&&sumA(w.L)?w.n:'',st:st.map(x=>({n:x.n,c:x.L.length,done:!!x.done,worst:x===w&&sumA(x.L)>0}))}};
   let rep=null;if(R&&!R.err&&R.sheets.length){const {ks,bads}=repSum();rep={ks:ks.map(([T,g,n])=>{const j=col(T);return{n,v:g.vals[j],lab:T.labs[j]||''}}),bads:bads.length,red:bads.filter(b=>b.l==='r').length}}
   return{inbox:IN?Object.assign(cnt3(inOf(0)),{total:inOf(0).length,cat:[1,2,3].map(c=>inOf(c).length),err:IN.err}):null,buy:f('buy'),sell:f('sell'),rep}}};
}
/* 150 個科目裡，已有入口的有幾個：LINE 已接的模塊、兩條鏈、系統自己算（規則＋月結） */
function coverage(A){const nl=new Set();MODS.filter(m=>m.ln).forEach(m=>m.ac.forEach(c=>nl.add(c)));const ch=Object.keys(CHAIN).filter(c=>!nl.has(c));let auto=0;A.forEach(a=>{if(a.m!=='D'&&!CHAIN[a.c]&&!nl.has(a.c))auto++});const tot=nl.size+ch.length+auto;return{line:nl.size,chain:ch.length,auto,tot,n:A.length,pct:Math.round(tot/A.length*100)}}
window.Ledger={mount,mock,gas,SEED,MODS,CAT,CLS,UN,AC,CHAIN,LINE:LINE_URL,QR,coverage};
})();
