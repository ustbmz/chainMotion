(function(){
'use strict';
var T=function(s){return window.I18N?window.I18N.t(s):s;};
var CHAPTERS=[
{name:'第 1 章 · 密码学基础',items:[['哈希雪崩','hash'],['单向漏斗','funnel'],['数字签名','signature'],['Merkle 汇聚','merkle'],['加密信道','channel']]},
{name:'第 2 章 · 账本与区块',items:[['交易池','mempool'],['哈希链余辉','chain'],['Nonce 搜索','nonce'],['双花拦截','doublespend'],['时间戳排序','timestamp']]},
{name:'第 3 章 · 共识机制',items:[['共识收敛','consensus'],['PoW 算力竞赛','pow'],['PoS 质押权重','pos'],['分叉与最长链','fork'],['51% 攻击','attack51'],['最终性','finality']]},
{name:'第 4 章 · 网络与交易',items:[['P2P 广播','p2p'],['交易生命周期','txlife'],['Gas 市场','gas'],['区块传播','propagate'],['状态同步','sync']]},
{name:'第 5 章 · 合约与 EVM',items:[['状态机','statetable'],['字节码执行','bytecode'],['重入攻击','reentrancy'],['事件日志','logs'],['预言机注入','oracle']]},
{name:'第 6 章 · DeFi 与永续合约',items:[['AMM 曲面','amm'],['流动性池','liquidity'],['抵押清算','liquidation'],['保证金杠杆','leverage'],['指数与标记价','indexprice'],['资金费率','funding'],['强平与保险基金','liquidationengine']]}
];
var mapEl=document.getElementById('map');
var titleEl=document.getElementById('title'),subtitleEl=document.getElementById('subtitle');
var infoEl=document.getElementById('info'),actBtn=document.getElementById('actBtn');
var playBtn=document.getElementById('playBtn'),resetBtn=document.getElementById('resetBtn');
var altBtn=document.getElementById('altBtn');
var chapterLabel=document.getElementById('chapterLabel'),progressLabel=document.getElementById('progressLabel');
var narEl=document.getElementById('narration'),narBadge=document.getElementById('narBadge'),narStep=document.getElementById('narStep');
var narTitle=document.getElementById('narTitle'),narText=document.getElementById('narText'),narFill=document.getElementById('narFill'),narDots=document.getElementById('narDots');
var labelBtn=document.getElementById('labelBtn'),modeBtn=document.getElementById('modeBtn');
var labelsEl=document.getElementById('labels'),linesEl=document.getElementById('labelLines'),boxesEl=document.getElementById('labelBoxes'),textEl=document.getElementById('textMode');
var quizBtn=document.getElementById('quizBtn'),bossBtn=document.getElementById('bossBtn'),modal=document.getElementById('quizModal');
var quizTag=document.getElementById('quizTag'),quizBody=document.getElementById('quizBody'),quizClose=document.getElementById('quizClose');
var visited={},currentKey=null,currentChapter=0,narSteps='',labelsOn=true,textMode=false,labelNodes=[];
var passed={},bossPassed={},bossQueue=[],bossIdx=0,bossScore=0;
function updateProgress(){
var n=0;for(var k in passed)if(passed[k])n++;
progressLabel.textContent=T('进度')+' '+visitedCount()+' / '+total()+'  ·  '+T('测验')+' '+n+' / '+total();
}
function showQuestion(q,index,total,onPick){
quizBody.innerHTML='<p id="qTitle">'+(index?'<span class="qBadge">'+index+' / '+total+'</span>':'')+'<span class="qText">'+T(q.q)+'</span></p>';
q.o.forEach(function(opt,i){
var b=document.createElement('button');b.className='qOpt';
b.innerHTML='<span class="qKey">'+String.fromCharCode(65+i)+'</span><span class="qOptText">'+T(opt)+'</span>';
b.onclick=function(){onPick(i,b);};quizBody.appendChild(b);
});
var fb=document.createElement('div');fb.id='qFeed';quizBody.appendChild(fb);
}
function openQuiz(){
var q=window.Explain&&window.Explain[currentKey]&&window.Explain[currentKey].quiz;
if(!q){infoEl.innerHTML=T('本关暂无测验题。');return;}
quizTag.textContent=T('本关测验')+(passed[currentKey]?T(' · 已通过'):'');
showQuestion(q,0,0,function(i,btn){
var ok=i===q.a;
Array.prototype.forEach.call(quizBody.querySelectorAll('.qOpt'),function(b,j){b.className='qOpt'+(j===q.a?' right':(j===i?' wrong':''));});
quizBody.querySelector('#qFeed').innerHTML='<b>'+T(ok?'回答正确':'回答错误')+'</b> · '+T(q.e);
if(ok){passed[currentKey]=true;updateProgress();}
infoEl.innerHTML='<b>'+T('测验结果')+'</b> · '+(ok?T('通过'):T('未通过'))+'：'+T(q.e);
});
modal.classList.remove('hidden');
}
function openBoss(){
var keys=CHAPTERS[currentChapter].items.map(function(x){return x[1];}).filter(function(k){return k&&window.Explain&&window.Explain[k]&&window.Explain[k].quiz;});
bossQueue=keys.slice(0,3);bossIdx=0;bossScore=0;
quizTag.textContent=T(CHAPTERS[currentChapter].name)+' · '+T('章节 Boss');
nextBoss();modal.classList.remove('hidden');
}
function nextBoss(){
if(bossIdx>=bossQueue.length){
var win=bossScore>=2;
if(win)bossPassed[currentChapter]=true;
quizBody.innerHTML='<p id="qTitle">'+(win?'<b>'+T('Boss 战通过')+'</b> · '+T('本章知识已掌握'):T('Boss 战未通过'))+'</p><div id="qFeed">'+T('答对 ')+bossScore+' / '+bossQueue.length+T(' 题。')+(win?T('已获得章节徽章。'):T('至少答对 2 题即可通过，可再次挑战。'))+'</div>';
var again=document.createElement('button');again.className='qNext';again.textContent=T('重新挑战');again.onclick=openBoss;quizBody.appendChild(again);
renderMap();return;
}
var q=window.Explain[bossQueue[bossIdx]].quiz;
showQuestion(q,bossIdx+1,bossQueue.length,function(i,btn){
var ok=i===q.a;if(ok)bossScore++;
Array.prototype.forEach.call(quizBody.querySelectorAll('.qOpt'),function(b,j){b.className='qOpt'+(j===q.a?' right':(j===i?' wrong':''));});
quizBody.querySelector('#qFeed').innerHTML='<b>'+T(ok?'正确':'错误')+'</b> · '+T(q.e);
var next=document.createElement('button');next.className='qNext';next.textContent=T(bossIdx+1<bossQueue.length?'下一题':'查看结果');
next.onclick=function(){bossIdx++;nextBoss();};quizBody.appendChild(next);
});
}
function buildLabels(key){
var list=(window.Explain&&window.Explain[key]&&window.Explain[key].annot)||[];
boxesEl.innerHTML='';linesEl.innerHTML='';labelNodes=[];
list.forEach(function(an){
var box=document.createElement('div');box.className='lb';
var b=document.createElement('b'),d=document.createElement('span');b.textContent=T(an.t);d.textContent=T(an.d);box.appendChild(b);box.appendChild(d);boxesEl.appendChild(box);
var ns='http://www.w3.org/2000/svg',line=document.createElementNS(ns,'line'),dot=document.createElementNS(ns,'circle');
line.setAttribute('stroke','#ffb84d');line.setAttribute('stroke-width','1');line.setAttribute('stroke-opacity','.7');
dot.setAttribute('r','3');dot.setAttribute('fill','#ffb84d');
linesEl.appendChild(line);linesEl.appendChild(dot);
labelNodes.push({an:an,box:box,line:line,dot:dot});
});
}
function updateLabels(){
if(!labelsOn||textMode||!labelNodes.length){labelsEl.classList.add('hidden');return;}
labelsEl.classList.remove('hidden');
var host=document.getElementById('scene'),w=host.clientWidth,h=host.clientHeight,placed=[];
function overlaps(r){for(var i=0;i<placed.length;i++){var p=placed[i];if(!(r.x+r.w+5<p.x||p.x+p.w+5<r.x||r.y+r.h+4<p.y||p.y+p.h+4<r.y))return true;}return false;}
labelNodes.forEach(function(o){
var q=window.Engine.project(o.an.p);
if(!q.visible){o.box.style.display='none';o.line.style.display='none';o.dot.style.display='none';return;}
o.box.style.display='block';
var bw=Math.min(o.box.offsetWidth||80,118),bh=Math.min(o.box.offsetHeight||20,20);
var side=o.an.side||(q.x<w/2?'left':'right'),gap=26;
if(o.an.r){var q2=window.Engine.project([o.an.p[0]+o.an.r,o.an.p[1],o.an.p[2]]);gap=Math.max(26,Math.abs(q2.x-q.x)+14);}
var cx=Math.max(8,Math.min(w-8,q.x)),cy=Math.max(8,Math.min(h-8,q.y));
var bx,by;
if(side==='top'){bx=cx-bw/2;by=cy-gap-bh;}
else if(side==='bottom'){bx=cx-bw/2;by=cy+gap;}
else if(side==='left'){bx=cx-gap-bw;by=cy-bh/2;}
else{bx=cx+gap;by=cy-bh/2;}
bx=Math.max(8,Math.min(w-bw-8,bx));by=Math.max(8,Math.min(h-bh-8,by));
var baseX=bx,baseY=by,ok=false,shifts=[0,-24,24,-48,48];
for(var i=0;i<shifts.length;i++){
var tx=Math.max(8,Math.min(w-bw-8,baseX+(side==='top'||side==='bottom'?shifts[i]:0)));
var ty=Math.max(8,Math.min(h-bh-8,baseY+(side==='left'||side==='right'?shifts[i]:0)));
if(!overlaps({x:tx,y:ty,w:bw,h:bh})){bx=tx;by=ty;ok=true;break;}
}
if(!ok){o.box.style.display='none';o.line.style.display='none';o.dot.style.display='none';return;}
o.box.style.left=bx+'px';o.box.style.top=by+'px';
placed.push({x:bx,y:by,w:bw,h:bh});
o.line.style.display='block';o.dot.style.display='block';
o.line.setAttribute('x1',q.x);o.line.setAttribute('y1',q.y);
var ex2=bx+bw/2,ey2=by+bh/2;
if(side==='left'){ex2=bx+bw;}
else if(side==='right'){ex2=bx;}
else if(side==='top'){ey2=by+bh;}
else{ey2=by;}
o.line.setAttribute('x2',ex2);o.line.setAttribute('y2',ey2);
o.dot.setAttribute('cx',q.x);o.dot.setAttribute('cy',q.y);
});
}
function renderArticle(key){
var ex=window.Explain&&window.Explain[key];if(!ex)return;
var html='<div class="article"><button class="back-btn">← '+T('返回动画')+'</button><h1>'+T(titleEl.textContent)+'</h1><p class="lead">'+T(ex.lead)+'</p>';
ex.secs.forEach(function(s){html+='<div class="sec"><h2>'+T(s[0])+'</h2><p>'+T(s[1])+'</p></div>';});
html+='<div class="note"><b>'+T('易错点')+'</b><p>'+T(ex.note)+'</p></div></div>';
textEl.innerHTML=html;
textEl.querySelector('.back-btn').onclick=toggleMode;
}
function toggleMode(){
textMode=!textMode;
if(textMode){renderArticle(currentKey);textEl.classList.remove('hidden');modeBtn.textContent=T('返回动画');}
else{textEl.classList.add('hidden');modeBtn.textContent=T('文字讲解');}
}
var currentCap=null;
function onCaption(c){
if(!c){narEl.classList.add('hidden');currentCap=null;return;}
currentCap=c;
narEl.classList.remove('hidden');
narBadge.textContent=T(c.badge||'AUTO CAMERA');
narStep.textContent=String(c.index).padStart(2,'0')+' / '+String(c.total).padStart(2,'0');
narTitle.textContent=T(c.title);
narText.textContent=T(c.text);
narFill.style.width=(c.progress*100).toFixed(1)+'%';
var sig=c.steps.join('|');
if(sig!==narSteps){
narSteps=sig;narDots.innerHTML='';
c.steps.forEach(function(label,i){
var b=document.createElement('button');b.className='nar-dot';b.textContent=(i+1)+' '+T(label);
b.onclick=function(){window.Engine.stepTo(i);};
narDots.appendChild(b);
});
}
Array.prototype.forEach.call(narDots.children,function(b,i){b.className='nar-dot'+(i===c.index-1?' active':'');});
}
function total(){var n=0;CHAPTERS.forEach(function(c){n+=c.items.length;});return n;}
function visitedCount(){return Object.keys(visited).length;}
function renderMap(){
mapEl.innerHTML='';
CHAPTERS.forEach(function(ch,ci){
var box=document.createElement('div');box.className='chapter';
var h=document.createElement('h3');h.textContent=T(ch.name);
if(bossPassed[ci]){var bg=document.createElement('span');bg.className='qBadge';bg.textContent='BOSS ✓';h.appendChild(bg);}
box.appendChild(h);
ch.items.forEach(function(item){
var d=document.createElement('div');
var key=item[1];
d.className='item'+(key?'':' off')+(key===currentKey?' on':'')+(key&&visited[key]?' done':'');
d.innerHTML='<span>'+T(item[0])+'</span>'+(key?'<span class="tag">'+T('可运行')+'</span>':'<span class="tag">'+T('待实现')+'</span>');
if(key)d.onclick=function(){openItem(ci,key,item[0]);};
box.appendChild(d);
});
mapEl.appendChild(box);
});
}
function flatItems(){var arr=[];CHAPTERS.forEach(function(ch,ci){ch.items.forEach(function(item){if(item[1])arr.push({ci:ci,key:item[1],name:item[0]});});});return arr;}
function stepItem(dir){
var list=flatItems(),idx=-1;
for(var i=0;i<list.length;i++)if(list[i].key===currentKey){idx=i;break;}
var n=idx+dir;
if(n<0||n>=list.length)return;
var t=list[n];openItem(t.ci,t.key,t.name);
var map=document.getElementById('map');if(map){var el=map.querySelector('.item.on');if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest'});}
}
function openItem(ci,key,name){
currentKey=key;currentChapter=ci;visited[key]=true;
var mod=window.Principles[key];
titleEl.textContent=T(name);subtitleEl.textContent=T(mod.subtitle);
actBtn.textContent=T(mod.action);infoEl.innerHTML=T(mod.info);
if(mod.alt){altBtn.classList.remove('hidden');altBtn.textContent=T(mod.altLabel||'切换模式');}
else{altBtn.classList.add('hidden');}
chapterLabel.textContent=T(CHAPTERS[ci].name);
var flat=flatItems(),fi=0;for(var i=0;i<flat.length;i++)if(flat[i].key===key){fi=i;break;}
document.getElementById('prevBtn').disabled=(fi<=0);
document.getElementById('nextBtn').disabled=(fi>=flat.length-1);
updateProgress();
window.Engine.load(key,function(msg){infoEl.innerHTML=T(msg);},onCaption);
buildLabels(key);renderArticle(key);
renderMap();
}
playBtn.onclick=function(){playing=!playing;window.Engine.setPlaying(playing);playBtn.textContent=T(playing?'暂停':'继续');};
var playing=true;
resetBtn.onclick=function(){window.Engine.resetView();infoEl.innerHTML='<b>'+T('视角已重置')+'</b> · '+T('拖拽旋转，滚轮缩放，点击发光元素继续探索。');};
actBtn.onclick=function(){var msg=window.Engine.act();if(msg)infoEl.innerHTML=T(msg);};
altBtn.onclick=function(){var msg=window.Engine.alt();if(msg)infoEl.innerHTML=T(msg);};
labelBtn.onclick=function(){labelsOn=!labelsOn;labelBtn.textContent=T(labelsOn?'隐藏标注':'显示标注');};
modeBtn.onclick=toggleMode;
document.getElementById('prevBtn').onclick=function(){stepItem(-1);};
document.getElementById('nextBtn').onclick=function(){stepItem(1);};
document.getElementById('narNext').onclick=function(){
if(!currentCap)return;
var i=currentCap.index%currentCap.total;
window.Engine.stepTo(i);
};
quizBtn.onclick=openQuiz;
bossBtn.onclick=openBoss;
quizClose.onclick=function(){modal.classList.add('hidden');};
modal.onclick=function(e){if(e.target===modal)modal.classList.add('hidden');};
window.Engine.setFrameCallback(updateLabels);
window.Engine.init(document.getElementById('scene'));
openItem(0,'hash','哈希雪崩');
// 语言切换：重渲染当前关卡的文字/标注/字幕/进度，按钮文字由 applyStatic 处理
var langBtn=document.getElementById('langBtn');
function syncLangBtn(){if(!langBtn||!window.I18N)return;
  langBtn.textContent=window.I18N.lang==='zh'?'中 / EN':'EN / 中';
  langBtn.title=window.I18N.lang==='zh'?'Switch to English':'切换到中文';
  langBtn.classList.toggle('on',window.I18N.lang==='en');}
if(langBtn)langBtn.onclick=function(){window.I18N.toggle();};
syncLangBtn();
window.I18N&&window.I18N.onChange(function(){
  syncLangBtn();
  if(currentKey){
    var mod=window.Principles[currentKey];
    // 当前关卡标题/副标题/章节名（openItem 里设置过，切换时要重译）
    var flat=flatItems(),fi=0;for(var i=0;i<flat.length;i++)if(flat[i].key===currentKey){fi=i;break;}
    if(flat[fi])titleEl.textContent=T(flat[fi].name);
    if(mod)subtitleEl.textContent=T(mod.subtitle);
    chapterLabel.textContent=T(CHAPTERS[currentChapter].name);
    buildLabels(currentKey);
    renderArticle(currentKey);
    updateProgress();
    if(mod)infoEl.innerHTML=T(mod.info);
    // 这些按钮文字由点击处理函数设置，切换瞬间需同步
    labelBtn.textContent=T(labelsOn?'隐藏标注':'显示标注');
    playBtn.textContent=T(playing?'暂停':'继续');
    modeBtn.textContent=T(textMode?'返回动画':'文字讲解');
    if(mod)actBtn.textContent=T(mod.action);
    renderMap();
  }
});
})();
