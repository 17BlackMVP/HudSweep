-- Optional companion to Capture.client.luau in a blank Studio test place.
-- Press K to toggle the corrected layout, then F7 to capture each state.
if not game:GetService("RunService"):IsStudio() then return end
local player = game:GetService("Players").LocalPlayer
local screen = Instance.new("ScreenGui")
screen.Name = "HudSweepFixture"
screen.ResetOnSpawn = false
screen.IgnoreGuiInset = true
screen.Parent = player:WaitForChild("PlayerGui")

local function button(name, x, size)
    local control = Instance.new("TextButton")
    control.Name = name
    control.Text = name
    control.Size = UDim2.fromOffset(size, size)
    control.Position = UDim2.fromOffset(x, 100)
    control.Parent = screen
    return control
end

local tap = button("Tap", 60, 36)
local jump = button("Jump", 88, 48)
local corrected = false
game:GetService("UserInputService").InputBegan:Connect(function(key, processed)
    if processed or key.KeyCode ~= Enum.KeyCode.K then return end
    corrected = not corrected
    local size = if corrected then 48 else 36
    tap.Size = UDim2.fromOffset(size, size)
    jump.Position = UDim2.fromOffset(if corrected then 120 else 88, 100)
end)
