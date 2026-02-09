
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { EscalationLevel, Incident, Priority, IncidentStatus } from '../types';
import { useSettings } from '../contexts/SettingsContext';
import { useIncidents } from '../contexts/IncidentsContext';
import { 
    Save, AlertCircle, UploadCloud, FileText, CalendarClock, MapPin, 
    LayoutGrid, Clock, ChevronDown, Check, Timer, User, Server, 
    Info, LayoutList, CheckCircle2, Calendar, ArrowRight, ShieldCheck, 
    XCircle, ClipboardCheck, Star, BadgeCheck, UserCheck, Inbox, ThumbsUp, MessageSquare 
} from 'lucide-react';

const ReceiveReports: React.FC = () => {
    const { settings, formatDate } = useSettings();
    const { incidents, updateIncident } = useIncidents();
    
    // Instead of local state initialized from mock, use context directly
    const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
    const [filterMode, setFilterMode] = useState<'pending' | 'all' | 'closed'>('pending');

    // QA State
    const [qaChecks, setQaChecks] = useState({ 
        attachments: false, 
        rootCause: false, 
        restoration: false, 
        dataAccuracy: false,
        compliance: false 
    });
    const [qaRating, setQaRating] = useState<number>(0);

    // Rejection Modal State
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');

    const currentUser = "مشرف العمليات م. محمد القرني";

    // Reset QA state when ticket changes
    useEffect(() => {
        setQaChecks({ 
            attachments: false, 
            rootCause: false, 
            restoration: false, 
            dataAccuracy: false,
            compliance: false 
        });
        setQaRating(0);
        setShowRejectModal(false);
        setRejectionReason('');
    }, [selectedTicketId]);

    const filteredTickets = useMemo(() => {
        return incidents.filter(ticket => {
            if (filterMode === 'pending') return ticket.status === IncidentStatus.Pending;
            if (filterMode === 'closed') return ticket.status === IncidentStatus.Closed;
            return true;
        });
    }, [incidents, filterMode]);

    // Check if all checklist items are checked AND a rating is given
    const isQaComplete = Object.values(qaChecks).every(val => val === true) && qaRating > 0;

    const handleFinalClosure = () => {
        if (!selectedTicketId || !isQaComplete) return;
        
        updateIncident(selectedTicketId, {
            status: IncidentStatus.Closed,
            closureDate: new Date().toISOString().split('T')[0],
            lastUpdatedBy: currentUser,
            closedBy: currentUser,
            lastUpdateAction: `اعتماد الجودة (${qaRating}/5) والإغلاق النهائي`
        });
            
        // Success Sound
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.volume = 0.2;
        audio.play().catch(() => {});

        alert(`تم الإغلاق النهائي بنجاح.\nتم رصد تقييم الجودة: ${qaRating} نجوم.`);
        setSelectedTicketId(null);
    };

    const initiateRejection = () => {
        if (!selectedTicketId) return;
        setShowRejectModal(true);
    };

    const confirmRejection = () => {
        if (!selectedTicketId) return;
        if (!rejectionReason.trim()) {
            alert('الرجاء كتابة سبب الرفض وملاحظات التصحيح.');
            return;
        }

        updateIncident(selectedTicketId, {
            status: IncidentStatus.InProgress,
            lastUpdatedBy: currentUser,
            lastUpdateAction: `تم رفض الإغلاق: ${rejectionReason}`
        });

        alert('تم إعادة البلاغ للمقاول وتوثيق ملاحظات الرفض بنجاح.');
        setSelectedTicketId(null);
        setShowRejectModal(false);
        setRejectionReason('');
    };

    const selectedTicket = incidents.find(t => t.id === selectedTicketId);

    // Checklist Items Definition
    const checklistItems = [
        { key: 'attachments', label: 'اكتمال المرفقات والتقرير الفني (Attachments)', desc: 'التأكد من وجود التقرير بصيغة PDF والصور الداعمة.' },
        { key: 'rootCause', label: 'معالجة السبب الجذري (Root Cause Analysis)', desc: 'التأكد من أن الحل المقدم يمنع تكرار المشكلة مستقبلاً.' },
        { key: 'restoration', label: 'استعادة الخدمة (Service Restoration)', desc: 'التحقق الفعلي من عودة النظام للعمل بشكل مستقر.' },
        { key: 'dataAccuracy', label: 'دقة البيانات (Data Accuracy)', desc: 'التأكد من صحة تصنيف البلاغ والرموز المستخدمة.' },
        { key: 'compliance', label: 'الامتثال للسياسات (Compliance)', desc: 'الالتزام بمعايير الأمن والسلامة أثناء التنفيذ.' }
    ];

    return (
        <div className="flex flex-col lg:flex-row h-[calc(100vh-140px)] gap-8">
            {/* القائمة اليمنى */}
            <div className={`w-full lg:w-1/3 flex-col gap-4 overflow-y-auto pr-2 pb-10 no-scrollbar ${selectedTicketId ? 'hidden lg:flex' : 'flex'}`}>
                
                {/* Header & Filters */}
                <div className="px-1 mb-2 space-y-3 sticky top-0 bg-[#F3F4F6] z-10 pb-2">
                    <div className="flex justify-between items-center">
                         <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
                            <Inbox size={20} className="text-[var(--primary)]" />
                            طلبات الإغلاق
                         </h3>
                         <span className="bg-[var(--primary)] text-white px-2.5 py-1 rounded-lg text-[10px] font-black shadow-sm">
                            {filteredTickets.length} طلب
                         </span>
                    </div>
                    <div className="bg-white p-1 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                        <button onClick={() => setFilterMode('pending')} className={`flex-1 px-2 py-2.5 rounded-xl flex items-center justify-center gap-1.5 text-[10px] font-black transition-all ${filterMode === 'pending' ? 'bg-[var(--primary)] text-white shadow-md' : 'text-gray-400 hover:bg-gray-50'}`}><Timer size={14} />بانتظار الاعتماد</button>
                        <button onClick={() => setFilterMode('all')} className={`flex-1 px-2 py-2.5 rounded-xl flex items-center justify-center gap-1.5 text-[10px] font-black transition-all ${filterMode === 'all' ? 'bg-[var(--primary)] text-white shadow-md' : 'text-gray-400 hover:bg-gray-50'}`}><LayoutList size={14} />الكل</button>
                        <button onClick={() => setFilterMode('closed')} className={`flex-1 px-2 py-2.5 rounded-xl flex items-center justify-center gap-1.5 text-[10px] font-black transition-all ${filterMode === 'closed' ? 'bg-[var(--primary)] text-white shadow-md' : 'text-gray-400 hover:bg-gray-50'}`}><CheckCircle2 size={14} />منتهي</button>
                    </div>
                </div>

                {/* List Items */}
                {filteredTickets.map(ticket => (
                    <div key={ticket.id} onClick={() => setSelectedTicketId(ticket.id)} className={`p-5 rounded-[20px] cursor-pointer transition-all border group relative overflow-hidden ${selectedTicketId === ticket.id ? 'bg-white border-[var(--primary)] ring-4 ring-[var(--primary-light)] shadow-xl scale-[1.02]' : 'bg-white border-gray-100 shadow-sm hover:border-[var(--primary-border)]'}`}>
                        <div className="flex justify-between items-start mb-3">
                            <h4 className={`text-lg font-black ${selectedTicketId === ticket.id ? 'text-[var(--primary)]' : 'text-slate-800'}`}>{ticket.hassanTicketNo}</h4>
                            <span className={`px-2 py-1 rounded-lg text-[10px] font-black border ${ticket.status === IncidentStatus.Pending ? 'bg-orange-50 text-orange-600 border-orange-100' : ticket.status === IncidentStatus.Closed ? 'bg-green-50 text-green-600 border-green-100' : 'bg-gray-50 text-gray-500 border-gray-100'}`}>
                                {ticket.status}
                            </span>
                        </div>
                        <div className="space-y-2 text-[11px] text-gray-500 font-bold">
                            <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-[var(--primary)]"></div>{ticket.mainSystem}</div>
                            <div className="flex items-center gap-2"><UserCheck size={12} className="text-gray-300"/>{ticket.responsibleEntity}</div>
                        </div>
                    </div>
                ))}
                
                {filteredTickets.length === 0 && (
                    <div className="text-center py-10 text-gray-400">
                        <Inbox size={48} className="mx-auto mb-2 opacity-20"/>
                        <p className="text-xs font-bold">لا توجد طلبات في هذه القائمة</p>
                    </div>
                )}
            </div>

            {/* تفاصيل المراجعة */}
            <div className={`flex-1 bg-white rounded-[32px] shadow-sm border border-gray-50 overflow-hidden flex-col ${selectedTicketId ? 'flex' : 'hidden lg:flex'}`}>
                {selectedTicket ? (
                    <>
                        <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <button onClick={() => setSelectedTicketId(null)} className="lg:hidden text-gray-400"><ArrowRight size={20}/></button>
                                        <h2 className="text-2xl font-black text-slate-800">مراجعة تقرير المعالجة</h2>
                                    </div>
                                    <p className="text-xs text-gray-400 font-bold">تدقيق الجودة وإغلاق البلاغ نهائياً</p>
                                </div>
                                <div className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${selectedTicket.status === IncidentStatus.Pending ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-green-50 text-green-600 border-green-100'}`}>
                                    {selectedTicket.status === IncidentStatus.Pending ? <><Timer size={18}/> بانتظار اعتماد المشرف</> : <><CheckCircle2 size={18}/> مكتمل</>}
                                </div>
                            </div>

                            {/* تتبع المحدثين */}
                            <div className="bg-[var(--primary-light)] p-4 rounded-2xl border border-[var(--primary-border)] mb-6 flex items-center gap-3">
                                <UserCheck className="text-[var(--primary)]" size={20}/>
                                <div>
                                    <p className="text-[10px] text-[var(--primary)] font-bold uppercase">آخر إجراء مسجل على البلاغ</p>
                                    <p className="text-sm font-black text-slate-800">{selectedTicket.lastUpdatedBy || 'نظام آلي'} <span className="text-gray-400 font-medium">({selectedTicket.lastUpdateAction || 'إنشاء بلاغ'})</span></p>
                                </div>
                            </div>

                            {/* --- QA Checklist --- */}
                            <div className="bg-white rounded-[24px] p-6 border border-gray-100 mb-6 shadow-sm">
                                <div className="flex justify-between items-center mb-6">
                                    <h5 className="font-black text-slate-800 text-sm flex items-center gap-2">
                                        <ClipboardCheck size={20} className="text-[var(--primary)]" /> قائمة فحص الجودة والامتثال (QA & Compliance)
                                    </h5>
                                    <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-1 rounded-lg font-bold">
                                        {Object.values(qaChecks).filter(Boolean).length} / 5 مكتمل
                                    </span>
                                </div>
                                
                                <div className="space-y-3">
                                    {checklistItems.map((item) => (
                                        <div 
                                            key={item.key} 
                                            onClick={() => setQaChecks(p => ({...p, [item.key]: !p[item.key as keyof typeof qaChecks]}))} 
                                            className={`flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition-all group ${qaChecks[item.key as keyof typeof qaChecks] ? 'bg-[var(--primary-light)] border-[var(--primary)] shadow-sm' : 'bg-white border-gray-100 hover:border-[var(--primary-border)]'}`}
                                        >
                                            <div className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center transition-all shrink-0 ${qaChecks[item.key as keyof typeof qaChecks] ? 'bg-[var(--primary)] border-[var(--primary)] text-white scale-110' : 'border-gray-200 text-transparent group-hover:border-[var(--primary)]'}`}>
                                                <Check size={14} strokeWidth={4}/>
                                            </div>
                                            <div>
                                                <p className={`text-sm font-black transition-colors ${qaChecks[item.key as keyof typeof qaChecks] ? 'text-slate-800' : 'text-gray-500'}`}>{item.label}</p>
                                                <p className="text-[10px] text-gray-400 font-bold mt-1 leading-relaxed">{item.desc}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* --- Star Rating System --- */}
                            <div className="bg-gradient-to-r from-[var(--primary-light)] to-white p-6 rounded-[24px] border border-[var(--primary-border)] mb-8 text-center">
                                <h5 className="font-black text-slate-800 text-sm mb-4 flex items-center justify-center gap-2">
                                    <ThumbsUp size={18} className="text-orange-400" /> تقييم جودة الإنجاز والمعالجة
                                </h5>
                                <div className="flex items-center justify-center gap-2 mb-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button 
                                            key={star}
                                            onClick={() => setQaRating(star)}
                                            className="transition-transform hover:scale-125 focus:outline-none"
                                        >
                                            <Star 
                                                size={32} 
                                                className={`transition-all duration-300 ${qaRating >= star ? 'fill-orange-400 text-orange-400 drop-shadow-sm' : 'fill-gray-100 text-gray-200'}`}
                                                strokeWidth={qaRating >= star ? 0 : 1.5}
                                            />
                                        </button>
                                    ))}
                                </div>
                                <p className="text-xs font-bold text-gray-400 h-4">
                                    {qaRating === 0 && "يرجى تحديد تقييم..."}
                                    {qaRating === 1 && "مقبول - يحتاج تحسين"}
                                    {qaRating === 2 && "جيد - يفي بالحد الأدنى"}
                                    {qaRating === 3 && "جيد جداً - مطابق للمعايير"}
                                    {qaRating === 4 && "ممتاز - إنجاز متقن"}
                                    {qaRating === 5 && "استثنائي - يفوق التوقعات"}
                                </p>
                            </div>
                        </div>
                        
                        <div className="p-6 border-t bg-white flex flex-col md:flex-row justify-between items-center gap-4 shadow-[0_-10px_40px_rgba(0,0,0,0.05)] z-10">
                             <button onClick={initiateRejection} className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-4 border border-red-100 text-red-500 hover:bg-red-50 rounded-2xl font-bold transition-all"><XCircle size={20}/> رفض وإعادة للمقاول</button>
                             <div className="flex flex-col items-end gap-1 w-full md:w-auto">
                                <button 
                                    onClick={handleFinalClosure} 
                                    disabled={!isQaComplete} 
                                    className={`w-full md:w-auto px-10 py-4 rounded-2xl font-black shadow-lg flex items-center justify-center gap-2 transition-all ${isQaComplete ? 'bg-[#00B55B] text-white hover:bg-green-600 shadow-green-100 active:scale-95' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
                                >
                                    <ShieldCheck size={22} /> اعتماد المعالجة والإغلاق النهائي
                                </button>
                                {!isQaComplete && <p className="text-[9px] text-red-400 font-bold animate-pulse px-2">* يجب إكمال القائمة والتقييم أولاً</p>}
                             </div>
                        </div>
                    </>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-gray-200">
                        <div className="w-48 h-48 bg-gray-50 rounded-full flex items-center justify-center mb-8 animate-pulse shadow-inner"><BadgeCheck size={96} className="text-gray-100" /></div>
                        <h3 className="text-2xl font-black text-gray-300">مركز الجودة والاعتماد</h3>
                        <p className="text-sm font-bold text-gray-400 mt-2">اختر طلباً من القائمة للبدء في إجراءات التدقيق والإغلاق</p>
                    </div>
                )}
            </div>

            {/* --- Rejection Modal --- */}
            {showRejectModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="p-6 bg-red-50 border-b border-red-100 flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-black text-red-700 flex items-center gap-2">
                                    <XCircle size={24} />
                                    رفض الإغلاق
                                </h3>
                                <p className="text-xs font-bold text-red-400 mt-1 mr-8">إعادة البلاغ للمقاول مع الملاحظات</p>
                            </div>
                            <button onClick={() => setShowRejectModal(false)} className="bg-white text-gray-400 hover:text-red-500 hover:bg-red-50 p-2 rounded-full transition-colors shadow-sm">
                                <XCircle size={20} />
                            </button>
                        </div>
                        
                        <div className="p-8">
                            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                <MessageSquare size={16} className="text-red-500"/>
                                سبب الرفض وملاحظات التصحيح
                            </label>
                            <textarea 
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm font-bold focus:ring-4 focus:ring-red-100 focus:border-red-400 outline-none transition-all h-32 resize-none placeholder-gray-400 leading-relaxed"
                                placeholder="يرجى كتابة سبب رفض الإغلاق والمطلوب من المقاول تنفيذه..."
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                autoFocus
                            ></textarea>
                            
                            <div className="flex gap-3 mt-6">
                                <button 
                                    onClick={() => setShowRejectModal(false)}
                                    className="flex-1 py-3 rounded-xl text-gray-500 hover:bg-gray-50 font-bold text-sm transition-colors border border-transparent hover:border-gray-200"
                                >
                                    إلغاء
                                </button>
                                <button 
                                    onClick={confirmRejection}
                                    className="flex-1 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 shadow-lg shadow-red-100 font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
                                >
                                    تأكيد الرفض والإعادة
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReceiveReports;
