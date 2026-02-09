
import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import SearchPage from './pages/Search';
import ContractorPortal from './pages/ContractorPortal';
import ReceiveReports from './pages/ReceiveReports';
import ReportsPage from './pages/Reports';
import NewIncident from './pages/NewIncident';
import SettingsPage from './pages/SettingsPage';
import UserManagement from './pages/UserManagement'; 
import IncidentAnalysis from './pages/IncidentAnalysis';
import ContinuousImprovement from './pages/ContinuousImprovement';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { IncidentsProvider } from './contexts/IncidentsContext';
import { Bell, Globe, Activity, CalendarRange } from 'lucide-react';

const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const { settings, formatDate, t, toggleLanguage, toggleCalendar } = useSettings();

  const [currentUser] = useState({
      name: 'م. محمد القرني',
      email: 'm.alqarni@cmc.gov.sa',
      role: 'مدير النظام (ADMIN)', 
      avatar: 'https://ui-avatars.com/api/?name=Mohammed+AlQarni&background=random&color=fff&size=128'
  });

  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
      const timer = setInterval(() => setCurrentTime(new Date()), 1000);
      return () => clearInterval(timer);
  }, []);

  // دالة توزيع الصفحات (Page Dispatcher)
  const renderPage = useMemo(() => {
    switch(currentPage) {
        // إدارة الحوادث
        case 'dashboard': return <Dashboard />;
        case 'new-incident': return <NewIncident setCurrentPage={setCurrentPage} />;
        case 'search': return <SearchPage />;
        case 'contractor': return <ContractorPortal />;
        case 'receive-reports': return <ReceiveReports />;
        case 'reports': return <ReportsPage />;
        case 'analysis': return <IncidentAnalysis />;
        case 'improvement': return <ContinuousImprovement />;
        
        // الإعدادات والمستخدمين
        case 'settings': return <SettingsPage />;
        case 'users_management': return <UserManagement />;
        
        default: return <Dashboard />;
    }
  }, [currentPage]);

  // تحديد الاتجاه بناءً على اللغة
  const dir = settings.language === 'ar' ? 'rtl' : 'ltr';

  return (
    <div className={`min-h-screen bg-[#F3F4F6] flex font-tajawal`} dir={dir}>
        <Sidebar 
            isOpen={isSidebarOpen} 
            setIsOpen={setIsSidebarOpen}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            currentUser={currentUser}
        />

        <main className={`flex-1 transition-all duration-300 min-h-screen flex flex-col overflow-x-hidden ${settings.language === 'ar' ? 'md:mr-72' : 'md:ml-72'}`}>
            <header className="bg-transparent px-4 md:px-8 py-6 flex flex-col md:flex-row justify-between items-center gap-4 no-print sticky top-0 z-30 backdrop-blur-md">
                <div className="flex-1 w-full md:w-auto">
                    <h1 className="text-xl font-black text-slate-800">
                        {t('appTitle')}
                    </h1>
                    <p className="text-[10px] text-[var(--primary)] font-bold uppercase tracking-widest mt-1">{t('appSubtitle')}</p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="hidden md:flex flex-col items-end leading-none mx-2">
                        <span className="text-xs font-black text-slate-800">{formatDate(currentTime)}</span>
                        <span className="text-[14px] font-black text-[var(--primary)] mt-1" dir="ltr">{currentTime.toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                    
                    <button onClick={toggleCalendar} className="p-3 bg-white rounded-2xl text-gray-400 hover:text-[var(--primary)] transition-all shadow-sm border border-gray-100 flex items-center gap-2">
                        <CalendarRange size={20} />
                        <span className="text-[10px] font-bold uppercase hidden lg:inline">{settings.calendarSystem === 'hijri' ? 'هجري' : 'ميلادي'}</span>
                    </button>

                    <button onClick={toggleLanguage} className="p-3 bg-white rounded-2xl text-gray-400 hover:text-[var(--primary)] transition-all shadow-sm border border-gray-100 flex items-center gap-2">
                        <Globe size={20} />
                        <span className="text-[10px] font-bold uppercase hidden lg:inline">{settings.language === 'ar' ? 'EN' : 'عربي'}</span>
                    </button>

                    <button className="p-3 bg-white rounded-2xl text-gray-400 hover:text-[var(--primary)] transition-all shadow-sm border border-gray-100 relative">
                        <Bell size={20} />
                        <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
                    </button>

                    {/* Separator */}
                    <div className="w-px h-8 bg-gray-300 mx-1 hidden md:block opacity-50"></div>

                    {/* User Profile Widget (Left of Notifications) */}
                    <div className="flex items-center gap-3 hidden md:flex pl-2">
                        <div className="text-end leading-tight">
                            <p className="text-sm font-black text-slate-800">{currentUser.name}</p>
                            <p className="text-[10px] font-bold text-[var(--primary)] uppercase tracking-wider" dir="ltr">{currentUser.role}</p>
                        </div>
                        <div className="w-12 h-12 rounded-[18px] bg-[#A5F3FC] text-[#0E7490] flex items-center justify-center font-black text-lg shadow-sm border-2 border-white">
                            MA
                        </div>
                    </div>
                </div>
            </header>

            <div className="px-4 md:px-8 pb-10 flex-1">
                {renderPage}
            </div>

            <footer className="py-6 text-center text-gray-400 text-[10px] font-bold border-t border-gray-100 no-print">
                {t('footer')}
            </footer>
        </main>
    </div>
  );
};

const RootApp = () => (
    <SettingsProvider>
        <IncidentsProvider>
            <App />
        </IncidentsProvider>
    </SettingsProvider>
);

export default RootApp;
