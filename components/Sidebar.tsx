
import React, { useState } from 'react';
import { 
    LayoutDashboard, Search, Briefcase, FileText, Menu, X, Settings, 
    PlusCircle, Inbox, BarChart2, TrendingUp, ChevronDown, ChevronUp, 
    Home, ClipboardList, Activity, ShieldCheck, FolderTree
} from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';

interface SidebarProps {
    isOpen: boolean;
    setIsOpen: (val: boolean) => void;
    currentPage: string;
    setCurrentPage: (page: string) => void;
    currentUser: { name: string; email: string; role: string; avatar?: string; };
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen, currentPage, setCurrentPage, currentUser }) => {
    const { t, settings, getName } = useSettings();
    const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
        incidents: true,
        settings: false
    });

    const toggleMenu = (menuId: string) => {
        setExpandedMenus(prev => ({ ...prev, [menuId]: !prev[menuId] }));
    };

    const sections = [
        {
            id: 'incidents',
            label: t('incidents'),
            icon: <ClipboardList size={20} />,
            items: [
                { id: 'dashboard', label: t('dashboard') },
                { id: 'new-incident', label: t('newIncident') },
                { id: 'search', label: t('search') },
                { id: 'contractor', label: t('contractor') },
                { id: 'receive-reports', label: t('receiveReports') },
                { id: 'reports', label: t('reports') },
                { id: 'analysis', label: t('analysis') },
                { id: 'improvement', label: t('improvement') },
            ]
        },
        {
            id: 'system_settings',
            label: t('systemSettings'),
            icon: <Settings size={20} />,
            items: [
                { id: 'settings', label: t('settings') },
                { id: 'users_management', label: t('usersManagement') }
            ]
        }
    ];

    return (
        <>
            <button className={`fixed top-4 z-50 p-2 bg-[var(--primary)] text-white rounded-lg md:hidden shadow-lg ${settings.language === 'ar' ? 'right-4' : 'left-4'}`} onClick={() => setIsOpen(!isOpen)}>
                {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            <aside className={`fixed top-0 h-full bg-white w-72 border-gray-100 transform transition-transform duration-300 z-40 flex flex-col py-8 px-4 ${settings.language === 'ar' ? 'right-0 border-l' : 'left-0 border-r'} ${isOpen ? 'translate-x-0' : settings.language === 'ar' ? 'translate-x-full' : '-translate-x-full'} md:translate-x-0 no-print overflow-y-auto`}>
                <div className="px-5 mb-10">
                    <div className="flex items-center gap-3">
                        {settings.organizationInfo.logo ? (
                            <img src={settings.organizationInfo.logo} alt="Logo" className="w-10 h-10 rounded-xl object-cover shadow-lg shadow-[var(--primary)]/20" />
                        ) : (
                            <div className="w-10 h-10 bg-[var(--primary)] rounded-xl flex items-center justify-center text-white shadow-lg shadow-[var(--primary)]/20">
                                <Activity size={24} />
                            </div>
                        )}
                        <div>
                            <h2 className="text-sm font-black text-slate-800 leading-tight max-w-[150px]">
                                {getName(settings.organizationInfo.name)}
                            </h2>
                            <p className="text-[9px] text-gray-400 font-bold uppercase mt-1">Control Center</p>
                        </div>
                    </div>
                </div>

                <nav className="flex-1 space-y-2">
                    {sections.map((section) => (
                        <div key={section.id} className="space-y-1">
                            <button onClick={() => toggleMenu(section.id)} className="w-full flex items-center justify-between px-4 py-3 rounded-xl hover:bg-gray-50 text-gray-500 transition-all font-bold text-sm">
                                <div className="flex items-center gap-3">
                                    <span className="text-gray-400">{section.icon}</span>
                                    <span>{section.label}</span>
                                </div>
                                {expandedMenus[section.id] ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </button>
                            
                            <div className={`overflow-hidden transition-all duration-300 ${expandedMenus[section.id] ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                                <div className={`mt-1 space-y-1 ${settings.language === 'ar' ? 'mr-8 border-r pr-3' : 'ml-8 border-l pl-3'} border-gray-100`}>
                                    {section.items.map((item) => (
                                        <button
                                            key={item.id}
                                            onClick={() => { setCurrentPage(item.id); if (window.innerWidth < 768) setIsOpen(false); }}
                                            className={`w-full px-3 py-2 rounded-lg text-xs font-bold transition-all ${settings.language === 'ar' ? 'text-right' : 'text-left'} ${currentPage === item.id ? 'text-[var(--primary)] bg-[var(--primary-light)]' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}
                                        >
                                            {item.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </nav>
            </aside>
        </>
    );
};

export default Sidebar;
