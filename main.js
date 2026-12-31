import {icon} from './icons.js'
import {viewport} from './view.js'
import {starter,presets,samples,describe,validateRows,placeParts} from './geometry.js'
import {kit,examples} from './kits.js'
import {check} from './checks.js'
import * as ai from './ai.js'
const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)]
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const clean=name=>String(name).replace(/[^a-zA-Z0-9_ .-]/g,'').trim().slice(0,80)||'KodeAI'
const click=(id,fn)=>$(id).onclick=fn
const dialog=document.querySelector('dialog')
function modal(title,html){document.querySelector('h2').textContent=title;$('body').innerHTML=html;if(!dialog.open)dialog.showModal()}
function close(){dialog.close()}
click('close',close)
$$('i[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i))
let tid
function toast(text){clearTimeout(tid);$('toast').textContent=text;$('toast').hidden=false;tid=setTimeout(()=>$('toast').hidden=true,3600)}
function error(e){toast(e.message||String(e))}
function saveAs(data,name){
 const a=document.createElement('a')
 a.download=name;a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:'text/plain;charset=utf-8'}))
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function ask(title,info,button,action){
 modal(title,'<p>'+esc(info)+'</p><button id="confirm" class="primary">'+esc(button)+'</button>')
 click('confirm',()=>{close();action()})
}
const id=()=>crypto.randomUUID?.()||String(Math.random()).slice(2)
const newChat=()=>({title:'New chat',messages:[]})
const empty=()=>({version:1,name:'Untitled project',notes:'',chats:[newChat()],files:[],mesh:{...starter},previous:[],current:'',tab:'mesh'})
const key='kodeai-project-v1'
function restore(raw){
 const v=JSON.parse(raw)
 if(v.version!==1||typeof v.name!=='string'||typeof v.notes!=='string'||!Array.isArray(v.files)||!Array.isArray(v.chats)||!v.chats.length)throw Error('Choose a KodeAI project backup.')
 for(const f of v.files) {
   if(typeof f.name!=='string'||typeof f.source!=='string'||typeof f.id!=='string'||(f.recipe && typeof f.recipe!=='string'))throw Error('Invalid file record')
   f.result=null
 }
 if(!Array.isArray(v.previous))v.previous=[]
 for(const m of [v.mesh,...v.previous]){
   if(!m||!Number.isInteger(m.kind)||m.kind< -1||m.kind>=presets.length||![0,1,2].includes(m.detail)||!(m.scale>=.25&&m.scale<=4)||![m.color,m.accent].every(c=>/^#[a-fA-F0-9]{6}$/.test(c)))throw Error('Invalid mesh settings')
   if(m.kind===-1)validateRows(m.rows)
 }
 for(const c of v.chats){
   if(typeof c.title!=='string'||!Array.isArray(c.messages)||!c.messages.every(m=>typeof m.content==='string'&&['assistant','user'].includes(m.role)&&(!m.files||Array.isArray(m.files)))) throw Error('Invalid chats')
 }
 if(!['code','checks','mesh'].includes(v.tab))v.tab='mesh'
 return v
}
let db=empty(),canSave=true
try{if(localStorage.getItem(key))db=restore(localStorage.getItem(key))}catch{canSave=false;toast('Could not read saved data. Use a backup before resetting.')}
function save(){
 $('title').textContent=db.name
 try{
   if(!canSave)throw Error()
   localStorage.setItem(key,JSON.stringify(db))
   $('saved').innerHTML=icon('circle-check',15)+'Saved locally'
 }catch{$('saved').textContent='Backup needed';toast('Autosave unavailable. Export a project backup.')}
}
const view=viewport($('modelView'))
let busy=false,stop=null,loading=false,attached=new Set(),tab,meshCount,wire=false
const file=()=>db.files.find(f=>f.id===db.current)
const chat=()=>db.chats[0]
function mobile(work){document.body.classList.toggle('work',work);$('showWork').classList.toggle('selected',work);$('showChat').classList.toggle('selected',!work)}
click('showChat',()=>mobile(false));click('showWork',()=>mobile(true))
function openTab(t,focus=true){
 tab=t;db.tab=t
 if(focus)mobile(true)
 $$('.page').forEach(el=>el.hidden=el.id!==t)
 $$('[data-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.tab===t))
 if(t==='code')loadFile()
 if(t==='checks')results()
 if(t==='mesh')requestAnimationFrame(view.resize)
 save()
}
$$('[data-tab]').forEach(b=>b.onclick=()=>openTab(b.dataset.tab))
click('wide',()=>{let wide=document.body.classList.toggle('wide');$('wide').innerHTML=icon(wide?'minimize-2':'maximize-2');$('wide').title=wide?'Show chat':'Expand workspace'})
const meshName=()=>presets[db.mesh.kind]||'Custom model'
function drawMesh(keep=false){
 const m=db.mesh
 $('preset').innerHTML=presets.map((p,i)=>'<option value="'+i+'">'+p+'</option>').join('')+(m.kind===-1?'<option value="-1">Custom</option>':'')
 $('preset').value=m.kind;$('detail').value=m.detail
 for(let k of ['color','accent']){
   $(k).value=m[k];$(k).parentNode.style.setProperty('--c',m[k]);$(k).parentNode.dataset.hex=m[k].toUpperCase()
 }
 meshCount=view.update(m,keep)
 $('kindName').textContent=meshName()
 $('stats').textContent=meshCount.tri.toLocaleString('en-US')+' tris  /  '+meshCount.parts+' meshes'
 $('revert').disabled=!db.previous.length
}
function changeMesh(next,keep=false){
 db.previous.push(db.mesh)
 if(db.previous.length>25)db.previous.shift()
 db.mesh=next;drawMesh(keep);save()
}
$('preset').onchange=e=>changeMesh(describe(presets[+e.target.value]).spec)
for(const k of ['detail','color','accent'])$(k).onchange=e=>changeMesh({...db.mesh,[k]:k==='detail'?+e.target.value:e.target.value},true)
click('revert',()=>{if(db.previous.length){db.mesh=db.previous.pop();drawMesh();save()}})
click('wire',()=>{wire=!wire;view.mode(wire);$('wire').classList.toggle('active',wire)})
click('reset',view.reset)
click('export',async()=>{try{
 $('export').disabled=true
 const glb=await view.glb()
 saveAs(glb,meshName().replaceAll(' ','_')+'.glb')
 toast('GLB prepared. Check scale and materials in Studio’s 3D Importer.')
}catch(e){error(e)}finally{$('export').disabled=false}})
click('snap',async()=>{try{saveAs(await view.photo(),meshName().replaceAll(' ','_')+'.png')}catch{toast('Preview requires WebGL 2.')}})
function custom(rows){
 rows=validateRows(rows)
 return {...starter,kind:-1,rows,color:rows[0][1],accent:rows[1]?.[1]||starter.accent}
}
click('editmesh',()=>{
 const m=db.mesh
 modal('Mesh details',`<p>${meshCount.solids} solids in ${meshCount.parts} mesh groups. Each group stays below 20,000 triangles. The exported model is centered at ground level.</p>
 <label>Scale from 0.25 to 4<input type="number" id="scale" step=".05" min=".25" max="4" value="${Number(m.scale)}"></label>
 <details ${m.kind===-1?'open':''}><summary>Custom shapes</summary>
 <p>Enter a JSON array of solid shapes to replace this design. Each row uses shape, hex color, X, Y, Z, width, height, depth, then optional X, Y, Z rotations in degrees. Y is up.</p>
 <small>box / orb / rod / cone / capsule / crystal / ring</small>
 <textarea spellcheck="false" id="rows" placeholder='[["orb","#3788ff",0,1,0,2,2,2]]'>${m.kind===-1?esc(JSON.stringify(m.rows).replaceAll('],[','],\n[')):''}</textarea></details>
 <small id="rowError" class="fail"></small><button class="primary" id="apply">Update preview</button>`)
 click('apply',()=>{try{
   const scale=+$('scale').value
   if(scale<.25||scale>4)throw Error('Choose a scale from 0.25 to 4.')
   let text=$('rows').value.trim()
   let next=text&&JSON.stringify(JSON.parse(text))!==JSON.stringify(m.rows)?custom(JSON.parse(text)):m
   changeMesh({...next,scale});close()
 }catch(e){$('rowError').textContent=e.message}})
})
// Script workspace
function unique(raw){
 let name=clean(raw)
 if(!/\.luau?$/i.test(name))name+='.lua'
 let candidate=name,i=2
 while(db.files.some(f=>f.name===candidate))candidate=name.replace(/(\.(?:(?:server|client)\.)?luau?)$/i,'_'+(i++)+'$1')
 return candidate
}
function add(f){
 const item={...f,name:unique(f.name),id:id()}
 db.files.push(item);db.current=item.id;return item
}
function highlight(){
 const val=$('source').value
 $('numbers').textContent=val.split('\n').map((_,i)=>i+1).join('\n')
 const token=/(--[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(local|function|if|then|else|elseif|end|for|in|do|while|repeat|until|return|true|false|nil|and|or|not|continue|break|export|type)\b|(\b\d+(?:\.\d+)?\b)|([a-zA-Z_]\w*(?=\s*\())/g
 let last=0,out=''
 for(let m of val.matchAll(token)){
   const c=m[1]?'comment':m[2]?'str':m[3]?'kw':m[4]?'num':'fn'
   out+=esc(val.slice(last,m.index))+'<span class="'+c+'">'+esc(m[0])+'</span>';last=m.index+m[0].length
 }
 $('highlight').innerHTML=out+esc(val.slice(last))+'\n'
 scrollEditor()
}
function scrollEditor(){
 $('highlight').scrollTop=$('numbers').scrollTop=$('source').scrollTop
 $('highlight').scrollLeft=$('source').scrollLeft
}
$('source').onscroll=scrollEditor
function loadFile(){
 if(!file())db.current=db.files[0]?.id||''
 $('files').replaceChildren(...db.files.map(f=>new Option(f.name,f.id)))
 if(!file())$('files').add(new Option('New script',''))
 $('files').value=db.current
 $('source').value=file()?.source||''
 $('previewUI').hidden=!previewType(file())
 $('source').placeholder='-- Type or paste Luau here'
 for(const k of ['copy','download','linkScript','run','check','fileMenu'])$(k).disabled=!file()
 $('linkScript').classList.toggle('active',attached.has(db.current))
 highlight()
}
$('files').onchange=e=>{db.current=e.target.value;loadFile();save()}
$('source').oninput=()=>{
 if(!file()) {const caret=$('source').selectionStart;add({name:'Script.server.lua',source:$('source').value});loadFile();$('source').setSelectionRange(caret,caret)}
 file().source=$('source').value;$('previewUI').hidden=!previewType(file());delete file().result;$('statusDot').textContent='';highlight();save()
}
$('source').onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();const t=e.target;t.setRangeText('    ',t.selectionStart,t.selectionEnd,'end');t.oninput()}}
click('newfile',()=>{
 modal('New script','<label>Filename<input id="fname" value="Script.server.lua"></label><small>Use .client.lua for a LocalScript, .server.lua for a Script or .lua for a ModuleScript.</small><button class="primary" id="createfile">Create</button>')
 click('createfile',()=>{add({name:$('fname').value,source:''});loadFile();save();close();$('source').focus()})
})
click('fileMenu',()=>{
 const f=file()
 modal('Script settings',`<label>Filename<input id="fname" value="${esc(f.name)}"></label><button class="primary" id="rename">Rename</button><button id="duplicate">Duplicate</button><button class="fail" id="remove">Remove script</button>`)
 click('rename',()=>{if(f.name!==$('fname').value){f.name=unique($('fname').value);delete f.result}loadFile();attachments();save();close()})
 click('duplicate',()=>{add({...f});loadFile();save();close()})
 click('remove',()=>ask('Remove script?',f.name+' will be removed from this project.','Remove',()=>{db.files=db.files.filter(x=>x!==f);attached.delete(f.id);attachments();loadFile();save()}))
})
click('copy',async()=>{try{await navigator.clipboard.writeText(file().source);toast('Code copied')}catch{$('source').focus();$('source').select();toast('Select Copy on your device.')}})
click('download',()=>saveAs(file().source,clean(file().name)))
function attachments(){
 const el=$('attached');el.replaceChildren()
 for(const f of db.files.filter(f=>attached.has(f.id))){
   const b=document.createElement('button')
   b.innerHTML=icon('file-code-2',14)+'<span class="clip">'+esc(f.name)+'</span>'+icon('x',14)
   b.onclick=()=>{attached.delete(f.id);attachments()};el.append(b)
 }
 el.hidden=!el.childElementCount;$('linkScript').classList.toggle('active',attached.has(db.current))
}
click('linkScript',()=>{attached.add(db.current);attachments();mobile(false);document.body.classList.remove('wide');$('prompt').focus()})
click('attach',()=>$('upload').click())
$('upload').onchange=async e=>{
 for(const blob of e.target.files) {
   if(blob.size>500000||!/\.(?:luau?|txt)$/i.test(blob.name)){toast('Choose a .lua, .luau or .txt file under 500 KB.');continue}
   const f=add({name:blob.name.replace(/\.txt$/i,'.lua'),source:await blob.text()})
   attached.add(f.id)
 }
 e.target.value='';attachments();openTab('code',false)
}
function results(){
 const nodes=$('results');nodes.replaceChildren()
 const tested=db.files.filter(f=>f.result)
 $('statusDot').textContent=tested.length?'●':''
 $('statusDot').className=tested.some(f=>!f.result.ok)?'fail':'pass'
 if(!db.files.length) nodes.innerHTML='<p>Open a script, paste Luau or try the sliding door to start checking code.</p>'
 for(const f of [...db.files].reverse()){
   const el=document.createElement('div'),r=f.result
   el.className='result'
   el.innerHTML='<h3>'+esc(f.name)+'</h3>'+(r?`<div class="${r.ok?'pass':'fail'}">${r.ok?'Passed':'Failed'} · ${esc(r.phase||'Luau')}</div><p>${esc(r.message)}</p>${r.simulation?'<p>'+esc(r.simulation)+'</p>':''}${r.output?'<pre>'+esc(r.output)+'</pre>':''}${r.warnings.map(w=>'<small class="warn">'+esc(w)+'</small>').join('')}`:'<p>Needs a check</p>')+(f.guide?'<small>'+esc(f.guide)+'</small>':'')+'<div class="line"><button>Open script</button>'+(r&&!r.ok?'<button class="green">Fix with AI</button>':'')+'</div>'
   el.querySelector('button').onclick=()=>{db.current=f.id;openTab('code')}
   const fix=el.querySelectorAll('button')[1]
   if(fix)fix.onclick=()=>{attached.add(f.id);attachments();$('prompt').value='Fix this Luau error and preserve the existing behavior. '+r.message;mobile(false);document.body.classList.remove('wide');$('prompt').focus()}
   nodes.append(el)
 }
 nodes.insertAdjacentHTML('beforeend','<small>Compilation checks syntax. Simulations use stand-ins for Roblox services. Test live gameplay, replication, assets and UI in Studio.</small>')
}
async function test(f,run=false){
 const src=f.source,name=f.name,r=await check(f,run)
 if(f.source===src&&f.name===name){f.result=r;results();save()}
 return r
}
click('check',async()=>{const f=file();await test(f);openTab('checks')})
click('all',async()=>{$('all').disabled=true;try{for(const f of [...db.files])await test(f)}finally{$('all').disabled=false}})
click('run',()=>{
 const f=file()
 if(f.recipe&&kit(f.recipe)?.source===f.source&&kit(f.recipe).test){$('check').click();return}
 ask('Run plain Luau?','Only run code you trust. This runs in a browser worker for up to 8 seconds. The Roblox engine and its services are unavailable here. Use Check for Studio scripts.','Run Luau',async()=>{await test(f,true);openTab('checks')})
})


// Local model controls
function status(){
 $('model').textContent=loading?'Loading…':ai.active||'Set up AI'
 $('hint').textContent=ai.active?ai.active+'  ·  On device  ·  No message cap':'Built-in tools ready  ·  No model loaded'
 $('intro').textContent=ai.active?'Ask for a custom build or try a tested starter below.':'Start with a built-in tool or set up a local AI model for custom requests.'
}
let downloadController
function setup(){
 if(busy){toast('Stop the current response first.');return}
 if(loading){toast('Model setup is still running.');return}
 modal('On-device AI',`<p>Choose a Qwen2.5-Coder model. The download comes from Hugging Face. Your prompts and scripts stay on this device.</p>
 ${ai.active?'<div class="line pass">'+icon('circle-check')+esc(ai.active)+'<div class="grow"></div><button id="off">Unload</button></div>':''}
 <div class="select"><select id="choice" aria-label="Model size">${ai.models.map((m,i)=>`<option value="${i}">${m.label} · ${m.id}B · ${m.size}</option>`).join('')}</select>${'<i>'+icon('chevron-down')+'</i>'}</div>
 <small id="advice"></small>
 <label><input type="checkbox" id="gpu"> Try WebGPU acceleration</label>
 <div class="line"><button id="install" class="primary">Load model</button><button id="fromFile">Open GGUF</button><button class="bare" hidden id="forget" title="Remove download" aria-label="Remove download">${icon('trash-2')}</button></div>
 <small>Use Wi-Fi. The browser tries to save the download for offline use. Low memory can close the tab. If loading fails, try Lite with WebGPU off.</small>
 <small>For a manual install, <a id="direct" target="_blank" rel="noreferrer">download the model file</a> and choose Open GGUF. Use only trusted instruction models.</small>`)
 const choice=$('choice')
 choice.value=navigator.maxTouchPoints>0?'0':'1'
 const update=async()=>{
   const m=ai.models[+choice.value]
   $('direct').href=m.url
   $('advice').textContent=['Smallest option for iPad. Best for short edits. Complex requests can go wrong.','A good starting point for PCs and higher-memory tablets.','For capable PCs. More memory and time per reply.'][+choice.value]
   const yes=await ai.cached(m)
   if($('choice')!==choice||m!==ai.models[+choice.value])return
   $('forget').hidden=!yes
   $('install').textContent=yes?'Load saved model':'Download and load'
 }
 if(ai.active)click('off',async()=>{await ai.unload();status();setup()})
 choice.onchange=update;update()
 click('install',()=>loadModel(ai.models[+choice.value]))
 click('fromFile',()=>$('gguf').click())
 click('forget',()=>{const m=ai.models[+choice.value];ask('Remove saved model?',m.label+' will need to be downloaded again. Your project will stay saved.','Remove',async()=>{try{await ai.unload();await ai.forget(m);status();setup()}catch(e){error(e)}})})
}
$('gguf').onchange=e=>{let f=e.target.files[0];if(f)loadModel(null,f);e.target.value=''}
async function loadModel(m,file){
 const gpu=$('gpu')?.checked
 loading=true;status()
 downloadController=new AbortController()
 modal('Preparing AI','<p id="activity">Looking for a saved model…</p><progress id="progress" max="1"></progress><small>Keep this tab open. The first launch can take a few minutes.</small><button id="abort">Cancel download</button>')
 const msg=$('activity'),progress=$('progress'),abort=$('abort')
 abort.onclick=()=>downloadController.abort()
 try{
   if(!file)file=await ai.obtain(m,frac=>{progress.value=frac;msg.textContent='Downloading · '+Math.round(100*frac)+'%'},downloadController.signal)
   msg.textContent='Starting the model…';progress.removeAttribute('value');abort.hidden=true
   await ai.boot(file,m?'Qwen '+m.id+'B':clean(file.name),gpu)
   if($('activity')===msg&&dialog.open)close()
   toast('Model ready. Send a message to start.')
 }catch(e){
   if(e.name==='AbortError'){if($('activity')===msg&&dialog.open)close();toast('Download stopped')}
   else if($('activity')===msg&&dialog.open){msg.textContent=(e.message||'Could not load this model.')+' Try Lite or open a downloaded GGUF.';progress.hidden=true;abort.hidden=false;abort.textContent='Back';abort.onclick=setup}
   else error(e)
 }finally{loading=false;status()}
}
click('ai',setup)
const menu=(act,ico,title,desc='')=>`<button class="menurow" data-act="${esc(act)}">${icon(ico)}<span><b>${esc(title)}</b>${desc?'<small>'+esc(desc)+'</small>':''}</span><i>${icon('chevron-right',16)}</i></button>`
click('project',()=>{
 modal('Project',`<label>Project name<input id="pname" maxlength="52" value="${esc(db.name)}"></label>
 <label>Instructions for the AI<textarea id="notes" maxlength="4000" placeholder="Use my current object names. Keep UI touch-friendly.">${esc(db.notes)}</textarea></label>
 <small>Saved on this browser. Export a backup to move your chats, instructions, scripts and mesh to another device. Model weights stay separate.</small>
 <button class="primary" id="applyProject">Save changes</button>
 <div class="line"><button id="backup">${icon('download')}Export backup</button><button id="import">${icon('upload')}Import</button></div>
 <button id="clear" class="text fail">Reset project</button>`)
 function apply(){db.name=$('pname').value.trim()||'Untitled project';db.notes=$('notes').value;save()}
 click('applyProject',()=>{apply();close()})
 click('backup',()=>{apply();saveAs(JSON.stringify(db,null,2),clean(db.name)+'.kodeai.json')})
 click('import',()=>$('restore').click())
 click('clear',()=>ask('Reset project?','All local chats, files, notes and mesh changes in this project will be cleared. Export a backup first if needed.','Reset project',()=>swap(empty())))
})
function swap(next){
 if(busy){toast('Stop generation before changing projects.');return}
 db=next;canSave=true;attached.clear();$('prompt').value='';start()
}
$('restore').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 try{
   const next=restore(await f.text())
   ask('Import '+next.name+'?','This replaces your active project. Export your current project first to keep a copy.','Import project',()=>swap(next))
 }catch{modal('Import failed','<p>Choose a valid KodeAI JSON backup. Your current project is unchanged.</p>')}
}
click('help',()=>{
 modal('Using KodeAI',`<p>Start in Tools for ready-made scripts and shapes. Set up AI for open chat and custom code.</p>
 <div class="box"><h3>Code and tests</h3><p>Attach a file or use the Luau editor. Check compiles the script. Run executes plain Luau or a supported simulation. Finish gameplay and multiplayer tests in Roblox Studio on a computer.</p></div>
 <div class="box"><h3>3D models</h3><p>Drag with one finger, pinch with two. Pick a design and colors, then export GLB. Use the 3D Importer in Studio. Advanced accepts custom shape data. AI shapes are experimental and can miss details.</p></div>
 <div class="box"><h3>Local data</h3><p>Open the project folder in the header to add instructions or export a backup. No cloud sync. Reload a saved model after reopening the page. The browser may clear data when storage is low.</p></div>
 <small>Never paste secrets. Review generated code before running it. ${navigator.serviceWorker?.controller?'Offline worker active.':'Open the hosted page online once for offline access.'}</small>`)
})
click('tools',()=>{
 modal('Built-in tools','<p>Choose a starter. These work without AI. You can change values before sending.</p><div class="line" id="modelsList">'+presets.map((n,i)=>'<button data-kind="'+i+'">'+esc(n)+'</button>').join('')+'</div>'+examples.map(([n,s],i)=>menu(i,'code-xml',n,s)).join(''))
 $$('[data-kind]').forEach(b=>b.onclick=()=>{close();changeMesh(describe(presets[+b.dataset.kind]).spec);openTab('mesh')})
 $$('[data-act]').forEach(b=>b.onclick=()=>{close();$('prompt').value=examples[+b.dataset.act][1];$('mode').value='auto';$('prompt').focus()})
})
function switchChat(i){
 if(busy){toast('Stop the current reply first.');return}
 if(i<0){if(chat().messages.length)db.chats.unshift(newChat())}
 else db.chats.unshift(...db.chats.splice(i,1))
 close();attached.clear();$('prompt').value='';attachments();render();save();mobile(false)
}
click('fresh',()=>switchChat(-1))
click('history',()=>{
 modal('Chat history',db.chats.map((c,i)=>menu(i,'message-square',c.title,c.messages.length+' messages')).join(''))
 $$('[data-act]').forEach(b=>b.onclick=()=>switchChat(+b.dataset.act))
})
function scroll(){const feed=$('feed');feed.scrollTop=feed.scrollHeight}
function bubble(m){
 const el=document.createElement('article')
 el.className='bubble '+m.role
 if(m.role==='user')el.textContent=m.content
 else{
   el.innerHTML='<div class="who"><img src="mark.svg" alt="">KodeAI<small>'+esc(m.label||'')+'</small></div>'
   const text=document.createElement('div');text.className='answer';text.textContent=m.content;el.append(text)
   for(const fid of m.files||[]){
     const f=db.files.find(x=>x.id===fid);if(!f)continue
     const b=document.createElement('button')
     b.innerHTML=icon('file-code-2')+'<span class="clip">'+esc(f.name)+'</span>'+icon('chevron-right',15)
     b.onclick=()=>{db.current=f.id;openTab('code')};el.append(b)
   }
   if(m.mesh||m.action){
     const b=document.createElement('button')
     b.innerHTML=m.mesh?icon('box')+'Open mesh lab':icon('cpu')+'Set up AI'
     b.onclick=m.mesh?()=>openTab('mesh'):setup;el.append(b)
   }
 }
 $('messages').append(el);return el
}
function render(){
 $('messages').replaceChildren();$('welcome').hidden=!!chat().messages.length
 chat().messages.forEach(bubble);scroll()
}
function addMessage(m){
 if(!chat().messages.length)chat().title=m.content.slice(0,61)
 chat().messages.push(m);$('welcome').hidden=true;bubble(m);scroll();save()
}
function setBusy(value){
 busy=value
 $('send').innerHTML=icon(value?'square':'arrow-up')
 $('send').setAttribute('aria-label',value?'Stop':'Send')
 for(const name of ['fresh','history','project','tools','attach','ai'])$(name).disabled=value
}
async function send(demo=false) {
 if(busy){stop?.abort();return}
 const prompt=$('prompt').value.trim()
 if(!prompt)return $('prompt').focus()
 const mode=$('mode').value
 const docs=db.files.filter(f=>attached.has(f.id))
 const {matched,spec,edited}=describe(prompt,db.mesh)
 const recipe=kit(prompt)
 const mesh=mode==='mesh'||mode==='auto'&&!docs.length&&!/\b(script|code|luau|module|localscript|scripted|animate|scripting|behavior|ai|pathfinding|inventory|hud|combat)\b/i.test(prompt)&&(!recipe||/3d|mesh|model/i.test(prompt))&&(matched||/\b(mesh|3d|model|glb)\b/i.test(prompt)||tab==='mesh'&&edited&&!/script|code|ui\b/i.test(prompt))
 const preset=mesh&&(matched||edited&&!/make (?:a |an )?\w+|create|build/i.test(prompt))
 const useStarter=recipe&&!docs.length&&!mesh&&mode==='auto'&&(demo||!ai.active||examples.some(([,s])=>s===prompt))
 if(!preset&&!useStarter&&!ai.active){if(loading){toast('The model is still loading.');return}setup();return}
 let history=chat().messages.slice(-12).map(m=>({role:m.role,content:m.content+(m.files||[]).map(key=>{let f=db.files.find(x=>x.id===key);return f?'\n'+f.name+'\n'+f.source:''}).join('')}))
 const task=mesh?'mesh':mode==='ask'||mode==='auto'&&!docs.length&&/^(why|what|how|can you explain|explain|hi\b|hey\b|yo\b|hello\b)/i.test(prompt)?'ask':'code'
 const context=docs.map(f=>f.name+'\n'+f.source).join('\n\n')
 stop=new AbortController();setBusy(true)
 $('prompt').value='';$('prompt').style.height=''
 addMessage({role:'user',content:prompt+(docs.length?'\n[ '+docs.map(f=>f.name).join(', ')+' ]':'')})
 const label=preset||useStarter?'Built-in tool':ai.active
 const live=bubble({role:'assistant',label,content:'Working…'})
 const update=t=>{const near=$('feed').scrollHeight-$('feed').scrollTop-$('feed').clientHeight<120;live.querySelector('.answer').textContent=t||'Writing…';if(near)scroll()}
 function respond(content,extra={}){live.remove();addMessage({role:'assistant',label,content,...extra})}
 try{
   let reply,drafts,cut=false
   const generate=(extra={})=>ai.generate({task,prompt,notes:db.notes,history,context,signal:stop.signal,update,...extra})
   if(mesh) {
     let next=spec
     if(!preset){
       update('Designing solid shapes…')
       const answer=await generate({history:[],context:db.mesh.kind===-1?JSON.stringify(db.mesh.rows):'',update:t=>update('Designing shapes · '+(t.match(/\["/g)||[]).length+' parts')})
       const rows=placeParts(JSON.parse(answer.text),prompt)
       const uniqueRows=Array.from(new Set(validateRows(rows).map(r=>JSON.stringify(r))),r=>JSON.parse(r))
       if(uniqueRows.length<2)throw Error('The model repeated a single shape. Your mesh is unchanged. Try a built-in model or describe separate parts.')
       next=custom(uniqueRows)
     }
     changeMesh(next);openTab('mesh',false)
     respond((preset?meshName()+' is ready to inspect.':'I built an experimental draft from '+meshCount.solids+' shapes. Check the silhouette and positions in Advanced.')+'\n\n'+meshCount.tri.toLocaleString('en-US')+' triangles in '+meshCount.parts+' mesh groups. Rotate the preview, adjust its colors or export a GLB.',{mesh:true})
     return
   }
   if(useStarter){drafts=[{...recipe,recipe:prompt}];reply=recipe.guide}
   else{
     const answer=await generate()
     reply=answer.text;cut=answer.truncated;drafts=ai.parseScripts(reply)
     if(!drafts.length){respond(reply+(cut?'\n\nReply reached the context limit.':''));return}
   }
   const items=[],summary=[]
   for(let f of drafts){
     if(stop.signal.aborted)throw new DOMException('Stopped','AbortError')
     update('Compiling '+f.name+'…')
     f.request=prompt
     let r=await check(f),repaired=false
     if(!r.ok&&!useStarter&&!cut&&r.phase==='Syntax'&&!stop.signal.aborted) {
       update('The compiler found an error. Trying a repair…')
       try {
         const fix=await generate({task:'code',history:[],context:f.source,prompt:'Correct this syntax error and return the full file in one fenced lua block. '+r.message,update:()=>{}})
         const candidate=ai.parseScripts(fix.text)[0]
         if(candidate&&!fix.truncated){
           const v=await check({...candidate,request:prompt})
           if(v.ok){f.source=candidate.source;r=v;repaired=true}
         }
       }catch(e){if(e.name==='AbortError')throw e}
     }
     if(stop.signal.aborted)throw new DOMException('Stopped','AbortError')
     const stored=add({...f,result:r});items.push(stored.id)
     if(r.warnings.length)summary.push(...r.warnings)
     summary.push(stored.name+' · '+(repaired?'Repaired and compiled':r.ok?r.simulation||'Syntax passed':r.message))
   }
     
   db.current=items[0];openTab('code',false);results()
   if(!useStarter&&reply.includes('```'))reply=reply.replace(/```[\s\S]*?(?:```|$)/g,'').trim().replace(/\n{3,}/g,'\n\n')
   if(!useStarter&&!reply.includes('```')&&reply===drafts[0]?.source)reply=''
   respond([reply,summary.join('\n'),cut?'Reply was cut short. Review before use.':'Test in Studio before publishing.'].filter(Boolean).join('\n\n'),{files:items})
   attached.clear();attachments()
 }catch(e){
   respond(stop.signal.aborted?'Stopped.':(e.message||String(e))+'\nTry a shorter request or review your model settings.')
   if(!$('prompt').value)$('prompt').value=prompt
 }finally{stop=null;setBusy(false);save()}
}
click('send',()=>send())
$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&(!navigator.maxTouchPoints||e.ctrlKey||e.metaKey)){e.preventDefault();if(!busy)send()}}
$('prompt').oninput=e=>{e.target.style.height='auto';e.target.style.height=Math.min(130,e.target.scrollHeight)+'px'}
$$('[data-demo]').forEach(b=>b.onclick=()=>{if(busy)return;const i=b.dataset.demo;attached.clear();attachments();$('mode').value='auto';$('prompt').value=i==='mesh'?'Model a highly detailed blue UFO with mint lights.':examples[+i][1];send(true)})
function start(){drawMesh();loadFile();attachments();status();render();results();openTab(db.tab,false);mobile(false)}
start()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('Offline setup failed. Reopen the hosted page online.'))


function previewType(f){
  if(!f?.recipe)return ''
  const known=kit(f.recipe)
  if(known?.source!==f.source)return ''
  if(known.test==='health')return 'health'
  return known.name==='Inventory.client.lua'?'inventory':''
}
click('previewUI',()=>{
 const type=previewType(file())
 const tint=file().source.match(/local accent = Color3.fromHex\("([a-fA-F0-9]{6})"\)/)?.[1]
 if(!type||!tint)return
 const health=type==='health'
 const contents=health?'<div id="healthNum"></div><div class="rail"><div id="fill"></div></div>':'<div class="line">Inventory  /  3<div class="grow"></div><button id="mockClose">Close</button></div>'+['Lantern','Crystal','Compass'].map(item=>'<button data-item="'+item+'">'+item+'</button>').join('')
 modal(health?'Health HUD':'Inventory','<div class="uistage" style="--tint:#'+tint+'"><div class="uipanel">'+contents+'</div></div>'+(health?'<label>Test health<input id="hp" type="range" min="0" max="100" value="76"></label>':'<p>Tap a sample tool to equip or unequip it.</p>')+'<small>Interactive design preview for this starter. Check the actual layout and behavior in Studio.</small>')
 if(health){
   $('hp').oninput=()=>{const hp=+$('hp').value;$('healthNum').textContent='HEALTH     '+hp+' / 100';$('fill').style.width=hp+'%';$('fill').style.background=hp<25?'#ff596a':'var(--tint)'}
   $('hp').oninput()
 }else{
   click('mockClose',close)
   $$('[data-item]').forEach(b=>b.onclick=()=>{
     const equip=!b.classList.contains('chosen')
     $$('[data-item]').forEach(v=>{v.classList.toggle('chosen',v===b&&equip);v.textContent=v.dataset.item+(v===b&&equip?'  /  Equipped':'')})
   })
 }
})
