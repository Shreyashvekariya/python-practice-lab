(() => {
'use strict';
const stateKey='python-practice-lab-shreyas-v1';
const warmups=[
  ['print("Shreyas")','Shreyas','Text inside quotes is what print displays. The quotes themselves are not displayed.'],
  ['print(750)','750','This is an integer, so it prints directly without quotes.'],
  ['print("tea")\nprint("coffee")','tea\ncoffee','Each print call starts a new output line.'],
  ['# a comment\nprint("ready")','ready','The line beginning with # is ignored.'],
  ['print(2 + 3)','5','Python evaluates the arithmetic before printing.']
];
const tips=[
  'Put your name in quotes inside print().',
  'Place 750 inside print parentheses. Numbers do not need quotes.',
  'Use two separate print calls. Each adds a newline.',
  'Type # at the start of a comment, then add a print call on the next line.',
  'Do the calculation in your head first, then use print(2 + 3).'
];
const examples=['print("Shreyas")','print(750)','print("tea")\nprint("coffee")','# This line is a comment\nprint("ready")','print(2 + 3)  # 5'];
const root=document.getElementById('main');
const find=id=>document.getElementById(id);
const h=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tone=x=>x.toLowerCase();
let state={done:{},notes:{},drafts:{},topicStatus:{},last:0,question:0,theme:'dark',mapView:'path'}, canSave=true, priorityFilter='All', query='', opened=null, noticeTimer;
try{
 const restored=JSON.parse(localStorage.getItem(stateKey));
 if(restored&&typeof restored==='object') {
   for(const key of ['done','notes','drafts','topicStatus']) if(restored[key] && typeof restored[key]==='object')state[key]=restored[key];
   if(Number.isInteger(restored.last)&&modules[restored.last])state.last=restored.last;
   if(restored.mapView==='grid'||restored.mapView==='path')state.mapView=restored.mapView;
   if(restored.theme==='light'||restored.theme==='dark')state.theme=restored.theme;
   if(Number.isInteger(restored.question)&&restored.question>=0&&restored.question<10)state.question=restored.question;
 }
 const k=stateKey+'-probe';localStorage.setItem(k,'1');localStorage.removeItem(k);
}catch{canSave=false;}
function save(){if(canSave)try{localStorage.setItem(stateKey,JSON.stringify(state));}catch{canSave=false;notify('Browser storage is unavailable. Your work is saved only for this visit.');}}
const execution = new Map();
let currentRun=null;
function setTheme(theme){
 state.theme=theme;
 document.documentElement.dataset.theme=theme;
 const button=find('theme');
 button.textContent=theme==='dark'?'Light theme':'Dark theme';
 button.setAttribute('aria-label',theme==='dark'?'Switch to light theme':'Switch to dark theme');
 button.setAttribute('aria-pressed',String(theme==='dark'));
 document.querySelector('meta[name="theme-color"]').content=theme==='dark'?'#151c22':'#f2f5f3';
}
const parts = ['numpy','pandas','matplotlib','scipy','seaborn','openpyxl','duckdb','plotly','requests','httpx','pytest'];
const importLine = /^\s*(?:from\s+([a-zA-Z_]\w*)[^\n]*?\s+import\s|import\s+([^\n#]+))/gm;
function inferPackages(code){
 const found=new Set();
 for(const x of code.matchAll(importLine)){
   if(x[1]&&parts.includes(x[1]))found.add(x[1]);
   if(x[2])for(const part of x[2].split(',')){const word=part.trim().split(/[.\s]/)[0];if(parts.includes(word))found.add(word);}
 }
 return [...found];
}
function answerSnippet(i,q){const text=answerBank[i][q];return i===0&&examples[q]?examples[q]:text.includes('\n')&&/^(?:import |from |print\(|def |for |with |@|[a-z_]+ = )/.test(text)?text:null;}
function compareOutput(q,code,value){
 if(q===0)return value.toLowerCase()==='shreyas'?['Pass: your name printed.','pass']:['Expected “Shreyas” for this check. If you used another name, compare the result yourself.','review'];
 if(q===1)return value==='750'?['Pass: your program printed 750.','pass']:['Expected 750 on its own line.','review'];
 if(q===2)return value.split('\n').filter(x=>x.trim()).length===2?['Pass: your program printed two nonempty lines.','pass']:['Expected exactly two nonempty output lines.','review'];
 if(q===3)return /^\s*#/m.test(code)?['Pass: your code ran and contains a comment.','pass']:['Add a comment beginning with #, then run your code again.','review'];
 if(q===4)return value==='5'?['Pass: the expression evaluates to 5.','pass']:['Expected 5. You can also answer the prediction above.','review'];
 return null;
}
function showExecution(){
 if(!opened||!find('code-output'))return;
 const key=opened.i+'-'+opened.q, r=execution.get(key)||{};
 const isRunning=currentRun===key;
 find('run-python').disabled=isRunning;find('stop-python').disabled=!isRunning;
 if(find('run-solution'))find('run-solution').disabled=isRunning;
 find('run-status').textContent=r.status||'Ready';
 find('code-output').textContent=r.out||'Run your code to see its output here.';
 find('run-check').textContent=r.check?.[0]||'';
 find('run-check').hidden=!r.check;
 find('run-result').dataset.error=String(Boolean(r.error));
}
function launchCode(i,q,model=false){
 const key=i+'-'+q, code=model?answerSnippet(i,q):find('draft')?.value;
 if(!code||!code.trim()){notify('Write some Python in the editor first.');return;}
 if(code.length>24000){notify('Try a shorter script (under 24,000 characters).');return;}
 if(currentRun)window.practicePython.stop();
 currentRun=key;
 execution.set(key,{status:'Starting Python…',out:''});showExecution();
 window.practicePython.run({code,input:find('stdin')?.value||'',packages:inferPackages(code),samples:data,
 status(note){execution.set(key,{status:note,out:''});showExecution();},
 end(reply){
   currentRun=null;
   const out=[reply.out?.trimEnd(),reply.result?'Result: '+reply.result:'',reply.stderr?.trimEnd(),reply.failure||'',reply.truncated?'[Output capped at 14,000 characters per stream.]':''].filter(Boolean).join('\n');
   const check=!model&&!reply.failure&&i===0&&q<5?compareOutput(q,code,reply.out?.trim()||''):null;
   execution.set(key,{status:reply.stopped?'Stopped':reply.failure?'Python error':model?'Reference run finished':'Run finished',out:out||'Your code ran without printing anything.',check,error:Boolean(reply.failure)});
   showExecution();
 }
 });
}
function notify(message){const x=find('notice');x.textContent=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>x.textContent='',3500);}
function count(i){return modules[i].questions.reduce((n,_,q)=>n+Number(Boolean(state.done[i+'-'+q])),0);}
function total(){return modules.reduce((n,_,i)=>n+count(i),0);}
function badges(m){return '<span class="tag '+(m.priority==='Optional'?'optional':'')+'">'+h(m.priority)+'</span>';}
function difficulty(q){return q<5?['Easy','easy']:q<8?['Medium-to-hard','medium']:['Hard','hard'];}
function top(){find('top-progress').textContent=total()+' / '+modules.length*10;}
function headerPage(){const nav=document.querySelector('nav button[data-action=map]');if(opened) nav.removeAttribute('aria-current');else nav.setAttribute('aria-current','page');top();}
function renderMap(){
 opened=null; activeTopic=null;
 if(find('topic-drawer').open)find('topic-drawer').close();
 root.innerHTML=`<header class="map-intro"><div class="road-wrap"><div class="road-head"><p>Learning roadmaps / Python</p><div><button data-action="coverage">Compare roadmaps</button> <button class="resume-topic" data-action="resume">${total()?'Resume practice':'Start learning'}</button></div></div>
 <h1>Python Developer</h1><p class="road-description">A step-by-step roadmap for learning Python, with hands-on practice for data analysis.</p>
 <nav class="road-tabs" aria-label="Learning views"><button class="road-active" data-action="browse">▧ Roadmap</button><button data-action="project">▣ Project</button><button data-action="resources">▤ Resources</button></nav></div></header>
 <section id="mission-board" class="road-wrap" aria-labelledby="map-heading"><h2 class="visually-hidden" id="map-heading" tabindex="-1">Python roadmap</h2>
 <details class="road-overview"><summary>ⓘ How to use this roadmap</summary><p>Start at Python and follow the solid line. Dotted branches open individual topics. Pick <strong>Practice</strong> for code exercises and worked solutions. Hover over a topic for status controls. On a touchscreen, tap the topic’s three-dot button. Topic status is separate from completed exercises.</p></details>
 <div class="filters"><label class="visually-hidden" for="map-search">Search topics</label><input id="map-search" type="search" placeholder="Search topics, e.g. Pandas" value="${h(query)}"><label class="visually-hidden" for="map-priority">Priority</label><select id="map-priority"><option value="All">All priorities</option><option>Core</option><option>Useful</option><option>Optional</option></select><button data-action="clear-filters">Clear</button><span class="view-toggle" role="group" aria-label="Mission view"><button data-view="path">Roadmap</button><button data-view="grid">List</button></span></div>
 <p class="road-mobile-hint">Swipe across the map to see both branches, or switch to List.</p><p class="visually-hidden" aria-live="polite" id="mission-count"></p><div id="missions"></div></section>`;
 find('map-priority').value=priorityFilter;drawMissions();headerPage();
 if(!canSave)notify('Browser storage is unavailable. Your progress will not survive a reload.');
}
const pathOrder=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,19,17,18];
function nextCore(){
 return pathOrder.find(i=>modules[i].track!=='Development'&&modules[i].priority==='Core'&&
 modules[i].questions.slice(0,5).some((_,q)=>!state.done[i+'-'+q]));
}
function card(i,next,compact=false){
 const m=modules[i], finished=count(i)===10;
 return `<button class="mission ${compact?'path-node':''} ${tone(m.track)} ${i===next?'is-next':''}" data-module="${i}"><span class="mission-top"><span class="module-icon">${String(i+1).padStart(2,'0')}</span><span class="node-tags">${badges(m)}${i===next?'<span class="tag next-tag">Next up</span>':''}</span></span><span class="mission-name">${h(m.title)}</span><progress value="${count(i)}" max="10" aria-label="Mission progress"></progress><span class="mission-foot"><span>${compact?count(i)+'/10 complete':h(m.track)+' · '+count(i)+'/10'}</span><strong>${finished?'Review':'Open mission'}</strong></span></button>`;
}
// Each map node opens a specific challenge, while the drawer can show all ten in its mission.
const roadmap=[
 ['Learn the Basics',0,[['Basic Syntax',0,0],['Variables and Data Types',1,0],['Operators',1,4],['Working with Strings',2,0],['Conditionals',4,0],['Loops',4,1]],
 [['Lists',3,0],['Tuples',3,2],['Sets',3,4],['Dictionaries',3,3],['Type Casting',1,3],['Functions and Builtins',5,0],['Exceptions',7,0]]],
 ['Work with Files and Tools',6,[['Reading and Writing Files',6,0],['CSV and JSON',6,2],['Organizing Code',5,8]],[['Debugging',7,0],['Git, pip and Environments',7,3],['Testing with pytest',7,8]]],
 ['Learn Data Analysis',8,[['NumPy Arrays',8,0],['Pandas: Import and Clean',9,0],['Pandas: Group, Join and Reshape',10,0]],[['SQL and Python',11,0],['Charts and Exploration',12,0],['Statistics',13,0],['Dates and Time Series',14,0]]],
 ['Advanced Python',15,[['Classes and Data Models',15,1],['Generators and Iteration',15,2]],[['Larger Data and Performance',16,0],['Optional: APIs and Automation',17,0],['Optional: Dashboards and Web',18,0]]],
 ['Build Your Portfolio Project',19,[['Professional Capstone',19,0]],[]]
];
let activeTopic=null,drawerTab='learn';
const topicStatuses={none:['Not started',''],progress:['In progress','◔'],done:['Done','✓'],skip:['Skipped','×']};
const topicId=label=>label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function topicStatus(key){return Object.hasOwn(topicStatuses,state.topicStatus[key])?state.topicStatus[key]:'none';}
function roadButton(t,type='leaf'){
 const [label,i,q=0]=t, key=topicId(label), selected=topicStatus(key), [status,icon]=topicStatuses[selected];
 const actions=[['progress','In progress'],['done','Mark done'],['skip','Skip'],['none','Clear status']];
 return `<div class="road-item ${type}-item" data-topic-key="${key}" data-status="${selected}"><button class="road-node ${type}${modules[i].track==='Development'?' road-optional':''}" data-topic="${h(label)}" data-module="${i}" data-topic-q="${q}" aria-label="${h(label+', '+status)}"><span class="road-status-icon" aria-hidden="true">${icon}</span>${h(label)}</button>
 <button class="road-more" data-toggle-topic-status aria-label="Status for ${h(label)}" aria-controls="status-${key}" aria-expanded="false">⋯</button><div class="road-status-menu" id="status-${key}" role="group" aria-label="Status actions for ${h(label)}">
 <div class="road-status-meta"><strong class="road-status-label">${status}</strong><span>${count(i)}/10 exercises in this mission</span></div><div class="road-status-actions">${actions.map(([value,text])=>`<button data-set-topic-status="${value}" aria-pressed="${selected===value}">${text}</button>`).join('')}</div></div></div>`;
}
function updateTopicStatus(item,value){
 const key=item.dataset.topicKey, node=item.querySelector('.road-node'), label=node.dataset.topic;
 if(!Object.hasOwn(topicStatuses,value))return;
 if(value==='none')delete state.topicStatus[key];else state.topicStatus[key]=value;
 const [status,icon]=topicStatuses[value];
 item.dataset.status=value;
 node.setAttribute('aria-label',label+', '+status);
 item.querySelector('.road-status-icon').textContent=icon;
 item.querySelector('.road-status-label').textContent=status;
 for(const b of item.querySelectorAll('[data-set-topic-status]'))b.setAttribute('aria-pressed',String(b.dataset.setTopicStatus===value));
 save();notify(label+': '+(value==='none'?'status cleared':status)+'.');
}
function toggleStatusPanel(item,show){
 item?.classList.toggle('road-menu-open',show);
 item?.querySelector('[data-toggle-topic-status]')?.setAttribute('aria-expanded',String(show));
}
function startTopicProgress(){
 if(!activeTopic?.fromMap)return;
 const key=topicId(activeTopic.label);
 if(topicStatus(key)==='none'){state.topicStatus[key]='progress';save();}
}
function roadBranch(items,side){
 if(!items.length)return '<div></div>';
 const groups=[];
 for(let a=0;a<items.length;a++){
  const loop=items[a][0]==='Lists'&&items[a+1]?.[0]==='Tuples'&&items[a+2]?.[0]==='Sets';
  if(loop){groups.push(items.slice(a,a+3));a+=2;}else groups.push([items[a]]);
 }
 return `<div class="road-branch ${side}">${groups.map(g=>`<div class="road-leaf-row">${g.map(t=>roadButton(t)).join('')}</div>`).join('')}</div>`;
}
function drawWires(){
 const canvas=find('road-chart'),svg=find('road-wires');if(!canvas||!svg)return;
 const bounds=canvas.getBoundingClientRect(), w=canvas.offsetWidth, ht=canvas.offsetHeight;
 if(!w||!ht)return;
 const rect=el=>{const b=el.getBoundingClientRect();return {x:b.left-bounds.left,y:b.top-bounds.top,w:b.width,h:b.height,cx:b.left-bounds.left+b.width/2,cy:b.top-bounds.top+b.height/2};};
 const title=rect(find('road-python')), groups=[...canvas.querySelectorAll('.road-section')];
 const parts=[];let prev=title;
 for(const group of groups){
  const core=rect(group.querySelector('.hub'));
  parts.push(`<path d="M${prev.cx},${prev.y+prev.h} V${core.y}"/>`);prev=core;
  for(const branch of group.querySelectorAll('.road-branch')){
   const left=branch.classList.contains('left'),x=left?core.x:core.x+core.w;
   for(const row of branch.querySelectorAll('.road-leaf-row')){
    const b=rect(row),end=left?b.x+b.w:b.x,d=(end-x)/2;
    parts.push(`<path class="road-dot" d="M${x},${core.cy} C${x+d},${core.cy} ${x+d},${b.cy} ${end},${b.cy}"/>`);
   }
  }
 }
 parts.push(`<path class="road-dot" d="M${title.cx},${title.y-12} v-54"/>`);
 svg.setAttribute('viewBox',`0 0 ${w} ${ht}`);svg.innerHTML=parts.join('');
}
function drawMissions(){
 const filter=query.trim().toLowerCase(),next=nextCore(),box=find('missions');if(!box)return;
 const priorityOk=i=>priorityFilter==='All'||priorityFilter===modules[i].priority;
 const matches=i=>(modules[i].title+' '+modules[i].topics+' '+modules[i].track).toLowerCase().includes(filter);
 const indices=pathOrder.filter(i=>priorityOk(i)&&(!filter||matches(i)||roadmap.some(([label,j,l,r])=>(i===j&&label.toLowerCase().includes(filter))||[...l,...r].some(t=>t[1]===i&&t[0].toLowerCase().includes(filter)))));
 for(const x of root.querySelectorAll('[data-view]'))x.setAttribute('aria-pressed',String(x.dataset.view===state.mapView));
 find('mission-count').textContent=indices.length+' missions shown.';
 if(!indices.length||state.mapView==='grid'){box.removeAttribute('tabindex');box.removeAttribute('aria-label');delete box.dataset.centered;}
 if(!indices.length){box.className='';box.innerHTML='<p class="section-empty">No topics match. Try another search.</p>';return;}
 if(state.mapView==='grid'){box.className='missions';box.innerHTML=indices.map(i=>card(i,next)).join('');return;}
 const show=t=>priorityOk(t[1])&&(!filter||t[0].toLowerCase().includes(filter)||matches(t[1]));
 const groups=roadmap.map(([label,i,l,r])=>[label,i,l.filter(show),r.filter(show)]).filter(([label,i,l,r])=>l.length||r.length||show([label,i]));
 box.className='road-scroll';box.tabIndex=0;box.setAttribute('aria-label','Python flowchart; scroll horizontally on small screens');
 box.innerHTML=`<div id="road-chart"><svg id="road-wires" aria-hidden="true"></svg><div class="road-top">
 <aside class="road-note"><strong>Related paths</strong><button data-road-jump="2">● Python for Data Analysis</button><button data-road-jump="3">● Advanced Python</button><button data-action="project">● Portfolio project</button></aside>
 <h2 id="road-python">Python</h2><span aria-hidden="true"></span></div>
 ${groups.map(([label,i,l,r])=>`<section class="road-section" aria-label="${h(label)}" data-road-stage="${roadmap.findIndex(t=>t[0]===label)}">${roadBranch(l,'left')}${roadButton([label,i],'hub')}${roadBranch(r,'right')}</section>`).join('')}</div>`;
 drawWires();
 if(!box.dataset.centered&&box.scrollWidth>box.clientWidth)box.scrollLeft=(box.scrollWidth-box.clientWidth)/2;
 box.dataset.centered='1';
}
window.addEventListener('resize',drawWires);
function showTopic(i,q,label,tab='learn'){
 activeTopic={i,label,fromMap:true};drawerTab=tab;
 goto('#mission-'+(i+1)+'-'+(q+1));
}
function closeTopic(){
 if(location.hash!=='#map')history.pushState(null,'','#map');
 const focused=activeTopic?.label;opened=null;activeTopic=null;find('topic-drawer').close();drawMissions();headerPage();
 [...root.querySelectorAll('[data-topic]')].find(b=>b.dataset.topic===focused)?.focus({preventScroll:true});
}
function nextMission(i){
 const isBranch=modules[i].track==='Development';
 const route=pathOrder.filter(j=>(modules[j].track==='Development')===isBranch);
 return route[route.indexOf(i)+1];
}
function renderMission(i,q){
 const m=modules[i];if(!m)return renderMap();
 if(!find('mission-board')){const topic=activeTopic,tab=drawerTab;renderMap();activeTopic=topic;drawerTab=tab;}
 if(!activeTopic||activeTopic.i!==i){activeTopic={i,label:m.title};drawerTab='practice';}
 q=Math.min(9,Math.max(0,q));opened={i,q};state.last=i;state.question=q;save();
 const id=i+'-'+q, d=difficulty(q), w=i===0?warmups[q]:null, solved=Boolean(state.done[id]);
 const dlg=find('topic-drawer'), body=find('topic-body'), first=!dlg.open;
 const header=`<div class="topic-controls"><div role="group" aria-label="Topic views"><button data-action="topic-learn" aria-pressed="${drawerTab==='learn'}">Resources</button><button data-action="topic-practice" aria-pressed="${drawerTab==='practice'}">Practice</button></div><span class="topic-progress">${count(i)} / 10 complete</span><button data-action="close-topic" aria-label="Close topic">×</button></div>
 <header class="topic-title"><h1 tabindex="-1" id="work-title">${h(activeTopic.label)}</h1></header>`;
 if(drawerTab==='learn'){
  body.innerHTML=header+`<div class="topic-learning"><p class="muted">${h(m.title)} · ${h(m.track)}</p><section><h2>What you’ll learn</h2><p>${h(m.topics)}</p></section><section><h2>Try an example</h2><pre class="sample">${h(m.example)}</pre><p>${h(m.check)}</p></section><section><h2>Free resources</h2><p>${i<8?'<a href="https://cs50.harvard.edu/python/" target="_blank" rel="noopener">Harvard CS50P</a> · <a href="https://docs.python.org/3/tutorial/" target="_blank" rel="noopener">Python tutorial</a>':i<=16?'<a href="https://pandas.pydata.org/docs/getting_started/intro_tutorials/" target="_blank" rel="noopener">Pandas tutorials</a> · <a href="https://roadmap.sh/python-data-analysis" target="_blank" rel="noopener">Python for Data Analysis roadmap</a>':'<a href="https://roadmap.sh/python" target="_blank" rel="noopener">Python Developer roadmap</a>'}</p></section><button class="primary" data-action="topic-practice">Open practice questions</button></div>`;
  if(first)dlg.showModal();headerPage();return;
 }
 body.innerHTML=header+` <div class="workspace"><section class="work" aria-labelledby="current-question"><div class="pills"><span class="tag ${d[1]}">${d[0]}</span><span class="muted">Challenge ${q+1} of 10</span></div>
 <nav class="jump" aria-label="Jump to a challenge">${m.questions.map((_,j)=>`<button class="${state.done[i+'-'+j]?'solved':''}" data-question="${j}" aria-label="Challenge ${j+1}, ${difficulty(j)[0]}${state.done[i+'-'+j]?', complete':''}" ${j===q?'aria-current="true"':''}>${j+1}</button>`).join('')}</nav>
 <h2 class="question-title" id="current-question" tabindex="-1">${h(m.questions[q])}</h2>
 ${w?`<form class="activity-check" id="warmup"><label for="prediction">Quick check: What does this print?</label><pre class="sample">${h(w[0])}</pre><textarea class="answer" id="prediction" rows="${q===2?2:1}" required placeholder="Type the output here"></textarea> <button type="submit">Check output</button><div class="feedback" id="feedback" role="status" hidden></div></form>`:''}
 <label for="draft">Your code or notes</label><textarea class="editor" id="draft" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="# Work through this challenge here">${h(state.drafts[id]||'')}</textarea><p class="muted runner-file-tip">Drafts save here. Run Python in this tab; <code>sales.csv</code> and <code>products.csv</code> are ready to use.</p>
 <div class="actions runner-controls"><button class="primary" id="run-python" data-action="run">Run Python</button><button id="stop-python" data-action="stop" disabled>Stop</button><span class="muted fast-check">Ctrl/⌘ + Enter</span></div>
 <details class="stdin-box"><summary>Inputs for <code>input()</code></summary><label class="visually-hidden" for="stdin">Program input, one value per line</label><textarea id="stdin" rows="2" placeholder="One input value per line"></textarea></details>
 <div class="runner-result" id="run-result"><div><strong>Output</strong><span class="muted" id="run-status" role="status">Ready</span></div><pre id="code-output" aria-label="Python output">Run your code to see its output here.</pre><div class="feedback study-check" id="run-check" role="status" hidden></div></div>
 <div class="actions work-actions"><button data-action="solve" class="${solved?'quiet':'primary'}">${solved?'Completed · undo':'Mark challenge complete'}</button><div class="actions"><button data-action="prev" ${q===0?'disabled':''}>Previous</button><button data-action="next">${q===9?(nextMission(i)===undefined?'Back to map':'Next mission'):'Next challenge'}</button></div></div></section>
 <aside class="side"><h3>Try it yourself</h3><p>${h(m.topics)}</p><pre>${h(m.example)}</pre><div class="actions"><button data-action="copy">Copy example</button><button data-action="hint" aria-controls="hint-area" aria-expanded="false">Show hint</button></div><div class="hint-area" id="hint-area" hidden>${h((i===0&&tips[q])||m.hint)}</div>
 <details class="solution-card"><summary>Reveal solution</summary>${answerSnippet(i,q)?'<pre>'+h(answerSnippet(i,q))+'</pre><button id="run-solution" data-action="run-solution">Run reference code</button>':'<p>'+h(answerBank[i][q])+'</p>'}${i===0&&q===4?'<p>The expected output is <strong>5</strong>.</p>':''}<p class="muted">This is one valid approach. Your solution can look different.</p></details>
 <p><strong>Checkpoint:</strong> ${h(m.check)}</p>
 ${state.notes[i]?'<details><summary>Notes from your earlier workbook</summary><pre>'+h(state.notes[i])+'</pre></details>':''}
 <button class="tools" data-action="resources">Open study tools</button></aside></div>`;
 if(first)dlg.showModal();headerPage();showExecution();
}
function goto(target,focus='heading'){
 if(location.hash!==target)history.pushState(null,'',target);
 renderRoute();
 if(focus==='question')find('current-question')?.focus();else (find('work-title')||root).focus({preventScroll:true});
 if(find('topic-drawer').open)find('topic-drawer').scrollTop=0;else window.scrollTo({top:0,behavior:'instant'});
}
function renderRoute(){
 const match=/^#mission-(\d+)(?:-(\d+))?$/.exec(location.hash);
 if(match&&modules[Number(match[1])-1]){
   const i=Number(match[1])-1,q=match[2]?Number(match[2])-1:(i===state.last?state.question:0);return renderMission(i,q);
 }
 renderMap();
}
function start(i){activeTopic={i,label:modules[i].title};drawerTab='practice';const q=i===state.last?state.question:modules[i].questions.findIndex((_,j)=>!state.done[i+'-'+j]);goto('#mission-'+(i+1)+'-'+(Math.max(0,q)+1));}
function move(i,q){goto('#mission-'+(i+1)+'-'+(q+1),'question');}
function download(name){
 if(!Object.hasOwn(data,name))return;
 const url=URL.createObjectURL(new Blob([data[name]],{type:'text/csv;charset=utf-8'})), a=document.createElement('a');
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
document.addEventListener('input',e=>{
 if(e.target.id==='map-search'){query=e.target.value;drawMissions();}
 if(e.target.id==='draft'&&opened){state.drafts[opened.i+'-'+opened.q]=e.target.value;save();}
});
document.addEventListener('change',e=>{if(e.target.id==='map-priority'){priorityFilter=e.target.value;drawMissions();}});
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||!e.target.closest)return;
 const card=e.target.closest('.mission');if(!card)return;
 const rect=card.getBoundingClientRect();card.style.setProperty('--px',(e.clientX-rect.left)+'px');card.style.setProperty('--py',(e.clientY-rect.top)+'px');
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='warmup'||!opened)return;e.preventDefault();
 const w=warmups[opened.q], normalize=s=>s.trim().replace(/\r\n/g,'\n').split('\n').map(line=>line.trim()).join('\n');
 const correct=normalize(find('prediction').value)===normalize(w[1]), feedback=find('feedback');
 feedback.hidden=false;feedback.dataset.kind=correct?'correct':'retry';feedback.textContent=correct?'Correct. '+w[2]:'Not quite. '+w[2]+' Try again.';
});
document.addEventListener('click',async e=>{
 const statusItem=e.target.closest('.road-item');
 for(const item of root.querySelectorAll('.road-menu-open'))if(item!==statusItem)toggleStatusPanel(item,false);
 const set=e.target.closest('[data-set-topic-status]');
 if(set&&statusItem){updateTopicStatus(statusItem,set.dataset.setTopicStatus);return;}
 if(e.target.closest('[data-toggle-topic-status]')&&statusItem){toggleStatusPanel(statusItem,!statusItem.classList.contains('road-menu-open'));return;}
 const el=e.target.closest('[data-action],[data-track],[data-module],[data-question],[data-download],[data-view],[data-coverage-jump],[data-road-jump]');if(!el)return;
 if(el.dataset.view){state.mapView=el.dataset.view;save();drawMissions();return;}
 if(el.dataset.coverageJump!==undefined){find('coverage').close();start(Number(el.dataset.coverageJump));return;}
 if(el.dataset.roadJump!==undefined){root.querySelector('[data-road-stage="'+el.dataset.roadJump+'"] .hub')?.focus();return;}
 if(el.dataset.module!==undefined){const i=Number(el.dataset.module);if(el.dataset.topic)showTopic(i,Number(el.dataset.topicQ),el.dataset.topic);else start(i);return;}
 if(el.dataset.question!==undefined&&opened){move(opened.i,Number(el.dataset.question));return;}
 if(el.dataset.download){download(el.dataset.download);return;}
 const action=el.dataset.action;const m=opened;
 if(action==='map'){e.preventDefault();goto('#map');}
 if(action==='browse'){find('map-heading')?.focus({preventScroll:true});find('mission-board')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
 if(action==='resume')start(state.last);
 if(action==='project')showTopic(19,0,modules[19].title);
 if(action==='close-topic')closeTopic();
 if((action==='topic-learn'||action==='topic-practice')&&m){drawerTab=action==='topic-learn'?'learn':'practice';if(drawerTab==='practice')startTopicProgress();renderMission(m.i,m.q);find('work-title').focus({preventScroll:true});}
 if(action==='resources')find('study').showModal();
 if(action==='coverage')find('coverage').showModal();
 if(action==='close-coverage')find('coverage').close();
 if(action==='theme'){setTheme(state.theme==='dark'?'light':'dark');save();}
 if(action==='close')find('study').close();
 if(action==='clear-filters'){query='';priorityFilter='All';find('map-search').value='';find('map-priority').value='All';drawMissions();}
 if(!m)return;
 if(action==='run')launchCode(m.i,m.q);
 if(action==='run-solution')launchCode(m.i,m.q,true);
 if(action==='stop')window.practicePython.stop();
 if(action==='hint'){const area=find('hint-area');area.hidden=!area.hidden;el.setAttribute('aria-expanded',String(!area.hidden));el.textContent=area.hidden?'Show hint':'Hide hint';}
 if(action==='copy'){
   try{await navigator.clipboard.writeText(modules[m.i].example);notify('Example copied.');}
   catch{const pre=find('topic-body').querySelector('.side > pre');const range=document.createRange();range.selectNodeContents(pre);window.getSelection().removeAllRanges();window.getSelection().addRange(range);notify('Example selected. Use your device’s copy command.');}
 }
 if(action==='prev'&&m.q>0)move(m.i,m.q-1);
 if(action==='next'){
   if(m.q<9)move(m.i,m.q+1);else {const next=nextMission(m.i);if(next===undefined)goto('#map');else start(next);}
 }
 if(action==='solve'){
   const id=m.i+'-'+m.q;state.done[id]=!state.done[id];const complete=state.done[id];save();
   renderMission(m.i,m.q);find('topic-body').querySelector('[data-action=solve]').focus({preventScroll:true});
   notify(complete?(count(m.i)===10?'Mission complete. Nice work!':'Challenge complete. Progress saved.'): 'Challenge moved back to practice.');
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!opened){
  const item=e.target.closest('.road-item');
  if(item&&item.contains(e.target)){
   toggleStatusPanel(item,false);item.querySelector('.road-node').focus();item.classList.add('road-menu-dismissed');
  }
 }
 if(opened&&e.target.id==='draft'&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();launchCode(opened.i,opened.q);}
});
root.addEventListener('pointerout',e=>{
 const item=e.target.closest('.road-item');if(item&&!item.contains(e.relatedTarget))item.classList.remove('road-menu-dismissed');
});
root.addEventListener('focusout',e=>{
 const item=e.target.closest('.road-item');if(item&&!item.contains(e.relatedTarget))item.classList.remove('road-menu-dismissed');
});
find('topic-drawer').addEventListener('cancel',e=>{e.preventDefault();closeTopic();});
find('topic-drawer').addEventListener('click',e=>{if(e.target===find('topic-drawer'))closeTopic();});
setTheme(state.theme);
window.addEventListener('popstate',renderRoute);
window.addEventListener('hashchange',()=>{if(location.hash==='#map'||location.hash.startsWith('#mission-'))renderRoute();});
renderRoute();

})();
