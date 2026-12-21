(function(){
"use strict";
var D = window.DICTIONARY_DATA;
var cats = D.categories;
var byKey = {};
cats.forEach(function(c){ byKey[c.key]=c; });

// 確認求む = 確認待ち候補 + 未確認・要照合の語録
var pending = byKey["pending"].records.map(function(r){return {cat:"確認待ち候補",r:r};});
var unconfirmed = byKey["goroku"].records
  .filter(function(r){return r.bucket==="未確認・要照合";})
  .map(function(r){return {cat:"語録（未確認）",r:r};});
var helpItems = pending.concat(unconfirmed);

var tabsEl=document.getElementById("tabs");
var homeView=document.getElementById("homeView");
var listView=document.getElementById("listView");
var cardsEl=document.getElementById("cards");
var searchBox=document.getElementById("searchBox");
var bucketFilter=document.getElementById("bucketFilter");
var resultCount=document.getElementById("resultCount");
var moreBtn=document.getElementById("moreBtn");
var current="home", shown=0, PAGE=60, currentItems=[];

document.getElementById("metaLine").textContent =
  D.meta.version+" ／ 全"+D.meta.total.toLocaleString()+"件収録 ／ 編纂："+D.meta.editor;

var countsEl=document.getElementById("counts");
cats.forEach(function(c){
  var d=document.createElement("div"); d.className="c";
  d.innerHTML=c.label+" <b>"+c.count.toLocaleString()+"</b>件";
  d.onclick=function(){select(c.key);};
  countsEl.appendChild(d);
});
var hc=document.createElement("div"); hc.className="c";
hc.innerHTML="確認求む <b>"+helpItems.length.toLocaleString()+"</b>件";
hc.onclick=function(){select("help");};
countsEl.appendChild(hc);

var tabDefs=[{key:"home",label:"トップ"}]
  .concat(cats.map(function(c){return {key:c.key,label:c.label};}))
  .concat([{key:"help",label:"確認求む"}]);
tabDefs.forEach(function(t){
  var b=document.createElement("button"); b.textContent=t.label; b.dataset.key=t.key;
  b.onclick=function(){select(t.key);};
  tabsEl.appendChild(b);
});

function badgeClass(bucket){
  return bucket==="公式資料確認"?"b-official":
         bucket==="二次資料・用例確認"?"b-secondary":
         bucket==="未確認・要照合"?"b-unconfirmed":"b-other";
}
function subText(r){
  var f=r.fields, parts=[];
  ["発言者（候補）","作品","用途","所属・流派","使用者（候補）","分類","場面","区分","巻・頁"]
    .forEach(function(k){ if(f[k]) parts.push(f[k]); });
  return parts.slice(0,3).join(" ／ ");
}
function itemsFor(key){
  if(key==="help") return helpItems;
  return byKey[key].records.map(function(r){return {cat:byKey[key].label,r:r};});
}
function select(key){
  current=key;
  Array.prototype.forEach.call(tabsEl.children,function(b){
    b.classList.toggle("active",b.dataset.key===key);});
  if(key==="home"){ homeView.hidden=false; listView.hidden=true; return; }
  homeView.hidden=true; listView.hidden=false;
  searchBox.value=""; bucketFilter.value="";
  applyFilter();
  window.scrollTo(0,0);
}
function applyFilter(){
  var q=searchBox.value.trim().toLowerCase(), bk=bucketFilter.value;
  currentItems=itemsFor(current).filter(function(it){
    if(bk && it.r.bucket!==bk) return false;
    if(!q) return true;
    var hay=(it.r.title+" "+Object.values(it.r.fields).join(" ")).toLowerCase();
    return q.split(/\s+/).every(function(w){return hay.indexOf(w)>=0;});
  });
  shown=0; cardsEl.innerHTML="";
  resultCount.textContent=currentItems.length.toLocaleString()+"件";
  renderMore();
}
function renderMore(){
  var frag=document.createDocumentFragment();
  currentItems.slice(shown,shown+PAGE).forEach(function(it){
    var b=document.createElement("button"); b.className="card";
    var t=document.createElement("p"); t.className="t"; t.textContent=it.r.title;
    var s=document.createElement("p"); s.className="s"; s.textContent=subText(it.r);
    var bd=document.createElement("span");
    bd.className="badge "+badgeClass(it.r.bucket); bd.textContent=it.r.bucket;
    b.appendChild(t); if(s.textContent) b.appendChild(s); b.appendChild(bd);
    if(current==="help"){
      var c=document.createElement("span"); c.className="s";
      c.textContent=" "+it.cat; b.appendChild(c);
    }
    b.onclick=function(){openModal(it);};
    frag.appendChild(b);
  });
  cardsEl.appendChild(frag);
  shown+=PAGE;
  moreBtn.hidden = shown>=currentItems.length;
}
moreBtn.onclick=renderMore;
searchBox.addEventListener("input",applyFilter);
bucketFilter.addEventListener("change",applyFilter);

var backdrop=document.getElementById("modalBackdrop");
function openModal(it){
  var r=it.r;
  document.getElementById("modalTitle").textContent=r.title;
  var mb=document.getElementById("modalBadge");
  mb.innerHTML="";
  var bd=document.createElement("span");
  bd.className="badge "+badgeClass(r.bucket); bd.textContent=r.bucket;
  mb.appendChild(bd);
  var tbl=document.getElementById("modalTable"); tbl.innerHTML="";
  Object.keys(r.fields).forEach(function(k){
    var tr=document.createElement("tr");
    var th=document.createElement("th"); th.textContent=k;
    var td=document.createElement("td"); td.textContent=r.fields[k];
    tr.appendChild(th); tr.appendChild(td); tbl.appendChild(tr);
  });
  var ml=document.getElementById("modalLinks"); ml.innerHTML="";
  var ep=document.createElement("p");
  var ea=document.createElement("a");
  var body="## 対象の項目\n"+r.title+"\n\n## 提供する情報\n- 作品名:\n- 巻・頁:\n- 発言者:\n- 場面の説明:\n\n## 根拠\n（原作で確認した、二次資料のURL、など）\n\n## クレジット表記\n（希望する名前。不要な場合は「不要」と書いてください）\n";
  ea.href="https://github.com/LittleMarissa/tough-dictionary/issues/new?title="+encodeURIComponent("[情報提供] "+r.title)+"&body="+encodeURIComponent(body);
  ea.textContent="この項目について情報提供・修正提案する";
  ea.className="edit-btn";
  ea.target="_blank"; ea.rel="noopener noreferrer";
  ep.appendChild(ea); ml.appendChild(ep);
  if(r.links.length){
    var h=document.createElement("p"); h.textContent="出典リンク："; ml.appendChild(h);
    r.links.forEach(function(u){
      var p=document.createElement("p");
      var a=document.createElement("a"); a.href=u; a.textContent=u;
      a.target="_blank"; a.rel="noopener noreferrer";
      p.appendChild(a); ml.appendChild(p);
    });
  }
  backdrop.hidden=false;
}
document.getElementById("modalClose").onclick=function(){backdrop.hidden=true;};
backdrop.addEventListener("click",function(e){ if(e.target===backdrop) backdrop.hidden=true; });
document.addEventListener("keydown",function(e){ if(e.key==="Escape") backdrop.hidden=true; });

select("home");
})();
