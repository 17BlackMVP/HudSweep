-- Temporary LocalScript in StarterPlayerScripts. Studio play mode only.
local RunService = game:GetService("RunService")
if not RunService:IsStudio() then return end
local gui = game:GetService("Players").LocalPlayer:WaitForChild("PlayerGui")
local json = game:GetService("HttpService")
local input = game:GetService("UserInputService")

local function visible(item)
    local parent = item
    while parent and parent ~= gui do
        if parent:IsA("GuiObject") and not parent.Visible then return false end
        if parent:IsA("ScreenGui") then return parent.Enabled end
        parent = parent.Parent
    end
    return false
end

local function capture()
    local viewport = workspace.CurrentCamera.ViewportSize
    local items = {}
    local used = {}
    for _, item in ipairs(gui:GetDescendants()) do
        if not item:IsA("GuiObject") or not visible(item) then continue end
        local button = item:IsA("GuiButton")
        local tag = item:GetAttribute("HudSweep")
        if tag == false or (not button and tag ~= true) then continue end
        local pos, size = item.AbsolutePosition, item.AbsoluteSize
        if size.X <= 0 or size.Y <= 0 then continue end
        local id = item.Name
        local index = 1
        while used[id] do
            index += 1
            id = item.Name .. "#" .. index
        end
        used[id] = true
        table.insert(items, {id=id,x=math.round(pos.X),y=math.round(pos.Y),
            w=math.max(1,math.round(size.X)),h=math.max(1,math.round(size.Y)),touch=button})
    end
    if #items == 0 or #items > 200 then
        warn("HudSweep expects 1–200 visible controls. Found " .. #items)
        return
    end
    print(json:JSONEncode({width=viewport.X,height=viewport.Y,items=items}))
end

input.InputBegan:Connect(function(key, processed)
    if not processed and key.KeyCode == Enum.KeyCode.F7 then capture() end
end)
