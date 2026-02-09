
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { EscalationLevel, Incident, Priority, IncidentStatus } from '../types';
import { useSettings } from '../contexts/SettingsContext';
import { useIncidents } from '../contexts/IncidentsContext';
import { DateInput } from '../components/FormElements';
import { 
    Save, AlertCircle, UploadCloud, FileText, CalendarClock, MapPin, 
    LayoutGrid, Clock, ChevronDown, Check, Timer, User, Server, 
    Info, LayoutList, CheckCircle2, Calendar, ArrowRight, SendHorizontal,
    Phone, ShieldAlert, Zap, Layers, HardDrive, Briefcase, Hash, PenTool, X, ChevronUp, Construction, FileWarning, Paperclip, UserCheck, 
    History, Activity, ClipboardList, CheckCircle, RefreshCcw, SaveAll, ArrowLeft, Send, UserCircle2, BadgeCheck, Activity as ActivityIcon, Lightbulb,
    PhoneCall, Contact2, Share2, Lock, Trash2, Plus, AlertOctagon, MoreVertical, Filter
} from 'lucide-react';

// --- Styles Constants ---
const inputContainerStyle = "mb-5";
const labelStyle = "block text-right font-bold text-slate-600 mb-2 text-sm";
const mandatoryLabelStyle = "block text-right font-bold text-slate-600 mb-2 text-sm after:content-['*'] after:mr-1 after:text-red-500";
const inputStyle = "w-full bg-white border border-gray-300 text-slate-700 rounded-xl px-4 py-3.5 focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all outline-none placeholder-gray-300 text-sm font-medium shadow-sm hover:border-gray-400 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed";

// --- Sub-Component: Custom Dropdown ---
const CustomSelect = ({ label, name, value, options, placeholder, onChange, required = false, disabled = false }: any) => {
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        function handleClickOutside(event: any) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setIsOpen(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [wrapperRef]);

    return (
        <div className="inputContainerStyle" ref={wrapperRef}>
            <label className={required ? mandatoryLabelStyle : labelStyle}>{label}</label>
            <div 
                className={`${inputStyle} flex items-center justify-between relative select-none ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`} 
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <span className={!value ? "text-gray-300" : "text-slate-700"}>{value || placeholder}</span>
                <ChevronDown className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[var(--primary)]' : ''}`} size={20} />
                {isOpen && !disabled && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-100 rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
                        <ul className="py-1">
                            {options.map((opt: string) => (
                                <li key={opt} onClick={(e) => { e.stopPropagation(); onChange(name, opt); setIsOpen(false); }} className={`px-4 py-3 text-sm font-medium border-b border-gray-50 last:border-0 hover:bg-[var(--primary-light)] hover:text-[var(--primary)] transition-colors cursor-pointer flex justify-between items-center ${value === opt ? 'bg-[var(--primary-light)] text-[var(--primary)]' : 'text-slate-600'}`}>{opt}{value === opt && <Check size={16} />}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};

// --- Sub-Component: Read Only Field ---
const ReadOnlyField = ({ label, value, icon, className = "", highlight = false }: { label: string, value: string | undefined, icon?: React.ReactNode, className?: string, highlight?: boolean }) => (
    <div className={`p-4 rounded-2xl border transition-all ${highlight ? 'bg-[var(--primary-light)] border-[var(--primary-border)] shadow-sm' : 'bg-gray-50/50 border-gray-100/50 hover:bg-white hover:border-[var(--primary-border)]'} ${className}`}>
        <div className="flex items-center gap-2 mb-1.5">
            {icon && <span className={`${highlight ? 'text-[var(--primary)]' : 'text-gray-400'} opacity-80 shrink-0`}>{icon}</span>}
            <span className={`text-[10px] font-black uppercase tracking-wider ${highlight ? 'text-[var(--primary)]' : 'text-gray-400'}`}>{label}</span>
        </div>
        <p className={`text-sm font-black break-words leading-tight ${highlight ? 'text-[var(--primary)]' : 'text-slate-700'}`}>{value || '-'}</p>
    </div>
);

interface ContractorFormData extends Partial<Incident> {
    expectedCompletionDate?: string;
    expectedCompletionTime?: string;
    responseDate?: string;
    responseTime?: string;
    attachmentName?: string;
}

const ContractorPortal: React.FC = () => {
    const { settings, calculateBusinessDate, formatDate } = useSettings();
    const { incidents, updateIncident } = useIncidents();
    
    // --- Logic Update: Filter for any Assigned Incident (Not just L3) ---
    // In a real app, this would filter by `currentUser.teamId` or `currentUser.roleId`.
    // Here we show all incidents that have been assigned to *some* entity to simulate the "My Team's Tasks" view.
    const tickets = useMemo(() => incidents.filter(i => i.responsibleEntity && i.responsibleEntity.trim() !== ''), [incidents]);
    
    const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
    const [formData, setFormData] = useState<ContractorFormData>({});
    const [filterMode, setFilterMode] = useState<'all' | 'open' | 'closed'>('open');
    const [isFormVisible, setIsFormVisible] = useState(false);
    const [isResponseRecorded, setIsResponseRecorded] = useState(false);
    const [lastSaved, setLastSaved] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // --- Activity Log State ---
    const [activityLog, setActivityLog] = useState<{time: string, text: string}[]>([]);
    const [currentActivity, setCurrentActivity] = useState({ text: '', time: '' });

    const currentContractorUser = "م. خالد القحطاني - أخصائي الدعم الميداني";

    const filteredTickets = useMemo(() => {
        return tickets.filter(ticket => {
            if (filterMode === 'open') return ticket.status !== IncidentStatus.Closed;
            if (filterMode === 'closed') return ticket.status === IncidentStatus.Closed;
            return true;
        });
    }, [tickets, filterMode]);

    const calculateDelayDays = (reportDate: string) => {
        const start = new Date(reportDate);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - start.getTime());
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    };

    const handleSelectTicket = (ticket: Incident) => {
        setSelectedTicketId(ticket.id);
        setIsFormVisible(false);
        setIsResponseRecorded(!!ticket.escalationDate && ticket.escalationDate !== '');
        setLastSaved(null);

        // Parse activities log
        const rawActivities = ticket.solutionActivities || '';
        const parsedLog = rawActivities.split('\n')
            .filter(l => l.trim())
            .map(l => {
                const separator = ' - ';
                const idx = l.indexOf(separator);
                if (idx !== -1) {
                    return { time: l.substring(0, idx), text: l.substring(idx + separator.length) };
                }
                return { time: '', text: l };
            });
        setActivityLog(parsedLog);
        setCurrentActivity({ text: '', time: '' });

        setFormData({
            contractorTicketNo: ticket.contractorTicketNo || '',
            affectedServices: ticket.affectedServices || '',
            requestType: ticket.requestType,
            closureActionType: ticket.closureActionType || '',
            relatedProcedureNo: ticket.relatedProcedureNo || '',
            solutionActivities: ticket.solutionActivities || '',
            rootCause: ticket.rootCause || '',
            expectedCompletionDate: ticket.closureDate || '', 
            expectedCompletionTime: '',
            responseDate: ticket.escalationDate || ticket.reportDate, 
            responseTime: ticket.escalationTime || ticket.reportTime,
            lastUpdatedBy: ticket.lastUpdatedBy || '',
            respondedBy: ticket.respondedBy || '',
            attachmentName: ticket.attachmentName || '' // Populate attachment name if exists
        });
    };

    const handleRecordResponse = () => {
        if (!selectedTicketId) return;
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const timeStr = now.toTimeString().substring(0, 5);
        
        setFormData(prev => ({
            ...prev,
            responseDate: dateStr,
            responseTime: timeStr,
            lastUpdatedBy: currentContractorUser,
            respondedBy: currentContractorUser
        }));
        setIsResponseRecorded(true);

        updateIncident(selectedTicketId, {
            escalationDate: dateStr,
            escalationTime: timeStr,
            lastUpdatedBy: currentContractorUser,
            respondedBy: currentContractorUser,
            lastUpdateAction: "تسجيل الاستجابة الفنية الرسمية"
        });

        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.volume = 0.2;
        audio.play().catch(() => {});
    };

    const handleUpdateClick = () => {
        if (!isResponseRecorded && selectedTicket?.status !== IncidentStatus.Closed) {
            handleRecordResponse();
        }
        setIsFormVisible(true);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFormData(prev => ({ ...prev, attachmentName: e.target.files![0].name }));
        }
    };

    const handleDropdownChange = (name: string, value: string) => {
        if (name === 'closureActionType') {
            const hoursToAdd = settings.slaConfig.closureActionDurations[value] || 0;
            if (hoursToAdd > 0) {
                const now = new Date();
                const futureDate = calculateBusinessDate(now, hoursToAdd);
                setFormData(prev => ({ 
                    ...prev, [name]: value,
                    expectedCompletionDate: futureDate.toISOString().split('T')[0],
                    expectedCompletionTime: futureDate.toTimeString().substring(0, 5)
                }));
            } else setFormData(prev => ({ ...prev, [name]: value, expectedCompletionDate: '', expectedCompletionTime: '' }));
        } else setFormData(prev => ({ ...prev, [name]: value }));
    };

    // --- Activity Log Handlers ---
    const updateActivitiesString = (log: {time: string, text: string}[]) => {
        const str = log.map(item => item.time ? `${item.time} - ${item.text}` : item.text).join('\n');
        setFormData(prev => ({ ...prev, solutionActivities: str }));
    };

    const addLogEntry = () => {
        if (!currentActivity.text) return;
        const time = currentActivity.time || new Date().toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit', hour12: false});
        const newLog = [...activityLog, { time, text: currentActivity.text }];
        setActivityLog(newLog);
        updateActivitiesString(newLog);
        setCurrentActivity({ text: '', time: '' });
    };

    const removeLogEntry = (index: number) => {
        const newLog = activityLog.filter((_, i) => i !== index);
        setActivityLog(newLog);
        updateActivitiesString(newLog);
    };

    const handleSaveProgress = () => {
        if (!selectedTicketId) return;
        updateIncident(selectedTicketId, {
            ...formData,
            lastUpdatedBy: currentContractorUser,
            lastUpdateAction: "تحديث مسودة المعالجة"
        });
        setLastSaved(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        
        const toast = document.createElement('div');
        toast.className = 'fixed bottom-8 left-8 bg-[var(--primary)] text-white px-6 py-4 rounded-2xl shadow-2xl z-[100] animate-bounce-in font-bold flex items-center gap-3 border border-white/20';
        toast.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg> تم حفظ التحديثات باسمك بنجاح`;
        document.body.appendChild(toast);
        setTimeout(() => { toast.classList.add('animate-fade-out'); setTimeout(() => toast.remove(), 500); }, 3000);
    };

    const handleSubmitProcessing = () => {
        if (!selectedTicketId || !selectedTicket) return;

        const requiredFields = [
            { key: 'affectedServices', label: 'الخدمات المتأثرة' },
            { key: 'solutionActivities', label: 'سجل الأنشطة' },
            { key: 'rootCause', label: 'الحل الجذري' }
        ];

        const missingFields = requiredFields.filter(f => !formData[f.key as keyof ContractorFormData]?.toString().trim());

        if (missingFields.length > 0) {
            const fieldNames = missingFields.map(f => f.label).join('، ');
            alert(`تنبيه: لا يمكن إغلاق البلاغ إلا بعد تعبئة الحقول الإلزامية التالية: (${fieldNames})`);
            return;
        }

        const isCriticalOrHigh = selectedTicket.notes === Priority.P1 || selectedTicket.notes === Priority.P2;
        const delayDays = calculateDelayDays(selectedTicket.reportDate);
        
        if ((isCriticalOrHigh || delayDays > 3) && !formData.attachmentName) {
            alert(`متطلبات الجودة: يجب إرفاق التقرير الفني المعتمد للبلاغات الحرجة أو المتأخرة.`);
            return;
        }

        updateIncident(selectedTicketId, {
            ...formData,
            status: IncidentStatus.Pending, 
            closureDate: new Date().toISOString().split('T')[0],
            lastUpdatedBy: currentContractorUser,
            lastUpdateAction: "إرسال طلب الإغلاق النهائي"
        });

        alert('تم اعتماد المعالجة. تم توثيق هويتك المهنية ووقت الإنجاز بدقة في التقرير.');
        setSelectedTicketId(null);
        setIsFormVisible(false);
        setIsResponseRecorded(false);
    };

    const selectedTicket = tickets.find(t => t.id === selectedTicketId);
    const isClosedTicket = selectedTicket?.status === IncidentStatus.Closed;

    return (
        <div className="flex flex-col lg:flex-row h-[calc(100vh-140px)] gap-8">
            {/* --- قائمة المهام (Task Inbox) - New World-Class Design --- */}
            <div className={`w-full lg:w-[380px] flex-col gap-4 overflow-hidden flex shrink-0 ${selectedTicketId ? 'hidden lg:flex' : 'flex'}`}>
                
                {/* Header & Stats */}
                <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 flex flex-col gap-4 shrink-0">
                    <div className="flex justify-between items-center">
                         <div>
                             <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
                                <Briefcase size={20} className="text-[var(--primary)]" />
                                مهام فريقي
                             </h3>
                             <p className="text-[10px] text-gray-400 font-bold mt-0.5">صندوق المهام المسندة (My Team's Inbox)</p>
                         </div>
                         <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100">
                            <span className="text-xs font-black text-slate-700">{filteredTickets.length}</span>
                            <span className="text-[8px] text-gray-400 font-bold uppercase">Active</span>
                         </div>
                    </div>
                    
                    {/* Filters Tabs */}
                    <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-100">
                        <button onClick={() => setFilterMode('all')} className={`flex-1 py-2 rounded-lg text-[10px] font-black transition-all flex items-center justify-center gap-1.5 ${filterMode === 'all' ? 'bg-white text-[var(--primary)] shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>الكل</button>
                        <button onClick={() => setFilterMode('open')} className={`flex-1 py-2 rounded-lg text-[10px] font-black transition-all flex items-center justify-center gap-1.5 ${filterMode === 'open' ? 'bg-white text-orange-500 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>قيد العمل</button>
                        <button onClick={() => setFilterMode('closed')} className={`flex-1 py-2 rounded-lg text-[10px] font-black transition-all flex items-center justify-center gap-1.5 ${filterMode === 'closed' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>مغلق</button>
                    </div>
                </div>
                
                {/* Cards List */}
                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 pb-4 space-y-3">
                    {filteredTickets.map(ticket => {
                        const isP1 = ticket.notes === Priority.P1;
                        const isP2 = ticket.notes === Priority.P2;
                        return (
                            <div 
                                key={ticket.id} 
                                onClick={() => handleSelectTicket(ticket)} 
                                className={`
                                    bg-white rounded-[20px] p-4 cursor-pointer transition-all border relative group overflow-hidden
                                    ${selectedTicketId === ticket.id 
                                        ? 'border-[var(--primary)] ring-1 ring-[var(--primary)] shadow-lg scale-[1.02] z-10' 
                                        : 'border-gray-100 shadow-sm hover:border-gray-300 hover:shadow-md'
                                    }
                                `}
                            >
                                {/* Left Priority Stripe */}
                                <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${isP1 ? 'bg-red-500' : isP2 ? 'bg-orange-500' : 'bg-blue-500'}`}></div>
                                
                                <div className="pl-3">
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-gray-400 font-mono font-bold tracking-wider">{ticket.hassanTicketNo}</span>
                                            <span className="text-[9px] font-bold text-gray-300">{formatDate(ticket.reportDate)}</span>
                                        </div>
                                        {isP1 && <span className="bg-red-50 text-red-600 px-2 py-0.5 rounded-md text-[9px] font-black animate-pulse flex items-center gap-1"><AlertOctagon size={10}/> حرج</span>}
                                    </div>
                                    
                                    <h4 className={`text-xs font-black mb-2 leading-relaxed line-clamp-2 ${selectedTicketId === ticket.id ? 'text-[var(--primary)]' : 'text-slate-700'}`}>
                                        {ticket.description}
                                    </h4>
                                    
                                    <div className="flex items-center gap-2 mb-3">
                                        <div className="bg-gray-50 px-2 py-1 rounded border border-gray-100 flex items-center gap-1.5 max-w-[120px]">
                                            <Layers size={10} className="text-gray-400"/>
                                            <span className="text-[9px] font-bold text-gray-500 truncate">{ticket.mainSystem}</span>
                                        </div>
                                        <div className="bg-gray-50 px-2 py-1 rounded border border-gray-100 flex items-center gap-1.5 max-w-[100px]">
                                            <MapPin size={10} className="text-gray-400"/>
                                            <span className="text-[9px] font-bold text-gray-500 truncate">{ticket.location}</span>
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-end border-t border-gray-50 pt-2">
                                        <div className="flex items-center gap-1.5">
                                            <UserCircle2 size={14} className="text-gray-300"/>
                                            <span className="text-[9px] font-bold text-gray-400 truncate max-w-[120px]">{ticket.responsibleEntity}</span>
                                        </div>
                                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${ticket.status === IncidentStatus.Closed ? 'bg-green-50 text-green-600' : 'bg-orange-50 text-orange-600'}`}>
                                            {ticket.status}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    
                    {filteredTickets.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-3 text-gray-300">
                                <Briefcase size={24}/>
                            </div>
                            <p className="text-sm font-bold text-gray-400">لا توجد مهام مطابقة للفلتر</p>
                        </div>
                    )}
                </div>
            </div>

            {/* تفاصيل البلاغ ومركز العمليات */}
            <div className={`flex-1 bg-white rounded-[40px] shadow-2xl border border-gray-100 overflow-hidden flex-col ${selectedTicketId ? 'flex' : 'hidden lg:flex'}`}>
                {selectedTicketId && selectedTicket ? (
                    <>
                        <div className="flex-1 overflow-y-auto custom-scrollbar p-10">
                            {/* ترويسة البلاغ */}
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                                <div className="flex items-center gap-4">
                                    <button onClick={() => setSelectedTicketId(null)} className="lg:hidden p-3 bg-gray-50 rounded-2xl text-gray-400 hover:text-[var(--primary)] transition-colors"><ArrowRight size={24} /></button>
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="bg-[var(--primary-light)] text-[var(--primary)] text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-tighter">(NEXORA ERP System) Portal</span>
                                            <span className="text-gray-300 text-xs font-bold font-mono">/ {selectedTicket.hassanTicketNo}</span>
                                        </div>
                                        <h2 className="text-3xl font-black text-slate-800 tracking-tight">إدارة تنفيذ البلاغ</h2>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 bg-[var(--primary-light)] border border-[var(--primary-border)] p-2 pr-5 rounded-2xl shadow-sm">
                                    <div className="text-right">
                                        <p className="text-[10px] text-[var(--primary)] font-black uppercase">الفني المسؤول</p>
                                        <p className="text-xs font-black text-slate-800">{currentContractorUser}</p>
                                    </div>
                                    <div className="w-10 h-10 bg-white text-[var(--primary)] rounded-xl flex items-center justify-center shadow-sm border border-[var(--primary-border)]"><UserCircle2 size={20}/></div>
                                </div>
                            </div>

                            {/* --- قســم بيانـات البـلاغ الشـاملة --- */}
                            <div className="space-y-10 mb-12">
                                {/* المجموعة الأولى: التصنيف والأنظمة */}
                                <div>
                                    <h3 className="text-sm font-black text-[var(--primary)] uppercase mb-4 flex items-center gap-2 border-r-4 border-[var(--primary)] pr-3">
                                        تصنيف النظام والخدمة
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <ReadOnlyField label="رقم البلاغ" value={selectedTicket.hassanTicketNo} icon={<Hash size={14}/>} highlight />
                                        <ReadOnlyField label="النظام الرئيسي" value={selectedTicket.mainSystem} icon={<Server size={14}/>} />
                                        <ReadOnlyField label="النظام الفرعي" value={selectedTicket.subSystem} icon={<Layers size={14}/>} />
                                        <ReadOnlyField label="اسم الخدمة" value={selectedTicket.serviceName} icon={<ActivityIcon size={14}/>} />
                                    </div>
                                </div>

                                {/* المجموعة الثانية: الموقع والمبلغ */}
                                <div>
                                    <h3 className="text-sm font-black text-[var(--primary)] uppercase mb-4 flex items-center gap-2 border-r-4 border-[var(--primary)] pr-3">
                                        بيانات الموقع والمبلّغ
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <ReadOnlyField label="القطاع" value={selectedTicket.sector || 'القطاع الأوسط'} icon={<MapPin size={14}/>} />
                                        <ReadOnlyField label="الموقع" value={selectedTicket.location} icon={<MapPin size={14}/>} />
                                        <ReadOnlyField label="اسم المبلّغ" value={selectedTicket.reporterName} icon={<Contact2 size={14}/>} />
                                        <ReadOnlyField label="رقم التواصل" value={selectedTicket.reporterPhone} icon={<PhoneCall size={14}/>} />
                                    </div>
                                </div>

                                {/* المجموعة الثالثة: السجل والتوقيت */}
                                <div>
                                    <h3 className="text-sm font-black text-[var(--primary)] uppercase mb-4 flex items-center gap-2 border-r-4 border-[var(--primary)] pr-3">
                                        سجل البلاغ والتصعيد
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <ReadOnlyField label="تاريخ البلاغ" value={selectedTicket.reportDate} icon={<Calendar size={14}/>} />
                                        <ReadOnlyField label="وقت البلاغ" value={selectedTicket.reportTime} icon={<Clock size={14}/>} />
                                        <ReadOnlyField label="تاريخ التصعيد" value={selectedTicket.escalationDate || selectedTicket.reportDate} icon={<CalendarClock size={14}/>} />
                                        <ReadOnlyField label="وقت التصعيد" value={selectedTicket.escalationTime || selectedTicket.reportTime} icon={<Clock size={14}/>} />
                                        <ReadOnlyField label="الجهة المسؤولة" value={selectedTicket.responsibleEntity} icon={<Briefcase size={14}/>} className="md:col-span-2" highlight />
                                        <ReadOnlyField label="مدخل البيانات" value={selectedTicket.createdBy || 'م. محمد القرني'} icon={<User size={14}/>} className="md:col-span-2" />
                                    </div>
                                </div>

                                {/* وصف البلاغ */}
                                <div className="bg-gray-50/50 p-6 rounded-[28px] border border-gray-100">
                                    <span className="text-[10px] font-black text-[var(--primary)] uppercase block mb-2 tracking-widest flex items-center gap-1">
                                        <Info size={12}/> وصف الحادث التفصيلي
                                    </span>
                                    <p className="text-sm font-bold text-slate-700 leading-relaxed italic">"{selectedTicket.description}"</p>
                                </div>
                            </div>

                            {/* --- مركز اتخاذ الإجراء (Action Center) --- */}
                            <div className="relative mb-10 pt-10 border-t border-gray-100">
                                <div className="flex items-center gap-3 mb-8">
                                    <div className="w-10 h-1 h-px bg-gray-200 flex-1"></div>
                                    <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2"><Zap size={16} className="text-[var(--primary)]"/> Technical Action Center</h3>
                                    <div className="w-10 h-1 h-px bg-gray-200 flex-1"></div>
                                </div>

                                {!isFormVisible ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                                        {/* زر تسجيل الاستجابة */}
                                        <div 
                                            onClick={handleRecordResponse}
                                            className={`p-8 rounded-[32px] border-2 transition-all cursor-pointer group flex flex-col items-center text-center gap-4 relative overflow-hidden ${
                                                isResponseRecorded || isClosedTicket 
                                                ? 'bg-green-50 border-green-200 cursor-default' 
                                                : 'bg-white border-dashed border-gray-200 hover:border-[var(--primary)] hover:bg-[var(--primary-light)]/30'
                                            }`}
                                        >
                                            {isResponseRecorded || isClosedTicket ? (
                                                <>
                                                    <div className="w-16 h-16 bg-green-500 text-white rounded-full flex items-center justify-center shadow-lg animate-in zoom-in-50"><CheckCircle size={32} /></div>
                                                    <div>
                                                        <h4 className="text-green-700 font-black text-lg">تم تسجيل الاستجابة</h4>
                                                        <p className="text-[10px] text-green-600 font-bold mt-1">بواسطة: {formData.respondedBy || currentContractorUser}</p>
                                                        <p className="text-[10px] text-green-500 font-bold mt-0.5" dir="ltr">{formData.responseDate} | {formData.responseTime}</p>
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="w-16 h-16 bg-white border border-gray-100 text-[var(--primary)] rounded-full flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform"><Clock size={32} /></div>
                                                    <div>
                                                        <h4 className="text-slate-800 font-black text-lg">بدء المعالجة (الاستجابة)</h4>
                                                        <p className="text-[11px] text-gray-400 font-bold mt-1">سيتم توثيق الاستجابة باسمك فور الضغط</p>
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        {/* زر تحديث السجلات */}
                                        <div 
                                            onClick={handleUpdateClick}
                                            className={`p-8 rounded-[32px] border-2 transition-all cursor-pointer group flex flex-col items-center text-center gap-4 relative overflow-hidden ${
                                                isClosedTicket 
                                                    ? 'bg-gray-50 border-gray-200 hover:border-gray-300' // Closed state style
                                                    : isResponseRecorded 
                                                        ? 'bg-[var(--primary)] border-[var(--primary)] text-white shadow-xl shadow-[var(--primary-border)]' 
                                                        : 'bg-gray-100 border-transparent text-gray-400 grayscale pointer-events-none opacity-50'
                                            }`}
                                        >
                                            <div className={`w-16 h-16 rounded-full flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform ${isResponseRecorded && !isClosedTicket ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-400'}`}>
                                                {isClosedTicket ? <FileText size={32}/> : <PenTool size={32} />}
                                            </div>
                                            <div>
                                                <h4 className={`font-black text-lg ${isClosedTicket ? 'text-gray-500' : ''}`}>
                                                    {isClosedTicket ? 'عرض التفاصيل الفنية' : 'تحديث سجل الإنجاز'}
                                                </h4>
                                                <p className={`text-[11px] font-bold mt-1 ${isResponseRecorded && !isClosedTicket ? 'text-white/70' : 'text-gray-400'}`}>
                                                    {isClosedTicket ? 'البلاغ مغلق - للقراءة فقط' : 'رفع التقرير وتوثيق الحل النهائي'}
                                                </p>
                                            </div>
                                            {!isResponseRecorded && !isClosedTicket && <div className="absolute inset-0 bg-white/30 backdrop-blur-[1px] flex items-center justify-center"><span className="bg-slate-800 text-white px-3 py-1.5 rounded-xl text-[10px] font-black uppercase">سجل الاستجابة أولاً</span></div>}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="animate-fade-in bg-white border border-[var(--primary-border)] rounded-[32px] p-8 shadow-2xl relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-full h-1.5 bg-[var(--primary)]"></div>
                                        <div className="flex justify-between items-center mb-8 pb-4 border-b border-gray-50">
                                            <div>
                                                <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
                                                    <ClipboardList size={24} className="text-[var(--primary)]" /> 
                                                    {isClosedTicket ? 'تفاصيل الإنجاز الفني (مغلق)' : 'توثيق الإنجاز الفني'}
                                                </h3>
                                                <p className="text-[10px] text-[var(--primary)] font-bold mt-1 mr-9 flex items-center gap-1"><BadgeCheck size={12}/> يتم تسجيل كافة البيانات باسم: {currentContractorUser}</p>
                                            </div>
                                            <button onClick={() => setIsFormVisible(false)} className="text-gray-400 hover:text-red-500 transition-colors p-1"><X size={24}/></button>
                                        </div>
                                        
                                        {/* Show lock banner if closed */}
                                        {isClosedTicket && (
                                            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-6 flex items-center gap-3 text-gray-500">
                                                <Lock size={20} />
                                                <p className="text-xs font-bold">هذا البلاغ مغلق. لا يمكن إجراء تعديلات على السجل الفني.</p>
                                            </div>
                                        )}

                                        <div className="space-y-8">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div className={inputContainerStyle}>
                                                    <label className={labelStyle}>رقم المرجع الفني (نظام المقاول)</label>
                                                    <div className="relative">
                                                        <Hash className="absolute right-4 top-4 text-gray-300" size={18}/>
                                                        <input type="text" name="contractorTicketNo" value={formData.contractorTicketNo} onChange={handleInputChange} className={`${inputStyle} pr-12`} placeholder="REF-000000" disabled={isClosedTicket} />
                                                    </div>
                                                </div>
                                                <div className={inputContainerStyle}>
                                                    <label className={labelStyle}>تاريخ الانتهاء الفعلي</label>
                                                    <DateInput 
                                                        label="" 
                                                        value={formData.expectedCompletionDate || ''} 
                                                        onChange={(val) => setFormData(prev => ({ ...prev, expectedCompletionDate: val }))} 
                                                        className="relative"
                                                        buttonClassName={`${inputStyle} flex items-center justify-between pr-4 pl-4`}
                                                        disabled={isClosedTicket}
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <CustomSelect label="إجراء الإغلاق المنفذ" name="closureActionType" value={formData.closureActionType} options={settings.closureActions.map(a => a.name.ar)} onChange={handleDropdownChange} required disabled={isClosedTicket} />
                                                <div className={inputContainerStyle}>
                                                    <label className={mandatoryLabelStyle}>الخدمات المتأثرة</label>
                                                    <div className="relative">
                                                        <ActivityIcon className="absolute right-4 top-4 text-gray-300" size={18}/>
                                                        <input type="text" name="affectedServices" value={formData.affectedServices} onChange={handleInputChange} className={`${inputStyle} pr-12`} placeholder="مثال: الإنترنت، المراقبة..." disabled={isClosedTicket} />
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="space-y-6">
                                                {/* سجل الأنشطة */}
                                                <div className="mb-6">
                                                    <label className={mandatoryLabelStyle}>سجل الأنشطة (Activity Log)</label>
                                                    <div className="bg-gray-50 rounded-2xl border border-gray-200 overflow-hidden">
                                                        {/* Header */}
                                                        <div className="flex bg-gray-100 p-3 text-[10px] font-black text-gray-500 uppercase tracking-wider">
                                                            <div className="w-24 text-center border-l border-gray-200 ml-2">الوقت</div>
                                                            <div className="flex-1">وصف النشاط</div>
                                                            <div className="w-10"></div>
                                                        </div>
                                                        
                                                        {/* List */}
                                                        <div className="divide-y divide-gray-100 max-h-48 overflow-y-auto custom-scrollbar">
                                                            {activityLog.length === 0 && (
                                                                <div className="p-4 text-center text-xs text-gray-400 font-bold">لا يوجد أنشطة مسجلة. أضف نشاطاً جديداً.</div>
                                                            )}
                                                            {activityLog.map((log, idx) => (
                                                                <div key={idx} className="flex items-center p-2 hover:bg-white transition-colors group">
                                                                    <div className="w-24 text-center ml-2 bg-white border border-gray-100 rounded-lg py-1.5 text-[10px] font-mono font-black text-slate-600 shadow-sm">{log.time || '--:--'}</div>
                                                                    <div className="flex-1 text-xs font-bold text-slate-700 px-2">{log.text}</div>
                                                                    <div className="w-10 flex justify-center">
                                                                        {!isClosedTicket && (
                                                                            <button onClick={() => removeLogEntry(idx)} className="text-gray-300 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"><Trash2 size={14}/></button>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>

                                                        {/* Input Area */}
                                                        {!isClosedTicket && (
                                                            <div className="p-3 bg-white border-t border-gray-100 flex gap-2 items-center">
                                                                <input 
                                                                    type="time" 
                                                                    className="w-24 bg-gray-50 border border-gray-200 rounded-xl px-2 py-2 text-xs font-bold outline-none focus:border-[var(--primary)] text-center"
                                                                    value={currentActivity.time}
                                                                    onChange={(e) => setCurrentActivity({...currentActivity, time: e.target.value})}
                                                                />
                                                                <input 
                                                                    type="text" 
                                                                    className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-[var(--primary)] placeholder-gray-400"
                                                                    placeholder="اكتب وصف النشاط..."
                                                                    value={currentActivity.text}
                                                                    onChange={(e) => setCurrentActivity({...currentActivity, text: e.target.value})}
                                                                    onKeyPress={(e) => e.key === 'Enter' && addLogEntry()}
                                                                />
                                                                <button 
                                                                    onClick={addLogEntry}
                                                                    disabled={!currentActivity.text}
                                                                    className="bg-[var(--primary)] text-white p-2 rounded-xl hover:bg-[var(--primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[var(--primary)]/20"
                                                                >
                                                                    <Plus size={18}/>
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="mb-4">
                                                    <label className={mandatoryLabelStyle}>الحل الجذري (Root Cause Solution)</label>
                                                    <div className="relative">
                                                        <Lightbulb className="absolute right-4 top-4 text-gray-300" size={18}/>
                                                        <textarea name="rootCause" value={formData.rootCause} onChange={handleInputChange} className={`${inputStyle} pr-12 h-28 resize-none leading-relaxed text-sm`} placeholder="ما هو الإجراء الذي يمنع تكرار المشكلة مستقبلاً؟" disabled={isClosedTicket}></textarea>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* رفع المرفقات */}
                                            <div className={`bg-[var(--primary-light)]/40 rounded-[28px] p-8 border border-dashed border-[var(--primary)]/20 ${isClosedTicket ? 'opacity-60 grayscale' : ''}`}>
                                                <label className="text-sm font-black text-[var(--primary)] block mb-4 flex items-center gap-2"><UploadCloud size={18}/> التقرير الفني المعتمد (PDF)</label>
                                                <div 
                                                    className={`group h-32 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center gap-2 
                                                        ${isClosedTicket ? 'bg-gray-50 border-gray-200 cursor-default' : formData.attachmentName ? 'bg-white border-[var(--primary)] cursor-pointer' : 'bg-white border-gray-200 hover:border-[var(--primary)] cursor-pointer'}`}
                                                    onClick={() => !isClosedTicket && fileInputRef.current?.click()}
                                                >
                                                    <input type="file" ref={fileInputRef} className="hidden" accept=".pdf" onChange={handleFileChange} disabled={isClosedTicket} />
                                                    {formData.attachmentName ? (
                                                        <>
                                                            <div className="bg-green-50 p-2 rounded-xl text-green-600"><CheckCircle size={24}/></div>
                                                            <span className="text-xs font-black text-slate-800 truncate px-4">{formData.attachmentName}</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <div className="bg-gray-50 p-3 rounded-full text-gray-300 group-hover:text-[var(--primary)]"><FileText size={24}/></div>
                                                            <span className="text-xs font-bold text-gray-400">{isClosedTicket ? 'لا يوجد ملف مرفق' : 'اضغط لرفع التقرير النهائي'}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex flex-col sm:flex-row gap-4 pt-4">
                                                {isClosedTicket ? (
                                                    <button onClick={() => setIsFormVisible(false)} className="flex-1 bg-gray-100 border border-gray-200 text-gray-600 py-4 rounded-2xl font-black text-sm hover:bg-gray-200 flex items-center justify-center gap-2">إغلاق المعاينة</button>
                                                ) : (
                                                    <>
                                                        <button onClick={() => setIsFormVisible(false)} className="flex-1 bg-white border border-gray-100 text-gray-500 py-4 rounded-2xl font-black text-sm hover:bg-gray-50 flex items-center justify-center gap-2"><RefreshCcw size={18} /> تراجع</button>
                                                        <button onClick={handleSaveProgress} className="flex-1 bg-white border-2 border-[var(--primary)] text-[var(--primary)] py-4 rounded-2xl font-black text-sm hover:bg-[var(--primary-light)] flex items-center justify-center gap-2"><SaveAll size={18} /> حفظ المعلومات</button>
                                                        <button onClick={handleSubmitProcessing} className="flex-[1.5] bg-[#00B55B] text-white py-4 rounded-2xl font-black text-sm shadow-xl shadow-green-100 hover:bg-green-600 flex items-center justify-center gap-2 active:scale-95 transition-all"><Send size={20}/> اعتماد الإنجاز والإغلاق</button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* سجل المراقبة */}
                        <div className="px-10 py-6 border-t bg-gray-50/50 flex justify-between items-center text-[10px] font-bold text-gray-400 uppercase">
                            <div className="flex items-center gap-2"><History size={14}/><span>Session Active: Logged in as {currentContractorUser}</span></div>
                            <div className="flex items-center gap-2"><ShieldAlert size={14} className="text-[var(--primary)]"/><span>(NEXORA ERP System) Operations Center</span></div>
                        </div>
                    </>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-gray-200">
                        <div className="w-48 h-48 bg-gray-50 rounded-full flex items-center justify-center mb-8 animate-pulse shadow-inner"><Layers size={96} className="text-gray-100" /></div>
                        <h3 className="text-2xl font-black text-gray-300">مركز معالجة المقاولين</h3>
                        <p className="text-sm font-bold text-gray-400 mt-2">يرجى اختيار بلاغ من القائمة الجانبية لبدء التوثيق الفني</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ContractorPortal;
