import React, { useState, useMemo } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';
import { DollarSign, Activity, FileText, ChevronDown, ChevronUp, List, Search, TrendingUp, CheckSquare, Square } from 'lucide-react';
import data from './data.json';

const formatCurrency = (val) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(val);
const formatNumber = (val) => new Intl.NumberFormat('es-CL').format(val);

function App() {
  const [activeTab, setActiveTab] = useState('resumen');
  const [expandedCat, setExpandedCat] = useState(null);
  const [chartMetric, setChartMetric] = useState('ingresos'); // 'ingresos' | 'volumen'

  // Pre-calculate all base lists
  const allCategories = useMemo(() => data.Categorias.map(c => c.Categoria), []);
  const allItemCodes = useMemo(() => {
    let codes = [];
    data.Categorias.forEach(c => c.Items.forEach(i => codes.push(i.Codigo)));
    return codes;
  }, []);

  // Filter States - Default: EVERYTHING checked
  const [selectedCategories, setSelectedCategories] = useState(allCategories);
  const [selectedItems, setSelectedItems] = useState(allItemCodes);
  
  // Search Box States
  const [catSearchTerm, setCatSearchTerm] = useState('');
  const [itemSearchTerm, setItemSearchTerm] = useState('');

  // 1. Category logic
  const visibleCategories = useMemo(() => {
    if (!catSearchTerm) return allCategories;
    return allCategories.filter(c => c.toLowerCase().includes(catSearchTerm.toLowerCase()));
  }, [catSearchTerm, allCategories]);

  const toggleCategory = (cat) => {
    setSelectedCategories(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const toggleAllCategories = () => {
    if (selectedCategories.length === allCategories.length) {
      setSelectedCategories([]);
    } else {
      setSelectedCategories(allCategories);
    }
  };

  // 2. Items logic (Cascading: only show items from selected categories)
  const availableItems = useMemo(() => {
    let items = [];
    data.Categorias.forEach(c => {
      if (selectedCategories.includes(c.Categoria)) {
        items.push(...c.Items);
      }
    });
    return items;
  }, [selectedCategories]);

  const visibleItems = useMemo(() => {
    if (!itemSearchTerm) return availableItems;
    const term = itemSearchTerm.toLowerCase();
    return availableItems.filter(i => 
      i.Codigo.toLowerCase().includes(term) || i.Glosa.toLowerCase().includes(term)
    );
  }, [itemSearchTerm, availableItems]);

  const toggleItem = (code) => {
    setSelectedItems(prev => 
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const toggleAllItems = () => {
    const visibleCodes = visibleItems.map(i => i.Codigo);
    // If all visible items are selected, unselect them. Otherwise, select all visible items.
    const allVisibleSelected = visibleCodes.every(c => selectedItems.includes(c));
    
    if (allVisibleSelected) {
      setSelectedItems(prev => prev.filter(c => !visibleCodes.includes(c)));
    } else {
      // Add any missing visible codes to the selected array
      const newSelections = new Set([...selectedItems, ...visibleCodes]);
      setSelectedItems(Array.from(newSelections));
    }
  };

  // 3. Final Master Data Filter
  const filteredData = useMemo(() => {
    let result = [];
    data.Categorias.forEach(cat => {
      if (!selectedCategories.includes(cat.Categoria)) return;

      const filteredItems = cat.Items.filter(item => selectedItems.includes(item.Codigo));

      if (filteredItems.length > 0) {
        result.push({
          ...cat,
          Total_Produccion: filteredItems.reduce((acc, i) => acc + i.Total_Produccion, 0),
          Facturacion_Total: filteredItems.reduce((acc, i) => acc + i.Total_Dinero, 0),
          Items: filteredItems
        });
      }
    });
    return result;
  }, [selectedCategories, selectedItems]);

  // KPIs
  const totalFacturacion = filteredData.reduce((acc, c) => acc + c.Facturacion_Total, 0);
  const totalVolumen = filteredData.reduce((acc, c) => acc + c.Total_Produccion, 0);

  // BarChart Data
  const chartData = [...filteredData]
    .sort((a, b) => chartMetric === 'ingresos' ? b.Facturacion_Total - a.Facturacion_Total : b.Total_Produccion - a.Total_Produccion)
    .slice(0, 5)
    .map(c => ({
      name: c.Categoria.length > 20 ? c.Categoria.substring(0, 20) + '...' : c.Categoria,
      value: chartMetric === 'ingresos' ? c.Facturacion_Total : c.Total_Produccion
    }));

  // Evolution Data
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const evolutionData = useMemo(() => {
    return months.map((month, idx) => {
      let sumValue = 0;
      filteredData.forEach(cat => {
        cat.Items.forEach(item => {
          if (chartMetric === 'ingresos') {
            sumValue += item.Evolucion_Dinero[idx];
          } else {
            sumValue += item.Evolucion_Produccion[idx];
          }
        });
      });
      return { name: month, value: sumValue };
    });
  }, [filteredData, chartMetric]);

  const valueFormatter = (val) => chartMetric === 'ingresos' ? formatCurrency(val) : formatNumber(val);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 font-sans text-slate-800">
      
      {/* PERSISTENT LEFT SIDEBAR - NAVY BLUE */}
      <div className="w-80 bg-brand-blue flex flex-col shadow-2xl shrink-0 h-full text-white z-30">
        
        {/* Sidebar Header */}
        <div className="p-6 border-b border-blue-800/50">
          <h1 className="text-xl font-bold tracking-tight text-white mb-1">HOSPITAL DE VILLARRICA</h1>
          <p className="text-brand-orange text-xs font-semibold uppercase tracking-wider">Control de Gestión 2026</p>
        </div>

        {/* Sidebar Filters */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-8">
          
          {/* CATEGORIES SLICER */}
          <div>
            <h3 className="text-xs font-bold text-blue-300 uppercase tracking-widest mb-3">Filtro de Categorías</h3>
            <div className="relative mb-3">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-3 w-3 text-blue-400" />
              </div>
              <input
                type="text"
                placeholder="Buscar categoría..."
                value={catSearchTerm}
                onChange={(e) => setCatSearchTerm(e.target.value)}
                className="block w-full pl-9 pr-3 py-1.5 bg-blue-900/50 border border-blue-700 rounded-md text-sm text-white placeholder-blue-400 focus:outline-none focus:ring-1 focus:ring-brand-orange focus:border-brand-orange transition-colors"
              />
            </div>
            
            <div className="max-h-48 overflow-y-auto space-y-1 pr-2">
              <label className="flex items-center cursor-pointer group py-1">
                <div className="flex items-center justify-center text-brand-orange" onClick={toggleAllCategories}>
                  {selectedCategories.length === allCategories.length ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 opacity-50" />}
                </div>
                <span className="ml-3 text-sm font-semibold text-white group-hover:text-brand-orange transition-colors" onClick={toggleAllCategories}>
                  (Seleccionar Todas)
                </span>
              </label>
              
              {visibleCategories.map((cat, idx) => {
                const isSelected = selectedCategories.includes(cat);
                return (
                  <label key={idx} className="flex items-start cursor-pointer group py-1">
                    <div className="flex items-center justify-center mt-0.5 text-blue-400 group-hover:text-brand-orange transition-colors" onClick={() => toggleCategory(cat)}>
                      {isSelected ? <CheckSquare className="w-4 h-4 text-brand-orange" /> : <Square className="w-4 h-4" />}
                    </div>
                    <span className={`ml-3 text-sm transition-colors ${isSelected ? 'text-blue-100 font-medium' : 'text-blue-300'} group-hover:text-white`} onClick={() => toggleCategory(cat)}>
                      {cat}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* ACTIVITIES (ITEMS) SLICER */}
          <div>
            <h3 className="text-xs font-bold text-blue-300 uppercase tracking-widest mb-3">Filtro de Prestaciones</h3>
            <div className="relative mb-3">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-3 w-3 text-blue-400" />
              </div>
              <input
                type="text"
                placeholder="Buscar código o glosa..."
                value={itemSearchTerm}
                onChange={(e) => setItemSearchTerm(e.target.value)}
                className="block w-full pl-9 pr-3 py-1.5 bg-blue-900/50 border border-blue-700 rounded-md text-sm text-white placeholder-blue-400 focus:outline-none focus:ring-1 focus:ring-brand-orange focus:border-brand-orange transition-colors"
              />
            </div>
            
            <div className="max-h-80 overflow-y-auto space-y-1 pr-2">
              {visibleItems.length > 0 && (
                <label className="flex items-center cursor-pointer group py-1">
                  <div className="flex items-center justify-center text-brand-orange" onClick={toggleAllItems}>
                    {visibleItems.every(i => selectedItems.includes(i.Codigo)) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 opacity-50" />}
                  </div>
                  <span className="ml-3 text-sm font-semibold text-white group-hover:text-brand-orange transition-colors" onClick={toggleAllItems}>
                    (Seleccionar Visibles)
                  </span>
                </label>
              )}

              {visibleItems.map((item, idx) => {
                const isSelected = selectedItems.includes(item.Codigo);
                return (
                  <label key={idx} className="flex items-start cursor-pointer group py-1.5 border-b border-blue-800/30">
                    <div className="flex items-center justify-center mt-0.5 text-blue-400 group-hover:text-brand-orange transition-colors shrink-0" onClick={() => toggleItem(item.Codigo)}>
                      {isSelected ? <CheckSquare className="w-4 h-4 text-brand-orange" /> : <Square className="w-4 h-4" />}
                    </div>
                    <div className="ml-3 flex flex-col" onClick={() => toggleItem(item.Codigo)}>
                      <span className={`text-xs font-bold ${isSelected ? 'text-brand-orange' : 'text-blue-300 group-hover:text-brand-orange'} transition-colors`}>
                        {item.Codigo}
                      </span>
                      <span className={`text-xs leading-tight mt-0.5 transition-colors ${isSelected ? 'text-blue-50 font-medium' : 'text-blue-400 line-clamp-2'} group-hover:text-white`}>
                        {item.Glosa}
                      </span>
                    </div>
                  </label>
                );
              })}
              {visibleItems.length === 0 && (
                <p className="text-xs text-blue-400 italic">No hay prestaciones que coincidan.</p>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-100">
        
        {/* TOP NAVIGATION TABS */}
        <div className="bg-white border-b border-slate-200 shrink-0 px-8 py-3 shadow-sm z-10 flex justify-between items-center">
          <nav className="flex space-x-6">
            <button 
              onClick={() => setActiveTab('resumen')}
              className={`py-2 px-1 inline-flex items-center border-b-2 font-bold text-sm transition-colors ${
                activeTab === 'resumen' 
                  ? 'border-brand-orange text-brand-blue' 
                  : 'border-transparent text-slate-500 hover:text-brand-blue hover:border-blue-200'
              }`}
            >
              <Activity className="w-5 h-5 mr-2" />
              Dashboard Principal
            </button>
            <button 
              onClick={() => setActiveTab('detalle')}
              className={`py-2 px-1 inline-flex items-center border-b-2 font-bold text-sm transition-colors ${
                activeTab === 'detalle' 
                  ? 'border-brand-orange text-brand-blue' 
                  : 'border-transparent text-slate-500 hover:text-brand-blue hover:border-blue-200'
              }`}
            >
              <FileText className="w-5 h-5 mr-2" />
              Tablas de Detalle
            </button>
          </nav>

          {/* Metric Toggle inside Header */}
          <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => setChartMetric('ingresos')}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                chartMetric === 'ingresos' ? 'bg-white text-brand-blue shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Ver Ingresos ($)
            </button>
            <button
              onClick={() => setChartMetric('volumen')}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                chartMetric === 'volumen' ? 'bg-white text-brand-blue shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Ver Volumen (N°)
            </button>
          </div>
        </div>

        {/* SCROLLABLE MAIN CANVAS */}
        <main className="flex-1 overflow-y-auto p-8">
          
          {activeTab === 'resumen' && (
            <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
              
              {/* KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl shadow-sm border-l-4 border-l-brand-blue border-y border-y-slate-200 border-r border-r-slate-200 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Facturación Total</p>
                      <h3 className="text-3xl font-extrabold text-brand-blue mt-1">{formatCurrency(totalFacturacion)}</h3>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-lg text-brand-blue"><DollarSign className="w-8 h-8" /></div>
                  </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm border-l-4 border-l-brand-orange border-y border-y-slate-200 border-r border-r-slate-200 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Volumen (N°)</p>
                      <h3 className="text-3xl font-extrabold text-brand-orange mt-1">{formatNumber(totalVolumen)}</h3>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-lg text-brand-orange"><Activity className="w-8 h-8" /></div>
                  </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Grupos Activos</p>
                      <h3 className="text-3xl font-extrabold text-slate-700 mt-1">{filteredData.length}</h3>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg text-slate-400"><List className="w-8 h-8" /></div>
                  </div>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Bar Chart */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                  <h3 className="text-lg font-extrabold text-brand-blue mb-4">Top 5 Categorías</h3>
                  <div className="h-80">
                    {chartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                          <XAxis type="number" tickFormatter={(val) => chartMetric === 'ingresos' ? `$${(val/1000000).toFixed(0)}M` : formatNumber(val)} />
                          <YAxis dataKey="name" type="category" width={150} tick={{fontSize: 11, fontWeight: 600}} />
                          <Tooltip formatter={(value) => valueFormatter(value)} cursor={{fill: '#f8fafc'}} />
                          <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={index === 0 ? '#F29C1F' : '#112A46'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-slate-400 font-medium">Sin datos para los filtros actuales</div>
                    )}
                  </div>
                </div>

                {/* Line Chart */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-extrabold text-brand-blue">Evolución Mensual 2026</h3>
                    <TrendingUp className="w-5 h-5 text-brand-orange" />
                  </div>
                  <div className="h-80">
                    {evolutionData.reduce((acc, i) => acc + i.value, 0) > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={evolutionData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                          <XAxis dataKey="name" tick={{fontSize: 12, fontWeight: 600}} />
                          <YAxis tickFormatter={(val) => chartMetric === 'ingresos' ? `$${(val/1000000).toFixed(0)}M` : formatNumber(val)} tick={{fontSize: 11}} />
                          <Tooltip formatter={(value) => valueFormatter(value)} />
                          <Line 
                            type="monotone" 
                            dataKey="value" 
                            stroke="#F29C1F" 
                            strokeWidth={3} 
                            dot={{ r: 4, fill: '#112A46', strokeWidth: 0 }} 
                            activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }} 
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-slate-400 font-medium">Sin datos evolutivos</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Master Summary Table */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="p-6 border-b border-slate-200 bg-slate-50">
                  <h3 className="text-lg font-extrabold text-brand-blue">Matriz de Producción Consolidada</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-brand-blue text-white">
                      <tr>
                        <th className="py-4 px-6 font-semibold uppercase tracking-wider">Categoría</th>
                        <th className="py-4 px-6 font-semibold uppercase tracking-wider text-right">Volumen</th>
                        <th className="py-4 px-6 font-semibold uppercase tracking-wider text-right">Monto ($)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredData.map((cat, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 transition-colors">
                          <td className="py-4 px-6 font-bold text-slate-700">{cat.Categoria}</td>
                          <td className="py-4 px-6 text-slate-600 text-right font-medium">{formatNumber(cat.Total_Produccion)}</td>
                          <td className="py-4 px-6 text-brand-blue font-bold text-right">{formatCurrency(cat.Facturacion_Total)}</td>
                        </tr>
                      ))}
                      {filteredData.length === 0 && (
                        <tr><td colSpan="3" className="py-12 text-center text-slate-400 font-medium">No se encontraron resultados</td></tr>
                      )}
                    </tbody>
                    {filteredData.length > 0 && (
                      <tfoot className="bg-orange-50 border-t-2 border-brand-orange">
                        <tr>
                          <td className="py-4 px-6 font-extrabold text-brand-orange uppercase">Total General</td>
                          <td className="py-4 px-6 font-extrabold text-brand-orange text-right">
                            {formatNumber(totalVolumen)}
                          </td>
                          <td className="py-4 px-6 font-extrabold text-brand-orange text-xl text-right">
                            {formatCurrency(totalFacturacion)}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'detalle' && (
            <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
              {filteredData.length === 0 ? (
                <div className="text-center py-20 text-slate-400 bg-white rounded-xl shadow-sm border border-slate-200">
                  <Search className="w-16 h-16 mx-auto mb-4 text-slate-200" />
                  <p className="text-lg font-medium">No hay prestaciones seleccionadas.</p>
                  <p className="text-sm mt-2">Utiliza el panel lateral izquierdo para modificar tus filtros.</p>
                </div>
              ) : (
                filteredData.map((cat, catIdx) => (
                  <div key={catIdx} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div 
                      className="px-6 py-5 flex flex-col md:flex-row md:items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors group"
                      onClick={() => setExpandedCat(expandedCat === catIdx ? null : catIdx)}
                    >
                      <div className="flex items-center space-x-4 mb-2 md:mb-0">
                        <h2 className="text-lg font-extrabold text-brand-blue group-hover:text-brand-orange transition-colors">{cat.Categoria}</h2>
                        <span className="px-3 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider whitespace-nowrap border border-blue-100">
                          {formatNumber(cat.Items.length)} Registros
                        </span>
                      </div>
                      <div className="flex items-center justify-between md:justify-end md:space-x-6">
                        <span className="text-xl font-extrabold text-slate-800">{formatCurrency(cat.Facturacion_Total)}</span>
                        <div className="p-1 rounded-full bg-slate-100 group-hover:bg-orange-100 transition-colors">
                          {expandedCat === catIdx ? <ChevronUp className="w-5 h-5 text-brand-orange" /> : <ChevronDown className="w-5 h-5 text-slate-500" />}
                        </div>
                      </div>
                    </div>

                    {expandedCat === catIdx && (
                      <div className="border-t border-slate-200 bg-white">
                        <div className="overflow-x-auto">
                          <table className="min-w-full text-sm text-left">
                            <thead className="bg-slate-100 text-slate-600 border-y border-slate-200">
                              <tr>
                                <th className="py-3 px-6 font-bold uppercase tracking-wider text-xs">Código</th>
                                <th className="py-3 px-6 font-bold uppercase tracking-wider text-xs">Descripción</th>
                                <th className="py-3 px-6 font-bold uppercase tracking-wider text-xs text-right">Cant.</th>
                                <th className="py-3 px-6 font-bold uppercase tracking-wider text-xs text-right">Valor Unit.</th>
                                <th className="py-3 px-6 font-bold uppercase tracking-wider text-xs text-right">Total</th>
                                <th className="py-3 px-6 font-bold uppercase tracking-wider text-xs">Obs.</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {cat.Items.map((item, iIdx) => (
                                <tr key={iIdx} className="hover:bg-orange-50/30 transition-colors">
                                  <td className="py-3 px-6 font-bold text-slate-900">{item.Codigo}</td>
                                  <td className="py-3 px-6 text-slate-600 font-medium">{item.Glosa}</td>
                                  <td className="py-3 px-6 text-slate-700 text-right font-semibold">{formatNumber(item.Total_Produccion)}</td>
                                  <td className="py-3 px-6 text-slate-500 text-right">{formatCurrency(item.Valor_Unitario)}</td>
                                  <td className="py-3 px-6 font-bold text-brand-blue text-right">{formatCurrency(item.Total_Dinero)}</td>
                                  <td className="py-3 px-6 text-red-500 text-xs font-bold uppercase">{item.Observacion}</td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot className="bg-slate-50 border-t-2 border-brand-orange/30">
                              <tr>
                                <td colSpan="2" className="py-4 px-6 font-extrabold text-slate-700 uppercase text-right">Subtotal:</td>
                                <td className="py-4 px-6 font-extrabold text-brand-orange text-right text-base">{formatNumber(cat.Total_Produccion)}</td>
                                <td className="py-4 px-6"></td>
                                <td className="py-4 px-6 font-extrabold text-brand-orange text-lg text-right">{formatCurrency(cat.Facturacion_Total)}</td>
                                <td className="py-4 px-6"></td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
