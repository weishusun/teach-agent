import {spawn} from 'node:child_process';
import {mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';

const root=await mkdtemp(path.join(tmpdir(),'zhiyu-accept-'));
const profile=path.join(root,'edge');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<160;i++){const v=await fn();if(v)return v;await delay(100)}throw Error('UI wait timed out: '+fn)}
let host,edge,ws;
async function hostStart(){
  host=spawn('python',['tests/browser_host.py',path.join(root,'db')],{stdio:['pipe','pipe','inherit']});
  return String((await once(host.stdout,'data'))[0]).trim();
}
const url=await hostStart();
try{
  edge=spawn(path.join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe'),[
    '--headless=new','--disable-gpu','--disable-background-mode','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=960,720',url],{stdio:'ignore'});
  const port=await until(async()=>{try{return (await readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]}catch{return false}});
  const target=await until(async()=>(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.url.startsWith('http://127.0.0.1')));
  ws=new WebSocket(target.webSocketDebuggerUrl);await once(ws,'open');
  let seq=0;const calls=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)calls.get(m.id)?.(m)};
  const rpc=(method,params={})=>new Promise((res,rej)=>{const id=++seq;calls.set(id,m=>{calls.delete(id);m.error?rej(Error(m.error.message)):res(m.result)});ws.send(JSON.stringify({id,method,params}))});
  const js=async expression=>{const r=await rpc('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  const see=t=>until(()=>js('document.body.innerText.includes('+JSON.stringify(t)+')'));
  const click=async sel=>{await until(()=>js('!!document.querySelector('+JSON.stringify(sel)+')'));await js('document.querySelector('+JSON.stringify(sel)+').click()')};
  const action=a=>click('[data-act="'+a+'"]');
  const page=p=>click('[data-page="'+p+'"]');
  const fill=(id,value)=>js('(()=>{const x=document.getElementById('+JSON.stringify(id)+');x.value='+JSON.stringify(value)+';x.dispatchEvent(new Event("input"))})()');
  const ask=async q=>{await until(()=>js('document.querySelector("#msg") && !document.querySelector("#msg").disabled'));await fill('msg',q);await click('#send')};
  await see('今天，想学点什么');
  const fixture=path.join(root,'实验笔记.md');await writeFile(fixture,'这次观察记录了 37 颗发芽的种子。');
  const doc=await rpc('DOM.getDocument');const input=await rpc('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#pick'});
  await rpc('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[fixture]});
  await see('已解析');await ask('观察中有多少颗种子？');await see('37 颗');
  await ask('把刚才的内容整理成教材');await see('打开教材');await action('open');await see('本地演示 · 对话摘录');
  assert(await js('document.querySelector("#reader").innerText.includes("37 颗")'));console.log('PASS upload, citation, generation, chat reader');
  await action('source');await ask('安排 2026-12-03 19:00 复习种子');await see('已将学习安排写入日历');
  await page('学习日历');await js('month=new Date(2026,11,1);calendar()');await click('.row [data-act="event"]');
  await fill('when','2026-12-04T20:30');await click('#form .primary');await see('2026-12-04 20:30');
  await page('教学对话');await ask('查看最近的日历');await see('2026-12-04 20:30');console.log('PASS calendar reschedule reflected in chat');
  await ask('我喜欢先看例子');await see('试行教法');await page('我的老师');await see('我喜欢先看例子');
  await action('delete_note');await until(()=>js('!document.querySelector("[data-act=delete_note]")'));
  await fill('persona','请从实际观察讲起。');await action('persona');await see('人设已保存');
  await page('设置');await js('provider.value="DeepSeek";provider.onchange()');await action('saveConfig');await see('已保存');
  await action('test');await see('请在设置中保存 API Key');await page('教学对话');
  await ask('继续讲解');await see('重试');await page('设置');await js('provider.value="本地演示";provider.onchange()');await action('saveConfig');await see('已保存');await page('教学对话');await action('retry');await until(()=>js('!document.querySelector("[data-act=retry]") && !!document.querySelector("#msg") && !document.querySelector("#msg").disabled'));
  console.log('PASS persona, revoke, provider switch, failed request and retry');
  host.stdin.end();await once(host,'exit');const restarted=await hostStart();
  await rpc('Page.navigate',{url:restarted});await see('继续讲解');await page('学习教材');await see('37 颗');
  await rpc('Emulation.setDeviceMetricsOverride',{width:590,height:510,deviceScaleFactor:1,mobile:false});await action('source');
  await until(()=>js('!!document.querySelector("#send")'));assert(await js('(()=>{let r=document.querySelector("#send").getBoundingClientRect();return r.right<=innerWidth && r.bottom<=innerHeight})()'));
  console.log('PASS restart, real Markdown reader, small-window composer');
  await rpc('Browser.close').catch(()=>{});
}finally{ws?.close();edge?.kill();host?.stdin.end()}

