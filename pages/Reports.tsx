
import React, { useState, useMemo } from 'react';
import { useIncidents } from '../contexts/IncidentsContext';
import { useSettings } from '../contexts/SettingsContext';
import { IncidentStatus, Priority, Incident } from '../types';
import { 
    Search, Printer, FileSpreadsheet, ChevronLeft, ChevronRight, 
    LayoutList, Eye, Edit3, Clock, Calendar, MapPin, Server, 
    Layers, Activity, Info, X
} from 'lucide-react';
import { FilterSelect, DateInput } from '../components/FormElements';
import IncidentReport from '../components/IncidentReport';

const ReportsPage: React.FC = () => {
    const { settings, formatDate, getName } = useSettings();
    const { incidents, updateIncident } = useIncidents();

    // إعدادات الفلترة
    const [filters, setFilters] = useState({
        search: '',
        status: 'all',
        system: 'all',
        priority: 'all',
        dateFrom: '',
        dateTo: ''
    });

    // إعدادات الترقيم
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 15;

    // حالة عرض التقرير التفصيلي
    const [viewingIncident, setViewingIncident] = useState<Incident | null>(null);
    const [editingStatusIncident, setEditingStatusIncident] = useState<Incident | null>(null);

    // --- منطق حساب الوقت المنقضي الفعلي (Business Time) ---
    // أيام العمل: الأحد إلى الخميس (0-4 في JS إذا كان الأحد هو 0)
    // ساعات العمل: نفترض من 8 صباحاً إلى 5 مساءً (9 ساعات)
    const calculateBusinessElapsed = (incident: Incident) => {
        if (!incident.reportDate || !incident.reportTime) return "-";
        
        const start = new Date(`${incident.reportDate}T${incident.reportTime}`);
        const end = incident.closureDate && incident.closureTime 
            ? new Date(`${incident.closureDate}T${incident.closureTime}`) 
            : new Date();

        if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return "0 يوم";

        const workStartHour = 8;
        const workEndHour = 17;
        const workHoursPerDay = workEndHour - workStartHour;

        let totalMinutes = 0;
        let current = new Date(start);

        // حساب الدقائق داخل ساعات العمل فقط
        while (current < end) {
            const day = current.getDay();
            const isWorkDay = day >= 0 && day <= 4; // الأحد(0) إلى الخميس(4)

            if (isWorkDay) {
                const dayStart = new Date(current);
                dayStart.setHours(workStartHour, 0, 0, 0);
                const dayEnd = new Date(current);
                dayEnd.setHours(workEndHour, 0, 0, 0);

                const effectiveStart = current > dayStart ? current : dayStart;
                const effectiveEnd = end < dayEnd ? end : dayEnd;

                if (effectiveStart < effectiveEnd) {
                    totalMinutes += (effectiveEnd.getTime() - effectiveStart.getTime()) / (1000 * 60);
                }
            }
            
            // الانتقال لليوم التالي
            current.setDate(current.getDate() + 1);
            current.setHours(workStartHour, 0, 0, 0);
        }

        const days = Math.floor(totalMinutes / (60 * workHoursPerDay));
        const hours = Math.floor((totalMinutes % (60 * workHoursPerDay)) / 60);
        
        if (days > 0) return `${days} يوم و ${hours} ساعة`;
        return `${hours} ساعة`;
    };

    // معالجة البيانات المفلترة
    const filteredResults = useMemo(() => {
        return incidents.filter(inc => {
            const matchSearch = !filters.search || 
                inc.hassanTicketNo?.toLowerCase().includes(filters.search.toLowerCase()) || 
                inc.id.includes(filters.search) ||
                inc.description.toLowerCase().includes(filters.search.toLowerCase());
            const matchStatus = filters.status === 'all' || inc.status === filters.status;
            const matchSystem = filters.system === 'all' || inc.mainSystem === filters.system;
            const matchPriority = filters.priority === 'all' || inc.notes === filters.priority;
            
            return matchSearch && matchStatus && matchSystem && matchPriority;
        });
    }, [incidents, filters]);

    const totalPages = Math.ceil(filteredResults.length / itemsPerPage);
    const paginatedData = filteredResults.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    return (
        <div className="space-y-6 pb-10">
            {/* أداة البحث والفلترة العلوية */}
            <div className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-50 flex flex-col gap-4">
                <div className="relative">
                    <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                        type="text" 
                        placeholder="البحث برقم الحادث، رقم حسن، أو الوصف..." 
                        className="w-full bg-gray-50 border border-gray-100 rounded-2xl pr-12 pl-4 py-4 font-bold text-sm outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                        value={filters.search}
                        onChange={(e) => { setFilters({...filters, search: e.target.value}); setCurrentPage(1); }}
                    />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <FilterSelect label="الحالة" value={filters.status} onChange={(v) => { setFilters({...filters, status: v}); setCurrentPage(1); }} options={[IncidentStatus.Open, IncidentStatus.InProgress, IncidentStatus.Pending, IncidentStatus.Closed]} />
                    <FilterSelect label="النظام" value={filters.system} onChange={(v) => { setFilters({...filters, system: v}); setCurrentPage(1); }} options={settings.systems.map(s => s.name.ar)} />
                    <FilterSelect label="الأولوية" value={filters.priority} onChange={(v) => { setFilters({...filters, priority: v}); setCurrentPage(1); }} options={[Priority.P1, Priority.P2, Priority.P3, Priority.P4]} />
                    <div className="flex gap-2 items-end">
                        <button onClick={() => setFilters({search: '', status: 'all', system: 'all', priority: 'all', dateFrom: '', dateTo: ''})} className="flex-1 bg-gray-100 text-gray-500 py-2.5 rounded-xl font-bold text-xs hover:bg-gray-200 transition-colors">تصفير الفلاتر</button>
                    </div>
                </div>
            </div>

            {/* جدول البيانات المطور */}
            <div className="bg-white rounded-[32px] shadow-sm border border-gray-50 overflow-hidden">
                <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
                    <h3 className="font-black text-slate-800 flex items-center gap-2">
                        <LayoutList size={20} className="text-[var(--primary)]" />
                        سجلات الحوادث التفصيلية
                        <span className="bg-[var(--primary-light)] text-[var(--primary)] px-3 py-0.5 rounded-full text-[10px] font-black">{filteredResults.length} سجل</span>
                    </h3>
                    <div className="flex gap-2">
                         <button className="bg-white text-slate-600 px-4 py-2 rounded-xl text-xs font-bold hover:bg-gray-50 flex items-center gap-2 transition-all border border-gray-200"><FileSpreadsheet size={16}/> تصدير Excel</button>
                         <button className="bg-[var(--primary)] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-[var(--primary-hover)] flex items-center gap-2 shadow-lg shadow-[var(--primary)]/20 transition-all"><Printer size={16}/> طباعة الكل</button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-right text-sm whitespace-nowrap">
                        <thead className="bg-gray-50 text-gray-400 font-black text-[10px] uppercase">
                            <tr className="border-b border-gray-100">
                                <th className="p-5 text-center">رقم الحادث</th>
                                <th className="p-5">رقم بلاغ حسن</th>
                                <th className="p-5">النظام الرئيسي</th>
                                <th className="p-5">النظام الفرعي</th>
                                <th className="p-5">اسم الخدمة</th>
                                <th className="p-5 max-w-xs">وصف الحادث</th>
                                <th className="p-5">الموقع</th>
                                <th className="p-5">تاريخ البلاغ</th>
                                <th className="p-5">الأولوية</th>
                                <th className="p-5">الحالة</th>
                                <th className="p-5">الجهة</th>
                                <th className="p-5">إجراء الإغلاق</th>
                                <th className="p-5">الوقت المنقضي</th>
                                <th className="p-5 text-center sticky left-0 bg-gray-50 shadow-[-5px_0_10px_rgba(0,0,0,0.02)]">الإجراء</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {paginatedData.map(inc => (
                                <tr key={inc.id} className="hover:bg-blue-50/30 transition-colors group">
                                    <td className="p-5 font-black text-slate-700 text-center text-[10px]">{inc.hassanTicketNo}</td>
                                    <td className="p-5 font-black text-[var(--primary)]">{inc.hassanExternalNo || '-'}</td>
                                    <td className="p-5 font-bold text-slate-700">{inc.mainSystem}</td>
                                    <td className="p-5 font-bold text-gray-500">{inc.subSystem}</td>
                                    <td className="p-5 font-bold text-gray-400 text-xs">{inc.serviceName}</td>
                                    <td className="p-5 max-w-xs overflow-hidden text-ellipsis text-[11px] text-gray-500 font-medium" title={inc.description}>
                                        {inc.description.length > 50 ? inc.description.substring(0, 50) + "..." : inc.description}
                                    </td>
                                    <td className="p-5 text-xs font-bold text-gray-500">
                                        <div className="flex items-center gap-1.5"><MapPin size={12} className="text-gray-300"/> {inc.location}</div>
                                    </td>
                                    <td className="p-5 font-bold text-gray-500 text-xs" dir="ltr">{formatDate(inc.reportDate)}</td>
                                    <td className="p-5">
                                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black border ${inc.notes === Priority.P1 ? 'bg-red-50 text-red-600 border-red-100' : inc.notes === Priority.P2 ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                                            {inc.priority || inc.notes || Priority.P3}
                                        </span>
                                    </td>
                                    <td className="p-5">
                                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${inc.status === IncidentStatus.Closed ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                            <div className={`w-1.5 h-1.5 rounded-full ${inc.status === IncidentStatus.Closed ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                                            {inc.status}
                                        </span>
                                    </td>
                                    <td className="p-5 text-gray-600 font-bold text-xs">{inc.responsibleEntity}</td>
                                    <td className="p-5 text-gray-400 font-medium text-[11px]">{inc.closureActionType || '-'}</td>
                                    <td className="p-5">
                                        <div className="flex flex-col gap-0.5">
                                            <span className="font-black text-slate-700 text-xs flex items-center gap-1.5">
                                                <Clock size={12} className="text-[var(--primary)] opacity-50"/>
                                                {calculateBusinessElapsed(inc)}
                                            </span>
                                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">Business Hours</span>
                                        </div>
                                    </td>
                                    <td className="p-5 text-center sticky left-0 bg-white group-hover:bg-blue-50 shadow-[-5px_0_10px_rgba(0,0,0,0.02)]">
                                        <div className="flex items-center justify-center gap-2">
                                            <button 
                                                onClick={() => setViewingIncident(inc)}
                                                className="p-2 bg-gray-50 text-gray-400 hover:bg-[var(--primary)] hover:text-white rounded-xl transition-all shadow-sm" 
                                                title="مشاهدة البلاغ"
                                            >
                                                <Eye size={16}/>
                                            </button>
                                            <button 
                                                onClick={() => setEditingStatusIncident(inc)}
                                                className="p-2 bg-gray-50 text-gray-400 hover:bg-orange-500 hover:text-white rounded-xl transition-all shadow-sm" 
                                                title="تعديل الحالة"
                                            >
                                                <Edit3 size={16}/>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* شريط التحكم في الصفحات */}
                <div className="p-6 border-t border-gray-50 flex justify-between items-center bg-gray-50/20">
                    <p className="text-xs text-gray-400 font-bold">عرض {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredResults.length)} من {filteredResults.length}</p>
                    <div className="flex items-center gap-2">
                        <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)} className="p-2 rounded-lg border border-gray-100 bg-white hover:bg-gray-50 disabled:opacity-30"><ChevronRight size={18}/></button>
                        {Array.from({length: Math.min(totalPages, 5)}, (_, i) => (
                            <button key={i} onClick={() => setCurrentPage(i+1)} className={`w-8 h-8 rounded-lg text-xs font-black transition-all ${currentPage === i+1 ? 'bg-[var(--primary)] text-white shadow-md' : 'text-gray-400 bg-white hover:bg-gray-50 border'}`}>{i+1}</button>
                        ))}
                        <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} className="p-2 rounded-lg border border-gray-100 bg-white hover:bg-gray-50 disabled:opacity-30"><ChevronLeft size={18}/></button>
                    </div>
                </div>
            </div>

            {/* مودال مشاهدة البلاغ */}
            {viewingIncident && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in overflow-y-auto">
                    <div className="bg-white rounded-lg shadow-2xl relative max-w-4xl w-full my-8">
                        <button 
                            onClick={() => setViewingIncident(null)} 
                            className="absolute -top-12 left-0 bg-white p-3 rounded-2xl text-gray-500 hover:text-red-500 shadow-xl transition-all"
                        >
                            <X size={24}/>
                        </button>
                        <div className="max-h-[85vh] overflow-y-auto custom-scrollbar">
                            <IncidentReport incident={viewingIncident} />
                        </div>
                    </div>
                </div>
            )}

            {/* مودال تعديل الحالة (مبسط) */}
            {editingStatusIncident && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-6 bg-orange-50 border-b border-orange-100 flex justify-between items-center">
                            <h3 className="font-black text-orange-700 flex items-center gap-2"><Edit3 size={20}/> تعديل حالة البلاغ</h3>
                            <button onClick={() => setEditingStatusIncident(null)} className="text-orange-400 hover:text-orange-600"><X size={20}/></button>
                        </div>
                        <div className="p-8 space-y-6">
                            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                <p className="text-[10px] font-black text-gray-400 uppercase mb-1">بلاغ رقم</p>
                                <p className="font-black text-slate-800 text-lg">{editingStatusIncident.hassanTicketNo}</p>
                            </div>
                            <div className="space-y-3">
                                <label className="text-xs font-black text-slate-600 block">اختر الحالة الجديدة:</label>
                                {[IncidentStatus.Open, IncidentStatus.InProgress, IncidentStatus.Pending, IncidentStatus.Closed].map(status => (
                                    <button 
                                        key={status}
                                        onClick={() => {
                                            updateIncident(editingStatusIncident.id, { status });
                                            setEditingStatusIncident(null);
                                        }}
                                        className={`w-full p-4 rounded-2xl border text-right font-bold transition-all flex justify-between items-center ${editingStatusIncident.status === status ? 'border-[var(--primary)] bg-[var(--primary-light)] text-[var(--primary)]' : 'border-gray-100 bg-white hover:border-gray-200 text-slate-500'}`}
                                    >
                                        {status}
                                        {editingStatusIncident.status === status && <div className="w-2 h-2 rounded-full bg-[var(--primary)]"></div>}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportsPage;
