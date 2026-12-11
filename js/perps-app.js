/* 实战视图通用控制器：管理多个实战项目（永续合约 / 撮合引擎）
 * 职责：视图切换、项目切换、步骤渲染、代码高亮、进度持久化（按项目隔离）
 */
(function(){
'use strict';
var T=function(s){return window.I18N?window.I18N.t(s):s;};
var PROJECTS={
  theory:{course:window.TheoryCourse,store:'chain-motion-theory-v1',label:'原理精讲',sub:'33 关原理结构化讲义'},
  perps:{course:window.PerpsCourse,store:'chain-motion-perps-v1',label:'永续合约实战',sub:'从零写一个永续合约'},
  match:{course:window.MatchCourse,store:'chain-motion-match-v1',label:'撮合引擎实战',sub:'从零写一个订单簿撮合引擎'}
};

var view=document.getElementById('perpsView'),bodyView=document.getElementById('body');
var tabTheory=document.getElementById('tabTheory');
var tabBtns={theory:document.getElementById('tabLecture'),perps:document.getElementById('tabPerps'),match:document.getElementById('tabMatch')};
var sideTitle=document.getElementById('perpsSideTitle');
var stepsEl=document.getElementById('perpsSteps');
var phaseEl=document.getElementById('perpsPhase'),titleEl=document.getElementById('perpsTitle');
var fileEl=document.getElementById('perpsFile'),fileBar=document.getElementById('perpsFileBar');
var goalEl=document.getElementById('perpsGoal'),codeEl=document.getElementById('perpsCode');
var pointsEl=document.getElementById('perpsPoints'),noteEl=document.getElementById('perpsNote');
var checkEl=document.getElementById('perpsCheck'),progressEl=document.getElementById('perpsProgress');
var prevBtn=document.getElementById('perpsPrev'),nextBtn=document.getElementById('perpsNext'),doneBtn=document.getElementById('perpsDone');

var active='perps',cur=0,done={};

function project(){return PROJECTS[active];}
function steps(){return project().course.steps;}

function loadProgress(){
cur=0;done={};
try{
var saved=JSON.parse(localStorage.getItem(project().store)||'{}');
if(saved&&saved.done)done=saved.done;
if(typeof saved.cur==='number'&&saved.cur>=0&&saved.cur<steps().length)cur=saved.cur;
}catch(e){}
}
function save(){try{localStorage.setItem(project().store,JSON.stringify({done:done,cur:cur}));}catch(e){}}

/* 简易 Solidity 语法高亮：先转义，再按 token 着色 */
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function highlight(code){
var lines=code.split('\n');
var kw=/\b(pragma|solidity|import|contract|interface|library|function|external|public|internal|private|view|pure|returns?|return|if|else|for|while|require|revert|emit|event|struct|enum|mapping|memory|storage|calldata|immutable|constant|override|virtual|new|delete|this|indexed|constructor|modifier|using|is|try|catch|continue|break|assert|in|while|true|false|SHA256|H|AES|RSA)\b/g;
var ty=/\b(uint256|uint128|uint8|uint|int256|int|address|bool|bytes32|bytes|string|Side|Type|State|Order|OrderBook|Trade|PackedOrder|IERC20|AggregatorV3Interface|PriceSnapshot|Perpetual|MockERC20|MockV3Aggregator|DeployScript|digest|root|proof|target|nonce|block|tx|state|stack|cipher|sessionKey)\b/g;
var fn=/\b(openPosition|closePosition|settleFunding|liquidate|getPosition|_getMarkPrice|_getRobustPrice|getTWAP|_snapshot|_updateFunding|_unrealizedPnl|marginRatio|isLiquidatable|autoDeleverage|_getProfitPositions|_closePosition|setMaintenanceMargin|setMaxLeverage|pause|unpause|withdrawInsurance|safeTransfer|transferFrom|latestRoundData|decimals|bestBid|bestAsk|placeLimitOrder|_insertLevel|_crosses|_bestMakerQueue|spread|_match|_emitTrade|cancelOrder|_removeById|_settle|_lock|_validate|_findNextValidMaker|cancelMany|_batchMatch|_checkPriceBand|_checkCooldown|_watchVolume|_cancelUnsafe|run|setUp|test\w+)\b/g;
return lines.map(function(line){
var s=esc(line);
if(/^\s*(\/\/|\*|\/\*)/.test(line))return '<span class="cm">'+s+'</span>';
var cmIdx=s.indexOf('//');
var head=cmIdx>=0?s.slice(0,cmIdx):s,cm=cmIdx>=0?s.slice(cmIdx):'';
var strs=[];
head=head.replace(/("[^"]*")/g,function(m){strs.push(m);return '\u0001'+(strs.length-1)+'\u0002';});
head=head.replace(kw,'<span class="kw">$1</span>');
head=head.replace(ty,'<span class="ty">$1</span>');
head=head.replace(fn,'<span class="fn">$1</span>');
head=head.replace(/\b(\d[\d_]*)\b/g,'<span class="nu">$1</span>');
head=head.replace(/\u0001(\d+)\u0002/g,function(m,i){return '<span class="st">'+strs[+i]+'</span>';});
return head+(cm?'<span class="cm">'+cm+'</span>':'');
}).join('\n');
}

function renderSteps(){
stepsEl.innerHTML='';var lastPhase=null;
steps().forEach(function(s,i){
if(s.phase!==lastPhase){lastPhase=s.phase;var g=document.createElement('div');g.className='perps-phase-group';var l=document.createElement('div');l.className='perps-phase-label';l.textContent=T(s.phase);g.appendChild(l);g.dataset.phase=s.phase;stepsEl.appendChild(g);}
var group=stepsEl.querySelector('[data-phase="'+s.phase+'"]');
var d=document.createElement('div');d.className='perps-step'+(i===cur?' on':'')+(done[s.id]?' done':'');
d.innerHTML='<span class="num">'+(done[s.id]?'✓':(i+1))+'</span><span>'+T(s.title)+'</span>';
d.onclick=function(){cur=i;save();render();};
group.appendChild(d);
});
}
function render(){
var s=steps()[cur];
phaseEl.textContent=T(s.phase);titleEl.textContent=T(s.title);fileEl.textContent=s.file;fileBar.textContent=s.file;
goalEl.textContent=T(s.goal);codeEl.innerHTML=highlight(s.code);
pointsEl.innerHTML=s.points.map(function(p){return '<div class="pt-item"><b>'+T(p[0])+'</b><p>'+T(p[1])+'</p></div>';}).join('');
noteEl.innerHTML=T(s.note);checkEl.innerHTML=T(s.check);
progressEl.textContent=T('步骤')+' '+(cur+1)+' / '+steps().length;
prevBtn.disabled=(cur===0);nextBtn.disabled=(cur===steps().length-1);
doneBtn.textContent=T(done[s.id]?'已完成 ✓':'标记完成 ✓');
doneBtn.classList.toggle('marked',!!done[s.id]);
renderSteps();
}

function switchTheory(){
view.classList.add('hidden');bodyView.classList.remove('hidden');
tabTheory.classList.add('on');
for(var k in tabBtns)tabBtns[k].classList.remove('on');
try{window.dispatchEvent(new Event('resize'));}catch(e){}
}
function switchProject(key){
if(!PROJECTS[key]||!PROJECTS[key].course)return;
active=key;loadProgress();render();
view.classList.remove('hidden');bodyView.classList.add('hidden');
tabTheory.classList.remove('on');
for(var k in tabBtns)tabBtns[k].classList.toggle('on',k===key);
if(sideTitle)sideTitle.textContent=T('实战路线 · ')+T(project().sub);
}

tabTheory.onclick=switchTheory;
Object.keys(tabBtns).forEach(function(k){tabBtns[k].onclick=function(){switchProject(k);};});
prevBtn.onclick=function(){if(cur>0){cur--;save();render();}};
nextBtn.onclick=function(){if(cur<steps().length-1){cur++;save();render();}};
doneBtn.onclick=function(){var s=steps()[cur];done[s.id]=!done[s.id];save();render();};

loadProgress();render();
window.PerView={switchProject:switchProject,switchTheory:switchTheory};
// 语言切换：若当前在实战视图，重渲染步骤与文案
window.I18N&&window.I18N.onChange(function(){
  if(!view.classList.contains('hidden')){
    render();
    if(sideTitle)sideTitle.textContent=T('实战路线 · ')+T(project().sub);
  }
});
})();
