import {colors} from './geometry.js'
export const examples=[
  ['Sliding door','Make Door1 slide up 12 studs in 2 seconds when I use Button1.'],
  ['Health HUD','Build a polished mint health bar with smooth animations.'],
  ['Inventory','Make a purple inventory UI for my Backpack tools.'],
  ['Sprint','Make a sprint toggle at speed 27 for touch and keyboard.'],
  ['Coins','Create a 5 coin pickup with a 10 second respawn.'],
  ['Checkpoint','Make a checkpoint with SpawnLocations.'],
  ['Jump pad','Make a jump pad that launches players at 80 speed.'],
  ['Day cycle','Make a day night cycle that lasts 8 minutes.']
]
const num=(s,re,d,max=1000)=>Math.min(max,Math.max(.05,Number(s.match(re)?.[1])||d))
export function kit(s) {
  const color=(s.match(new RegExp('#[a-f0-9]{6}\\b|\\b('+Object.keys(colors).join('|')+')\\b','i'))?.[0]||'mint').toLowerCase()
  const tint=(colors[color]||color).slice(1)
  const speed=num(s,/(?:speed(?: of)?\s*|at\s+)(\d+(?:\.\d+)?)/i,26,180)
  const time=num(s,/(\d+(?:\.\d+)?)\s*(?:second|sec|s\b)/i,2,120)
  function script(name,client,guide,body,test='') {
    const where=client?'StarterPlayer/StarterPlayerScripts':'ServerScriptService'
    return {name:name+(client?'.client':'.server')+'.lua',source:'-- '+where+' / '+name+'\n'+body.trim(),guide:where+' / '+(client?'LocalScript':'Script')+'\n'+guide,test}
  }
  if (/door|gate\b/i.test(s)) {
    const door=s.match(/\b(?:Door|Gate)\d+\b/i)?.[0]||'Door1',button=s.match(/\bButton\d+\b/i)?.[0]||'Button1'
    const lift=num(s,/(\d+(?:\.\d+)?)\s*stud/i,12)
    return script('SlidingDoor',false,`Create anchored Parts named ${door} and ${button} in Workspace. Start closed. Trigger the prompt twice and try triggering it mid-tween.`,`
local TweenService = game:GetService("TweenService")
local door = workspace:WaitForChild("${door}")
local button = workspace:WaitForChild("${button}")
door.Anchored = true
local closed = door.CFrame
local opened = closed + Vector3.new(0, ${lift}, 0)
local duration = ${time}
local prompt = button:FindFirstChildOfClass("ProximityPrompt") or Instance.new("ProximityPrompt")
prompt.ObjectText = "${door}"
prompt.ActionText = "Open"
prompt.MaxActivationDistance = 10
prompt.Parent = button
local busy, isOpen = false, false

prompt.Triggered:Connect(function(player)
    local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
    if busy or not root or (root.Position - button.Position).Magnitude > 12 then return end
    busy = true
    prompt.Enabled = false
    local target = if isOpen then closed else opened
    local info = TweenInfo.new(duration, Enum.EasingStyle.Quint, Enum.EasingDirection.InOut)
    local tween = TweenService:Create(door, info, {CFrame = target})
    tween:Play()
    if tween.Completed:Wait() == Enum.PlaybackState.Completed then
        isOpen = not isOpen
    end
    prompt.ActionText = if isOpen then "Close" else "Open"
    prompt.Enabled = true
    busy = false
end)`, 'door')
  }
  const ui=`local player = game:GetService("Players").LocalPlayer
local gui = Instance.new("ScreenGui")
gui.Name = "KodeHUD"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")
local accent = Color3.fromHex("${tint}")
local ink = Color3.fromHex("111822")
local white = Color3.fromHex("F5F8FA")
local function make(class, parent, props, radius)
    local obj = Instance.new(class)
    for key, value in pairs(props) do obj[key] = value end
    if radius then
        local corner = Instance.new("UICorner")
        corner.CornerRadius = UDim.new(0, radius)
        corner.Parent = obj
    end
    obj.Parent = parent
    return obj
end
local connections = {}
local function disconnect()
    for _, conn in connections do conn:Disconnect() end
    table.clear(connections)
end
`
  const bind=`
player.CharacterAdded:Connect(bind)
if player.Character then task.spawn(bind, player.Character) end`
  if(/inventory|backpack/i.test(s))return script('Inventory',true,'Uses Tools from Backpack and Character. Put a Tool in StarterPack. Open the panel, equip it, unequip it and respawn.',ui+`
local function button(parent, text, position, size, background, foreground)
    return make("TextButton", parent, {
        Position = position, Size = size, Text = text,
        Font = Enum.Font.GothamBold, TextSize = 16, TextColor3 = foreground,
        TextTruncate = Enum.TextTruncate.AtEnd, BackgroundColor3 = background
    }, 13)
end
local toggle = button(gui,"Inventory",UDim2.new(0,18,0.44,-24),UDim2.fromOffset(118,48),accent,ink)
local panel = make("Frame", gui, {
    AnchorPoint = Vector2.new(0.5,0.5), Position = UDim2.fromScale(0.5,0.5),
    Size = UDim2.fromScale(0.78,0.68), BackgroundColor3 = ink, Visible = false
}, 20)
make("UISizeConstraint", panel, {MaxSize = Vector2.new(510,460)})
make("UIStroke", panel, {Color = accent, Transparency = 0.44})
local close = button(panel,"Close",UDim2.new(1,-84,0,8),UDim2.fromOffset(76,44),ink,accent)
local title = make("TextLabel", panel, {
    Position = UDim2.fromOffset(18,8), Size = UDim2.new(1,-110,0,44),
    TextXAlignment = Enum.TextXAlignment.Left, TextColor3 = white, TextSize = 19,
    Font = Enum.Font.GothamBold, BackgroundTransparency = 1
})
local grid = make("ScrollingFrame", panel, {
    Position = UDim2.fromOffset(14,58), Size = UDim2.new(1,-28,1,-72),
    BorderSizePixel = 0, BackgroundTransparency = 1, ScrollBarThickness = 4,
    CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y
})
make("UIListLayout",grid,{Padding = UDim.new(0,7), SortOrder = Enum.SortOrder.Name})
local function bind(character)
    local backpack = player:WaitForChild("Backpack")
    if character ~= player.Character then return end
    disconnect()
    local function refresh()
        if character ~= player.Character then return end
        for _, child in grid:GetChildren() do
            if child:IsA("TextButton") then child:Destroy() end
        end
        local count = 0
        for _, root in {backpack, character} do
            for _, item in root:GetChildren() do
                if not item:IsA("Tool") then continue end
                count += 1
                local active = item.Parent == character
                local name = item.Name .. (if active then "   /   Equipped" else "")
                local row = button(grid, name, UDim2.new(), UDim2.new(1,-7,0,50),
                    if active then accent else Color3.fromHex("233142"), if active then ink else white)
                row.Name = item.Name
                row.Activated:Connect(function()
                    local hum = character:FindFirstChildOfClass("Humanoid")
                    if not hum or hum.Health <= 0 then return end
                    if item.Parent == character then hum:UnequipTools()
                    elseif item.Parent == backpack then hum:EquipTool(item) end
                end)
            end
        end
        title.Text = if count == 0 then "No tools yet" else "Inventory  /  " .. count
    end
    for _, root in {character, backpack} do
        table.insert(connections, root.ChildAdded:Connect(refresh))
        table.insert(connections, root.ChildRemoved:Connect(refresh))
    end
    refresh()
end
toggle.Activated:Connect(function() panel.Visible = not panel.Visible end)
close.Activated:Connect(function() panel.Visible = false end)
`+bind)
  if(/health|hud|hp bar/i.test(s))return script('HealthBar',true,'Lower Humanoid.Health, change MaxHealth, then respawn. The number and fill should update together. This adds a custom bar alongside the default HUD.',ui+`
local TweenService = game:GetService("TweenService")
local panel = make("Frame", gui, {
    Position = UDim2.fromOffset(18,18), Size = UDim2.new(0.38,0,0,74),
    BackgroundColor3 = ink, BackgroundTransparency = 0.06
}, 17)
make("UISizeConstraint",panel,{MinSize = Vector2.new(204,74), MaxSize = Vector2.new(340,74)})
make("UIStroke", panel, {Color = accent, Transparency = 0.58})
local label = make("TextLabel", panel, {
    Position = UDim2.fromOffset(17,9), Size = UDim2.new(1,-34,0,27),
    Text = "HEALTH", BackgroundTransparency = 1, TextColor3 = white,
    TextXAlignment = Enum.TextXAlignment.Left, TextSize = 15, Font = Enum.Font.GothamBold
})
local rail = make("Frame",panel,{
    Position = UDim2.fromOffset(17,45), Size = UDim2.new(1,-34,0,11),
    BackgroundColor3 = Color3.fromHex("344452")
},6)
local fill = make("Frame",rail,{Size = UDim2.fromScale(1,1), BackgroundColor3 = accent},6)
make("UIGradient",fill,{Color = ColorSequence.new(white,Color3.fromRGB(190,218,255))})
local tween
local function bind(character)
    local hum = character:WaitForChild("Humanoid")
    if character ~= player.Character then return end
    disconnect()
    local function sync()
        local ratio = math.clamp(hum.Health / math.max(1, hum.MaxHealth), 0, 1)
        label.Text = string.format("HEALTH    %d / %d", math.ceil(hum.Health), math.ceil(hum.MaxHealth))
        if tween then tween:Cancel() end
        tween = TweenService:Create(fill, TweenInfo.new(0.22, Enum.EasingStyle.Quart), {
            Size = UDim2.fromScale(ratio,1),
            BackgroundColor3 = if ratio < 0.25 then Color3.fromHex("FF596A") else accent
        })
        tween:Play()
    end
    table.insert(connections, hum.HealthChanged:Connect(sync))
    table.insert(connections, hum:GetPropertyChangedSignal("MaxHealth"):Connect(sync))
    sync()
end
`+bind,'health')
  if(/sprint|walkspeed|run fast/i.test(s))return script('Sprint',true,'Toggle with Shift, gamepad L3 or the touch button. Respawning resets sprint. Validate movement on the server in competitive games.',`
local actions = game:GetService("ContextActionService")
local player = game:GetService("Players").LocalPlayer
local sprinting = false
local normalSpeed = 16
local function sprint(_, state)
    if state ~= Enum.UserInputState.Begin then return Enum.ContextActionResult.Pass end
    local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
    if hum and hum.Health > 0 then
        if not sprinting then normalSpeed = hum.WalkSpeed end
        sprinting = not sprinting
        hum.WalkSpeed = if sprinting then ${speed} else normalSpeed
    end
    return Enum.ContextActionResult.Sink
end
player.CharacterAdded:Connect(function() sprinting = false end)
actions:BindAction("KodeSprint",sprint,true,Enum.KeyCode.LeftShift,Enum.KeyCode.ButtonL3)
actions:SetTitle("KodeSprint","Sprint")
actions:SetPosition("KodeSprint",UDim2.new(1,-158,1,-119))
script.Destroying:Connect(function()
    actions:UnbindAction("KodeSprint")
    local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
    if hum and sprinting then hum.WalkSpeed = normalSpeed end
end)`,'sprint')
  if(/coin|leaderstat/i.test(s))return script('CoinPickup',false,'Add an anchored, visible Part called Coin to Workspace. Check with two players that only one receives the reward per respawn. Balances last for this server session.',`
local Players = game:GetService("Players")
local coin = workspace:WaitForChild("Coin")
local function setup(player)
    local folder = player:FindFirstChild("leaderstats") or Instance.new("Folder")
    folder.Name = "leaderstats"
    folder.Parent = player
    if not folder:FindFirstChild("Coins") then
        local coins = Instance.new("IntValue")
        coins.Name = "Coins"
        coins.Parent = folder
    end
end
Players.PlayerAdded:Connect(setup)
for _, player in Players:GetPlayers() do setup(player) end
local ready = true
coin.CanCollide = false
coin.CanTouch = true
coin.Touched:Connect(function(hit)
    if not ready then return end
    local character = hit.Parent
    if not character then return end
    local player = Players:GetPlayerFromCharacter(character)
    local hum = character:FindFirstChildOfClass("Humanoid")
    local root = character:FindFirstChild("HumanoidRootPart")
    if not player or not hum or hum.Health <= 0 or not root then return end
    if (root.Position - coin.Position).Magnitude > 8 + coin.Size.Magnitude / 2 then return end
    ready = false
    player.leaderstats.Coins.Value += ${Math.max(1,Math.floor(num(s,/(\d+)\s*(?:bug)?coins?\b/i,1)))}
    coin.Transparency = 1
    task.delay(${/second|\d+s\b/.test(s)?time:10}, function()
        coin.Transparency = 0
        ready = true
    end)
end)`)
  if(/checkpoint|spawnlocation/i.test(s))return script('Checkpoints',false,'In Workspace add a Checkpoints folder with neutral SpawnLocations. Touch one and reset your character to verify. This lasts for the current session.',`
local Players = game:GetService("Players")
local folder = workspace:WaitForChild("Checkpoints")
local function bind(spawnPart)
    if not spawnPart:IsA("SpawnLocation") then return end
    spawnPart.Touched:Connect(function(hit)
        local character = hit.Parent
        if not character then return end
        local player = Players:GetPlayerFromCharacter(character)
        local hum = character:FindFirstChildOfClass("Humanoid")
        if player and hum and hum.Health > 0 then
            player.RespawnLocation = spawnPart
        end
    end)
end
for _, spawnPart in folder:GetChildren() do bind(spawnPart) end
folder.ChildAdded:Connect(bind)`)
  if(/jump ?pad|launch ?pad/i.test(s))return script('JumpPad',false,'Create an anchored CanTouch Part named JumpPad in Workspace. Walk on from different sides and check the vertical impulse.',`
local pad = workspace:WaitForChild("JumpPad")
local last = setmetatable({}, {__mode = "k"})
pad.Touched:Connect(function(hit)
    local model = hit.Parent
    local root = model and model:FindFirstChild("HumanoidRootPart")
    local hum = model and model:FindFirstChildOfClass("Humanoid")
    if not root or not hum or hum.Health <= 0 or root.Anchored then return end
    local now = os.clock()
    if last[root] and now - last[root] < 0.6 then return end
    last[root] = now
    local boost = math.max(0, ${num(s,/(\d+)\s*(?:speed|studs)/i,80,250)} - root.AssemblyLinearVelocity.Y)
    root:ApplyImpulse(Vector3.new(0,boost * root.AssemblyMass,0))
end)`)
  if(/day.?night|time cycle|day cycle/i.test(s))return script('DayCycle',false,'Observe Lighting.ClockTime advancing. Verify the same sky on two clients.',`
local Lighting = game:GetService("Lighting")
local secondsPerDay = ${num(s,/(\d+(?:\.\d+)?)\s*min/i,8,1440)} * 60
local initial = Lighting.ClockTime
local started = time()
while true do
    Lighting.ClockTime = (initial + (time() - started) * 24 / secondsPerDay) % 24
    task.wait(0.1)
end`)
  return null
}
