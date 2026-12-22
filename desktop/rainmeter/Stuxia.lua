-- Stuxia (Стихія) for Rainmeter: parses the Open-Meteo JSON fetched by MeasureWeather.
-- Keep this file ASCII-only: every visible word comes from @Resources\Languages\<lang>.inc and is
-- passed to meters as a variable reference ([#Sky_rain], [#Feels] ...), so the script never touches
-- non-ASCII text. Same rules as src/components/DesktopWidget/miniWeather.js (describeKey / iconKey).

local HOURS = 5
local DAYS = 5

function Initialize()
  mJson = SKIN:GetMeasure('MeasureJson')
  if SKIN:GetVariable('City', '') == '' then
    SKIN:Bang('!SetOption', 'MeterCity', 'Text', '[#ChangeCity]')
  end
  SKIN:Bang('!SetOption', 'MeterStatus', 'Text', '[#Sky_loading]')
end

function Update()
  return 0
end

local function obj(s, key)
  return s:match('"' .. key .. '":(%b{})')
end

local function num(o, key)
  return o and tonumber(o:match('"' .. key .. '":(%-?[%d%.]+)'))
end

-- Array of numbers; null becomes nil but keeps its position
local function arr(o, key)
  local t, n = {}, 0
  local body = o and o:match('"' .. key .. '":%[(.-)%]')
  if body then
    for v in (body .. ','):gmatch('([^,]*),') do
      n = n + 1
      t[n] = tonumber(v)
    end
  end
  return t, n
end

local function describeKey(code, cover)
  if not code then return 'overcast' end
  if code >= 95 then return 'thunder' end
  if code >= 85 then return 'snow' end
  if code >= 80 then return 'showers' end
  if code >= 71 then return 'snow' end
  if code == 66 or code == 67 or code == 56 or code == 57 then return 'sleet' end
  if code >= 61 then return 'rain' end
  if code >= 51 then return 'drizzle' end
  if code >= 45 then return 'fog' end
  local c = cover
  if not c then
    if code == 0 then c = 0 elseif code == 1 then c = 25 elseif code == 2 then c = 50 else c = 90 end
  end
  if c < 15 then return 'clear' end
  if c < 35 then return 'fewClouds' end
  if c < 60 then return 'variable' end
  if c < 85 then return 'partly' end
  return 'overcast'
end

local function iconKey(code, isDay)
  local day = isDay ~= 0
  code = code or 3
  if code == 0 then return day and 'sun' or 'moon' end
  if code >= 1 and code <= 3 then return day and 'cloud_sun' or 'cloud_moon' end
  if code == 45 or code == 48 then return 'fog' end
  if code >= 51 and code <= 57 then return 'drizzle' end
  if code >= 61 and code <= 67 then return day and 'rain_day' or 'rain_night' end
  if (code >= 71 and code <= 77) or code == 85 or code == 86 then return 'snow' end
  if code >= 80 and code <= 82 then return day and 'rain_day' or 'showers_night' end
  if code >= 95 then return 'storm' end
  return 'fog'
end

local function unit()
  local u = SKIN:GetVariable('Unit', 'C')
  if u ~= 'F' and u ~= 'K' then u = 'C' end
  return u
end

-- Number only; the degree sign comes from [#Suffix_C] / [#Deg]
local function temp(c)
  if not c then return '-' end
  local u = unit()
  if u == 'F' then c = c * 9 / 5 + 32 elseif u == 'K' then c = c + 273.15 end
  return string.format('%d', math.floor(c + 0.5))
end

local function set(meter, option, value)
  SKIN:Bang('!SetOption', meter, option, value)
end

function Parse()
  local s = mJson:GetStringValue()
  local cur = s and obj(s, 'current')
  if not cur then return Offline() end
  local hourly = obj(s, 'hourly')
  local daily = obj(s, 'daily')
  local offset = tonumber(s:match('"utc_offset_seconds":(%-?%d+)')) or 0
  local suffix = '[#Suffix_' .. unit() .. ']'

  local code = num(cur, 'weather_code')
  set('MeterIcon', 'ImageName', iconKey(code, num(cur, 'is_day') or 1) .. '.png')
  set('MeterTemp', 'Text', temp(num(cur, 'temperature_2m')) .. suffix)
  set('MeterDesc', 'Text', '[#Sky_' .. describeKey(code, num(cur, 'cloud_cover')) .. ']')

  local maxT = arr(daily, 'temperature_2m_max')
  local minT = arr(daily, 'temperature_2m_min')
  local wind = num(cur, 'wind_speed_10m') or 0
  set('MeterFacts', 'Text',
    '[#Feels] ' .. temp(num(cur, 'apparent_temperature')) .. suffix ..
    '    [#Up] ' .. temp(maxT[1]) .. suffix .. '  [#Down] ' .. temp(minT[1]) .. suffix ..
    '    ' .. string.format('%.1f', wind) .. ' [#Ms]')
  set('MeterUpdated', 'Text', os.date('%H:%M'))

  -- Hours after the current one (unixtime; labels in the city's local time)
  local times, n = arr(hourly, 'time')
  local htemp = arr(hourly, 'temperature_2m')
  local hcode = arr(hourly, 'weather_code')
  local hday = arr(hourly, 'is_day')
  local from = os.time() + 30 * 60
  local shown = 0
  for i = 1, n do
    if shown >= HOURS then break end
    if times[i] and times[i] >= from and htemp[i] then
      shown = shown + 1
      local d = os.date('!*t', times[i] + offset)
      set('MeterH' .. shown .. 'Time', 'Text', string.format('%02d:%02d', d.hour, d.min))
      set('MeterH' .. shown .. 'Icon', 'ImageName', iconKey(hcode[i], hday[i] or 1) .. '.png')
      set('MeterH' .. shown .. 'Temp', 'Text', temp(htemp[i]) .. '[#Deg]')
    end
  end
  for i = shown + 1, HOURS do
    set('MeterH' .. i .. 'Time', 'Text', '')
    set('MeterH' .. i .. 'Icon', 'ImageName', '')
    set('MeterH' .. i .. 'Temp', 'Text', '')
  end

  -- Days starting tomorrow, like the Windows widgets board
  local dtime = arr(daily, 'time')
  local dcode = arr(daily, 'weather_code')
  for i = 1, DAYS do
    local k = i + 1
    if dtime[k] and maxT[k] and minT[k] then
      local wday = os.date('!*t', dtime[k] + offset + 12 * 3600).wday
      set('MeterD' .. i .. 'Name', 'Text', '[#Day' .. wday .. ']')
      set('MeterD' .. i .. 'Icon', 'ImageName', iconKey(dcode[k], 1) .. '.png')
      set('MeterD' .. i .. 'Max', 'Text', temp(maxT[k]) .. '[#Deg]')
      set('MeterD' .. i .. 'Min', 'Text', temp(minT[k]) .. '[#Deg]')
    end
  end

  SKIN:Bang('!ShowMeterGroup', 'Data')
  SKIN:Bang('!HideMeter', 'MeterStatus')
  SKIN:Bang('!UpdateMeter', '*')
  SKIN:Bang('!Redraw')
end

-- No network: keep the last forecast on screen; say so only if there is nothing to show
function Offline()
  set('MeterStatus', 'Text', '[#Sky_error]')
  SKIN:Bang('!UpdateMeter', 'MeterStatus')
  SKIN:Bang('!Redraw')
end

function NotFound()
  set('MeterStatus', 'Text', '[#NotFound]')
  SKIN:Bang('!ShowMeter', 'MeterStatus')
  SKIN:Bang('!UpdateMeter', 'MeterStatus')
  SKIN:Bang('!Redraw')
end

-- Click on the temperature: C -> F -> K, saved to Variables.inc
function CycleUnit()
  local nextUnit = ({ C = 'F', F = 'K', K = 'C' })[unit()]
  SKIN:Bang('!SetVariable', 'Unit', nextUnit)
  SKIN:Bang('!WriteKeyValue', 'Variables', 'Unit', nextUnit, SKIN:GetVariable('@') .. 'Variables.inc')
  Parse()
end
