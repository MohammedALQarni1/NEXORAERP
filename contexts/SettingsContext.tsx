import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { EscalationLevel, Priority, ImpactLevel, UrgencyLevel } from '../types';
import { translations } from '../services/translations';

export interface BilingualLabel {
    ar: string;
    en: string;
}

export interface OrganizationInfo {
    name: BilingualLabel;
    logo: string | null;
}

export interface ThemeSettings {
    primaryColor: string;
}

export interface Service {
    id: string;
    name: BilingualLabel;
}

export interface SubSystem {
    id: string;
    name: BilingualLabel;
    services: Service[];
}

export interface MainSystem {
    id: string;
    name: BilingualLabel;
    subSystems: SubSystem[];
}

export interface EscalationLevelDefinition {
    id: string;
    name: BilingualLabel;
    code: string; 
}

export interface Team {
    id: string;
    name: BilingualLabel;
    escalationLevelId: string; 
}

export interface User {
    id: string;
    name: string;
    email: string;
    roleId: string;
    roleName?: string; // Display purposes
    escalationLevelId?: string;
    teamId?: string;
    status: 'active' | 'inactive';
}

// تعريف أنواع الصلاحيات الفرعية (المعايير العالمية) - تم تحديثها لتشمل نطاق البيانات
export type PermissionAction = 'view_own' | 'view_team' | 'view_all' | 'view' | 'create' | 'edit' | 'delete' | 'export' | 'approve';

// واجهة الأدوار الوظيفية المحدثة
export interface JobRole {
    id: string;
    name: BilingualLabel;
    permissions: string[]; 
}

export interface LocationItem {
    id: string;
    code: string;
    name: BilingualLabel;
    sectorId: string;
}

export interface Sector {
    id: string;
    name: BilingualLabel;
}

// --- واجهة التنبيهات الجديدة ---
export interface SystemAlert {
    id: string;
    message: string;
    type: 'info' | 'warning' | 'urgent' | 'success';
    targetAudience: string;
    isActive: boolean;
    createdAt: string;
    createdBy: string;
}

// تحديث الموديولات لاستخدام مستويات العرض الجديدة بدلاً من العرض العام
export const PERMISSION_MODULES = [
    { key: 'DASHBOARD', ar: 'لوحة التحكم', en: 'Dashboard', actions: ['view_own', 'view_all', 'export'] },
    { key: 'INCIDENTS', ar: 'إدارة البلاغات', en: 'Incident Management', actions: ['view_own', 'view_team', 'view_all', 'create', 'edit', 'delete', 'export'] },
    { key: 'CONTRACTORS', ar: 'بوابة المقاولين', en: 'Contractor Portal', actions: ['view_own', 'view_team', 'edit', 'approve'] },
    { key: 'QUALITY', ar: 'الجودة والتدقيق', en: 'Quality & Audit', actions: ['view_all', 'approve', 'export'] },
    { key: 'ANALYTICS', ar: 'التحليلات والتقارير', en: 'Analytics & Reports', actions: ['view_own', 'view_team', 'view_all', 'export'] },
    { key: 'USERS', ar: 'إدارة المستخدمين', en: 'User Management', actions: ['view', 'create', 'edit', 'delete'] }, // Users usually imply global view for admins
    { key: 'SETTINGS', ar: 'إعدادات النظام', en: 'System Settings', actions: ['view', 'edit'] }
];

export const ACTION_LABELS: Record<PermissionAction, { ar: string, en: string, color: string }> = {
    view: { ar: 'دخول', en: 'Access', color: 'gray' },
    view_own: { ar: 'عرض (المسند لي)', en: 'View (Assigned)', color: 'blue' },
    view_team: { ar: 'عرض (الدور/الفريق)', en: 'View (Role/Team)', color: 'cyan' },
    view_all: { ar: 'عرض (شامل)', en: 'View (Global)', color: 'indigo' },
    create: { ar: 'إضافة', en: 'Create', color: 'green' },
    edit: { ar: 'تعديل', en: 'Update', color: 'orange' },
    delete: { ar: 'حذف', en: 'Delete', color: 'red' },
    export: { ar: 'تصدير', en: 'Export', color: 'purple' },
    approve: { ar: 'اعتماد', en: 'Approve', color: 'emerald' }
};

export interface SettingsState {
    organizationInfo: OrganizationInfo;
    theme: ThemeSettings;
    systems: MainSystem[];
    sectors: Sector[];
    locations: LocationItem[];
    escalationLevels: EscalationLevelDefinition[];
    teams: Team[];
    jobRoles: JobRole[];
    users: User[];
    systemAlerts: SystemAlert[]; // Added alerts array
    closureActions: { id: string; name: BilingualLabel }[];
    procedureStatuses: { id: string; name: BilingualLabel }[];
    slaConfig: {
        mttaTarget: number;
        mttrTarget: number;
        workingDays: number[];
        slaRules: Record<string, any>;
        closureActionDurations: Record<string, number>;
    };
    calendarSystem: 'gregorian' | 'hijri';
    language: 'ar' | 'en';
}

interface SettingsContextType {
    settings: SettingsState;
    updateSettings: (newSettings: SettingsState) => void;
    resetSettings: () => void;
    toggleLanguage: () => void;
    toggleCalendar: () => void;
    t: (key: keyof typeof translations['ar']) => string;
    getName: (item: BilingualLabel | undefined) => string;
    getLocationDisplayName: (loc: LocationItem | undefined) => string;
    formatDate: (date: string | Date, options?: Intl.DateTimeFormatOptions) => string;
    calculatePriority: (impact: ImpactLevel, urgency: UrgencyLevel) => Priority;
    calculateBusinessDate: (date: Date, hoursToAdd: number) => Date;
}

const defaultSettings: SettingsState = {
    calendarSystem: 'hijri', 
    language: 'ar',
    organizationInfo: {
        name: { ar: '(NEXORA ERP System)', en: '(NEXORA ERP System)' },
        logo: null
    },
    theme: {
        primaryColor: '#6854EF'
    },
    systems: [
        {
            id: '1',
            name: { ar: 'الأنظمة الأمنية', en: 'Security Systems' },
            subSystems: [
                { 
                    id: '1-1', 
                    name: { ar: 'نظام المراقبة بالكاميرات (CCTV)', en: 'CCTV Surveillance' }, 
                    services: [
                        { id: '1-1-1', name: { ar: 'البث المباشر', en: 'Live Feed' } }
                    ] 
                }
            ]
        }
    ],
    sectors: [
        { id: 'sec-1', name: { ar: 'القطاع الأوسط', en: 'Central Sector' } }
    ],
    locations: [
        { id: 'loc-1', code: 'HQ-RYD', name: { ar: 'الرياض - المقر الرئيسي', en: 'Riyadh - HQ' }, sectorId: 'sec-1' }
    ],
    escalationLevels: [
        { id: 'esc-1', code: 'L1', name: { ar: 'المستوى الأول - استقبال', en: 'Level 1 - Helpdesk' } },
        { id: 'esc-2', code: 'L2', name: { ar: 'المستوى الثاني - تخصصي', en: 'Level 2 - Specialized' } },
        { id: 'esc-3', code: 'L3', name: { ar: 'المستوى الثالث - مقاول', en: 'Level 3 - Vendor/Contractor' } }
    ],
    teams: [
        { id: 'team-1', name: { ar: 'الدعم الفني (Help Desk)', en: 'Technical Support' }, escalationLevelId: 'esc-1' }
    ],
    jobRoles: [
        { id: 'role-1', name: { ar: 'مدير عمليات', en: 'Operations Manager' }, permissions: ['DASHBOARD_view_all', 'INCIDENTS_view_all', 'INCIDENTS_create', 'INCIDENTS_edit', 'USERS_view', 'SETTINGS_view', 'QUALITY_approve', 'ANALYTICS_view_all'] },
        { id: 'role-2', name: { ar: 'مشغل مركز الاتصال', en: 'Call Center Agent' }, permissions: ['INCIDENTS_view_own', 'INCIDENTS_create', 'DASHBOARD_view_own'] },
        { id: 'role-3', name: { ar: 'فني مقاول', en: 'Contractor Technician' }, permissions: ['CONTRACTORS_view_own', 'CONTRACTORS_edit'] }
    ],
    users: [
        { id: 'u-1', name: 'م. محمد القرني', email: 'admin@cmc.gov.sa', roleId: 'role-1', roleName: 'مدير عمليات', status: 'active' }
    ],
    systemAlerts: [
        { id: 'alert-1', message: 'تنبيه: سيتم إجراء صيانة دورية للنظام يوم الجمعة القادم من 2 صباحاً حتى 6 صباحاً.', type: 'info', targetAudience: 'الكل', isActive: true, createdAt: new Date().toISOString(), createdBy: '(NEXORA ERP System)' },
        { id: 'alert-2', message: 'عاجل: يرجى من جميع المقاولين تحديث حالة البلاغات المتأخرة قبل نهاية الدوام.', type: 'urgent', targetAudience: 'المقاولين', isActive: true, createdAt: new Date().toISOString(), createdBy: 'مدير العمليات' }
    ],
    closureActions: [
        { id: '1', name: { ar: 'لا يتطلب إجراء', en: 'No Action Required' } }
    ],
    procedureStatuses: [
        { id: '1', name: { ar: 'لم يبدأ', en: 'Not Started' } }
    ],
    slaConfig: {
        mttaTarget: 15, 
        mttrTarget: 4, 
        workingDays: [0, 1, 2, 3, 4],
        slaRules: {
            [Priority.P1]: { resolutionTimeHours: 4 },
            [Priority.P2]: { resolutionTimeHours: 8 },
            [Priority.P3]: { resolutionTimeHours: 24 },
            [Priority.P4]: { resolutionTimeHours: 72 },
        },
        closureActionDurations: {}
    }
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

// Helper to lighten/darken color
const adjustColor = (color: string, amount: number) => {
    return '#' + color.replace(/^#/, '').replace(/../g, color => ('0' + Math.min(255, Math.max(0, parseInt(color, 16) + amount)).toString(16)).substr(-2));
}

// Helper to get RGB string for opacity support
const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : null;
}

// Helper for lighter mix (tint)
const lightenColor = (hex: string, percent: number) => {
    const num = parseInt(hex.replace("#",""), 16),
    amt = Math.round(2.55 * percent),
    R = (num >> 16) + amt,
    B = (num >> 8 & 0x00FF) + amt,
    G = (num & 0x0000FF) + amt;
    return "#" + (0x1000000 + (R<255?R<1?0:R:255)*0x10000 + (B<255?B<1?0:B:255)*0x100 + (G<255?G<1?0:G:255)).toString(16).slice(1);
};

export const SettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [settings, setSettings] = useState<SettingsState>(defaultSettings);

    const updateSettings = (newSettings: SettingsState) => setSettings(newSettings);
    const resetSettings = () => setSettings(defaultSettings);
    const toggleLanguage = () => setSettings(prev => ({...prev, language: prev.language === 'ar' ? 'en' : 'ar'}));
    const toggleCalendar = () => setSettings(prev => ({...prev, calendarSystem: prev.calendarSystem === 'gregorian' ? 'hijri' : 'gregorian'}));
    
    const t = (key: keyof typeof translations['ar']) => translations[settings.language][key] || key;
    const getName = (item: BilingualLabel | undefined) => !item ? '' : (settings.language === 'ar' ? item.ar : item.en);
    
    // Apply CSS Variables for Theme
    useEffect(() => {
        const root = document.documentElement;
        const primary = settings.theme.primaryColor || '#6854EF';
        
        // Primary
        root.style.setProperty('--primary', primary);
        // Hover (Darker)
        root.style.setProperty('--primary-hover', adjustColor(primary, -20));
        // Light BG (Tint)
        root.style.setProperty('--primary-light', lightenColor(primary, 90)); // Very light tint
        // Border (Lighter)
        root.style.setProperty('--primary-border', lightenColor(primary, 60)); // Light tint for borders
        
        // RGB for Opacity
        const rgb = hexToRgb(primary);
        if (rgb) root.style.setProperty('--primary-rgb', rgb);

    }, [settings.theme.primaryColor]);

    const getLocationDisplayName = (loc: LocationItem | undefined) => {
        if (!loc) return '';
        const name = settings.language === 'ar' ? loc.name.ar : loc.name.en;
        return `${loc.code} - ${name}`;
    };

    const formatDate = (date: string | Date, options?: Intl.DateTimeFormatOptions) => {
        if (!date) return '-';
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        if (isNaN(dateObj.getTime())) return '-';
        const locale = settings.language === 'en' ? 'en-US' : 'ar-SA';
        const calendar = settings.calendarSystem === 'hijri' ? 'islamic-umalqura' : 'gregory';
        return new Intl.DateTimeFormat(`${locale}-u-ca-${calendar}`, { day: 'numeric', month: 'long', year: 'numeric', ...options }).format(dateObj);
    };

    const calculatePriority = (impact: ImpactLevel, urgency: UrgencyLevel): Priority => {
        const i = impact.split(' -')[0];
        const u = urgency.split(' -')[0];
        if (i === 'I1' && (u === 'U1' || u === 'U2')) return Priority.P1;
        if (i === 'I2' && u === 'U1') return Priority.P1;
        return Priority.P3;
    };

    const calculateBusinessDate = (date: Date, hoursToAdd: number) => {
        // Simple implementation - needs real business hours logic
        const newDate = new Date(date);
        newDate.setHours(newDate.getHours() + hoursToAdd);
        return newDate;
    }

    return (
        <SettingsContext.Provider value={{ settings, updateSettings, resetSettings, toggleLanguage, toggleCalendar, t, getName, getLocationDisplayName, formatDate, calculatePriority, calculateBusinessDate }}>
            {children}
        </SettingsContext.Provider>
    );
};

export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (!context) throw new Error('useSettings must be used within an SettingsProvider');
    return context;
};