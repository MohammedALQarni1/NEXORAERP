
import React, { useState, useMemo } from 'react';
import { 
    FileText, LayoutList, CheckCircle, AlertOctagon, ArrowUpRight, ArrowDownRight, ArrowDown, ArrowUp, Minus,
    Zap, Timer, CalendarDays, CalendarRange, Calendar, MapPin, Server, Briefcase, 
    Printer, FileSpreadsheet, AlertTriangle, Activity, CheckCircle2, Clock, Map,
    Filter, Download, FileDown, ArrowUpDown, Layers, ShieldAlert, BarChart3, PieChart as PieChartIcon, 
    Lightbulb, Megaphone, BellRing, X, TrendingUp, MoreHorizontal, UserCheck, CalendarClock, RotateCcw,
    Info, Siren
} from 'lucide-react';
import { 
    ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
    BarChart, Bar, PieChart, Pie, Cell, Legend, LineChart, Line, LabelList
} from 'recharts';
import * as XLSX from 'xlsx';
import { Priority, IncidentStatus, Incident } from '../types';
import { useSettings, SystemAlert } from '../contexts/SettingsContext';
import { useIncidents } from '../contexts/IncidentsContext';
import { FilterSelect, DateInput } from '../components/FormElements';

// --- Helper for Trend Logic ---
const calculateTrend = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
};

// --- Custom Tooltip for Trend Chart ---
const CustomTrendTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-white p-3 rounded-xl shadow-xl border border-gray-100 min-w-[150px]" dir="rtl">
                <p className="text-xs font-black text-slate-800 mb-2 border-b border-gray-50 pb-1">{label}</p>
                <div className="space-y-1">
                    {payload.map((entry: any, index: number) => (
                        <div key={index} className="flex items-center justify-between gap-3 text-[10px]">
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></div>
                                <span className="font-bold text-gray-600">{entry.name}</span>
                            </div>
                            <span className="font-black text-slate-800 bg-gray-50 px-1.5 py-0.5 rounded">{entry.value}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
    return null;
};

// --- Updated Stat Card ---
const ModernStatCard = ({ title, value, icon, color, subLabel, trendValue, isInverse = false }: any) => {
    let trendColor = 'text-gray-500';
    let trendBg = 'bg-gray-50';
    let TrendIcon = Minus;

    if (trendValue > 0) {
        TrendIcon = ArrowUpRight;
        if (isInverse) { trendColor = 'text-red-600'; trendBg = 'bg-red-50'; } 
        else { trendColor = 'text-emerald-600'; trendBg = 'bg-emerald-50'; }
    } else if (trendValue < 0) {
        TrendIcon = ArrowDownRight;
        if (isInverse) { trendColor = 'text-emerald-600'; trendBg = 'bg-emerald-50'; } 
        else { trendColor = 'text-red-600'; trendBg = 'bg-red-50'; }
    }

    return (
        <div className="p-4 rounded-[20px] bg-white border border-gray-100 shadow-sm flex flex-col justify-between h-full relative overflow-hidden group hover:shadow-md transition-all break-inside-avoid">
             <div className="flex justify-between items-start z-10">
                <div className={`p-2.5 rounded-xl ${color.replace('text-', 'bg-').replace('600', '50').replace('500', '50')} ${color}`}>
                    {React.cloneElement(icon as React.ReactElement, { size: 18 })}
                </div>
                {trendValue !== undefined && (
                    <div className={`flex items-center gap-0.5 text-[9px] font-black px-1.5 py-0.5 rounded-lg ${trendBg} ${trendColor}`}>
                        <TrendIcon size={12} strokeWidth={3} />
                        <span>{Math.abs(trendValue)}%</span>
                    </div>
                )}
             </div>
             <div className="z-10 mt-3 flex items-end justify-between">
                <div>
                    <h3 className="text-3xl font-black text-slate-800 tracking-tight leading-none">{value}</h3>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide truncate mt-1">{title}</p>
                </div>
             </div>
             {/* Progress bar visual */}
             <div className="mt-3 flex gap-1 h-1">
                 <div className={`rounded-full h-full flex-1 ${isInverse ? 'bg-red-100' : 'bg-emerald-100'}`}>
                    <div className={`h-full rounded-full ${isInverse ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: '60%' }}></div>
                 </div>
                 <div className="w-1.5 h-full rounded-full bg-gray-100"></div>
                 <div className="w-1.5 h-full rounded-full bg-gray-100"></div>
             </div>
        </div>
    );
};

// --- Updated Gauge Chart Component for SLA ---
const GaugeChart = ({ value }: { value: number }) => {
    // Clamp value between 0 and 100 for safety
    const safeValue = Math.min(Math.max(value, 0), 100);
    
    // Ticks configuration
    const totalTicks = 40;
    const activeTicks = Math.round((safeValue / 100) * totalTicks);
    
    return (
        <div className="relative w-full h-[145px] flex flex-col items-center justify-start pt-2">
            <svg viewBox="0 0 100 55" className="w-[160px] overflow-visible">
                {/* Ticks Arc */}
                {Array.from({ length: totalTicks }).map((_, i) => {
                    // Map 0..totalTicks-1 to 180..360 degrees
                    const angle = 180 + (i / (totalTicks - 1)) * 180;
                    const isHighlight = i < activeTicks;
                    
                    // Determine color based on score thresholds
                    let tickColor = '#E5E7EB';
                    if (isHighlight) {
                        if (safeValue >= 90) tickColor = '#10B981'; // Green
                        else if (safeValue >= 75) tickColor = '#F59E0B'; // Orange
                        else tickColor = '#EF4444'; // Red
                    }

                    // Coordinates (Adjusted for better visibility)
                    const rInner = 36; 
                    const rOuter = 48; 
                    const x1 = 50 + rInner * Math.cos(angle * Math.PI / 180);
                    const y1 = 50 + rInner * Math.sin(angle * Math.PI / 180);
                    const x2 = 50 + rOuter * Math.cos(angle * Math.PI / 180);
                    const y2 = 50 + rOuter * Math.sin(angle * Math.PI / 180);

                    return (
                        <line 
                            key={i} 
                            x1={x1} y1={y1} x2={x2} y2={y2} 
                            stroke={tickColor} 
                            strokeWidth="2.5" 
                            strokeLinecap="round" 
                        />
                    );
                })}

                {/* Needle Group */}
                <g 
                    style={{ 
                        transformOrigin: '50px 50px',
                        transform: `rotate(${(safeValue / 100) * 180}deg)`,
                        transition: 'transform 1s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                >
                    {/* Needle body (pointing Left at 0 deg rotation) */}
                    <path d="M 50 46 L 50 54 L 12 50 Z" fill="#1F2937" />
                    <circle cx="50" cy="50" r="5" fill="#1F2937" />
                    <circle cx="50" cy="50" r="2" fill="white" />
                </g>
                
                {/* Labels */}
                <text x="15" y="65" fontSize="6" fill="#9CA3AF" fontWeight="bold">0%</text>
                <text x="50" y="25" fontSize="6" fill="#9CA3AF" fontWeight="bold" textAnchor="middle">50%</text>
                <text x="85" y="65" fontSize="6" fill="#9CA3AF" fontWeight="bold" textAnchor="end">100%</text>
            </svg>
            
            <div className="absolute bottom-2 text-center z-10 w-full flex flex-col items-center">
                <div className="bg-white rounded-full px-3 py-0.5 mb-1 shadow-sm border border-gray-100 flex items-center justify-center">
                    <p className="text-2xl font-black text-slate-800 tracking-tight leading-none">{safeValue}%</p>
                </div>
                <p className={`text-[10px] font-bold ${safeValue >= 90 ? 'text-emerald-500' : safeValue >= 75 ? 'text-orange-500' : 'text-red-500'}`}>
                    {safeValue >= 90 ? 'ممتاز (Excellent)' : safeValue >= 75 ? 'جيد (Good)' : 'منخفض (Low)'}
                </p>
                <p className="text-[9px] text-gray-400 font-bold uppercase mt-0.5 tracking-wide">مؤشر اتفاقية مستوى الخدمة</p>
            </div>
        </div>
    );
};

const Dashboard = () => {
    const { settings, formatDate, t, getName } = useSettings();
    const { incidents } = useIncidents();
    
    // --- Filters State ---
    const [entityFilter, setEntityFilter] = useState('all');
    const [mainSystemFilter, setMainSystemFilter] = useState('all');
    const [subSystemFilter, setSubSystemFilter] = useState('all');
    const [priorityFilter, setPriorityFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    
    // --- Trend State ---
    const [trendPeriod, setTrendPeriod] = useState<'daily' | 'monthly' | 'yearly'>('monthly');

    const hasActiveFilters = useMemo(() => {
        return entityFilter !== 'all' || mainSystemFilter !== 'all' || subSystemFilter !== 'all' || priorityFilter !== 'all' || statusFilter !== 'all' || dateFrom !== '' || dateTo !== '';
    }, [entityFilter, mainSystemFilter, subSystemFilter, priorityFilter, statusFilter, dateFrom, dateTo]);

    const activeAlerts = useMemo(() => settings.systemAlerts.filter(a => a.isActive), [settings.systemAlerts]);

    const clearFilters = () => {
        setEntityFilter('all');
        setMainSystemFilter('all');
        setSubSystemFilter('all');
        setPriorityFilter('all');
        setStatusFilter('all');
        setDateFrom('');
        setDateTo('');
    };

    // --- Filter Logic ---
    const filteredIncidents = useMemo(() => {
        return incidents.filter(inc => {
            if (entityFilter !== 'all' && inc.responsibleEntity !== entityFilter) return false;
            if (mainSystemFilter !== 'all' && inc.mainSystem !== mainSystemFilter) return false;
            if (subSystemFilter !== 'all' && inc.subSystem !== subSystemFilter) return false;
            if (priorityFilter !== 'all' && inc.notes !== priorityFilter) return false;
            if (statusFilter !== 'all' && inc.status !== statusFilter) return false;
            if (dateFrom && inc.reportDate < dateFrom) return false;
            if (dateTo && inc.reportDate > dateTo) return false;
            return true;
        });
    }, [incidents, entityFilter, mainSystemFilter, subSystemFilter, priorityFilter, statusFilter, dateFrom, dateTo]);

    // Derived Options for SubSystem
    const subSystemOptions = useMemo(() => {
        if (mainSystemFilter === 'all') return [];
        const system = settings.systems.find(s => getName(s.name) === mainSystemFilter);
        return system ? system.subSystems.map(sub => getName(sub.name)) : [];
    }, [mainSystemFilter, settings.systems, settings.language]);

    // --- KPI & Trend Calculations ---
    const kpis = useMemo(() => {
        const total = filteredIncidents.length;
        const open = filteredIncidents.filter(i => i.status !== IncidentStatus.Closed).length;
        const closed = filteredIncidents.filter(i => i.status === IncidentStatus.Closed).length;
        const critical = filteredIncidents.filter(i => i.notes === Priority.P1).length;
        const high = filteredIncidents.filter(i => i.notes === Priority.P2).length;
        const medium = filteredIncidents.filter(i => i.notes === Priority.P3).length;
        const low = filteredIncidents.filter(i => i.notes === Priority.P4).length;
        
        // Updated Overdue Logic with SLA Rules
        const overdue = filteredIncidents.filter(i => {
            if (i.status === IncidentStatus.Closed) return false;
            const reportDate = new Date(`${i.reportDate}T${i.reportTime}`);
            const now = new Date();
            const diffHours = (now.getTime() - reportDate.getTime()) / (1000 * 60 * 60);
            
            const p = i.notes as Priority || Priority.P4;
            const target = settings.slaConfig.slaRules[p]?.resolutionTimeHours || 24;
            
            return diffHours > target; 
        }).length;

        // Dynamic Calculations for SLA, MTTA, MTTR based on Filtered Incidents
        let totalResponseMins = 0;
        let responseCount = 0;
        let totalResolutionHours = 0;
        let resolutionCount = 0;
        let slaMetCount = 0;

        filteredIncidents.forEach(inc => {
            const incidentPriority = inc.priority || inc.notes as Priority || Priority.P4;

            // 1. MTTA (Response Time) Calculation
            if (inc.reportDate && inc.reportTime) {
                const start = new Date(`${inc.reportDate}T${inc.reportTime}`);
                
                if (inc.escalationDate) {
                    const escTime = inc.escalationTime || inc.reportTime; 
                    const end = new Date(`${inc.escalationDate}T${escTime}`);
                    const diffMins = (end.getTime() - start.getTime()) / (1000 * 60);
                    if (!isNaN(diffMins) && diffMins >= 0) {
                        totalResponseMins += diffMins;
                        responseCount++;
                    }
                }
            }

            // 2. MTTR & SLA Calculation (Only for Closed Incidents)
            if (inc.status === IncidentStatus.Closed && inc.reportDate && inc.reportTime && inc.closureDate) {
                const start = new Date(`${inc.reportDate}T${inc.reportTime}`);
                // Fallback to end of day or report time if closure time is missing in imported data
                const closeTime = inc.closureTime || "23:59"; 
                const end = new Date(`${inc.closureDate}T${closeTime}`);
                
                let diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
                if (diffHours < 0) diffHours = 0; // Prevent negative durations

                if (!isNaN(diffHours)) {
                    totalResolutionHours += diffHours;
                    resolutionCount++;

                    // Check SLA Compliance based on System Settings
                    const rule = settings.slaConfig.slaRules[incidentPriority];
                    const targetHours = rule ? rule.resolutionTimeHours : 24;
                    
                    if (diffHours <= targetHours) {
                        slaMetCount++;
                    }
                }
            }
        });

        // Calculate Averages
        const mtta = responseCount > 0 ? Math.round(totalResponseMins / responseCount) : 0;
        const mttr = resolutionCount > 0 ? parseFloat((totalResolutionHours / resolutionCount).toFixed(1)) : 0;
        const slaPercentage = resolutionCount > 0 ? Math.round((slaMetCount / resolutionCount) * 100) : 100;
        
        return { total, open, closed, overdue, critical, high, medium, low, slaPercentage, mttr, mtta };
    }, [filteredIncidents, settings.slaConfig]);

    // --- Charts Data ---
    const chartsData = useMemo(() => {
        const systemsCount: Record<string, number> = {};
        filteredIncidents.forEach(inc => systemsCount[inc.mainSystem] = (systemsCount[inc.mainSystem] || 0) + 1);
        const systemsData = Object.entries(systemsCount).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 4);

        const locCount: Record<string, number> = {};
        filteredIncidents.forEach(inc => locCount[inc.location] = (locCount[inc.location] || 0) + 1);
        const locationData = Object.entries(locCount).map(([name, value]) => ({ name, value })).slice(0, 4);

        const entityCount: Record<string, number> = {};
        filteredIncidents.forEach(inc => {
            const ent = inc.responsibleEntity || 'غير محدد';
            entityCount[ent] = (entityCount[ent] || 0) + 1;
        });
        const entityData = Object.entries(entityCount).map(([name, value]) => ({ name, value })).slice(0, 4);

        // Dynamic Trend Data Aggregation based on Filtered Incidents
        const trendMap: Record<string, any> = {};
        const sortedIncidents = [...filteredIncidents].sort((a, b) => new Date(a.reportDate).getTime() - new Date(b.reportDate).getTime());

        sortedIncidents.forEach(inc => {
            if (!inc.reportDate) return;
            const date = new Date(inc.reportDate);
            // Group by Month (localized)
            const monthKey = new Intl.DateTimeFormat(settings.language === 'ar' ? 'ar-SA' : 'en-US', { month: 'short' }).format(date);
            
            if (!trendMap[monthKey]) {
                trendMap[monthKey] = { 
                    name: monthKey, 
                    [Priority.P1]: 0, 
                    [Priority.P2]: 0, 
                    [Priority.P3]: 0,
                    [Priority.P4]: 0
                };
            }
            const p = inc.notes as Priority || Priority.P3;
            if (trendMap[monthKey][p] !== undefined) {
                trendMap[monthKey][p]++;
            }
        });
        const trendData = Object.values(trendMap);

        return { systemsData, locationData, entityData, trendData };
    }, [filteredIncidents, trendPeriod, settings.language]);

    const lateIncidents = useMemo(() => filteredIncidents.filter(i => i.status !== IncidentStatus.Closed).slice(0, 50), [filteredIncidents]);

    const getDaysLate = (dateStr: string) => {
        const diff = new Date().getTime() - new Date(dateStr).getTime();
        return Math.floor(diff / (1000 * 3600 * 24));
    };

    const handlePrint = () => {
        window.print();
    };

    const printStyles = `
        @media print {
            @page { size: landscape; margin: 5mm; }
            body { 
                -webkit-print-color-adjust: exact; 
                print-color-adjust: exact; 
                background-color: white !important; 
            }
            /* Main Print Container */
            #print-area {
                position: relative !important;
                width: 100% !important;
                height: auto !important;
                left: 0 !important;
                top: 0 !important;
                overflow: visible !important;
                display: block !important;
                margin: 0 !important;
                padding: 0 !important;
                background-color: white !important;
            }

            /* Hide UI Elements */
            .print-hidden { display: none !important; }
            
            /* Show Print Header */
            .print-visible { display: block !important; }

            /* Fix Scrolling Areas to Expand */
            .overflow-y-auto, .overflow-x-auto, .overflow-hidden {
                overflow: visible !important;
                height: auto !important;
                max-height: none !important;
            }

            /* Adjust Grid for Landscape A4 */
            .grid-cols-12 {
                display: grid !important;
            }
            
            /* Ensure Charts Render */
            .recharts-responsive-container {
                width: 100% !important;
                min-height: 300px !important;
            }
            
            /* Prevent page breaks inside cards */
            .rounded-\\[24px\\], .rounded-\\[20px\\] {
                break-inside: avoid;
            }
        }
    `;

    return (
        <div id="print-area" className="flex flex-col h-[calc(100vh-140px)] gap-4 pb-2 overflow-hidden animate-fade-in relative">
            <style>{printStyles}</style>

            {/* Print Header - Visible Only in Print */}
            <div className="hidden print-visible mb-8 w-full">
                <div className="flex justify-between items-end border-b-2 border-slate-800 pb-4 mb-6">
                    <div>
                        <h1 className="text-3xl font-black text-slate-800">تقرير لوحة التحكم (Dashboard Report)</h1>
                        <p className="text-sm font-bold text-gray-500 mt-1">تاريخ التقرير: {new Date().toLocaleString('ar-SA')}</p>
                    </div>
                    <div className="text-left">
                        <span className="bg-slate-800 text-white px-4 py-1 rounded-full text-xs font-bold">نسخة مطبوعة</span>
                    </div>
                </div>
                
                {/* Filter Summary Block */}
                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 break-inside-avoid">
                    <h3 className="text-xs font-black text-[var(--primary)] uppercase mb-3 flex items-center gap-2">
                        <Filter size={14}/> محددات التقرير (Active Filters)
                    </h3>
                    <div className="grid grid-cols-6 gap-4 text-[10px] font-bold text-slate-600">
                        <div className="bg-white p-2 rounded-lg border border-gray-100">
                            <span className="block text-gray-400 mb-1">الجهة</span>
                            <span className="text-slate-800">{entityFilter === 'all' ? 'الجميع' : entityFilter}</span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-gray-100">
                            <span className="block text-gray-400 mb-1">النظام الرئيسي</span>
                            <span className="text-slate-800">{mainSystemFilter === 'all' ? 'الجميع' : mainSystemFilter}</span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-gray-100">
                            <span className="block text-gray-400 mb-1">النظام الفرعي</span>
                            <span className="text-slate-800">{subSystemFilter === 'all' ? 'الجميع' : subSystemFilter}</span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-gray-100">
                            <span className="block text-gray-400 mb-1">الأولوية</span>
                            <span className="text-slate-800">{priorityFilter === 'all' ? 'الجميع' : priorityFilter}</span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-gray-100">
                            <span className="block text-gray-400 mb-1">الحالة</span>
                            <span className="text-slate-800">{statusFilter === 'all' ? 'الجميع' : statusFilter}</span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-gray-100">
                            <span className="block text-gray-400 mb-1">النطاق الزمني</span>
                            <span className="text-slate-800">{dateFrom && dateTo ? `${dateFrom} - ${dateTo}` : 'شامل'}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- System Alerts Bar (Active Ticker) --- */}
            {activeAlerts.length > 0 && (
                <div className="shrink-0 w-full mb-1 print-hidden">
                    <div className="bg-gradient-to-r from-red-50 to-white border border-red-100 rounded-[20px] p-2 flex items-center shadow-sm relative overflow-hidden">
                        <div className="bg-red-500 text-white px-3 py-1.5 rounded-xl text-[10px] font-black flex items-center gap-1.5 shrink-0 z-10 shadow-sm">
                            <Siren size={14} className="animate-pulse"/> تنبيهات الإدارة
                        </div>
                        <div className="flex-1 overflow-hidden relative h-6 mx-3">
                            <div className="absolute top-0 left-0 w-full h-full flex flex-col gap-2 animate-slide-up">
                                {activeAlerts.map(alert => (
                                    <div key={alert.id} className="h-6 flex items-center gap-2 text-xs font-bold text-slate-700">
                                        <span className={`w-2 h-2 rounded-full ${alert.type === 'urgent' ? 'bg-red-500' : alert.type === 'success' ? 'bg-green-500' : 'bg-blue-500'}`}></span>
                                        <span className="truncate">{alert.message}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* 1. Distinctive Top Filters Bar (Hidden in Print) */}
            <div className="bg-white p-4 rounded-[24px] shadow-sm border border-gray-100 flex flex-col gap-3 shrink-0 relative overflow-visible z-20 print-hidden">
                <div className="flex items-center justify-between">
                     <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                        <Filter size={18} className="text-[var(--primary)]"/>
                        تصفية البيانات المتقدمة
                     </h3>
                     <div className="flex gap-2">
                        {hasActiveFilters && (
                            <button onClick={clearFilters} className="bg-red-50 hover:bg-red-100 text-red-500 px-3 py-2 rounded-xl transition-colors border border-red-100 flex items-center gap-2 animate-in fade-in zoom-in duration-200" title="إلغاء جميع الفلاتر">
                                <span className="text-[10px] font-bold">مسح الفلاتر</span>
                                <RotateCcw size={14}/>
                            </button>
                        )}
                        <button onClick={handlePrint} className="bg-gray-50 hover:bg-gray-100 text-gray-500 p-2 rounded-xl transition-colors border border-gray-100" title="طباعة">
                            <Printer size={16}/>
                        </button>
                     </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                    <FilterSelect label="الجهة" value={entityFilter} onChange={setEntityFilter} options={['المقاول أ', 'المقاول ب', 'فريق الدعم الداخلي', 'شركة الصيانة']} />
                    <FilterSelect label="النظام الرئيسي" value={mainSystemFilter} onChange={(val) => { setMainSystemFilter(val); setSubSystemFilter('all'); }} options={settings.systems.map(s => getName(s.name))} />
                    <FilterSelect label="النظام الفرعي" value={subSystemFilter} onChange={setSubSystemFilter} options={subSystemOptions} />
                    <FilterSelect label="الأولوية" value={priorityFilter} onChange={setPriorityFilter} options={[Priority.P1, Priority.P2, Priority.P3, Priority.P4]} />
                    <FilterSelect label="الحالة" value={statusFilter} onChange={setStatusFilter} options={[IncidentStatus.Open, IncidentStatus.InProgress, IncidentStatus.Pending, IncidentStatus.Closed]} />
                    <DateInput label="من تاريخ" value={dateFrom} onChange={setDateFrom} buttonClassName="w-full text-[10px] h-[34px] px-2 bg-gray-50 rounded-lg flex items-center justify-between border border-gray-200" />
                    <DateInput label="إلى تاريخ" value={dateTo} onChange={setDateTo} buttonClassName="w-full text-[10px] h-[34px] px-2 bg-gray-50 rounded-lg flex items-center justify-between border border-gray-200" />
                </div>
            </div>

            {/* 2. Top Stats Row (KPIs + SLA) */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4 shrink-0 h-[140px]">
                <ModernStatCard title="إجمالي الحوادث" value={kpis.total} icon={<FileText/>} color="text-teal-600" trendValue={12} isInverse={true} />
                <ModernStatCard title="الحوادث المفتوحة" value={kpis.open} icon={<LayoutList/>} color="text-orange-500" trendValue={5} isInverse={true} />
                <ModernStatCard title="الحوادث المغلقة" value={kpis.closed} icon={<CheckCircle2/>} color="text-green-600" trendValue={20} isInverse={false} />
                <ModernStatCard title="متأخرة (Overdue)" value={kpis.overdue} icon={<AlertTriangle/>} color="text-red-500" trendValue={-2} isInverse={true} />
                
                {/* Combined SLA & MTTR Panel */}
                <div className="col-span-2 bg-white rounded-[20px] border border-gray-100 shadow-sm flex items-center p-3 relative overflow-hidden group break-inside-avoid">
                    <div className="flex-1 flex flex-col justify-center items-center border-l border-gray-50 pl-2">
                        <GaugeChart value={kpis.slaPercentage} />
                    </div>
                    <div className="flex-1 flex flex-col justify-center gap-3 pr-4">
                        <div className="flex items-center justify-between">
                            <div><p className="text-[9px] text-gray-400 font-bold uppercase">متوسط الاستجابة</p><p className="text-base font-black text-slate-800">{kpis.mtta} <span className="text-[9px]">د</span></p></div>
                            <div className="p-1.5 bg-blue-50 text-blue-500 rounded-lg"><Zap size={14}/></div>
                        </div>
                        <div className="flex items-center justify-between">
                            <div><p className="text-[9px] text-gray-400 font-bold uppercase">متوسط المعالجة</p><p className="text-base font-black text-slate-800">{kpis.mttr} <span className="text-[9px]">س</span></p></div>
                            <div className="p-1.5 bg-orange-50 text-orange-500 rounded-lg"><Clock size={14}/></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 3. Main Content Grid */}
            <div className="flex-1 grid grid-cols-12 gap-4 min-h-0">
                
                {/* Left Column: Charts (8 cols) */}
                <div className="col-span-12 lg:col-span-8 flex flex-col gap-4 h-full min-h-0">
                    {/* Trend Chart */}
                    <div className="flex-1 bg-white p-4 rounded-[24px] border border-gray-100 shadow-sm flex flex-col min-h-0 break-inside-avoid">
                        <div className="flex justify-between items-center mb-2 shrink-0">
                            <h3 className="font-black text-slate-800 text-sm flex items-center gap-2"><Activity size={16} className="text-[var(--primary)]"/> تحليل الحوادث</h3>
                            <div className="flex gap-1 bg-gray-50 p-1 rounded-lg print-hidden">
                                {['شهر', 'سنة'].map(p => <button key={p} className="text-[9px] font-bold px-2 py-0.5 rounded bg-white shadow-sm text-slate-700">{p}</button>)}
                            </div>
                        </div>
                        <div className="flex-1 w-full min-h-0" dir="ltr">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={chartsData.trendData} margin={{ top: 5, right: 20, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9CA3AF', fontWeight: 'bold'}} dy={5} />
                                    <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9CA3AF'}} />
                                    <Tooltip content={<CustomTrendTooltip />} cursor={{ stroke: '#9CA3AF', strokeWidth: 1, strokeDasharray: '5 5' }} />
                                    <Legend wrapperStyle={{paddingTop: '5px', fontSize: '10px'}} iconType="circle" />
                                    <Line type="monotone" dataKey={Priority.P1} name="P1 - Critical (حرج جداً)" stroke="#EF4444" strokeWidth={3} dot={false} activeDot={{ r: 5 }} />
                                    <Line type="monotone" dataKey={Priority.P2} name="P2 - High (عالي)" stroke="#F97316" strokeWidth={3} dot={false} />
                                    <Line type="monotone" dataKey={Priority.P3} name="P3 - Medium (متوسط)" stroke="#3B82F6" strokeWidth={3} dot={false} />
                                    <Line type="monotone" dataKey={Priority.P4} name="P4 - Low (منخفض)" stroke="#6B7280" strokeWidth={3} dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Distribution Charts */}
                    <div className="h-[160px] grid grid-cols-3 gap-4 shrink-0 break-inside-avoid">
                        {[
                            { title: 'حسب الموقع', data: chartsData.locationData, icon: MapPin, color: '#6854EF' },
                            { title: 'حسب النظام', data: chartsData.systemsData, icon: Server, color: '#00C49F' },
                            { title: 'حسب الجهة', data: chartsData.entityData, icon: Briefcase, color: '#FFBB28' }
                        ].map((chart, idx) => (
                            <div key={idx} className="bg-white p-3 rounded-[20px] border border-gray-100 shadow-sm flex flex-col">
                                <h4 className="text-[10px] font-black text-slate-700 mb-2 flex items-center gap-1.5"><chart.icon size={12} className="text-gray-400"/> {chart.title}</h4>
                                <div className="flex-1 min-h-0" dir="ltr">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={chart.data}>
                                            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f5f5f5"/>
                                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 8, fill: '#9CA3AF'}} interval={0}/>
                                            <Tooltip cursor={{fill: '#F9FAFB'}} contentStyle={{fontSize: '9px', borderRadius: '8px', padding: '4px'}}/>
                                            <Bar dataKey="value" fill={chart.color} radius={[4, 4, 0, 0]} barSize={20} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Column: Summary & Late List */}
                <div className="col-span-12 lg:col-span-4 flex flex-col gap-4 h-full min-h-0">
                    {/* Priority Breakdown */}
                    <div className="bg-white p-4 rounded-[24px] border border-gray-100 shadow-sm shrink-0 break-inside-avoid">
                        <h3 className="font-black text-slate-800 text-sm mb-3 flex items-center gap-2"><AlertOctagon size={14}/> تصنيف الأهمية</h3>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="bg-red-50 p-2 rounded-xl border border-red-100 flex items-center justify-between">
                                <span className="text-[10px] font-black text-red-700">(حرج جداً) P1 - Critical</span>
                                <span className="text-lg font-black text-red-800">{kpis.critical}</span>
                            </div>
                            <div className="bg-orange-50 p-2 rounded-xl border border-orange-100 flex items-center justify-between">
                                <span className="text-[10px] font-black text-orange-700">(عالي) P2 - High</span>
                                <span className="text-lg font-black text-orange-800">{kpis.high}</span>
                            </div>
                            <div className="bg-blue-50 p-2 rounded-xl border border-blue-100 flex items-center justify-between">
                                <span className="text-[10px] font-black text-blue-700">(متوسط) P3 - Medium</span>
                                <span className="text-lg font-black text-blue-800">{kpis.medium}</span>
                            </div>
                            <div className="bg-gray-50 p-2 rounded-xl border border-gray-100 flex items-center justify-between">
                                <span className="text-[10px] font-black text-gray-700">(منخفض) P4 - Low</span>
                                <span className="text-lg font-black text-gray-800">{kpis.low}</span>
                            </div>
                        </div>
                    </div>

                    {/* Late Incidents List - Updated */}
                    <div className="flex-1 bg-white p-4 rounded-[24px] border border-gray-100 shadow-sm flex flex-col min-h-0 break-inside-avoid">
                        <div className="flex justify-between items-center mb-3 shrink-0">
                            <h3 className="font-black text-slate-800 text-sm flex items-center gap-2 text-red-500">
                                <Clock size={16}/> البلاغات المتأخرة ({kpis.overdue})
                            </h3>
                            <button className="text-[10px] text-gray-400 hover:text-[var(--primary)] font-bold print-hidden">عرض الكل</button>
                        </div>
                        <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-2">
                            {lateIncidents.map(inc => {
                                const daysLate = getDaysLate(inc.reportDate);
                                return (
                                    <div key={inc.id} className="p-3 rounded-xl bg-gray-50 border border-gray-100 hover:border-red-200 transition-colors group">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-[10px] font-black text-slate-700">{inc.hassanTicketNo}</span>
                                            <span className="text-[9px] px-1.5 py-0.5 bg-red-50 text-red-600 border border-red-100 rounded-lg font-bold flex items-center gap-1">
                                                 +{daysLate} يوم
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-start">
                                            <div className="flex flex-col gap-0.5 max-w-[70%]">
                                                <p className="text-[10px] text-slate-800 font-bold truncate flex items-center gap-1"><UserCheck size={10} className="text-gray-400"/> {inc.responsibleEntity}</p>
                                                <p className="text-[9px] text-gray-400 truncate">{inc.mainSystem}</p>
                                            </div>
                                            <span className="text-[9px] px-1.5 py-0.5 bg-white border rounded text-red-500 font-bold whitespace-nowrap">{inc.status}</span>
                                        </div>
                                    </div>
                                );
                            })}
                            {lateIncidents.length === 0 && (
                                <div className="text-center py-10 text-gray-300">
                                    <CheckCircle size={32} className="mx-auto mb-2 opacity-20"/>
                                    <p className="text-xs font-bold">لا توجد بلاغات متأخرة</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
