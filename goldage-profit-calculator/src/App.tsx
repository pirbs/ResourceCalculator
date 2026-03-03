/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Hammer, 
  Pickaxe, 
  Axe, 
  TrendingUp, 
  Settings2, 
  Package, 
  Coins, 
  ArrowUpCircle, 
  ArrowDownCircle,
  Info,
  ChevronRight,
  Calculator,
  Smartphone,
  X,
  Map as MapIcon,
  Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---

interface ResourcePrices {
  ore: number;
  wood: number;
  coal: number;
  stone: number;
  clay: number;
}

interface Recipe {
  ore: number;
  wood: number;
  coal: number;
  stone: number;
  clay: number;
}

interface Tool {
  id: string;
  name: string;
  recipe: Recipe;
  marketPrice: number;
}

interface LandYield {
  id: keyof ResourcePrices;
  name: string;
  yield: number;
  toolCost: number;
}

// --- Constants (Updated based on Screenshot) ---

const INITIAL_RESOURCES: ResourcePrices = {
  ore: 0.008,
  wood: 0.006,
  coal: 0.005,
  stone: 0.006,
  clay: 0.004,
};

const INITIAL_TOOLS: Tool[] = [
  { id: 'hammer', name: 'Молоток', marketPrice: 0.7, recipe: { ore: 10, wood: 10, coal: 5, stone: 5, clay: 5 } },
  { id: 'bucket', name: 'Відро', marketPrice: 0.8, recipe: { ore: 30, wood: 10, coal: 15, stone: 20, clay: 25 } },
  { id: 'shovel', name: 'Лопата', marketPrice: 0.5, recipe: { ore: 10, wood: 15, coal: 10, stone: 15, clay: 10 } },
  { id: 'forged_shovel', name: 'Сокована лопата', marketPrice: 0.5, recipe: { ore: 15, wood: 10, coal: 15, stone: 10, clay: 10 } },
  { id: 'sledgehammer', name: 'Кувалда', marketPrice: 0.7, recipe: { ore: 25, wood: 30, coal: 40, stone: 25, clay: 25 } },
  { id: 'axe', name: 'Топор', marketPrice: 0.6, recipe: { ore: 10, wood: 20, coal: 15, stone: 5, clay: 5 } },
  { id: 'pickaxe', name: 'Кирка', marketPrice: 0.85, recipe: { ore: 40, wood: 25, coal: 10, stone: 20, clay: 25 } },
];

const INITIAL_LANDS: LandYield[] = [
  { id: 'ore', name: 'Рудна земля', yield: 184.16, toolCost: 0.8 },
  { id: 'wood', name: 'Деревна земля', yield: 155.83, toolCost: 0.6 },
  { id: 'coal', name: 'Вугільна земля', yield: 165, toolCost: 0.5 },
  { id: 'stone', name: 'Кам\'яна земля', yield: 174.16, toolCost: 0.7 },
  { id: 'clay', name: 'Глиняна земля', yield: 190, toolCost: 0.5 },
];

const LAND_TOOL_MAPPING: Record<keyof ResourcePrices, string> = {
  ore: 'bucket',
  wood: 'axe',
  coal: 'forged_shovel',
  stone: 'sledgehammer',
  clay: 'shovel',
};

// --- Components ---

const ResourceInput = ({ label, value, onChange, icon: Icon, color }: { label: string, value: number, onChange: (val: number) => void, icon: any, color: string }) => (
  <div className="flex flex-col gap-1">
    <label className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold flex items-center gap-1">
      <Icon size={12} className={color} />
      {label}
    </label>
    <div className="relative">
      <input
        type="number"
        step="0.001"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-emerald-500/50 transition-colors"
      />
      <Coins size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 pointer-events-none" />
    </div>
  </div>
);

export default function App() {
  const [resources, setResources] = useState<ResourcePrices>(INITIAL_RESOURCES);
  const [tools, setTools] = useState<Tool[]>(INITIAL_TOOLS);
  const [lands, setLands] = useState<LandYield[]>(INITIAL_LANDS);
  const [editingRecipe, setEditingRecipe] = useState<string | null>(null);
  const [showInstallModal, setShowInstallModal] = useState(false);

  // --- Calculations ---

  const toolStats = useMemo(() => {
    return tools.map(tool => {
      const cost = 
        tool.recipe.ore * resources.ore +
        tool.recipe.wood * resources.wood +
        tool.recipe.coal * resources.coal +
        tool.recipe.stone * resources.stone +
        tool.recipe.clay * resources.clay;
      
      const profit = tool.marketPrice - cost;
      const margin = (profit / cost) * 100;

      return {
        ...tool,
        type: 'craft',
        cost: Number(cost.toFixed(4)),
        profit: Number(profit.toFixed(4)),
        margin
      };
    });
  }, [resources, tools]);

  const landStats = useMemo(() => {
    return lands.map(land => {
      const toolId = LAND_TOOL_MAPPING[land.id];
      const tool = tools.find(t => t.id === toolId);
      const toolCost = tool ? tool.marketPrice : land.toolCost;
      
      const revenue = land.yield * resources[land.id];
      const profit = revenue - toolCost;
      const margin = (profit / toolCost) * 100;

      return {
        id: land.id,
        name: land.name,
        type: 'farm',
        cost: toolCost,
        profit: Number(profit.toFixed(4)),
        margin,
        yield: land.yield,
        toolName: tool ? tool.name : 'Unknown'
      };
    });
  }, [resources, lands, tools]);

  const combinedStats = useMemo(() => {
    return [...toolStats, ...landStats].sort((a, b) => b.profit - a.profit);
  }, [toolStats, landStats]);

  const top3 = combinedStats.slice(0, 3);

  // --- Handlers ---

  const updateResource = (key: keyof ResourcePrices, val: number) => {
    setResources(prev => ({ ...prev, [key]: val }));
  };

  const updateToolPrice = (id: string, price: number) => {
    setTools(prev => prev.map(t => t.id === id ? { ...t, marketPrice: price } : t));
  };

  const updateRecipe = (toolId: string, resourceKey: keyof Recipe, val: number) => {
    setTools(prev => prev.map(t => t.id === toolId ? {
      ...t,
      recipe: { ...t.recipe, [resourceKey]: val }
    } : t));
  };

  const updateLand = (id: keyof ResourcePrices, field: 'yield' | 'toolCost', val: number) => {
    setLands(prev => prev.map(l => l.id === id ? { ...l, [field]: val } : l));
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-200 font-sans selection:bg-emerald-500/30 pb-20 md:pb-0">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center border border-emerald-500/20">
              <TrendingUp className="text-emerald-400" size={20} />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">GoldAge Pro</h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Market Analysis</p>
            </div>
          </div>
          <button 
            onClick={() => setShowInstallModal(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 rounded-full border border-zinc-800 transition-colors text-xs font-medium text-zinc-300"
          >
            <Smartphone size={14} className="text-emerald-400" />
            <span className="hidden sm:inline">Встановити додаток</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Controls */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Resource Prices Section */}
          <section className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Settings2 size={18} className="text-emerald-400" />
                <h2 className="font-bold text-white uppercase tracking-wider text-sm">Ціни ресурсів</h2>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-1">
              <ResourceInput label="Руда" value={resources.ore} onChange={(v) => updateResource('ore', v)} icon={Package} color="text-orange-400" />
              <ResourceInput label="Дерево" value={resources.wood} onChange={(v) => updateResource('wood', v)} icon={Package} color="text-green-400" />
              <ResourceInput label="Вугілля" value={resources.coal} onChange={(v) => updateResource('coal', v)} icon={Package} color="text-zinc-400" />
              <ResourceInput label="Камінь" value={resources.stone} onChange={(v) => updateResource('stone', v)} icon={Package} color="text-slate-400" />
              <ResourceInput label="Глина" value={resources.clay} onChange={(v) => updateResource('clay', v)} icon={Package} color="text-amber-600" />
            </div>
          </section>

          {/* Land Yields Section */}
          <section className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <MapIcon size={18} className="text-emerald-400" />
                <h2 className="font-bold text-white uppercase tracking-wider text-sm">Фактор видобутку</h2>
              </div>
            </div>
            
            <div className="space-y-4">
              {lands.map(land => {
                const toolId = LAND_TOOL_MAPPING[land.id];
                const tool = tools.find(t => t.id === toolId);
                return (
                  <div key={land.id} className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-300">{land.name}</span>
                      <span className="text-[10px] font-mono text-zinc-500">Linked: {tool?.name}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase text-zinc-500 font-bold">Видобуток</label>
                        <input
                          type="number"
                          step="0.01"
                          value={land.yield}
                          onChange={(e) => updateLand(land.id, 'yield', Number(e.target.value))}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded p-1.5 text-xs font-mono focus:outline-none focus:border-emerald-500/30"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase text-zinc-500 font-bold">Ціна {tool?.name}</label>
                        <div className="w-full bg-zinc-800/50 border border-zinc-800 rounded p-1.5 text-xs font-mono text-zinc-400 cursor-not-allowed">
                          {tool?.marketPrice}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Main Analysis */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Top 3 Combined */}
          <section className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 overflow-hidden relative shadow-2xl">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <TrendingUp size={80} />
            </div>
            <h2 className="font-bold text-white uppercase tracking-wider text-sm mb-5 flex items-center gap-2">
              <ArrowUpCircle size={18} className="text-emerald-400" />
              ТОП-3 Найвигідніші дії (Крафт + Фарм)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {top3.map((item, idx) => (
                <motion.div 
                  key={`${item.type}-${item.id}`}
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: idx * 0.1 }}
                  className="p-4 bg-zinc-900/50 rounded-2xl border border-zinc-800/50 relative overflow-hidden group"
                >
                  <div className={`absolute top-0 left-0 w-1 h-full ${item.type === 'farm' ? 'bg-blue-500' : 'bg-emerald-500'}`} />
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                      {item.type === 'farm' ? 'Видобуток' : 'Крафт'}
                    </span>
                    <span className="text-xs font-mono text-zinc-600">#{idx + 1}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white mb-3">{item.name}</h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-xl font-mono font-bold text-emerald-400">+{item.profit}</span>
                    <span className="text-[10px] text-zinc-500 font-mono">G</span>
                  </div>
                  <div className="text-[10px] text-zinc-500 font-mono mt-1">ROI: {item.margin.toFixed(1)}%</div>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Detailed Tables */}
          <div className="space-y-6">
            {/* Crafting Table */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
              <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/20">
                <div className="flex items-center gap-2">
                  <Hammer size={18} className="text-emerald-400" />
                  <h2 className="font-bold text-white uppercase tracking-wider text-sm">Крафт інструментів</h2>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
                      <th className="px-5 py-4 font-bold">Назва / Рецепт</th>
                      <th className="px-5 py-4 font-bold text-center">Собівартість</th>
                      <th className="px-5 py-4 font-bold text-center">Ринок</th>
                      <th className="px-5 py-4 font-bold text-right">Профіт</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/50">
                    {toolStats.sort((a,b) => b.profit - a.profit).map((tool) => (
                      <React.Fragment key={tool.id}>
                        <tr 
                          className={`group transition-colors hover:bg-zinc-900/40 cursor-pointer ${editingRecipe === tool.id ? 'bg-zinc-900/60' : ''}`}
                          onClick={() => setEditingRecipe(editingRecipe === tool.id ? null : tool.id)}
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                                tool.profit > 0.2 ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                                tool.profit > 0 ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                                'bg-red-500/10 border-red-500/20 text-red-400'
                              }`}>
                                {tool.id.includes('axe') ? <Axe size={16} /> : tool.id.includes('pick') ? <Pickaxe size={16} /> : <Hammer size={16} />}
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-white flex items-center gap-2 truncate">
                                  {tool.name}
                                  <ChevronRight size={12} className={`text-zinc-600 transition-transform ${editingRecipe === tool.id ? 'rotate-90' : ''}`} />
                                </div>
                                <div className="text-[10px] text-zinc-500 font-mono mt-0.5 truncate">
                                  {(Object.entries(tool.recipe) as [string, number][]).filter(([_, v]) => v > 0).map(([k, v]) => `${v}${k[0].toUpperCase()}`).join(' ')}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <div className="text-xs font-mono text-zinc-300">{tool.cost}</div>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="number"
                                step="0.01"
                                value={tool.marketPrice}
                                onChange={(e) => updateToolPrice(tool.id, Number(e.target.value))}
                                className="w-16 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1 text-xs font-mono text-center focus:outline-none focus:border-emerald-500/50"
                              />
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className={`text-xs font-bold font-mono ${
                              tool.profit > 0.2 ? 'text-emerald-400' :
                              tool.profit > 0 ? 'text-amber-400' :
                              'text-red-400'
                            }`}>
                              {tool.profit > 0 ? '+' : ''}{tool.profit}
                            </div>
                          </td>
                        </tr>
                        <AnimatePresence>
                          {editingRecipe === tool.id && (
                            <motion.tr
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="bg-zinc-900/30 overflow-hidden"
                            >
                              <td colSpan={4} className="px-5 py-4">
                                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                                  {(Object.keys(tool.recipe) as Array<keyof Recipe>).map((resKey) => (
                                    <div key={resKey} className="space-y-1">
                                      <label className="text-[9px] uppercase text-zinc-500 font-bold">{resKey}</label>
                                      <input
                                        type="number"
                                        value={tool.recipe[resKey]}
                                        onChange={(e) => updateRecipe(tool.id, resKey, Number(e.target.value))}
                                        className="w-full bg-zinc-950 border border-zinc-800 rounded p-1.5 text-xs font-mono focus:outline-none focus:border-emerald-500/30"
                                      />
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </motion.tr>
                          )}
                        </AnimatePresence>
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Farming Table */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
              <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/20">
                <div className="flex items-center gap-2">
                  <Layers size={18} className="text-blue-400" />
                  <h2 className="font-bold text-white uppercase tracking-wider text-sm">Видобуток на землях</h2>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
                      <th className="px-5 py-4 font-bold">Земля / Ресурс</th>
                      <th className="px-5 py-4 font-bold text-center">Видобуток</th>
                      <th className="px-5 py-4 font-bold text-center">Ціна інстр.</th>
                      <th className="px-5 py-4 font-bold text-right">Профіт</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/50">
                    {landStats.sort((a,b) => b.profit - a.profit).map((land) => (
                      <tr key={land.id} className="transition-colors hover:bg-zinc-900/40">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                              <MapIcon size={16} />
                            </div>
                            <div>
                              <span className="text-sm font-semibold text-white block">{land.name}</span>
                              <span className="text-[10px] text-zinc-500 font-mono">Tool: {land.toolName}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <div className="text-xs font-mono text-zinc-300">{land.yield}</div>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <div className="text-xs font-mono text-zinc-300">{land.cost}</div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className={`text-xs font-bold font-mono ${
                            land.profit > 0.2 ? 'text-emerald-400' :
                            land.profit > 0 ? 'text-amber-400' :
                            'text-red-400'
                          }`}>
                            +{land.profit}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Android Install Modal */}
      <AnimatePresence>
        {showInstallModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-2xl relative"
            >
              <button 
                onClick={() => setShowInstallModal(false)}
                className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
              
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20">
                  <Smartphone className="text-emerald-400" size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Встановити на Android</h3>
                  <p className="text-sm text-zinc-400 mt-2">Ви можете використовувати цей калькулятор як повноцінний додаток на вашому смартфоні.</p>
                </div>
                
                <div className="w-full space-y-4 mt-4 text-left">
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-bold text-emerald-400 shrink-0">1</div>
                    <p className="text-sm text-zinc-300">Відкрийте це посилання в браузері <span className="text-emerald-400 font-bold">Chrome</span> на телефоні.</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-bold text-emerald-400 shrink-0">2</div>
                    <p className="text-sm text-zinc-300">Натисніть на три крапки <span className="font-bold text-white">(Меню)</span> у верхньому правому куті.</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-bold text-emerald-400 shrink-0">3</div>
                    <p className="text-sm text-zinc-300">Оберіть пункт <span className="font-bold text-white">"Додати на головний екран"</span>.</p>
                  </div>
                </div>

                <button 
                  onClick={() => setShowInstallModal(false)}
                  className="w-full mt-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition-colors"
                >
                  Зрозумів
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
