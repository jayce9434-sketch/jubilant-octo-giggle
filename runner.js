import {LuauState} from './luau.js'
self.onmessage=async({data:{source,test}})=>{
  let phase='Compiler',output=[]
  try{
    const state=await LuauState.createAsync()
    phase='Syntax'
    state.loadstring(source,'Script',true)
    if(test) {
      phase='Runtime'
      const wrapped='local __log = {}\nlocal function print(...) if #__log < 30 then local args={...} for i=1,select("#",...) do args[i]=string.sub(tostring(args[i]),1,250) end table.insert(__log,table.concat(args,"   ")) end end\nlocal warn=print\nlocal function run()\n'+test+'\nend\nlocal result=run() if result~=nil then print(result) end return table.concat(__log,"\\n")'
      const result=await state.loadstring(wrapped,'Test',true)()
      if(result[0])output.push(String(result[0]).slice(0,3000))
    }
    self.postMessage({ok:true,message:test?'Compiled and ran':'Compiled',output:output.join('\n')})
  }catch(e){self.postMessage({ok:false,phase,message:String(e.message||e).slice(0,1200)})}
}
