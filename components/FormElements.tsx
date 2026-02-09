
import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';

/**
 * Custom Dropdown Component (Droplist)
 */
export const FilterSelect = ({ label, value, onChange, options }: { label: string, value: string, onChange: (val: string) => void, options: string[] }) => {
    const { t } = useSettings();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (option: string) => {
        onChange(option);
        setIsOpen(false);
    };

    return (
        <div className="form-group mb-0 lg:col-span-1 relative" ref={dropdownRef}>
            <label className="text-[9px] text-gray-400 font-bold mb-1.5 block uppercase tracking-wide">{label}</label>
            
            <button 
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    w-full bg-white border rounded-xl px-3 py-2 flex items-center justify-between transition-all duration-200
                    ${isOpen ? 'border-[var(--primary)] ring-2 ring-[var(--primary-light)] shadow-md' : 'border-gray-200 hover:border-[var(--primary-border)] hover:shadow-sm'}
                `}
            >
                <span className={`text-xs font-bold truncate ${value === 'all' ? 'text-gray-500' : 'text-slate-800'}`}>
                    {value === 'all' ? t('all') : value}
                </span>
                <ChevronDown size={14} className={`text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[var(--primary)]' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute z-50 top-full left-0 right-0 mt-1.5 bg-white border border-gray-100 rounded-xl shadow-xl max-h-56 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200 scrollbar-thin">
                    <ul className="p-1">
                        {/* خيار "الكل" */}
                        <li 
                            onClick={() => handleSelect('all')}
                            className={`
                                px-4 py-2.5 rounded-lg cursor-pointer text-xs font-bold flex items-center justify-between mb-0.5
                                ${value === 'all' ? 'bg-[var(--primary-light)] text-[var(--primary)]' : 'text-slate-700 hover:bg-gray-50'}
                            `}
                        >
                            <div className="flex items-center gap-3 w-full">
                                {value === 'all' && <Check size={14} className="text-[var(--primary)] shrink-0" />}
                                <span className="flex-1">{t('all')}</span>
                            </div>
                        </li>
                        
                        {options.map((opt, idx) => (
                            <li 
                                key={idx}
                                onClick={() => handleSelect(opt)}
                                className={`
                                    px-4 py-2.5 rounded-lg cursor-pointer text-xs font-bold flex items-center justify-between mb-0.5 transition-colors
                                    ${value === opt ? 'bg-[var(--primary-light)] text-[var(--primary)]' : 'text-slate-700 hover:bg-gray-50'}
                                `}
                            >
                                <div className="flex items-center gap-3 w-full">
                                    {value === opt && <Check size={14} className="text-[var(--primary)] shrink-0" />}
                                    <span className="flex-1 truncate">{opt}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

/**
 * Custom DatePicker Component
 */
interface DateInputProps {
    label?: string;
    value: string;
    onChange: (val: string) => void;
    className?: string;
    buttonClassName?: string;
    disabled?: boolean;
}

export const DateInput = ({ label, value, onChange, className, buttonClassName, disabled = false }: DateInputProps) => {
    const { settings, formatDate, t } = useSettings();
    const isHijri = settings.calendarSystem === 'hijri';

    const [isOpen, setIsOpen] = useState(false);
    const [viewDate, setViewDate] = useState(new Date()); 
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (value) {
            const date = new Date(value);
            if (!isNaN(date.getTime())) {
                setViewDate(date);
            }
        }
    }, [isOpen, value]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const getHijriParts = (date: Date) => {
        const parts = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
            day: 'numeric', month: 'numeric', year: 'numeric'
        }).formatToParts(date);
        const getPart = (type: string) => parseInt(parts.find(p => p.type === type)?.value || '0');
        return { day: getPart('day'), month: getPart('month'), year: getPart('year') };
    };

    const getHijriMonthStart = (centerDate: Date) => {
        const { month: targetMonth } = getHijriParts(centerDate);
        let d = new Date(centerDate);
        for(let i=0; i<32; i++) {
             const prevD = new Date(d);
             prevD.setDate(d.getDate() - 1);
             if (getHijriParts(prevD).month !== targetMonth) return d;
             d.setDate(d.getDate() - 1);
        }
        return d;
    };

    const generateHijriGrid = () => {
        const startOfMonth = getHijriMonthStart(viewDate);
        const { month: currentMonth } = getHijriParts(startOfMonth);
        const startWeekday = startOfMonth.getDay(); 
        const gridDays = [];
        for(let i=0; i<startWeekday; i++) gridDays.push(null);
        let d = new Date(startOfMonth);
        for(let i=0; i<32; i++) {
            gridDays.push(new Date(d));
            d.setDate(d.getDate() + 1);
            if (getHijriParts(d).month !== currentMonth) break;
        }
        return gridDays;
    };

    const generateGregorianGrid = () => {
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();
        const startDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const gridDays = [];
        for(let i=0; i<startDay; i++) gridDays.push(null);
        for(let i=1; i<=daysInMonth; i++) gridDays.push(new Date(year, month, i));
        return gridDays;
    };

    const days = isHijri ? generateHijriGrid() : generateGregorianGrid();

    const handlePrevMonth = () => {
        if (isHijri) {
            const startOfCurrent = getHijriMonthStart(viewDate);
            const lastOfPrev = new Date(startOfCurrent);
            lastOfPrev.setDate(lastOfPrev.getDate() - 1);
            setViewDate(lastOfPrev);
        } else {
            setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
        }
    };

    const handleNextMonth = () => {
        if (isHijri) {
            const startOfCurrent = getHijriMonthStart(viewDate);
            let d = new Date(startOfCurrent);
            const { month: currentMonth } = getHijriParts(startOfCurrent);
            for(let i=0; i<32; i++) {
                d.setDate(d.getDate() + 1);
                if(getHijriParts(d).month !== currentMonth) {
                    setViewDate(d);
                    return;
                }
            }
        } else {
            setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
        }
    };

    const handleDateClick = (date: Date) => {
        const cleanDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
        onChange(cleanDate.toISOString().split('T')[0]);
        setIsOpen(false);
    };

    const handleToday = () => {
        const today = new Date();
        const cleanDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0);
        onChange(cleanDate.toISOString().split('T')[0]);
        setViewDate(cleanDate);
        setIsOpen(false);
    };

    const selectedDateObj = value ? new Date(value) : null;
    const weekDays = settings.language === 'ar' 
        ? ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
        : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    const viewTitle = isHijri 
        ? new Intl.DateTimeFormat(`${settings.language === 'en' ? 'en-US' : 'ar-SA'}-u-ca-islamic-umalqura`, { month: 'long', year: 'numeric' }).format(viewDate)
        : new Intl.DateTimeFormat(`${settings.language === 'en' ? 'en-US' : 'ar-SA'}-u-ca-gregory`, { month: 'long', year: 'numeric' }).format(viewDate);

    // Helpers for Dual Display
    const formatGregorian = (date: Date) => new Intl.DateTimeFormat('en-US-u-ca-gregory', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
    const formatHijri = (date: Date) => new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);

    return (
        <div className={className || "form-group mb-0 lg:col-span-1 relative"} ref={containerRef}>
            {label && <label className="text-[9px] text-gray-400 font-bold mb-1.5 block uppercase tracking-wide">{label}</label>}
            
            <button 
                type="button"
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className={buttonClassName || `
                    w-full bg-white border rounded-xl px-3 py-2 flex items-center justify-between transition-all duration-200
                    ${isOpen ? 'border-[var(--primary)] ring-2 ring-[var(--primary-light)] shadow-md' : 'border-gray-200 hover:border-[var(--primary-border)] hover:shadow-sm'}
                    ${disabled ? 'bg-gray-50 text-gray-400 cursor-not-allowed opacity-70' : ''}
                `}
            >
                <span className={`text-xs font-bold truncate ${!value ? 'text-gray-400' : 'text-slate-800'}`}>
                    {value && selectedDateObj ? formatDate(selectedDateObj) : t('selectDate')}
                </span>
                <CalendarIcon size={14} className={`text-gray-400 transition-colors ${isOpen ? 'text-[var(--primary)]' : ''}`} />
            </button>

            {isOpen && !disabled && (
                <div className="absolute z-50 top-full left-0 mt-2 bg-white rounded-[24px] shadow-2xl border border-gray-100 p-4 w-[320px] animate-in fade-in zoom-in-95 duration-200 origin-top-left select-none">
                    {/* Dual Date Header */}
                    <div className="bg-[var(--primary-light)] rounded-2xl p-4 mb-4 text-center border border-[var(--primary-border)]">
                        {selectedDateObj ? (
                            <div className="flex flex-col gap-1">
                                <div className="text-[var(--primary)] text-sm font-black dir-rtl">
                                    {formatHijri(selectedDateObj)}
                                </div>
                                <div className="text-gray-500 text-[10px] font-bold uppercase tracking-wider dir-ltr border-t border-[var(--primary)]/10 pt-1 mt-1">
                                    {formatGregorian(selectedDateObj)}
                                </div>
                            </div>
                        ) : (
                            <span className="text-gray-400 text-xs font-bold block py-2">لم يتم تحديد تاريخ</span>
                        )}
                    </div>

                    <div className="flex justify-center items-center mb-4 gap-2">
                         <button type="button" onClick={handleToday} className="flex-1 bg-gray-50 px-3 py-1.5 text-[10px] font-bold text-gray-600 hover:bg-white hover:shadow-sm rounded-lg transition-all border border-transparent hover:border-gray-100">{t('today')}</button>
                    </div>
                    <div className="flex justify-between items-center mb-4 px-2">
                        <button type="button" onClick={handlePrevMonth} className="p-1.5 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"><ChevronRight size={18} className="transform rotate-180 rtl:rotate-0" /></button>
                        <span className="font-bold text-slate-800 text-sm">{viewTitle}</span>
                        <button type="button" onClick={handleNextMonth} className="p-1.5 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"><ChevronLeft size={18} className="transform rotate-180 rtl:rotate-0" /></button>
                    </div>
                    <div className="grid grid-cols-7 mb-2 text-center">
                        {weekDays.map(d => (
                            <span key={d} className="text-[10px] text-gray-400 font-bold py-1">{d}</span>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1 mb-4">
                        {days.map((date, i) => {
                            if (!date) return <div key={i} className="h-8"></div>;
                            const isSelected = selectedDateObj && date.getDate() === selectedDateObj.getDate() && date.getMonth() === selectedDateObj.getMonth() && date.getFullYear() === selectedDateObj.getFullYear();
                            const isToday = new Date().toDateString() === date.toDateString();
                            let dayNum = date.getDate().toString();
                            if (isHijri) {
                                dayNum = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', { day: 'numeric' }).format(date);
                            }
                            return (
                                <button
                                    type="button"
                                    key={i}
                                    onClick={() => handleDateClick(date)}
                                    className={`
                                        h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-all mx-auto
                                        ${isSelected 
                                            ? 'bg-[var(--primary)] text-white shadow-md shadow-[var(--primary-border)] scale-110' 
                                            : isToday 
                                                ? 'bg-[var(--primary-light)] text-[var(--primary)] border border-[var(--primary-border)]' 
                                                : 'text-slate-600 hover:bg-gray-100'}
                                    `}
                                >
                                    {dayNum}
                                </button>
                            );
                        })}
                    </div>
                    <div className="flex gap-3 pt-2 border-t border-gray-50">
                        <button type="button" onClick={() => setIsOpen(false)} className="flex-1 py-2 rounded-xl text-gray-500 font-bold text-xs hover:bg-gray-50">{t('close')}</button>
                    </div>
                </div>
            )}
        </div>
    );
};
