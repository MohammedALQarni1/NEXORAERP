
import React, { useState, useEffect } from 'react';
import { Search as SearchIcon, Printer, AlertTriangle, Hexagon } from 'lucide-react';
import { useIncidents } from '../contexts/IncidentsContext';
import { Incident } from '../types';
import IncidentReport from '../components/IncidentReport';

const SearchPage: React.FC = () => {
    const { incidents } = useIncidents();
    const [searchTerm, setSearchTerm] = useState('');
    const [result, setResult] = useState<Incident | null>(null);
    const [notFound, setNotFound] = useState(false);
    const [scale, setScale] = useState(1);
    
    const A4_WIDTH_PX = 794; 
    const A4_HEIGHT_PX = 1123; 

    useEffect(() => {
        const handleResize = () => {
            if (result) {
                const screenWidth = window.innerWidth;
                const margin = 20; 
                if (screenWidth < (A4_WIDTH_PX + margin)) {
                    setScale((screenWidth - margin) / A4_WIDTH_PX);
                } else {
                    setScale(1);
                }
            }
        };
        window.addEventListener('resize', handleResize);
        handleResize();
        return () => window.removeEventListener('resize', handleResize);
    }, [result]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const found = incidents.find(i => 
            i.hassanTicketNo?.toLowerCase() === searchTerm.toLowerCase() || 
            i.contractorTicketNo?.toLowerCase() === searchTerm.toLowerCase()
        );
        if (found) {
            setResult(found);
            setNotFound(false);
        } else {
            setResult(null);
            setNotFound(true);
        }
    };

    const handlePrint = () => {
        if (!result) return;
        const originalTitle = document.title;
        document.title = result.hassanTicketNo || 'Incident_Report';
        window.print();
        document.title = originalTitle;
    };

    return (
        <div className="max-w-5xl mx-auto space-y-8 pb-10">
            <div className="bg-white p-10 rounded-[32px] shadow-sm text-center border border-gray-50 no-print">
                <div className="w-16 h-16 bg-[var(--primary-light)] rounded-full flex items-center justify-center mx-auto mb-6 text-[var(--primary)]">
                    <SearchIcon size={32} />
                </div>
                <h2 className="text-2xl font-black text-slate-800 mb-2">البحث عن حادث</h2>
                <p className="text-gray-400 mb-8 font-medium">أدخل رقم الحادث (INC-XXXX) أو رقم حادث المقاول للعرض</p>
                <form onSubmit={handleSearch} className="flex gap-2 max-w-lg mx-auto relative">
                    <input 
                        type="text" 
                        placeholder="مثال: INC-1005"
                        className="w-full bg-gray-50 border border-gray-100 rounded-full py-4 focus:ring-4 focus:ring-[var(--primary-border)] focus:border-[var(--primary)] outline-none transition-all pl-32 pr-14 text-lg"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <SearchIcon className="absolute right-6 top-5 text-gray-400" size={20} />
                    <button type="submit" className="absolute left-2 top-2 bottom-2 bg-[var(--primary)] text-white px-8 rounded-full hover:bg-[var(--primary-hover)] font-bold shadow-md transition-all">بحث</button>
                </form>
                {notFound && (
                    <div className="mt-6 p-4 bg-red-50 text-red-600 rounded-2xl inline-flex items-center gap-2 font-bold text-sm">
                        <AlertTriangle size={20} /> لم يتم العثور على حادث بهذا الرقم
                    </div>
                )}
            </div>

            {result && (
                <div className="flex flex-col items-center w-full">
                    <div className="w-full flex justify-end mb-4 no-print px-4 md:px-0 max-w-[794px]">
                         <button onClick={handlePrint} className="bg-white text-slate-700 px-6 py-2.5 rounded-xl shadow-sm border border-gray-100 hover:bg-gray-50 flex items-center gap-2 font-bold text-sm">
                            <Printer size={18} /> طباعة / تصدير PDF
                        </button>
                    </div>
                    <div style={{ width: '100%', height: scale < 1 ? `${A4_HEIGHT_PX * scale}px` : 'auto', display: 'flex', justifyContent: 'center', overflow: 'hidden', direction: 'ltr' }}>
                        <IncidentReport incident={result} scale={scale} />
                    </div>
                </div>
            )}
        </div>
    );
};

export default SearchPage;
