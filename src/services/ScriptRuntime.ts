import { lua, lauxlib, lualib, to_luastring } from 'fengari-web';
import type { Piece } from '@/components/studio/types';

// Runtime dos Scripts do Studio no Play: Luau de verdade (Fengari) com uma
// API estilo Roblox ligando o codigo as pecas da Viewport.
// Suporta: game.Workspace.Nome, workspace:FindFirstChild("Nome"),
// script.Parent, Instance.new("Part"), Color3.fromRGB, Vector3.new,
// propriedades Name/Color/Position/Size/Rotation/Anchored,
// metodos :Destroy(), evento .Touched:Connect(function(hit) ... end)
// e tempo: task.wait(segundos), task.spawn(fn), task.delay(segundos, fn)
// (corrotinas retomadas por timers; Stop cancela tudo).
export interface ScriptHost {
  log: (message: string) => void;
  getPieces: () => Piece[];
  updatePiece: (id: string, patch: Partial<Piece>) => void;
  addPiece: (piece: Piece) => void;
  removePiece: (id: string) => void;
}

const PRELUDE = `
local PieceMT = {}
local function wrap(id)
  if not id then return nil end
  return setmetatable({ _id = id }, PieceMT)
end
PieceMT.__index = function(self, key)
  if key == "Touched" then
    local id = self._id
    return { Connect = function(_, fn) __host_connect(id, fn) end }
  elseif key == "Destroy" then
    local id = self._id
    return function() __host_destroy(id) end
  elseif key == "Color" then
    local hex = __host_get(self._id, "color")
    local r, g, b = hex:match("#(%x%x)(%x%x)(%x%x)")
    return { R = tonumber(r, 16) / 255, G = tonumber(g, 16) / 255, B = tonumber(b, 16) / 255 }
  elseif key == "Position" then
    return { X = __host_get(self._id, "x"), Y = __host_get(self._id, "y"), Z = 0 }
  elseif key == "Size" then
    return { X = __host_get(self._id, "width"), Y = __host_get(self._id, "height"), Z = 1 }
  elseif key == "Name" then return __host_get(self._id, "name")
  elseif key == "Anchored" then return __host_get(self._id, "anchored")
  elseif key == "Rotation" then return __host_get(self._id, "rotation")
  elseif key == "ClassName" then return __host_get(self._id, "kind")
  end
  return nil
end
PieceMT.__newindex = function(self, key, value)
  if key == "Color" and type(value) == "table" then
    __host_set_color(self._id, value.R or 0, value.G or 0, value.B or 0)
  elseif key == "Position" and type(value) == "table" then
    __host_set(self._id, "x", value.X or 0)
    __host_set(self._id, "y", value.Y or 0)
  elseif key == "Size" and type(value) == "table" then
    __host_set(self._id, "width", value.X or 80)
    __host_set(self._id, "height", value.Y or 50)
  elseif key == "Name" then __host_set(self._id, "name", tostring(value))
  elseif key == "Anchored" then __host_set(self._id, "anchored", value and true or false)
  elseif key == "Rotation" then __host_set(self._id, "rotation", tonumber(value) or 0)
  end
end
local Workspace = setmetatable({}, { __index = function(_, key)
  if key == "FindFirstChild" then
    return function(_, name) return wrap(__host_find(tostring(name))) end
  end
  return wrap(__host_find(key))
end })
game = { Workspace = Workspace }
workspace = Workspace
Color3 = { fromRGB = function(r, g, b) return { R = (r or 0) / 255, G = (g or 0) / 255, B = (b or 0) / 255 } end }
Vector3 = { new = function(x, y, z) return { X = x or 0, Y = y or 0, Z = z or 0 } end }
Instance = { new = function(kind) return wrap(__host_create(tostring(kind or "Part"))) end }
task = {
  wait = function(seconds) return coroutine.yield(math.max(0, tonumber(seconds) or 0)) end,
  spawn = function(fn) __host_spawn(fn) end,
  delay = function(seconds, fn) __host_delay(math.max(0, tonumber(seconds) or 0), fn) end,
}
wait = task.wait
`;

export class ScriptRuntime {
  private L: any;
  private touchedRefs = new Map<string, number[]>();
  private disposed = false;
  private timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(private host: ScriptHost) {
    this.L = lauxlib.luaL_newstate();
    lualib.luaL_openlibs(this.L);
    for (const name of ['os', 'io', 'debug', 'package', 'js', 'require', 'dofile', 'loadfile']) {
      lua.lua_pushnil(this.L);
      lua.lua_setglobal(this.L, name);
    }
    this.registerBridge();
    this.exec(PRELUDE, 'prelude');
  }

  private pushFn(name: string, fn: (L: any) => number) {
    lua.lua_pushcfunction(this.L, fn);
    lua.lua_setglobal(this.L, name);
  }

  private registerBridge() {
    const host = this.host;
    this.pushFn('print', (L: any) => {
      const parts: string[] = [];
      for (let i = 1; i <= lua.lua_gettop(L); i++) parts.push(String(lua.lua_tojsstring(L, i) ?? 'nil'));
      host.log(parts.join('\t').slice(0, 500));
      return 0;
    });
    this.pushFn('__host_find', (L: any) => {
      const name = lua.lua_tojsstring(L, 1);
      const piece = host.getPieces().find((p) => p.name === name);
      if (!piece) { lua.lua_pushnil(L); return 1; }
      lua.lua_pushstring(L, to_luastring(piece.id));
      return 1;
    });
    this.pushFn('__host_get', (L: any) => {
      const id = lua.lua_tojsstring(L, 1);
      const prop = lua.lua_tojsstring(L, 2) as keyof Piece;
      const piece = host.getPieces().find((p) => p.id === id);
      const value = piece?.[prop];
      if (typeof value === 'number') lua.lua_pushnumber(L, value);
      else if (typeof value === 'boolean') lua.lua_pushboolean(L, value);
      else lua.lua_pushstring(L, to_luastring(String(value ?? '')));
      return 1;
    });
    this.pushFn('__host_set', (L: any) => {
      const id = lua.lua_tojsstring(L, 1);
      const prop = lua.lua_tojsstring(L, 2);
      let value: unknown;
      if (lua.lua_isboolean(L, 3)) value = lua.lua_toboolean(L, 3);
      else if (lua.lua_isnumber(L, 3)) value = lua.lua_tonumber(L, 3);
      else value = lua.lua_tojsstring(L, 3);
      if (id && prop) host.updatePiece(id, { [prop]: value } as Partial<Piece>);
      return 0;
    });
    this.pushFn('__host_set_color', (L: any) => {
      const id = lua.lua_tojsstring(L, 1);
      const channel = (i: number) => Math.max(0, Math.min(255, Math.round((lua.lua_tonumber(L, i) || 0) * 255)));
      const hex = '#' + [channel(2), channel(3), channel(4)].map((n) => n.toString(16).padStart(2, '0')).join('');
      if (id) host.updatePiece(id, { color: hex });
      return 0;
    });
    this.pushFn('__host_create', (L: any) => {
      const kindRaw = lua.lua_tojsstring(L, 1) || 'Part';
      const kind = ['Part', 'SpawnLocation', 'Script', 'Model'].includes(kindRaw) ? kindRaw : 'Part';
      const pieces = host.getPieces();
      if (pieces.length >= 500) { lua.lua_pushnil(L); return 1; }
      const piece: Piece = {
        id: kind.toLowerCase() + '-' + Date.now() + '-' + Math.floor(Math.random() * 100000),
        name: kind, kind, color: '#a3a2a5', anchored: false,
        x: 60, y: 60, width: 80, height: 50, rotation: 0,
      };
      host.addPiece(piece);
      lua.lua_pushstring(L, to_luastring(piece.id));
      return 1;
    });
    this.pushFn('__host_destroy', (L: any) => {
      const id = lua.lua_tojsstring(L, 1);
      if (id) host.removePiece(id);
      return 0;
    });
    this.pushFn('__host_connect', (L: any) => {
      const id = lua.lua_tojsstring(L, 1);
      if (id && lua.lua_isfunction(L, 2)) {
        lua.lua_pushvalue(L, 2);
        const ref = lauxlib.luaL_ref(L, lua.LUA_REGISTRYINDEX);
        const refs = this.touchedRefs.get(id) ?? [];
        refs.push(ref);
        this.touchedRefs.set(id, refs);
      }
      return 0;
    });
    this.pushFn('__host_spawn', (L: any) => {
      if (lua.lua_isfunction(L, 1)) {
        lua.lua_pushvalue(L, 1);
        const ref = lauxlib.luaL_ref(L, lua.LUA_REGISTRYINDEX);
        this.startCoroutine(ref, 'task.spawn');
      }
      return 0;
    });
    this.pushFn('__host_delay', (L: any) => {
      const seconds = Math.max(0, Math.min(3600, lua.lua_tonumber(L, 1) || 0));
      if (lua.lua_isfunction(L, 2)) {
        lua.lua_pushvalue(L, 2);
        const ref = lauxlib.luaL_ref(L, lua.LUA_REGISTRYINDEX);
        const timer = setTimeout(() => {
          this.timers.delete(timer);
          if (!this.disposed) this.startCoroutine(ref, 'task.delay');
        }, seconds * 1000);
        this.timers.add(timer);
      }
      return 0;
    });
  }

  // Roda uma funcao Lua numa corrotina: task.wait(s) pausa e o timer retoma.
  private startCoroutine(fnRef: number, label: string) {
    if (this.disposed) return;
    const thread = lua.lua_newthread(this.L);
    lua.lua_rawgeti(this.L, lua.LUA_REGISTRYINDEX, fnRef);
    lua.lua_xmove(this.L, thread, 1);
    this.resumeThread(thread, label);
  }

  private resumeThread(thread: any, label: string) {
    if (this.disposed) return;
    let hooks = 0;
    lua.lua_sethook(thread, () => {
      if (++hooks > 50) {
        lua.lua_pushstring(thread, to_luastring('limite de execucao atingido (loop infinito sem task.wait?)'));
        lua.lua_error(thread);
      }
    }, lua.LUA_MASKCOUNT, 100000);
    const status = lua.lua_resume(thread, this.L, 0);
    lua.lua_sethook(thread, null, 0, 0);
    if (status === lua.LUA_YIELD) {
      const seconds = Math.max(0, Math.min(3600, lua.lua_tonumber(thread, -1) || 0));
      lua.lua_pop(thread, 1);
      const timer = setTimeout(() => {
        this.timers.delete(timer);
        this.resumeThread(thread, label);
      }, Math.max(16, seconds * 1000));
      this.timers.add(timer);
    } else if (status !== lua.LUA_OK) {
      const message = lua.lua_tojsstring(thread, -1) || 'erro desconhecido';
      lua.lua_pop(thread, 1);
      this.host.log(`Erro no ${label}: ${String(message).slice(0, 300)}`);
    }
  }

  private exec(code: string, label: string): boolean {
    let hooks = 0;
    lua.lua_sethook(this.L, () => {
      if (++hooks > 50) {
        lua.lua_pushstring(this.L, to_luastring('limite de execucao atingido (loop infinito?)'));
        lua.lua_error(this.L);
      }
    }, lua.LUA_MASKCOUNT, 100000);
    const status = lauxlib.luaL_dostring(this.L, to_luastring(code.slice(0, 20000)));
    lua.lua_sethook(this.L, null, 0, 0);
    if (status !== lua.LUA_OK) {
      const message = lua.lua_tojsstring(this.L, -1) || 'erro desconhecido';
      lua.lua_pop(this.L, 1);
      this.host.log(`Erro no ${label}: ${String(message).slice(0, 300)}`);
      return false;
    }
    return true;
  }

  runScript(piece: Piece) {
    if (this.disposed || !piece.script?.trim()) return;
    // script.Parent aponta para o Workspace, como no Roblox
    this.exec(`script = { Parent = workspace, Name = ${JSON.stringify(piece.name)} }`, piece.name);
    const loadStatus = lauxlib.luaL_loadstring(this.L, to_luastring(piece.script.slice(0, 20000)));
    if (loadStatus !== lua.LUA_OK) {
      const message = lua.lua_tojsstring(this.L, -1) || 'erro de sintaxe';
      lua.lua_pop(this.L, 1);
      this.host.log(`Erro no ${piece.name}: ${String(message).slice(0, 300)}`);
      return;
    }
    const ref = lauxlib.luaL_ref(this.L, lua.LUA_REGISTRYINDEX);
    this.startCoroutine(ref, piece.name);
  }

  fireTouched(pieceId: string) {
    if (this.disposed) return;
    for (const ref of this.touchedRefs.get(pieceId) ?? []) {
      lua.lua_rawgeti(this.L, lua.LUA_REGISTRYINDEX, ref);
      lua.lua_newtable(this.L);
      lua.lua_pushstring(this.L, to_luastring('Character'));
      lua.lua_setfield(this.L, -2, 'Name');
      const status = lua.lua_pcall(this.L, 1, 0, 0);
      if (status !== lua.LUA_OK) {
        const message = lua.lua_tojsstring(this.L, -1) || 'erro no Touched';
        lua.lua_pop(this.L, 1);
        this.host.log(`Erro no Touched: ${String(message).slice(0, 300)}`);
      }
    }
  }

  dispose() {
    this.disposed = true;
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    this.touchedRefs.clear();
    try { lua.lua_close(this.L); } catch { /* ja fechado */ }
  }
}
