// Run against the published site in a fresh, signed-out Windows browser profile.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtemp, readFile, access} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {setTimeout as pause} from "node:timers/promises";

const edge=process.argv[2]==="edge";
const executable=edge?"Microsoft/Edge/Application/msedge.exe":"Google/Chrome/Application/chrome.exe";
let binary;
for(const root of [process.env.ProgramFiles,process.env["ProgramFiles(x86)"]]) {
  const candidate=path.join(root,executable);
  try {await access(candidate); binary=candidate;break;} catch { /* Try the other installation directory. */ }
}
assert(binary,"Browser executable missing");
const profile=await mkdtemp(path.join(tmpdir(),"tesla-test-"));
const browser=spawn(binary,["--headless=new","--disable-gpu","--no-first-run","--no-default-browser-check","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"]);
let socket;
async function wait(probe) {
  for(let n=0;n<120;n++) {
    const value=await probe();
    if(value)return value;
    await pause(200);
  }
  throw Error("Browser check timed out");
}
try {
  const port=await wait(async()=>{
    try{return (await readFile(path.join(profile,"DevToolsActivePort"),"utf8")).split(/\r?\n/)[0];}catch{return false;}
  });
  const pages=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
  socket=new WebSocket(pages.find(p=>p.type==="page").webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let seq=0;
  const pending=new Map();
  socket.onmessage=event=>{
    const message=JSON.parse(event.data);
    if(pending.has(message.id)){
      const {resolve,reject}=pending.get(message.id);
      pending.delete(message.id);
      if(message.error)reject(Error(message.error.message));else resolve(message.result);
    }
  };
  function send(method,params={}) {
    const id=++seq;
    return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
  }
  async function evaluate(expression){
    const reply=await send("Runtime.evaluate",{expression,returnByValue:true});
    if(reply.exceptionDetails)throw Error(reply.exceptionDetails.text);
    return reply.result.value;
  }
  const origin="https://hokori999.github.io/";
  await send("Page.navigate",{url:origin});
  await wait(()=>evaluate("document.title==='Tesla Station | Leyla' && document.querySelector('#viewport.ready')!==null"));
  await send("Input.dispatchKeyEvent",{type:"keyDown",key:"ArrowRight",code:"ArrowRight",windowsVirtualKeyCode:39});
  await wait(()=>evaluate("document.querySelector('#shift-title').textContent==='Arrivals'"));
  await send("Input.dispatchKeyEvent",{type:"keyUp",key:"ArrowRight",code:"ArrowRight"});
  await evaluate("document.querySelector('nav a[href=\"about.html\"]').click()");
  await wait(()=>evaluate("document.title==='About Leyla | Tesla Station' && document.querySelector('dialog[open]')?.textContent.includes('The Mentalist')"));
  await evaluate("document.querySelector('[data-leave]').click();document.querySelector('nav a[href=\"projects.html\"]').click()");
  await wait(()=>evaluate("document.querySelectorAll('.archive-record').length===3 && Array.from(document.querySelectorAll('.archive-record img')).every(i=>i.naturalWidth>0)"));
  console.log(await evaluate("navigator.userAgent"),"PASS live Home movement, About archive, Projects evidence");
} finally {socket?.close();browser.kill();}
