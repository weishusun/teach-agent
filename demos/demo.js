'use strict';
const find = selector => document.querySelector(selector);
const dialog = find('dialog');
const lesson = [
  ['先分清两种酸。','咖啡可以像柑橘一样明亮，也可能酸得发尖。前者常伴随香气和甜感，后者需要结合这杯的冲煮条件判断。'],
  ['读懂第二杯。','笔记里提到，第二杯研磨更粗、口感也更薄。这给了我们一个可以验证的猜想：萃取不足，可能让甜感还没跟上酸味。'],
  ['试一杯对照。','保留同一批豆子、相同粉水比和水温，只把研磨调细一点。记录入口、余味和甜感，再对照上一杯。']
];
const pages = {
  source:'<small>学员资料　·　第 2 页</small><h2>咖啡笔记.pdf</h2><blockquote>第一杯闻起来像柑橘，酸味过后还有甜感。第二杯入口很尖，口感也更薄。我这次把研磨度调粗了一点。</blockquote><p>以上为本演示中的笔记节选。</p>',
  book:'<small>学习教材　／　咖啡手记</small><h2>认识咖啡的酸质</h2>'+lesson.map(([title,body])=>'<h3>'+title+'</h3><p>'+body+'</p>').join('')+'<button data-action="source">阅读引用笔记 ↗</button> <button data-action="close">返回对话</button>',
  calendar:'<small>学习日历　·　示例安排</small><h2>下一次对照冲煮</h2><p>12 月 3 日　19:00–19:20</p><p>用同一批豆子冲两杯，只改变研磨度，记录甜感和余味。</p>',
  teacher:'<span class="signature"><img src="assets/teacher.svg" alt="">我的老师</span><h2>林老师</h2><p>先看笔记里的具体例子，再一起验证猜想。</p><h3>本课的教法</h3><p>把两杯咖啡并排比较，每次只改变一个变量。</p>',
  settings:'<small>设置</small><h2>本地演示</h2><p>当前使用内置的咖啡课样例。输入框可体验预设追问，教材与资料支持离线试读。</p><a href="index.html">切换设计方案 ↗</a>'
};
let current=0;
function showStep(i){
  current=i;
  find('#stepCount').textContent='本课段落　'+(i+1)+' / '+lesson.length;
  find('#slideTitle').textContent=lesson[i][0];
  find('#slideBody').textContent=lesson[i][1];
  document.querySelectorAll('[data-step]').forEach((button,n)=>n===i?button.setAttribute('aria-current','step'):button.removeAttribute('aria-current'));
  find('#prev').disabled=i===0;
  find('#next').textContent=i===lesson.length-1?'打开教材 ↗':'下一段 →';
}
function openPage(key){
  find('#detail').innerHTML=pages[key];
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const key=b.dataset.action;
  if(key==='close')dialog.close();
  if(key==='lesson')find('main').scrollIntoView({block:'start'});
  if(Object.hasOwn(pages,key))openPage(key);
  if(b.dataset.step!==undefined)showStep(Number(b.dataset.step));
});
if(find('#next')){
  showStep(0);
  find('#prev').onclick=()=>showStep(Math.max(0,current-1));
  find('#next').onclick=()=>current===2?openPage('book'):showStep(current+1);
}
find('.compose').addEventListener('submit',e=>{
  e.preventDefault();
  const form=e.currentTarget,input=form.querySelector('input'),question=input.value.trim();
  if(!question)return;
  const note=document.createElement('div');
  note.className='followup';note.setAttribute('role','status');
  const user=document.createElement('b');user.textContent=question;
  const reply=document.createElement('p');
  reply.textContent='林老师 · 演示回复　'+lesson[/调|研磨|验证|试/.test(question)?2:/尖|薄|第二/.test(question)?1:0][1];
  note.append(user,reply);form.before(note);input.value='';input.focus();
});

