/* 轻量 i18n：无依赖，纯静态站点可用。
 * 语言状态存 localStorage；切换时广播 'i18n:change' 事件，各视图监听后重渲染。
 * 词典在 js/i18n-data.js（window.I18N_DICT），键即中文原文，值为英文译文。
 * 数据文件（explain/theory/perps/match/scenes/principles）零改动——只在文案输出到
 * 界面时把中文原文交给 t() 查词典；未收录的 key 自动回退中文，便于分批补全。
 */
(function(global){
'use strict';
var KEY='chain-motion-lang';
var lang='zh';
try{var s=localStorage.getItem(KEY);if(s==='zh'||s==='en')lang=s;}catch(e){}
var listeners=[];

// 取文案：t(中文原文)。英文模式先整串命中词典，否则对串内出现的可翻译片段做替换，
// 以覆盖 act()/caption 这类「中文 + 变量」动态拼接串。片段 key 至少 2 字，避免误伤标点。
var sortedKeys=null,cache={};
function buildKeys(){
  if(sortedKeys)return sortedKeys;
  var d=global.I18N_DICT||{},ks=[];
  for(var k in d){if(typeof d[k]==='string'&&k.length>=2)ks.push(k);}
  ks.sort(function(a,b){return b.length-a.length;});
  sortedKeys=ks;return ks;
}
function t(zh){
  if(lang!=='en'||typeof zh!=='string')return zh;
  if(cache[zh]!==undefined)return cache[zh];
  var d=global.I18N_DICT;
  if(!d)return zh;
  if(typeof d[zh]==='string')return (cache[zh]=d[zh]);
  // 片段替换：长 key 优先，避免短 key 先替换破坏长句
  var out=zh,keys=buildKeys();
  for(var i=0;i<keys.length;i++){
    var k=keys[i];
    if(k.length>=4&&out.indexOf(k)>=0)out=out.split(k).join(d[k]);
  }
  cache[zh]=out;return out;
}
// 静态节点：带 data-i18n 的元素，把其文本设为译文（保留 title/placeholder 属性）
function applyStatic(root){
  var nodes=(root||document).querySelectorAll('[data-i18n]');
  Array.prototype.forEach.call(nodes,function(el){
    var key=el.getAttribute('data-i18n');
    if(!key)return;
    if(el.hasAttribute('data-i18n-title'))el.title=t(key);
    else if(el.hasAttribute('data-i18n-ph'))el.placeholder=t(key);
    else el.textContent=t(key);
  });
}

var I={
  t:t,
  applyStatic:applyStatic,
  lang:lang,
  set:function(l){
    if(l!=='zh'&&l!=='en')return;
    lang=l;I.lang=l;
    try{localStorage.setItem(KEY,l);}catch(e){}
    document.documentElement.lang=(l==='zh'?'zh-CN':'en');
    applyStatic(document);
    listeners.forEach(function(fn){try{fn(l);}catch(e){}});
  },
  toggle:function(){I.set(lang==='zh'?'en':'zh');},
  onChange:function(fn){if(typeof fn==='function')listeners.push(fn);}
};
document.documentElement.lang=(lang==='zh'?'zh-CN':'en');
global.I18N=I;

// DOM 就绪后处理静态节点（脚本在 body 末尾，DOM 已存在）
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){applyStatic(document);});
else applyStatic(document);
})(window);
