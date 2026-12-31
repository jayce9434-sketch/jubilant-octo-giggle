// Only the shipped examples with known source get automatic execution tests.
import {kit} from './kits.js'
const event=`local function event()
    return {Connect=function(self,f) self.fire=f return {Disconnect=function() self.fire=nil end} end}
end
local function noop() end
local function tuple(...) return {...} end
local UDim2={new=tuple,fromOffset=tuple,fromScale=tuple}
local script={Destroying=event()}
`
function simulation(k) {
  if(k==='door')return [event+`
local distance = 5
local fakeRoot={Position=setmetatable({}, {__sub=function() return {Magnitude=distance} end})}
local user={Character={FindFirstChild=function() return fakeRoot end}}
local Enum={EasingStyle={Quint=1},EasingDirection={InOut=1},PlaybackState={Completed=1}}
local Vector3={new=function(x,y,z) return y end}
local TweenInfo={new=tuple}
local doorObj={CFrame=7}
local buttonObj={FindFirstChildOfClass=noop, Position=0}
local calls=0
local workspace={WaitForChild=function() calls+=1 return if calls==1 then doorObj else buttonObj end}
local proxy={Triggered=event()}
local Instance={new=function() return proxy end}
local tweens=0
local service={Create=function(self,obj,info,props)
 return {Play=function() tweens+=1 obj.CFrame=props.CFrame end, Completed={Wait=function() return 1 end}}
end}
local game={GetService=function() return service end}
`,`
assert(proxy.ActionText=="Open","Wrong starting prompt")
distance=50
proxy.Triggered.fire(user)
assert(tweens==0,"Too far away")
distance=5
proxy.Triggered.fire(user)
assert(doorObj.CFrame>7 and proxy.ActionText=="Close" and proxy.Enabled,"Open failed")
proxy.Triggered.fire(user)
assert(tweens==2 and doorObj.CFrame==7 and proxy.ActionText=="Open","Close failed")
`,'Simulated distance rejection, open and close']
  const player=`local hum={Health=100,MaxHealth=100,WalkSpeed=17,HealthChanged=event(),GetPropertyChangedSignal=event}
local plr={CharacterAdded=event(),Character={WaitForChild=function() return hum end,FindFirstChildOfClass=function() return hum end},WaitForChild=noop}
local task={spawn=function(f,...) f(...) end}
`
  if(k==='sprint')return [event+player+`
local act={BindAction=function(self,name,f) self.run=f end,SetPosition=noop,SetTitle=noop,UnbindAction=noop}
local game={GetService=function(_,n) return if n=="Players" then {LocalPlayer=plr} else act end}
local Enum={UserInputState={Begin=1},ContextActionResult={Pass=0,Sink=1},KeyCode={LeftShift=1,ButtonL3=2}}
`,`
act.run("",1)
assert(hum.WalkSpeed>0 and sprinting,"Sprint on failed")
act.run("",2)
assert(sprinting,"Release changed state")
act.run("",1)
assert(hum.WalkSpeed==17 and not sprinting,"Normal speed not restored")
`,'Simulated input, key release and speed restoration']
  if(k==='health')return [event+player+`
local game={GetService=function(_,n)
 if n=="Players" then return {LocalPlayer=plr} end
 return {Create=function(self,obj,info,props)
 return {Play=function() for k,v in props do obj[k]=v end end,Cancel=noop} end}
end}
local Instance={new=function() return {} end}
local Color3={fromHex=function(x) return x end,fromRGB=tuple}
local Enum={TextXAlignment={Left=1},Font={GothamBold=1},EasingStyle={Quart=1}}
local Vector2,UDim,TweenInfo,ColorSequence={new=tuple},{new=tuple},{new=tuple},{new=tuple}
`,`
assert(fill.Size[1]==1,"Full health")
hum.Health=12
hum.HealthChanged.fire()
assert(fill.Size[1]==0.12 and fill.BackgroundColor3=="FF596A","Low health")
hum.MaxHealth=0
hum.Health=0
hum.HealthChanged.fire()
assert(fill.Size[1]==0,"Zero health")
`,'Simulated full, low and zero health']
}
export function check(file,execute=false) {
  const {source,name}=file, warnings=[]
  if(!source.trim())return Promise.resolve({ok:false,message:'Add some Luau first.',warnings})
  if(/\.server\./.test(name)&&/\bLocalPlayer\b/.test(source))warnings.push('LocalPlayer needs a LocalScript on the client.')
  if(/\.client\./.test(name)&&/DataStoreService|:FireClient\(|OnServerEvent/.test(source))warnings.push('Move server-only calls to a server Script.')
  if(/OnServerEvent/.test(source))warnings.push('Check remote arguments, ownership and rate limits on the server.')
  if(/\bwhile\s+true\s+do/.test(source)&&!/(wait\s*\(|:Wait\()/.test(source))warnings.push('Check for a loop with no yield.')
  if(/loadstring\(|require\(\d+/.test(source))warnings.push('Review external code before running it in Studio.')
  if(/\.MouseButton1Click/.test(source))warnings.push('Consider Activated for touch and gamepad.')
  const request=typeof file.request==='string'?file.request:''
  const logic=source.replace(/--[^\n]*/g,'').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,'')
  for(const cmd of ['print','assert']){
    const wanted=cmd==='print'?/\bprint(?:s|ing)?\b/i:/\bassert(?:ions?)?\b/i
    if(wanted.test(request)&&!new RegExp('(?:no|without|remove|never|do not|don.t)\\s+(?:a |any )?'+cmd,'i').test(request)&&!new RegExp('\\b'+cmd+'\\s*\\(').test(logic))warnings.push('Request review: no '+cmd+'(...) call detected in this file.')
  }
  const functions=Array.from(logic.matchAll(/\bfunction\s+([\w.:]+)\s*\(/g),m=>m[1])
  if(new Set(functions).size!==functions.length)warnings.push('A function name appears more than once. Check for duplicates.')
  const known=file.recipe && kit(file.recipe)
  const sim=known?.source===source && simulation(known.test)
  const test=sim ? sim[0]+'\n'+source+'\n'+sim[1] : execute ? source : ''
  return new Promise(resolve=>{
    const w=new Worker('./runner.js',{type:'module'})
    function end(result){clearTimeout(timer);w.terminate();resolve({...result,warnings})}
    const timer=setTimeout(()=>end({ok:false,message:'Test stopped after 8 seconds. Check loops and browser resources.'}),8000)
    w.onmessage=({data})=>end({...data,simulation:sim?.[2],ran:!!test})
    w.onerror=e=>end({ok:false,message:e.message||'Could not load the local Luau compiler.'})
    w.postMessage({source,test})
  })
}
