
import React from 'react';
import { 
    Hexagon, Check, Activity, Zap, AlertCircle, ClipboardList, 
    PenTool, Lightbulb, UserCheck, Clock, ShieldCheck, BadgeCheck, 
    FileText, LayoutDashboard, Phone, MapPin, Layers, Server, 
    ShieldAlert, User, Hash, History, CheckCircle2, FileCheck, 
    UserPlus, CalendarCheck, QrCode, Star, Gauge, ArrowRight, 
    ArrowLeft, Timer, Workflow, GitMerge, FastForward, PlusCircle, 
    UserSearch, ClipboardCheck, AlertTriangle, Minus, ListChecks,
    Briefcase, FileSignature, Fingerprint, X
} from 'lucide-react';
import { Incident, IncidentStatus, Priority } from '../types';
import { useSettings } from '../contexts/SettingsContext';

interface IncidentReportProps {
    incident: Incident;
    scale?: number;
}

const IncidentReport: React.FC<IncidentReportProps> = ({ incident, scale = 1 }) => {
    const { settings } = useSettings();
    const A4_WIDTH_PX = 794;
    const A4_HEIGHT_PX = 1123;

    // --- Performance Logic (Keep Existing) ---
    const calculateMinutesDiff = (startDate: string, startTime: string, endDate?: string, endTime?: string) => {
        if (!endDate || !endTime) return 0;
        const start = new Date(`${startDate}T${startTime}`);
        const end = new Date(`${endDate}T${endTime}`);
        if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
        const diff = Math.floor((end.getTime() - start.getTime()) / (1000 * 60));
        return diff > 0 ? diff : 0;
    };

    // --- VSM Calculations ---
    const responseTimeMin = calculateMinutesDiff(
        incident.reportDate, incident.reportTime, 
        incident.escalationDate || incident.reportDate, 
        incident.escalationTime || incident.reportTime
    );

    const cycleTimeMin = calculateMinutesDiff(
        incident.escalationDate || incident.reportDate, 
        incident.escalationTime || incident.reportTime, 
        incident.closureDate || incident.reportDate, 
        incident.closureTime || incident.reportTime
    );

    const leadTimeMin = calculateMinutesDiff(
        incident.reportDate, incident.reportTime, 
        incident.closureDate || incident.reportDate, 
        incident.closureTime || incident.reportTime
    );

    const priorityKey = (incident.notes as Priority) || Priority.P4;
    const mttrTargetHrs = settings.slaConfig.slaRules[priorityKey]?.resolutionTimeHours || 24;
    const mttrTargetMin = mttrTargetHrs * 60;
    const mttaTargetMin = settings.slaConfig.mttaTarget;

    const isResponseMet = responseTimeMin <= mttaTargetMin;
    const isRepairMet = cycleTimeMin <= mttrTargetMin;
    const isSlaMet = leadTimeMin <= (mttrTargetMin + mttaTargetMin);

    const responseVariance = responseTimeMin - mttaTargetMin;
    const repairVariance = cycleTimeMin - mttrTargetMin;

    const formatTimeVSM = (mins: number) => {
        if (mins <= 0) return '0 دقيقة';
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return h > 0 ? `${h}س ${m}د` : `${m}د`;
    };

    const getWorkflowSteps = (ticket: Incident) => {
        return [
            { title: 'استقبال', completed: true, date: ticket.reportDate },
            { title: 'إسناد', completed: (!!ticket.responsibleEntity), date: ticket.escalationDate || '-' },
            { title: 'معالجة', completed: ticket.status === IncidentStatus.Closed, date: ticket.closureDate || '-' },
            { title: 'إغلاق', completed: ticket.status === IncidentStatus.Closed, date: ticket.closureDate || '-' }
        ];
    };

    const steps = getWorkflowSteps(incident);

    // --- Helper Components for Clean Design ---
    const SectionHeader = ({ title, icon: Icon, color = "text-slate-700" }: any) => (
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-100">
            <div className={`p-1.5 rounded-lg bg-gray-50 ${color}`}>
                <Icon size={14} />
            </div>
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide">{title}</h3>
        </div>
    );

    const InfoBox = ({ label, value, subValue, highlight = false }: any) => (
        <div className={`p-2.5 rounded-xl border ${highlight ? 'bg-[var(--primary-light)]/30 border-[var(--primary)]/20' : 'bg-gray-50 border-gray-100'}`}>
            <p className="text-[8px] font-bold text-gray-400 uppercase mb-1">{label}</p>
            <p className={`text-[10px] font-black ${highlight ? 'text-[var(--primary)]' : 'text-slate-700'} truncate`}>{value || '-'}</p>
            {subValue && <p className="text-[8px] text-gray-400 mt-0.5 font-medium">{subValue}</p>}
        </div>
    );

    return (
        <div 
            id="print-area" 
            className="bg-white text-slate-800 flex flex-col relative origin-top mx-auto shadow-2xl"
            style={{
                width: `${A4_WIDTH_PX}px`,
                minHeight: `${A4_HEIGHT_PX}px`,
                transform: scale < 1 ? `scale(${scale})` : 'none',
                marginBottom: scale < 1 ? `-${A4_HEIGHT_PX * (1 - scale)}px` : '0',
            }}
            dir="rtl"
        >
            {/* --- 1. Header (Compact & Official) --- */}
            <div className="px-8 pt-8 pb-4 flex justify-between items-start border-b border-gray-100">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[var(--primary)] rounded-lg flex items-center justify-center text-white">
                        <Hexagon size={20} fill="white" />
                    </div>
                    <div>
                        <h1 className="text-sm font-black text-slate-800">(NEXORA ERP)</h1>
                        <p className="text-[8px] font-bold text-gray-400 uppercase">Operations Center</p>
                    </div>
                </div>
                <div className="text-center">
                    <h2 className="text-lg font-black text-[var(--primary)]">التقرير الفني للحادث</h2>
                    <p className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">Technical Incident Report</p>
                </div>
                <div className="text-left">
                    <div className="bg-slate-800 text-white px-3 py-1 rounded-md inline-block mb-1">
                        <p className="text-xs font-mono font-bold">{incident.hassanTicketNo}</p>
                    </div>
                    <p className="text-[8px] text-gray-400 font-bold">Status: {incident.status}</p>
                </div>
            </div>

            {/* --- Main Content Grid --- */}
            <div className="p-8 space-y-4 flex-1">

                {/* === القسم الأول: رفع الطلب (Submission) === */}
                <div className="border border-gray-200 rounded-[16px] p-4 bg-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-1 h-full bg-blue-500"></div>
                    <SectionHeader title="1. بيانات رفع الطلب (Request Submission)" icon={FileSignature} color="text-blue-600" />
                    
                    <div className="grid grid-cols-4 gap-3">
                        <InfoBox label="تاريخ التسجيل" value={incident.reportDate} subValue={incident.reportTime} />
                        <InfoBox label="المبلّغ / المصدر" value={incident.reporterName} subValue={incident.requestType} />
                        <InfoBox label="الموقع / القطاع" value={incident.location} subValue={incident.sector} />
                        <InfoBox label="النظام المتأثر" value={incident.mainSystem} subValue={incident.subSystem} highlight />
                        
                        <div className="col-span-4 bg-blue-50/50 p-3 rounded-xl border border-blue-100 mt-1">
                            <p className="text-[9px] font-bold text-blue-800 uppercase mb-1">وصف البلاغ (Description)</p>
                            <p className="text-[10px] font-bold text-slate-700 leading-relaxed">{incident.description}</p>
                        </div>
                    </div>
                </div>

                {/* === القسم الثاني: المقاول وتقرير المعالجة (Contractor & Treatment) === */}
                <div className="border border-gray-200 rounded-[16px] p-4 bg-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-1 h-full bg-orange-500"></div>
                    <SectionHeader title="2. المقاول وتقرير المعالجة (Contractor & Resolution)" icon={Briefcase} color="text-orange-600" />
                    
                    <div className="grid grid-cols-3 gap-3 mb-3">
                        <InfoBox label="الجهة المنفذة (Contractor)" value={incident.responsibleEntity} subValue={`Ref: ${incident.contractorTicketNo || 'N/A'}`} highlight />
                        <InfoBox label="وقت الاستجابة / البدء" value={incident.escalationDate || '-'} subValue={incident.escalationTime} />
                        <InfoBox label="إجراء الإغلاق" value={incident.closureActionType} subValue="نوع الإجراء الفني" />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-orange-50/30 p-3 rounded-xl border border-orange-100 h-full">
                            <p className="text-[9px] font-bold text-orange-800 uppercase mb-1 flex items-center gap-1"><Activity size={10}/> الأنشطة المنفذة (Activities)</p>
                            <p className="text-[10px] font-medium text-slate-700 leading-relaxed min-h-[40px]">
                                {incident.solutionActivities || 'لم يتم توثيق الأنشطة التفصيلية.'}
                            </p>
                        </div>
                        <div className="bg-orange-50/30 p-3 rounded-xl border border-orange-100 h-full">
                            <p className="text-[9px] font-bold text-orange-800 uppercase mb-1 flex items-center gap-1"><Lightbulb size={10}/> السبب الجذري (Root Cause)</p>
                            <p className="text-[10px] font-medium text-slate-700 leading-relaxed min-h-[40px]">
                                {incident.rootCause || 'قيد التحليل الفني.'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* === القسم الثالث: التدقيق (Audit) === */}
                <div className="border border-gray-200 rounded-[16px] p-4 bg-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-1 h-full bg-slate-500"></div>
                    <SectionHeader title="3. التدقيق والاعتماد (Audit Verification)" icon={ShieldCheck} color="text-slate-600" />
                    
                    <div className="flex items-center gap-4 bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <div className="flex-1 border-l border-gray-200 pl-4">
                            <p className="text-[8px] text-gray-400 font-bold uppercase">معتمد الإغلاق (Closed By)</p>
                            <div className="flex items-center gap-2 mt-1">
                                <BadgeCheck size={14} className="text-green-600"/>
                                <span className="text-[10px] font-black text-slate-800">{incident.closedBy || 'System Admin'}</span>
                            </div>
                        </div>
                        <div className="flex-1 border-l border-gray-200 pl-4">
                            <p className="text-[8px] text-gray-400 font-bold uppercase">تاريخ الإغلاق (Closure Date)</p>
                            <div className="flex items-center gap-2 mt-1">
                                <CalendarCheck size={14} className="text-slate-500"/>
                                <span className="text-[10px] font-black text-slate-800" dir="ltr">{incident.closureDate} | {incident.closureTime}</span>
                            </div>
                        </div>
                        <div className="flex-1">
                            <p className="text-[8px] text-gray-400 font-bold uppercase">التصنيف النهائي (Priority)</p>
                            <div className="flex items-center gap-2 mt-1">
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black ${incident.notes === Priority.P1 ? 'bg-red-100 text-red-700' : 'bg-slate-200 text-slate-700'}`}>
                                    {incident.notes || 'P3'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* === القسم الرابع: تقرير الجودة (Quality Report) === */}
                <div className="border border-gray-200 rounded-[16px] p-4 bg-white relative overflow-hidden flex-1">
                    <div className="absolute top-0 right-0 w-1 h-full bg-emerald-500"></div>
                    <div className="flex justify-between items-start mb-3 border-b border-gray-100 pb-2">
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-gray-50 text-emerald-600"><ClipboardCheck size={14} /></div>
                            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide">4. تقرير الجودة ومؤشرات الأداء (Quality & VSM)</h3>
                        </div>
                        <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                                <Star key={s} size={10} className={s <= 4 ? 'fill-orange-400 text-orange-400' : 'text-gray-200'} />
                            ))}
                            <span className="text-[9px] font-bold text-gray-400 mr-1">(4/5)</span>
                        </div>
                    </div>

                    {/* VSM Table - Compact */}
                    <table className="w-full text-right text-[9px] border-collapse mb-4">
                        <thead>
                            <tr className="border-b border-gray-200 text-gray-400">
                                <th className="pb-2 font-black">المؤشر (Metric)</th>
                                <th className="pb-2 text-center font-black">المستهدف (SLA)</th>
                                <th className="pb-2 text-center font-black">الفعلي (Actual)</th>
                                <th className="pb-2 text-center font-black">التباين (Variance)</th>
                                <th className="pb-2 text-center font-black">الحالة</th>
                            </tr>
                        </thead>
                        <tbody className="text-slate-700 font-bold">
                            <tr className="border-b border-gray-50">
                                <td className="py-2">1. سرعة الاستجابة (Response)</td>
                                <td className="py-2 text-center">{mttaTargetMin} د</td>
                                <td className="py-2 text-center text-blue-600">{responseTimeMin} د</td>
                                <td className="py-2 text-center" dir="ltr">{responseVariance > 0 ? `+${responseVariance}` : responseVariance}</td>
                                <td className="py-2 text-center">{isResponseMet ? <Check size={12} className="text-emerald-500 inline"/> : <X size={12} className="text-red-500 inline"/>}</td>
                            </tr>
                            <tr>
                                <td className="py-2">2. سرعة الإصلاح (Resolution)</td>
                                <td className="py-2 text-center">{formatTimeVSM(mttrTargetMin)}</td>
                                <td className="py-2 text-center text-blue-600">{formatTimeVSM(cycleTimeMin)}</td>
                                <td className="py-2 text-center" dir="ltr">{repairVariance > 0 ? `+${formatTimeVSM(repairVariance)}` : formatTimeVSM(repairVariance)}</td>
                                <td className="py-2 text-center">{isRepairMet ? <Check size={12} className="text-emerald-500 inline"/> : <X size={12} className="text-red-500 inline"/>}</td>
                            </tr>
                        </tbody>
                    </table>

                    {/* Lifecycle Visual - Horizontal */}
                    <div className="bg-gray-50 rounded-xl p-3 flex justify-between items-center relative">
                        {/* Line */}
                        <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-gray-200 -z-0 -translate-y-1/2"></div>
                        
                        {steps.map((step, idx) => (
                            <div key={idx} className="relative z-10 flex flex-col items-center bg-gray-50 px-2">
                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[8px] font-black mb-1 ${step.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-white border-gray-300 text-gray-300'}`}>
                                    {step.completed ? <Check size={10} /> : idx + 1}
                                </div>
                                <span className={`text-[8px] font-bold ${step.completed ? 'text-slate-800' : 'text-gray-400'}`}>{step.title}</span>
                                <span className="text-[7px] text-gray-400 font-mono mt-0.5">{step.date}</span>
                            </div>
                        ))}
                    </div>
                </div>

            </div>

            {/* --- Footer (ISO & Disclaimer) --- */}
            <div className="px-8 pb-6 flex justify-between items-end opacity-60">
                <div className="text-[8px] text-gray-400">
                    <p className="font-bold">Official Document Generated by (NEXORA ERP)</p>
                    <p>ISO 9001:2015 Compliant Process</p>
                </div>
                <div className="flex items-center gap-2">
                    <QrCode size={24} className="text-slate-800"/>
                    <div className="text-right">
                        <p className="text-[7px] font-mono text-slate-800">{incident.id}</p>
                        <p className="text-[7px] text-gray-400">Scan for Digital Verification</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default IncidentReport;
