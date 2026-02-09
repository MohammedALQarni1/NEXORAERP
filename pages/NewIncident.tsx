
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
    Send, Calendar, MapPin, User, Layers, FileText, ChevronDown, Check, 
    Clock, AlertTriangle, Timer, UserCheck, Server, CheckCircle2, X, 
    ArrowLeft, PlusCircle, Activity as ActivityIcon, Zap, Phone, 
    Search, Filter, MoreHorizontal, LayoutList, History, ArrowRight,
    Siren, ShieldAlert, WifiOff, Map, Info, HelpCircle, ShieldCheck,
    Radio, Hash, Users, GitBranch, BookOpen
} from 'lucide-react';
import { 
    EscalationLevel, Priority, ImpactLevel, UrgencyLevel, 
    IncidentStatus, Incident, ExemptionReason 
} from '../types';
import { useSettings } from '../contexts/SettingsContext';
import { useIncidents } from '../contexts/IncidentsContext';

const inputStyle = "w-full bg-white border border-gray-300 text-slate-700 rounded-xl px-4 py-3.5 focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all outline-none placeholder-gray-300 text-sm font-bold shadow-sm hover:border-gray-400 disabled:bg-gray-50 disabled:text-gray-400";
const labelStyle = "block text-sm font-bold text-gray-700 mb-2";

const CustomSelect = ({ label, name, value, options, placeholder, onChange, required, disabled }: any) => {
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClick = (e: any) => { if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setIsOpen(false); };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    return (
        <div className="mb-5" ref={wrapperRef}>
            <label className={labelStyle}>{label} {required && <span className="text-red-500">*</span>}</label>
            <div className={`${inputStyle} flex items-center justify-between relative select-none ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`} onClick={() => !disabled && setIsOpen(!isOpen)}>
                <span className={`${!value ? "text-gray-400 font-normal" : "text-slate-700"} truncate`}>{value || placeholder}</span>
                <ChevronDown className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[var(--primary)]' : ''}`} size={20} />
                {isOpen && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-100 rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
                        <ul className="py-1">
                            {options.map((opt: string) => (
                                <li key={opt} onClick={(e) => { e.stopPropagation(); onChange(name, opt); setIsOpen(false); }} className={`px-4 py-3 text-sm font-bold border-b border-gray-50 last:border-0 hover:bg-[var(--primary-light)] hover:text-[var(--primary)] transition-colors cursor-pointer flex justify-between items-center ${value === opt ? 'bg-[var(--primary-light)] text-[var(--primary)]' : 'text-slate-600'}`}>{opt}{value === opt && <Check size={16} />}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};

const NewIncident: React.FC<{ setCurrentPage?: (p: string) => void }> = ({ setCurrentPage }) => {
    const { settings, getName, getLocationDisplayName, calculatePriority, t, formatDate } = useSettings();
    const { addIncident, incidents } = useIncidents();
    
    const [isCreateMode, setIsCreateMode] = useState(false);

    const [formData, setFormData] = useState({
        hassanTicketNo: '', reportDate: '', reportTime: '',
        mainSystem: '', subSystem: '', serviceName: '',
        description: '', sector: '', location: '',
        impact: '', urgency: '', priority: Priority.P4,
        reporterName: '', reporterPhone: '',
        incidentType: 'تقني', 
        outageType: 'جزئي',
        receptionChannel: '',
        hassanExternalNo: '',
        isRemoteLocation: false,
        exemptionReason: ExemptionReason.None,
        escalationLevel: '',
        responsibleEntity: ''
    });

    const [showSuccess, setShowSuccess] = useState(false);

    const mainSystems = useMemo(() => settings.systems.map(s => getName(s.name)), [settings.systems, settings.language]);
    const subSystems = useMemo(() => {
        const sys = settings.systems.find(s => getName(s.name) === formData.mainSystem);
        return sys ? sys.subSystems.map(sb => getName(sb.name)) : [];
    }, [formData.mainSystem, settings.language, settings.systems]);

    // حساب الخدمات المرتبطة بالنظام الفرعي المختار
    const services = useMemo(() => {
        const sys = settings.systems.find(s => getName(s.name) === formData.mainSystem);
        if (!sys) return [];
        const sub = sys.subSystems.find(sb => getName(sb.name) === formData.subSystem);
        return sub ? sub.services.map(srv => getName(srv.name)) : [];
    }, [formData.mainSystem, formData.subSystem, settings.language, settings.systems]);
    
    const sectors = useMemo(() => settings.sectors.map(s => getName(s.name)), [settings.sectors, settings.language]);
    const locations = useMemo(() => {
        const sec = settings.sectors.find(s => getName(s.name) === formData.sector);
        return sec ? settings.locations.filter(l => l.sectorId === sec.id).map(l => getLocationDisplayName(l)) : [];
    }, [formData.sector, settings.language, settings.locations, settings.sectors]);

    // حساب مستويات التصعيد وفرق العمل المرتبطة بها
    const escalationOptions = useMemo(() => settings.escalationLevels.map(e => getName(e.name)), [settings.escalationLevels, settings.language]);
    const teamOptions = useMemo(() => {
        const level = settings.escalationLevels.find(e => getName(e.name) === formData.escalationLevel);
        return level ? settings.teams.filter(t => t.escalationLevelId === level.id).map(t => getName(t.name)) : [];
    }, [formData.escalationLevel, settings.teams, settings.escalationLevels, settings.language]);

    useEffect(() => {
        const now = new Date();
        setFormData(prev => ({
            ...prev,
            hassanTicketNo: `INC-${Math.floor(10000 + Math.random() * 90000)}`,
            reportDate: now.toISOString().split('T')[0],
            reportTime: now.toTimeString().substring(0, 5)
        }));
    }, [isCreateMode]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleDropdownChange = (name: string, value: string) => {
        setFormData(prev => {
            const newData = { ...prev, [name]: value };
            
            if (name === 'impact' || name === 'urgency') {
                const newImpact = name === 'impact' ? value : prev.impact;
                const newUrgency = name === 'urgency' ? value : prev.urgency;
                if (newImpact && newUrgency) {
                    newData.priority = calculatePriority(newImpact as ImpactLevel, newUrgency as UrgencyLevel);
                }
            }

            if (name === 'mainSystem') { newData.subSystem = ''; newData.serviceName = ''; }
            else if (name === 'subSystem') { newData.serviceName = ''; } // تصفير الخدمة عند تغيير النظام الفرعي
            else if (name === 'sector') { newData.location = ''; }
            
            // إعادة تعيين الجهة عند تغيير مستوى التصعيد
            if (name === 'escalationLevel') { newData.responsibleEntity = ''; }

            // إعادة تعيين رقم البلاغ الخارجي إذا تغيرت القناة عن "بلاغ حسن"
            if (name === 'receptionChannel' && value !== 'بلاغ حسن') {
                newData.hassanExternalNo = '';
            }

            return newData;
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const newIncident: Incident = {
            id: Date.now().toString(),
            hassanTicketNo: formData.hassanTicketNo,
            reportDate: formData.reportDate,
            reportTime: formData.reportTime,
            mainSystem: formData.mainSystem,
            subSystem: formData.subSystem,
            serviceName: formData.serviceName || 'خدمة عامة',
            description: formData.description,
            reporterName: formData.reporterName,
            reporterPhone: formData.reporterPhone,
            outageType: formData.outageType as any,
            location: formData.location,
            sector: formData.sector,
            isRemoteLocation: formData.isRemoteLocation,
            incidentType: formData.incidentType as any,
            exemptionReason: formData.exemptionReason as ExemptionReason,
            escalationLevel: (settings.escalationLevels.find(e => getName(e.name) === formData.escalationLevel)?.code as EscalationLevel) || EscalationLevel.None,
            affectedServices: '',
            requestType: 'حادث',
            closureActionType: '',
            status: IncidentStatus.Open,
            notes: formData.priority,
            impact: formData.impact as ImpactLevel,
            urgency: formData.urgency as UrgencyLevel,
            priority: formData.priority,
            responsibleEntity: formData.responsibleEntity || 'فريق الدعم الداخلي',
            createdBy: 'م. محمد القرني',
            lastUpdatedBy: 'م. محمد القرني',
            lastUpdateAction: 'إنشاء بلاغ جديد'
        };

        addIncident(newIncident);
        setShowSuccess(true);
    };

    const handleBackToList = () => {
        setIsCreateMode(false);
        setShowSuccess(false);
    };

    if (!isCreateMode) {
        return (
            <div className="max-w-7xl mx-auto pb-12 animate-fade-in space-y-8">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div>
                        <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3">
                            <Layers size={32} className="text-[var(--primary)]" />
                            إدارة الحوادث (Incident Management)
                        </h1>
                        <p className="text-gray-400 font-bold mt-2 text-sm max-w-xl">
                            البوابة الموحدة لتسجيل البلاغات التقنية والتشغيلية ومتابعة جودة التنفيذ.
                        </p>
                    </div>
                </div>

                <div 
                    onClick={() => setIsCreateMode(true)}
                    className="bg-gradient-to-r from-[var(--primary)] to-[var(--primary-hover)] p-8 rounded-[32px] shadow-xl shadow-[var(--primary)]/20 cursor-pointer group relative overflow-hidden transition-all hover:scale-[1.01]"
                >
                    <div className="absolute right-0 top-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:opacity-10 transition-opacity"></div>
                    <div className="relative z-10 flex items-center justify-between">
                        <div className="flex items-center gap-6">
                            <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-white border border-white/20 shadow-inner group-hover:rotate-12 transition-transform duration-500">
                                <PlusCircle size={32} />
                            </div>
                            <div className="text-white">
                                <h2 className="text-2xl font-black mb-1">تسجيل بلاغ حادث جديد</h2>
                                <p className="text-white/80 font-medium text-sm">ابدأ عملية التوثيق الفني للحادث وتصنيفه حسب معايير SLA</p>
                            </div>
                        </div>
                        <div className="bg-white text-[var(--primary)] px-6 py-3 rounded-xl font-black text-sm shadow-lg group-hover:bg-white/90 transition-colors flex items-center gap-2">
                            فتح النموذج <ArrowLeft size={18} />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
                        <div className="flex items-center gap-2">
                            <History size={20} className="text-slate-400" />
                            <h3 className="font-black text-slate-800">أحدث البلاغات المسجلة</h3>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-right">
                            <thead className="bg-gray-50 text-[10px] uppercase text-gray-400 font-black tracking-wider">
                                <tr>
                                    <th className="px-6 py-4">رقم البلاغ</th>
                                    <th className="px-6 py-4">النظام</th>
                                    <th className="px-6 py-4">التاريخ</th>
                                    <th className="px-6 py-4">الأهمية</th>
                                    <th className="px-6 py-4">الحالة</th>
                                    <th className="px-6 py-4">الموقع</th>
                                    <th className="px-6 py-4 text-center">خيارات</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {incidents.slice(0, 8).map((inc) => (
                                    <tr key={inc.id} className="hover:bg-gray-50/80 transition-colors group">
                                        <td className="px-6 py-4 font-black text-slate-700">{inc.hassanTicketNo}</td>
                                        <td className="px-6 py-4">
                                            <span className="text-xs font-bold text-gray-600">{inc.mainSystem}</span>
                                        </td>
                                        <td className="px-6 py-4 text-xs font-bold text-gray-500" dir="ltr">{formatDate(inc.reportDate)}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
                                                inc.notes === Priority.P1 ? 'bg-red-50 text-red-600 border border-red-100' :
                                                inc.notes === Priority.P2 ? 'bg-orange-50 text-orange-600 border border-orange-100' :
                                                'bg-blue-50 text-blue-600 border border-blue-100'
                                            }`}>
                                                {inc.notes?.split(' -')[0] || 'P3'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black ${
                                                inc.status === IncidentStatus.Closed ? 'bg-green-50 text-green-600' :
                                                inc.status === IncidentStatus.Open ? 'bg-purple-50 text-purple-600' :
                                                'bg-gray-100 text-gray-600'
                                            }`}>
                                                {inc.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-xs font-bold text-gray-500">{inc.location}</td>
                                        <td className="px-6 py-4 text-center">
                                            <button className="text-gray-300 hover:text-[var(--primary)] transition-colors">
                                                <MoreHorizontal size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto pb-12 animate-fade-in">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <button onClick={handleBackToList} className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border text-gray-400 hover:text-[var(--primary)] hover:border-[var(--primary)] transition-all shadow-sm">
                        <ArrowRight size={20} />
                    </button>
                    <div>
                        <h1 className="text-3xl font-black text-slate-800">تسجيل بلاغ حادث جديد</h1>
                        <p className="text-gray-400 font-bold mt-1">يرجى استيفاء كافة البيانات الفنية والتشغيلية الموضحة أدناه</p>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    {/* Reporter Data */}
                    <div className="bg-white rounded-3xl p-8 border shadow-sm space-y-6">
                        <div className="flex items-center gap-2 border-r-4 border-[var(--primary)] pr-3 mb-6">
                            <UserCheck size={20} className="text-[var(--primary)]"/>
                            <h3 className="font-black text-slate-800 text-lg">بيانات المبلّغ</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className={labelStyle}>اسم المبلّغ</label>
                                <div className="relative">
                                    <User className="absolute right-4 top-4 text-gray-300" size={18}/>
                                    <input type="text" name="reporterName" value={formData.reporterName} onChange={handleInputChange} className={`${inputStyle} pr-12`} placeholder="الاسم الرباعي..." required />
                                </div>
                            </div>
                            <div>
                                <label className={labelStyle}>رقم الجوال</label>
                                <div className="relative">
                                    <Phone className="absolute right-4 top-4 text-gray-300" size={18}/>
                                    <input type="tel" name="reporterPhone" value={formData.reporterPhone} onChange={handleInputChange} className={`${inputStyle} pr-12`} placeholder="05xxxxxxxx" required />
                                </div>
                            </div>
                            
                            <CustomSelect 
                                label="قناة استقبال الحادث" 
                                name="receptionChannel" 
                                value={formData.receptionChannel} 
                                options={["اتصال هاتفي", "بريد إلكتروني", "بلاغ حسن", "المراقبة الذاتية", "أخرى"]} 
                                onChange={handleDropdownChange} 
                                required 
                            />

                            {formData.receptionChannel === 'بلاغ حسن' && (
                                <div className="animate-in slide-in-from-top-2 duration-300">
                                    <label className={labelStyle}>رقم بلاغ حسن</label>
                                    <div className="relative">
                                        <Hash className="absolute right-4 top-4 text-[var(--primary)]" size={18}/>
                                        <input 
                                            type="text" 
                                            name="hassanExternalNo" 
                                            value={formData.hassanExternalNo} 
                                            onChange={handleInputChange} 
                                            className={`${inputStyle} pr-12 border-[var(--primary)] ring-2 ring-[var(--primary-light)]`} 
                                            placeholder="أدخل رقم البلاغ..." 
                                            required 
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Technical Classification */}
                    <div className="bg-white rounded-3xl p-8 border shadow-sm space-y-6">
                        <div className="flex items-center gap-2 border-r-4 border-[var(--primary)] pr-3 mb-6">
                            <Server size={20} className="text-[var(--primary)]"/>
                            <h3 className="font-black text-slate-800 text-lg">التصنيف الفني للنظام</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <CustomSelect label="النظام الرئيسي" value={formData.mainSystem} options={mainSystems} onChange={handleDropdownChange} name="mainSystem" required />
                            <CustomSelect label="النظام الفرعي" value={formData.subSystem} options={subSystems} onChange={handleDropdownChange} name="subSystem" disabled={!formData.mainSystem} required />
                            
                            <CustomSelect 
                                label="اسم الخدمة" 
                                name="serviceName" 
                                value={formData.serviceName} 
                                options={services} 
                                onChange={handleDropdownChange} 
                                disabled={!formData.subSystem} 
                                required 
                            />
                        </div>
                    </div>

                    {/* Incident Escalation (New Section) */}
                    <div className="bg-white rounded-3xl p-8 border shadow-sm space-y-6">
                        <div className="flex items-center gap-2 border-r-4 border-[var(--primary)] pr-3 mb-6">
                            <GitBranch size={20} className="text-[var(--primary)]"/>
                            <h3 className="font-black text-slate-800 text-lg">تصعيد الحادث</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <CustomSelect 
                                label="مستوى التصعيد (المستوى)" 
                                name="escalationLevel" 
                                value={formData.escalationLevel} 
                                options={escalationOptions} 
                                onChange={handleDropdownChange} 
                                required 
                            />
                            <CustomSelect 
                                label="الجهة (فريق العمل)" 
                                name="responsibleEntity" 
                                value={formData.responsibleEntity} 
                                options={teamOptions} 
                                onChange={handleDropdownChange} 
                                disabled={!formData.escalationLevel} 
                                required 
                            />
                        </div>
                    </div>

                    {/* Location Details */}
                    <div className="bg-white rounded-3xl p-8 border shadow-sm space-y-6">
                        <div className="flex items-center gap-2 border-r-4 border-[var(--primary)] pr-3 mb-6">
                            <MapPin size={20} className="text-[var(--primary)]"/>
                            <h3 className="font-black text-slate-800 text-lg">تفاصيل الموقع والأثر التشغيلي</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <CustomSelect label="القطاع" value={formData.sector} options={sectors} onChange={handleDropdownChange} name="sector" required />
                            <CustomSelect label="الموقع" value={formData.location} options={locations} onChange={handleDropdownChange} name="location" disabled={!formData.sector} required />
                            
                            <div className="flex flex-col justify-center">
                                <label className="flex items-center gap-3 cursor-pointer group p-2">
                                    <div 
                                        onClick={() => setFormData(p => ({...p, isRemoteLocation: !p.isRemoteLocation}))}
                                        className={`w-12 h-6 rounded-full transition-all relative ${formData.isRemoteLocation ? 'bg-[var(--primary)]' : 'bg-gray-200'}`}
                                    >
                                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${formData.isRemoteLocation ? 'right-7' : 'right-1'}`}></div>
                                    </div>
                                    <span className="text-sm font-bold text-slate-700">موقع نائي (Remote Location)</span>
                                </label>
                                <p className="text-[10px] text-gray-400 font-bold mr-14 leading-tight">يتم مراعاة الوقت الإضافي للمواقع النائية حسب سياسة SLA.</p>
                            </div>
                        </div>
                    </div>

                    {/* Description */}
                    <div className="bg-white rounded-3xl p-8 border shadow-sm space-y-4">
                        <div className="flex items-center gap-2 border-r-4 border-[var(--primary)] pr-3 mb-4">
                            <FileText size={16} className="text-[var(--primary)]"/>
                            <h3 className="font-black text-slate-800 text-lg">وصف الحادث</h3>
                        </div>
                        <textarea 
                            required 
                            className={`${inputStyle} h-40 resize-none leading-relaxed text-sm`} 
                            placeholder="اشرح المشكلة بالتفصيل، أي ملاحظات أولية قد تساعد فريق الدعم..." 
                            name="description" 
                            value={formData.description} 
                            onChange={handleInputChange}
                        ></textarea>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* SLA Sidebar with GUIDANCE */}
                    <div className="bg-white rounded-3xl p-8 border shadow-sm space-y-6">
                        <div className="flex items-center gap-2 border-r-4 border-[var(--primary)] pr-3 mb-6">
                            <ShieldAlert size={20} className="text-[var(--primary)]"/>
                            <h3 className="font-black text-slate-800">مصفوفة الأهمية (Priority Matrix)</h3>
                        </div>

                        {/* Impact Guide */}
                        <div className="space-y-3">
                            <CustomSelect label="مستوى التأثير (Impact)" name="impact" value={formData.impact} options={Object.values(ImpactLevel)} onChange={handleDropdownChange} required />
                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-1 h-full bg-indigo-500"></div>
                                <p className="text-[10px] font-black text-indigo-700 uppercase mb-3 flex items-center gap-2">
                                    <BookOpen size={12}/> معيار تحديد التأثير (Impact)
                                </p>
                                <p className="text-[10px] text-gray-500 mb-3 leading-relaxed font-medium">
                                    يُقاس التأثير بناءً على نطاق الضرر على العمليات أو عدد المستخدمين المتأثرين (ITIL V4):
                                </p>
                                <ul className="space-y-2.5">
                                    <li className="text-[10px] text-slate-700 font-bold flex gap-2 items-start">
                                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0"></span>
                                        <span><span className="text-red-600 underline">شامل (High/Critical):</span> توقف كامل للمنظمة، خطر على الأرواح/السلامة، أو خسارة مالية جسيمة.</span>
                                    </li>
                                    <li className="text-[10px] text-slate-700 font-bold flex gap-2 items-start">
                                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 shrink-0"></span>
                                        <span><span className="text-orange-600 underline">كبير (Significant):</span> توقف إدارة كاملة أو خدمة حيوية، انخفاض شديد في الأداء.</span>
                                    </li>
                                    <li className="text-[10px] text-slate-700 font-bold flex gap-2 items-start">
                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0"></span>
                                        <span><span className="text-blue-600 underline">محدود (Minor):</span> تأثير على فرد واحد، أو عطل لا يوقف سير العمل الأساسي.</span>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        {/* Urgency Guide */}
                        <div className="space-y-3">
                            <CustomSelect label="مستوى الإلحاح (Urgency)" name="urgency" value={formData.urgency} options={Object.values(UrgencyLevel)} onChange={handleDropdownChange} required />
                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-1 h-full bg-emerald-500"></div>
                                <p className="text-[10px] font-black text-emerald-700 uppercase mb-3 flex items-center gap-2">
                                    <Clock size={12}/> معيار تحديد الإلحاح (Urgency)
                                </p>
                                <p className="text-[10px] text-gray-500 mb-3 leading-relaxed font-medium">
                                    يُقاس الإلحاح بناءً على السرعة المطلوبة للحل وتوفر البدائل (Workarounds):
                                </p>
                                <ul className="space-y-2.5">
                                    <li className="text-[10px] text-slate-700 font-bold flex gap-2 items-start">
                                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0"></span>
                                        <span><span className="text-red-600 underline">فوري (Critical):</span> الخدمة متوقفة ولا يوجد بديل، يجب الحل فوراً لتفادي كوارث.</span>
                                    </li>
                                    <li className="text-[10px] text-slate-700 font-bold flex gap-2 items-start">
                                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 shrink-0"></span>
                                        <span><span className="text-orange-600 underline">عالي (High):</span> الخدمة متأثرة بشدة، البديل صعب أو مكلف، الموعد النهائي قريب.</span>
                                    </li>
                                    <li className="text-[10px] text-slate-700 font-bold flex gap-2 items-start">
                                        <span className="w-1.5 h-1.5 rounded-full bg-gray-400 mt-1.5 shrink-0"></span>
                                        <span><span className="text-gray-600 underline">منخفض (Low):</span> المشكلة لا تعيق العمل حالياً، أو يوجد حل بديل مريح (طلب مجدول).</span>
                                    </li>
                                </ul>
                            </div>
                        </div>
                        
                        <div className={`p-6 rounded-3xl border-2 flex flex-col gap-3 transition-all relative overflow-hidden ${
                            formData.priority === Priority.P1 ? 'bg-red-50 border-red-200' :
                            formData.priority === Priority.P2 ? 'bg-orange-50 border-orange-200' :
                            formData.priority === Priority.P3 ? 'bg-blue-50 border-blue-200' :
                            'bg-gray-50 border-gray-200'
                        }`}>
                            <div className="flex justify-between items-start">
                                <div>
                                    <span className="text-[10px] font-black uppercase tracking-widest opacity-60 block mb-1">الأولوية المعتمدة (SLA Target)</span>
                                    <span className={`font-black text-2xl tracking-tighter ${
                                        formData.priority === Priority.P1 ? 'text-red-700' :
                                        formData.priority === Priority.P2 ? 'text-orange-700' :
                                        formData.priority === Priority.P3 ? 'text-blue-700' :
                                        'text-gray-700'
                                    }`}>{formData.priority}</span>
                                </div>
                                <ShieldCheck size={32} className={`opacity-20 ${
                                    formData.priority === Priority.P1 ? 'text-red-500' :
                                    formData.priority === Priority.P2 ? 'text-orange-500' :
                                    'text-blue-500'
                                }`} />
                            </div>
                            
                            <div className="mt-2 pt-3 border-t border-black/5 space-y-3">
                                {formData.priority === Priority.P1 && (
                                    <>
                                        <div className="flex items-start gap-2">
                                            <Siren size={14} className="text-red-600 mt-0.5 shrink-0" />
                                            <div>
                                                <p className="text-[10px] font-black text-red-800 uppercase mb-0.5">التصرف المطلوب (Action)</p>
                                                <p className="text-[10px] text-red-700 font-bold leading-tight">تفعيل غرفة الطوارئ فوراً، إبلاغ الإدارة العليا، العمل مستمر 24/7 حتى الحل.</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <Timer size={14} className="text-red-600 mt-0.5 shrink-0" />
                                            <div>
                                                <p className="text-[10px] font-black text-red-800 uppercase mb-0.5">اتفاقية مستوى الخدمة (SLA)</p>
                                                <p className="text-[10px] text-red-700 font-bold leading-tight">الاستجابة: 15 دقيقة | الحل النهائي: 4 ساعات</p>
                                            </div>
                                        </div>
                                    </>
                                )}
                                {formData.priority === Priority.P2 && (
                                    <>
                                        <div className="flex items-start gap-2">
                                            <AlertTriangle size={14} className="text-orange-600 mt-0.5 shrink-0" />
                                            <div>
                                                <p className="text-[10px] font-black text-orange-800 uppercase mb-0.5">التصرف المطلوب (Action)</p>
                                                <p className="text-[10px] text-orange-700 font-bold leading-tight">إسناد فوري لكبار الفنيين، متابعة دقيقة من مشرف الفترة كل ساعة.</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <Timer size={14} className="text-orange-600 mt-0.5 shrink-0" />
                                            <div>
                                                <p className="text-[10px] font-black text-orange-800 uppercase mb-0.5">اتفاقية مستوى الخدمة (SLA)</p>
                                                <p className="text-[10px] text-orange-700 font-bold leading-tight">الاستجابة: 30 دقيقة | الحل النهائي: 8 ساعات</p>
                                            </div>
                                        </div>
                                    </>
                                )}
                                {formData.priority === Priority.P3 && (
                                    <>
                                        <div className="flex items-start gap-2">
                                            <Info size={14} className="text-blue-600 mt-0.5 shrink-0" />
                                            <div>
                                                <p className="text-[10px] font-black text-blue-800 uppercase mb-0.5">التصرف المطلوب (Action)</p>
                                                <p className="text-[10px] text-blue-700 font-bold leading-tight">معالجة اعتيادية حسب الدور، يمكن استخدام حلول مؤقتة.</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <Timer size={14} className="text-blue-600 mt-0.5 shrink-0" />
                                            <div>
                                                <p className="text-[10px] font-black text-blue-800 uppercase mb-0.5">اتفاقية مستوى الخدمة (SLA)</p>
                                                <p className="text-[10px] text-blue-700 font-bold leading-tight">الاستجابة: 2 ساعة | الحل النهائي: 24 ساعة</p>
                                            </div>
                                        </div>
                                    </>
                                )}
                                {formData.priority === Priority.P4 && (
                                    <>
                                        <div className="flex items-start gap-2">
                                            <Calendar size={14} className="text-gray-500 mt-0.5 shrink-0" />
                                            <div>
                                                <p className="text-[10px] font-black text-gray-700 uppercase mb-0.5">التصرف المطلوب (Action)</p>
                                                <p className="text-[10px] text-gray-600 font-bold leading-tight">جدولة ضمن خطة الصيانة القادمة أو التحديثات الدورية.</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <Timer size={14} className="text-gray-500 mt-0.5 shrink-0" />
                                            <div>
                                                <p className="text-[10px] font-black text-gray-700 uppercase mb-0.5">اتفاقية مستوى الخدمة (SLA)</p>
                                                <p className="text-[10px] text-gray-600 font-bold leading-tight">الاستجابة: 4 ساعات | الحل النهائي: 3 أيام عمل</p>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="bg-[var(--primary)] text-white p-8 rounded-3xl shadow-xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-full bg-white/5 opacity-10 blur-2xl"></div>
                        <h3 className="font-black text-lg mb-6 flex items-center gap-2 relative z-10"><Clock size={20}/> توقيت تسجيل البلاغ</h3>
                        <div className="space-y-4 relative z-10">
                            <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/20 flex items-center justify-between">
                                <span className="text-[10px] font-bold opacity-70">تاريخ النظام</span>
                                <span className="font-black text-sm" dir="ltr">{formData.reportDate}</span>
                            </div>
                            <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/20 flex items-center justify-between">
                                <span className="text-[10px] font-bold opacity-70">وقت النظام</span>
                                <span className="font-black text-sm" dir="ltr">{formData.reportTime}</span>
                            </div>
                        </div>
                    </div>

                    <button type="submit" className="w-full bg-[var(--primary)] text-white py-5 rounded-2xl font-black shadow-xl shadow-[var(--primary)]/20 hover:bg-[var(--primary-hover)] transition-all flex items-center justify-center gap-3 text-lg group active:scale-95">
                        <Send size={20} className="group-hover:translate-x-[-4px] transition-transform" /> رفع الحادث
                    </button>
                </div>
            </form>

            {showSuccess && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-fade-in">
                    <div className="bg-white rounded-[40px] p-10 text-center max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-500 border border-gray-100">
                        <div className="w-24 h-24 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner"><CheckCircle2 size={56} strokeWidth={3}/></div>
                        <h3 className="text-2xl font-black text-slate-800 mb-2">تم تسجيل الحادث بنجاح</h3>
                        <p className="text-gray-400 font-bold mb-10 leading-relaxed px-4">تم حفظ البلاغ رقم <span className="text-[var(--primary)]">{formData.hassanTicketNo}</span> وتوجيهه آلياً لجهة الاختصاص للمعالجة.</p>
                        <button onClick={handleBackToList} className="w-full bg-slate-800 text-white py-5 rounded-2xl font-black hover:bg-slate-700 transition-all shadow-lg">العودة لمركز الإدارة</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NewIncident;
