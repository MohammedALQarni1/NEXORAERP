import React, { useState, useEffect } from 'react';
import { TrendingUp, ShieldAlert, Award, Wallet, Timer, Users, Check, X, Plus, Trash2, Target, Lightbulb, LayoutGrid, Info, AlertOctagon, Send, Clock, ThumbsUp, PieChart as PieIcon, Sliders, Save, RefreshCw, BarChart3, CheckCircle2, User, Fish, GitBranch, ArrowRight, CalendarDays, BrainCircuit, ListFilter, Hash, Server, Activity as ActivityIcon, ArrowLeft, Printer, FileText } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, ComposedChart, ReferenceLine, Label, PieChart, Pie, Cell } from 'recharts';
import { Priority, IncidentStatus, Incident } from '../types';
import { useSettings } from '../contexts/SettingsContext';
import { useIncidents } from '../contexts/IncidentsContext';
import IncidentReport from '../components/IncidentReport';

// --- Types ---
interface ActionPlanItem {
    id: number;
    category: string;
    text: string;
    owner: string;
    dueDate: string;
    status: 'Open' | 'Done';
}

interface KaizenItem {
    id: number;
    title: string;
    problem: string;
    solution: string;
    category: 'S' | 'Q' | 'C' | 'D' | 'P';
    impact: 'High' | 'Medium' | 'Low';
    status: 'New' | 'Approved' | 'Implemented';
    author: string;
    date: string;
    votes: number;
}

interface GoalConfig {
    targetValue: number;
    goalName: string;
    unit: string;
}

interface RCAItem {
    id: number;
    title: string;
    problem: string;
    method: 'fishbone' | '5whys';
    status: 'Draft' | 'Completed';
    date: string;
    author: string;
    data: any; 
}

const ContinuousImprovement: React.FC = () => {
    const { settings, formatDate } = useSettings();
    const { incidents } = useIncidents();
    const [activeTab, setActiveTab] = useState<'kaizen' | 'sqcdp' | 'rca' | 'goals'>('sqcdp');
    const [isKaizenFormOpen, setIsKaizenFormOpen] = useState(false);
    const [isRcaFormOpen, setIsRcaFormOpen] = useState(false);
    
    // --- Detailed View State for SQCDP Click ---
    const [selectedDayIncidents, setSelectedDayIncidents] = useState<{ day: number, dateStr: string, incidents: Incident[] } | null>(null);
    const [viewingIncident, setViewingIncident] = useState<Incident | null>(null);
    const [reportScale, setReportScale] = useState(1);

    // --- Goals Configuration State ---
    const [goalsConfig, setGoalsConfig] = useState<Record<string, GoalConfig>>({
        S: { targetValue: 0, goalName: 'السلامة (Safety)', unit: 'حادث' },
        Q: { targetValue: 5, goalName: 'الجودة (Quality)', unit: 'مرفوض' },
        C: { targetValue: 5, goalName: 'التكلفة (Cost)', unit: 'PO' },
        D: { targetValue: 1, goalName: 'التسليم (Delivery)', unit: 'أيام' },
        P: { targetValue: 0, goalName: 'الأفراد (People)', unit: 'غير مسند' }
    });

    // --- Action Plan State ---
    const [actionPlans, setActionPlans] = useState<ActionPlanItem[]>([
        { id: 1, category: 'S', text: 'صيانة وقائية للكاميرات حرارية', owner: 'م. خالد العتيبي', dueDate: '2023-11-30', status: 'Open' },
        { id: 2, category: 'Q', text: 'تدريب المشغلين على الإجراءات الجديدة', owner: 'سارة الماجد', dueDate: '2023-11-28', status: 'Done' },
    ]);
    
    const [inputs, setInputs] = useState<Record<string, { text: string, owner: string, date: string }>>({});

    // --- Kaizen State ---
    const [kaizenItems, setKaizenItems] = useState<KaizenItem[]>([
        { id: 1, title: 'تقليل وقت تسليم التقارير', problem: 'استغراق 4 ساعات يومياً في جمع البيانات يدوياً', solution: 'أتمتة استخراج البيانات عبر سكربت Python يقلل الوقت إلى 10 دقائق', category: 'D', impact: 'High', status: 'Implemented', author: 'م. خالد', date: '2023-10-15', votes: 12 },
        { id: 2, title: 'تحسين إضاءة غرفة التحكم', problem: 'الإضاءة الحالية تسبب إجهاد للعين في النوبات الليلية', solution: 'تغيير الإضاءة إلى LED قابلة للتخفيت (Dimmable)', category: 'S', impact: 'Medium', status: 'New', author: 'سارة أ.', date: '2023-11-01', votes: 5 },
    ]);

    const [newKaizen, setNewKaizen] = useState<{title: string, problem: string, solution: string, category: string}>({
        title: '', problem: '', solution: '', category: 'Q'
    });

    // --- RCA State ---
    const [rcaItems, setRcaItems] = useState<RCAItem[]>([
        { 
            id: 1, title: 'تكرار تعطل السيرفر الرئيسي', problem: 'انقطاع الخدمة كل يوم جمعة الساعة 3 صباحاً', 
            method: '5whys', status: 'Completed', date: '2023-11-10', author: 'م. فهد',
            data: { whys: ['ارتفاع الحمل', 'عملية النسخ الاحتياطي', 'الجدولة خاطئة', 'لم يتم تحديث التوقيت', 'خطأ بشري في الإعدادات'] }
        }
    ]);
    const [newRca, setNewRca] = useState<{title: string, problem: string, method: 'fishbone' | '5whys', data: any}>({
        title: '', problem: '', method: 'fishbone', data: {}
    });

    // Handle Report Scaling
    useEffect(() => {
        const handleResize = () => {
            if (viewingIncident) {
                const screenWidth = window.innerWidth;
                const A4_WIDTH = 794;
                const margin = 40;
                if (screenWidth < (A4_WIDTH + margin)) {
                    setReportScale((screenWidth - margin) / A4_WIDTH);
                } else {
                    setReportScale(1);
                }
            }
        };
        window.addEventListener('resize', handleResize);
        handleResize();
        return () => window.removeEventListener('resize', handleResize);
    }, [viewingIncident]);

    // --- Actions Logic ---
    const handleInputChange = (cat: string, field: string, value: string) => {
        setInputs(prev => ({ ...prev, [cat]: { ...prev[cat], [field]: value } }));
    };

    const handleAddAction = (category: string) => {
        const currentInput = inputs[category] || { text: '', owner: '', date: '' };
        if (!currentInput.text) return;
        setActionPlans([...actionPlans, { id: Date.now(), category, text: currentInput.text, owner: currentInput.owner || 'غير محدد', dueDate: currentInput.date || new Date().toISOString().split('T')[0], status: 'Open' }]);
        setInputs(prev => ({ ...prev, [category]: { text: '', owner: '', date: '' } }));
    };

    const toggleActionStatus = (id: number) => setActionPlans(actionPlans.map(a => a.id === id ? { ...a, status: a.status === 'Open' ? 'Done' : 'Open' } : a));
    const handleDeleteAction = (id: number) => { if(window.confirm('هل أنت متأكد من الحذف؟')) setActionPlans(actionPlans.filter(a => a.id !== id)); };

    // --- Kaizen Logic ---
    const handleAddKaizen = () => {
        if(!newKaizen.title || !newKaizen.problem || !newKaizen.solution) return;
        const item: KaizenItem = { id: Date.now(), title: newKaizen.title, problem: newKaizen.problem, solution: newKaizen.solution, category: newKaizen.category as any, impact: 'Medium', status: 'New', author: 'أنا', date: new Date().toISOString().split('T')[0], votes: 0 };
        setKaizenItems([item, ...kaizenItems]);
        setNewKaizen({title: '', problem: '', solution: '', category: 'Q'});
        setIsKaizenFormOpen(false);
    };

    // --- Data Calculation Logic (SQCDP) ---
    const getDailyStatus = (category: string, targetValue: number) => {
        const today = new Date();
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        const currentDay = today.getDate();
        const daysInMonth = Array.from({ length: 31 }, (_, i) => i + 1);

        return daysInMonth.map(day => {
            if (day > currentDay) return { day, status: 'gray', tooltip: 'لم يأتِ بعد', incidents: [] }; 

            const dayIncidents = incidents.filter(inc => {
                const d = new Date(inc.reportDate);
                return d.getDate() === day && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
            });

            let currentValue = 0;
            if (category === 'S') currentValue = dayIncidents.filter(inc => inc.notes === Priority.P1).length;
            if (category === 'Q') currentValue = dayIncidents.filter(inc => inc.status === IncidentStatus.Pending).length;
            if (category === 'C') currentValue = dayIncidents.filter(inc => inc.closureActionType?.includes('شراء')).length;
            if (category === 'D') currentValue = dayIncidents.some(inc => inc.notes === Priority.P1) ? 10 : 0; 
            if (category === 'P') currentValue = dayIncidents.filter(inc => !inc.responsibleEntity).length;

            const isRed = currentValue > targetValue;
            return { day, status: isRed ? 'red' : 'green', tooltip: isRed ? `تجاوز الحد: ${currentValue}` : `يوم ${day}: هدف محقق`, incidents: dayIncidents };
        });
    };

    const handleDayClick = (day: number, incidents: Incident[]) => {
        const today = new Date();
        const dateStr = `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
        setSelectedDayIncidents({ day, dateStr, incidents });
    };

    const handleIncidentClick = (incident: Incident) => {
        setViewingIncident(incident);
    };

    const handlePrint = () => {
        if (!viewingIncident) return;
        window.print();
    };

    const getChartData = (category: string, limit: number) => {
        const data = [{ name: '1-7', count: 2, limit }, { name: '8-14', count: 5, limit }, { name: '15-21', count: 1, limit }, { name: '22-30', count: 3, limit }];
        if (category === 'S') data[1].count = 4;
        if (category === 'Q') { data[0].count = 6; data[3].count = 4; }
        return data;
    };

    const getRootCauseData = (category: string) => {
        if (category === 'S') return [{name: 'إهمال', value: 40}, {name: 'معدات', value: 30}, {name: 'بيئة', value: 30}];
        if (category === 'Q') return [{name: 'تدريب', value: 50}, {name: 'إجراءات', value: 25}, {name: 'مواد', value: 25}];
        if (category === 'C') return [{name: 'قطع غيار', value: 60}, {name: 'عمل إضافي', value: 20}, {name: 'هدر', value: 20}];
        if (category === 'D') return [{name: 'تأخر مقاول', value: 70}, {name: 'تصاريح', value: 20}, {name: 'أخرى', value: 10}];
        return [{name: 'نقص كوادر', value: 40}, {name: 'غياب', value: 30}, {name: 'ضغط عمل', value: 30}];
    };

    const calculateCurrentValue = (category: string) => {
        if (category === 'S') return incidents.filter(i => i.notes === Priority.P1).length;
        if (category === 'Q') return incidents.filter(i => i.status === IncidentStatus.Pending).length; 
        if (category === 'C') return incidents.filter(i => i.closureActionType?.includes('شراء')).length;
        if (category === 'D') return 3; 
        if (category === 'P') return incidents.filter(i => !i.responsibleEntity).length;
        return 0;
    };

    // --- Base Configurations ---
    const SQCDP_STATIC = [
        { key: 'S', title: 'Safety (السلامة)', subtitle: 'مخاطر وحوادث', icon: ShieldAlert, definition: 'الحوادث الحرجة (Trend)', chartType: 'line', description: 'عدد الحوادث الأمنية الحرجة.', colors: { bg: 'bg-[#FFE4E6]', text: 'text-[#E11D48]', border: 'border-[#E11D48]', main: '#E11D48' } },
        { key: 'Q', title: 'Quality (الجودة)', subtitle: 'عيوب وملاحظات', icon: Award, definition: 'حوادث مرفوضة (Trend)', chartType: 'bar', description: 'الحوادث المرفوضة لعدم الجودة.', colors: { bg: 'bg-[#DBEAFE]', text: 'text-[#2563EB]', border: 'border-[#2563EB]', main: '#2563EB' } },
        { key: 'C', title: 'Cost (التكلفة)', subtitle: 'مشتريات وهدر', icon: Wallet, definition: 'أوامر الشراء (Trend)', chartType: 'bar', description: 'عدد أوامر الشراء الطارئة.', colors: { bg: 'bg-[#D1FAE5]', text: 'text-[#059669]', border: 'border-[#059669]', main: '#059669' } },
        { key: 'D', title: 'Delivery (التسليم)', subtitle: 'تأخير استجابة', icon: Timer, definition: 'التأخير (Trend)', chartType: 'line', description: 'متوسط أيام التأخير عن SLA.', colors: { bg: 'bg-[#FEF3C7]', text: 'text-[#D97706]', border: 'border-[#D97706]', main: '#D97706' } },
        { key: 'P', title: 'People (الأفراد)', subtitle: 'توزيع المهام', icon: Users, definition: 'العبء (Trend)', chartType: 'line', description: 'حوادث غير مسندة لفني.', colors: { bg: 'bg-[#F3E8FF]', text: 'text-[#9333EA]', border: 'border-[#9333EA]', main: '#9333EA' } }
    ];

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

    // --- Render SQCDP Board ---
    const renderSQCDPBoard = () => (
        <div className="flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-500 pb-8">
            {SQCDP_STATIC.map((section) => {
                const config = goalsConfig[section.key];
                const dailyStatus = getDailyStatus(section.key, config.targetValue);
                const chartData = getChartData(section.key, config.targetValue);
                const rootCauseData = getRootCauseData(section.key);
                const currentActions = actionPlans.filter(a => a.category === section.key);
                const currentValue = calculateCurrentValue(section.key);
                const isOverallGood = !dailyStatus.slice(-3).some(d => d.status === 'red');

                return (
                    <div key={section.key} className="bg-white rounded-[24px] shadow-sm border border-gray-100 overflow-hidden flex flex-col lg:flex-row min-h-[300px]">
                        <div className={`lg:w-72 p-5 flex flex-col border-l border-gray-100 relative overflow-hidden ${section.colors.bg}`}>
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <div className={`p-2 rounded-lg bg-white/60 ${section.colors.text}`}><section.icon size={18}/></div>
                                    <div>
                                        <h3 className={`text-sm font-black uppercase ${section.colors.text}`}>{section.title}</h3>
                                        <p className="text-[9px] font-bold opacity-70">{section.subtitle}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex-1">
                                <div className="grid grid-cols-7 gap-1.5" dir="ltr">
                                    {dailyStatus.map((d, i) => (
                                        <button 
                                            key={i} 
                                            onClick={() => d.status !== 'gray' && handleDayClick(d.day, d.incidents)}
                                            className={`
                                                aspect-square rounded-md flex items-center justify-center text-[9px] font-bold shadow-sm transition-all
                                                ${d.status === 'green' ? 'bg-[#00B55B] text-white hover:scale-110' : d.status === 'red' ? 'bg-[#DC1D21] text-white hover:scale-110 hover:shadow-lg' : 'bg-white/50 text-gray-400 cursor-default'}
                                            `}
                                        >
                                            {d.day}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className={`mt-3 bg-white px-3 py-2 rounded-xl shadow-sm text-[10px] font-black border flex justify-between items-center ${section.colors.border} ${section.colors.text}`}>
                                <span>الحالة الشهرية</span>
                                {isOverallGood ? <CheckCircle2 size={16}/> : <AlertOctagon size={16}/>}
                            </div>
                        </div>

                        <div className="flex-1 p-5 border-l border-gray-100 flex flex-col relative">
                            <div className="flex justify-between items-center mb-4">
                                <div><h4 className="font-bold text-slate-700 text-xs flex items-center gap-2"><BarChart3 size={14} className="text-gray-400"/>{config.goalName}</h4><p className="text-[9px] text-gray-400 mt-0.5">{section.description}</p></div>
                                <div className="flex items-center gap-2"><span className="text-[10px] text-gray-400 font-bold bg-gray-50 px-2 py-1 rounded border border-gray-100">الحد الأقصى: {config.targetValue} {config.unit}</span></div>
                            </div>
                            <div className="flex-1 w-full min-h-[180px]" dir="ltr">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart data={chartData}>
                                        <CartesianGrid stroke="#f5f5f5" vertical={false} strokeDasharray="3 3"/><XAxis dataKey="name" tick={{fontSize: 9}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize: 9}} width={20} axisLine={false} tickLine={false}/><Tooltip contentStyle={{fontSize: '10px', borderRadius: '8px', border: 'none'}} /><ReferenceLine y={config.targetValue} stroke="red" strokeDasharray="3 3" />
                                        {section.chartType === 'line' ? <Line type="monotone" dataKey="count" stroke={section.colors.main} strokeWidth={3} dot={{r: 4, fill: 'white', strokeWidth: 2}} /> : <Bar dataKey="count" barSize={30} fill={section.colors.main} radius={[4,4,0,0]}>{chartData.map((entry: any, index: number) => <Cell key={`cell-${index}`} fill={entry.count > config.targetValue ? '#DC1D21' : section.colors.main} />)}</Bar>}
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="w-full lg:w-64 p-5 border-l border-gray-100 flex flex-col">
                            <h4 className="font-bold text-slate-700 text-xs flex items-center gap-2 mb-2"><PieIcon size={14} className="text-gray-400"/>تحليل الأسباب</h4>
                            <div className="flex-1 relative min-h-[160px]">
                                <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={rootCauseData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5} dataKey="value">{rootCauseData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none"><div className="text-center"><span className="block text-xl font-black text-slate-700">{currentValue}</span><span className="block text-[8px] text-gray-400 uppercase font-bold">Total</span></div></div>
                            </div>
                        </div>

                        <div className="w-full lg:w-80 p-5 bg-gray-50/50 flex flex-col">
                            <div className="flex justify-between items-center mb-3"><h4 className="font-bold text-slate-700 text-xs flex items-center gap-2"><CheckCircle2 size={14} className="text-gray-400"/>الإجراءات التصحيحية</h4><button onClick={() => handleAddAction(section.key)} className="text-[var(--primary)] hover:bg-[var(--primary-light)] p-1 rounded transition-colors"><Plus size={16}/></button></div>
                            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-2 max-h-[200px]">
                                {currentActions.map(action => (
                                    <div key={action.id} className="bg-white p-2.5 rounded-xl border border-gray-100 shadow-sm flex gap-2 group">
                                        <button onClick={() => toggleActionStatus(action.id)} className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center transition-colors shrink-0 ${action.status === 'Done' ? 'bg-green-50 border-green-500' : 'border-gray-300 hover:border-[var(--primary)]'}`}>{action.status === 'Done' && <Check size={10} className="text-white"/>}</button>
                                        <div className="flex-1 min-w-0"><p className={`text-[10px] font-bold leading-tight truncate ${action.status === 'Done' ? 'text-gray-400 line-through' : 'text-slate-700'}`}>{action.text}</p><div className="flex justify-between items-center mt-1"><div className="flex items-center gap-1 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100"><User size={8} className="text-gray-400"/><span className="text-[8px] text-gray-500 font-bold">{action.owner}</span></div><button onClick={() => handleDeleteAction(action.id)} className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={10}/></button></div></div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );

    return (
        <div className="max-w-[1800px] mx-auto pb-12 animate-fade-in space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-[32px] shadow-sm border border-gray-100 no-print">
                <div>
                    <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3"><TrendingUp size={32} className="text-[var(--primary)]" />التحسين المستمر (Continuous Improvement)</h1>
                    <p className="text-gray-400 font-bold mt-2 text-sm max-w-2xl leading-relaxed">منهجية الإدارة المرئية <span className="text-[var(--primary)] font-black">SQCDP</span> وسجل <span className="text-yellow-500 font-black">Kaizen</span> لمراقبة الأداء التشغيلي وضمان التطوير المستدام.</p>
                </div>
                <div className="bg-gray-50 p-1.5 rounded-xl flex items-center border border-gray-100 self-stretch md:self-auto overflow-x-auto">
                    <button onClick={() => setActiveTab('sqcdp')} className={`flex-1 px-6 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap ${activeTab === 'sqcdp' ? 'bg-white text-[var(--primary)] shadow-md shadow-purple-100' : 'text-gray-400 hover:text-gray-600'}`}><LayoutGrid size={16}/> لوحة SQCDP</button>
                    <button onClick={() => setActiveTab('kaizen')} className={`flex-1 px-6 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap ${activeTab === 'kaizen' ? 'bg-white text-[var(--primary)] shadow-md shadow-purple-100' : 'text-gray-400 hover:text-gray-600'}`}><Lightbulb size={16}/> سجل Kaizen</button>
                    <button onClick={() => setActiveTab('rca')} className={`flex-1 px-6 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap ${activeTab === 'rca' ? 'bg-white text-[var(--primary)] shadow-md shadow-purple-100' : 'text-gray-400 hover:text-gray-600'}`}><BrainCircuit size={16}/> تحليل السبب الجذري</button>
                    <button onClick={() => setActiveTab('goals')} className={`flex-1 px-6 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap ${activeTab === 'goals' ? 'bg-white text-[var(--primary)] shadow-md shadow-purple-100' : 'text-gray-400 hover:text-gray-600'}`}><Sliders size={16}/> أهداف التحسين</button>
                </div>
            </div>

            <div className="bg-[var(--primary-light)] border border-[var(--primary-border)] rounded-[24px] p-4 flex items-start gap-3 no-print">
                <Info size={20} className="text-[var(--primary)] mt-0.5 shrink-0" />
                <div>
                    <h4 className="font-bold text-[var(--primary)] text-sm">كيف تقرأ هذه اللوحة؟</h4>
                    <p className="text-xs text-slate-600 mt-1 font-medium leading-relaxed">تمثل المربعات أيام الشهر الحالي. <span className="text-red-600 font-bold">اللون الأحمر</span> يعني وجود حادث يتجاوز الحد المسموح، بينما <span className="text-green-600 font-bold">اللون الأخضر</span> يعني تحقيق الهدف. <span className="text-[var(--primary)] font-bold underline">اضغط على أي يوم لعرض قائمة الحوادث، ثم اضغط على الحادث لعرض تفاصيله الكاملة.</span></p>
                </div>
            </div>

            {activeTab === 'sqcdp' && renderSQCDPBoard()}

            {/* --- SQCDP Detailed Incidents Modal --- */}
            {selectedDayIncidents && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in no-print">
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col animate-in zoom-in-95">
                        <div className="p-6 border-b bg-[var(--primary-light)] flex justify-between items-center shrink-0">
                            <div>
                                <h3 className="font-black text-xl text-slate-800 flex items-center gap-2">
                                    <ListFilter size={24} className="text-[var(--primary)]" />
                                    حوادث يوم {selectedDayIncidents.day}
                                </h3>
                                <p className="text-xs font-bold text-gray-400 mt-0.5 mr-8">{formatDate(selectedDayIncidents.dateStr)}</p>
                            </div>
                            <button onClick={() => setSelectedDayIncidents(null)} className="p-2 bg-white rounded-full text-gray-400 hover:text-red-500 shadow-sm transition-colors"><X size={20}/></button>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                            {selectedDayIncidents.incidents.length > 0 ? (
                                <div className="space-y-4">
                                    {selectedDayIncidents.incidents.map((inc) => (
                                        <div 
                                            key={inc.id} 
                                            onClick={() => handleIncidentClick(inc)}
                                            className="bg-white border border-gray-100 rounded-2xl p-5 hover:border-[var(--primary-border)] hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 group"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm shrink-0 ${inc.notes === Priority.P1 ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-500'}`}>
                                                    <Hash size={20}/>
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="font-black text-slate-800">{inc.hassanTicketNo}</span>
                                                        <span className={`px-2 py-0.5 rounded text-[9px] font-black ${inc.notes === Priority.P1 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{inc.notes}</span>
                                                    </div>
                                                    <div className="flex items-center gap-3 text-[10px] text-gray-400 font-bold">
                                                        <span className="flex items-center gap-1"><Server size={12}/>{inc.mainSystem}</span>
                                                        <span className="flex items-center gap-1"><ActivityIcon size={12}/>{inc.status}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 text-[var(--primary)] text-xs font-black opacity-0 group-hover:opacity-100 transition-opacity">
                                                <span>عرض التفاصيل</span>
                                                <ArrowRight size={18}/>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-16 text-gray-300">
                                    <CheckCircle2 size={64} className="mx-auto mb-4 opacity-10" />
                                    <p className="font-black text-lg">لم يتم تسجيل أي حوادث في هذا اليوم</p>
                                    <p className="text-xs font-bold mt-1">الأنظمة تعمل بكفاءة تامة ✨</p>
                                </div>
                            )}
                        </div>
                        
                        <div className="p-4 bg-gray-50 border-t text-center shrink-0">
                            <button onClick={() => setSelectedDayIncidents(null)} className="px-10 py-2.5 bg-white border border-gray-200 rounded-xl font-bold text-sm text-gray-500 hover:bg-gray-100 transition-all">إغلاق</button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- Incident Detailed Report Modal --- */}
            {viewingIncident && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-fade-in overflow-y-auto">
                    <div className="flex flex-col items-center w-full max-w-[900px] my-10 relative">
                        {/* Modal Navigation Buttons */}
                        <div className="w-full flex justify-between items-center mb-6 no-print">
                            <button 
                                onClick={() => setViewingIncident(null)} 
                                className="bg-white/10 backdrop-blur-md text-white px-6 py-3 rounded-2xl hover:bg-white/20 flex items-center gap-2 font-bold text-sm transition-all border border-white/20"
                            >
                                <ArrowLeft size={18} /> العودة للقائمة
                            </button>
                            <div className="flex gap-3">
                                <button 
                                    onClick={handlePrint} 
                                    className="bg-[var(--primary)] text-white px-8 py-3 rounded-2xl shadow-xl shadow-purple-500/20 hover:bg-[var(--primary-hover)] flex items-center gap-2 font-bold text-sm transition-all"
                                >
                                    <Printer size={18} /> طباعة التقرير (PDF)
                                </button>
                                <button 
                                    onClick={() => setViewingIncident(null)} 
                                    className="bg-white text-slate-800 p-3 rounded-2xl hover:bg-gray-100 transition-all shadow-lg"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* A4 Report Wrapper */}
                        <div className="bg-white rounded-lg shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 duration-500">
                            <div 
                                style={{ 
                                    width: '100%', 
                                    height: reportScale < 1 ? `${1123 * reportScale}px` : 'auto', 
                                    display: 'flex', 
                                    justifyContent: 'center', 
                                    overflow: 'hidden', 
                                    direction: 'ltr' 
                                }}
                            >
                                <IncidentReport incident={viewingIncident} scale={reportScale} />
                            </div>
                        </div>
                        
                        <div className="mt-8 text-center no-print">
                            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">Incident Detailed View Protocol • (NEXORA ERP System)</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ContinuousImprovement;