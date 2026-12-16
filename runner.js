(() => {
'use strict';
const runtime = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
const workerSource = `
let engine;
let busy = false;
const reply = self.postMessage.bind(self);
self.onmessage = async ({data: job}) => {
 if (busy || !job || typeof job.code !== 'string') return;
 busy = true;
 const id = job.id;
 let out = '', stderr = '', globals;
 const limit = 14000;
 const buffered = (text, line) => text.length >= limit ? text : (text + line + '\\n').slice(0,limit);
 try {
  if(!engine) {
   reply({id,stage:'Loading Python for the first time…'});
   importScripts("${runtime}pyodide.js");
   engine = await loadPyodide({indexURL:"${runtime}"});
  }
  const packages = Array.isArray(job.packages) ? job.packages.filter(k => ['numpy','pandas','matplotlib','scipy','seaborn','openpyxl','duckdb','plotly','requests','httpx','pytest'].includes(k)) : [];
  if(packages.length) {
   reply({id, stage:'Preparing '+ packages.join(', ') +'…'});
   await engine.loadPackage(packages,{messageCallback:()=>{},errorCallback:()=>{}});
  }
  reply({id,stage:'Running your code…',executing:true});
  engine.setStdout({batched:line=>{out=buffered(out,line);}});
  engine.setStderr({batched:line=>{stderr=buffered(stderr,line);}});
  const lines = job.input === '' ? [] : job.input.replace(/\\r\\n/g,'\\n').split('\\n');
  engine.setStdin({stdin:()=>lines.shift()??null});
  engine.FS.writeFile('sales.csv',job.sales);
  engine.FS.writeFile('products.csv',job.products);
  globals = engine.runPython("dict(__name__='__main__')");
  const value = await engine.runPythonAsync(job.code,{globals,filename:'practice.py'});
  let result='';
  if(value !== undefined && value !== null){
   try{result=String(value).slice(0,3000);}finally{if(value && typeof value.destroy==='function')value.destroy();}
  }
  reply({id,done:true,out,stderr,result,truncated:out.length>=limit||stderr.length>=limit});
 }catch(error){
  const detail=String(error?.message??error).slice(-9000);
  reply({id,done:true,out,stderr,failure:detail});
 }finally{if(globals)globals.destroy();busy=false;}
};
`;
const originPolicy = "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; worker-src blob:; connect-src https://cdn.jsdelivr.net; img-src 'none'; form-action 'none'; base-uri 'none'";
function sandboxHTML(){
 const js=`
 let worker;
 const parentWindow=window.parent;
 const send=(payload)=>parentWindow.postMessage(payload,'*');
 window.addEventListener('message',({source,data})=>{
   if(source!==parentWindow || !data || data.cmd!=='run' || typeof data.code!=='string') return;
   try{
      if(!worker){
         const address=URL.createObjectURL(new Blob([${JSON.stringify(workerSource)}],{type:'text/javascript'}));
         worker=new Worker(address);
         worker.addEventListener('message',e=>send(e.data));
         worker.addEventListener('error',e=>{send({runnerCrash:true,detail:(e.message||'Python failed to load. Check your connection or try reloading.').slice(0,500)});worker.terminate();worker=null;});
      }
      worker.postMessage(data);
   }catch(e){send({runnerCrash:true,detail:String(e).slice(0,500)});}
 });
 send({ready:true});
 `;
 return '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="'+originPolicy+'"></head><body><script>'+js+'</'+'script></body></html>';
}
let frame=null, loading=null, active=null, serial=0;
function clearFrame(){frame?.remove();frame=null;loading=null;}
function finish(payload){
 if(!active)return;const job=active;active=null;clearTimeout(job.timer);job.end(payload);
}
function stop(message='Stopped. Your draft is still saved.'){
 clearFrame();finish({failure:message,stopped:true});
}
function prepare(){
 if(loading)return loading;
 loading=new Promise(resolve=>{
   frame=document.createElement('iframe');frame.title='Isolated Python runtime';frame.hidden=true;
   frame.setAttribute('sandbox','allow-scripts');
   frame.srcdoc=sandboxHTML();
   frame.addEventListener('runner-ready',resolve,{once:true});
   document.body.append(frame);
 });
 return loading;
}
window.addEventListener('message',e=>{
 if(!frame || e.source!==frame.contentWindow || e.origin!=='null' || !e.data || typeof e.data!=='object')return;
 const m=e.data;
 if(m.ready===true){frame.dispatchEvent(new Event('runner-ready'));return;}
 if(!active)return;
 if(m.runnerCrash===true){clearFrame();finish({failure:String(m.detail||'Python failed to start.').slice(0,500)});return;}
 if(m.id!==active.id)return;
 if(typeof m.stage==='string'){
   active.status(m.stage.slice(0,100));
   if(m.executing===true){clearTimeout(active.timer);active.timer=setTimeout(()=>stop('Stopped after 12 seconds. Check for an endless loop or try a smaller input.'),12000);}
 }
 if(m.done===true)finish({out:String(m.out||'').slice(0,14000),stderr:String(m.stderr||'').slice(0,14000),result:String(m.result||'').slice(0,3000),failure:String(m.failure||'').slice(0,9000),truncated:m.truncated===true});
});
function run({code,input='',packages=[],samples,status,end}){
 if(active)return;
 const id=++serial;
 active={id,status,end,timer:setTimeout(()=>stop('Python or its libraries took too long to load. Check your connection and try again.'),85000)};
 status('Starting Python…');
 prepare().then(()=>{
   if(!frame||active?.id!==id)return;
   frame.contentWindow.postMessage({cmd:'run',id,code,input,packages,sales:samples['sales.csv'],products:samples['products.csv']},'*');
 });
}
window.practicePython=Object.freeze({run,stop,get busy(){return Boolean(active);}});
})();
