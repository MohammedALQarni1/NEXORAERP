import React, { useState, useMemo, useRef, useEffect } from 'react';
import { User, Shield, Edit, Trash, Plus, X, Briefcase, Layers, CheckCircle2, ChevronDown, Check, Mail, Phone, Lock, ShieldAlert } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { EscalationLevel } from '../types';

const inputStyle = "w-full bg-white border border-gray-300 text-slate-700 rounded-xl px-4 py-3.5 focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all outline-none placeholder-gray-300 text-sm font-bold shadow-sm hover:border-gray-400 disabled:bg-gray-50 disabled:text-gray-400";
const labelStyle = "block text-sm font-bold text-gray-700 mb-2";

const CustomSelect = ({ label, name, value, options, placeholder, onChange, required, disabled }: any) => {
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const h = (e: any) => { if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setIsOpen(false); };
        document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h);
    }, []);
    return (
        <div className="mb-5" ref={wrapperRef}>
            <label className={labelStyle}>{label} {required && <span className="text-red-500">*</span>}</label>
            <div className={`${inputStyle} flex items-center justify-between relative select-none ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`} onClick={() => !disabled && setIsOpen(!isOpen)}>
                <span className={!value ? "text-gray-400 font-normal" : "text-slate-700"}>{value || placeholder}</span>
                <ChevronDown className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[var(--primary)]' : ''}`} size={20} />
                {isOpen && !disabled && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-100 rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
                        <ul className="py-1">
                            {options.map((opt: {id: string, name: string}) => (
                                <li key={opt.id} onClick={(e) => { e.stopPropagation(); onChange(name, opt.id, opt.name); setIsOpen(false); }} className={`px-4 py-3 text-sm font-bold border-b border-gray-50 last:border-0 hover:bg-[var(--primary-light)] hover:text-[var(--primary)] transition-colors cursor-pointer flex justify-between items-center ${value === opt.name ? 'bg-[var(--primary-light)] text-[var(--primary)]' : 'text-slate-600'}`}>{opt.name}{value === opt.name && <Check size={16} />}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};

const UserManagement: React.FC = () => {
    const { settings, updateSettings, getName, t } = useSettings();
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [formData, setFormData] = useState({ 
        name: '', 
        email: '', 
        roleId: '', 
        roleName: '',
        escalationLevelId: '', 
        escalationLevelName: '',
        teamId: '', 
        teamName: '',
        status: 'active' 
    });

    const jobRoleOptions = useMemo(() => 
        settings.jobRoles.map(r => ({ id: r.id, name: getName(r.name) }))
    , [settings.jobRoles, settings.language]);

    const escalationOptions = useMemo(() => 
        settings.escalationLevels.map(e => ({ id: e.id, name: getName(e.name) }))
    , [settings.escalationLevels, settings.language]);

    const teamOptions = useMemo(() => {
        if (!formData.escalationLevelId) return settings.teams.map(t => ({ id: t.id, name: getName(t.name) }));
        return settings.teams
            .filter(t => t.escalationLevelId === formData.escalationLevelId)
            .map(t => ({ id: t.id, name: getName(t.name) }));
    }, [formData.escalationLevelId, settings.teams, settings.language]);

    const handleDropdownChange = (name: string, id: string, label: string) => {
        if (name === 'escalationLevelId') {
            setFormData(prev => ({ ...prev, escalationLevelId: id, escalationLevelName: label, teamId: '', teamName: '' }));
        } else if (name === 'teamId') {
            setFormData(prev => ({ ...prev, teamId: id, teamName: label }));
        } else if (name === 'roleId') {
            setFormData(prev => ({ ...prev, roleId: id, roleName: label }));
        }
    };

    const handleAddUser = () => {
        if (!formData.name || !formData.email || !formData.roleId) return;
        
        const newUser = {
            id: `u-${Date.now()}`,
            name: formData.name,
            email: formData.email,
            roleId: formData.roleId,
            roleName: formData.roleName,
            escalationLevelId: formData.escalationLevelId,
            teamId: formData.teamId,
            status: 'active' as const
        };

        updateSettings({
            ...settings,
            users: [...settings.users, newUser]
        });

        setIsModalOpen(false);
        setFormData({ 
            name: '', email: '', roleId: '', roleName: '', 
            escalationLevelId: '', escalationLevelName: '', teamId: '', teamName: '', status: 'active' 
        });
    };

    const deleteUser = (id: string) => {
        if (window.confirm("هل أنت متأكد من حذف هذا المستخدم؟")) {
            updateSettings({
                ...settings,
                users: settings.users.filter(u => u.id !== id)
            });
        }
    };

    return (
        <div className="max-w-6xl mx-auto pb-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h2 className="text-2xl font-black text-slate-800">{t('usersManagement')}</h2>
                    <p className="text-sm text-gray-400 font-bold mt-1">إدارة المستخدمين وربطهم بالأدوار الوظيفية وصلاحياتها</p>
                </div>
                <button onClick={() => setIsModalOpen(true)} className="w-full md:w-auto bg-[var(--primary)] text-white px-6 py-3 rounded-xl hover:bg-[var(--primary-hover)] flex justify-center items-center gap-2 shadow-lg shadow-[var(--primary-border)] transition-all active:scale-95 font-bold">
                    <Plus size={20} /> إضافة مستخدم جديد
                </button>
            </div>

            <div className="bg-white rounded-[32px] border shadow-sm overflow-hidden">
                <table className="w-full text-right">
                    <thead className="bg-gray-50 text-[10px] uppercase text-gray-400 font-black">
                        <tr>
                            <th className="p-6">الاسم / البريد</th>
                            <th className="p-6">الدور الوظيفي</th>
                            <th className="p-6">الفريق / المستوى</th>
                            <th className="p-6 text-center">الحالة</th>
                            <th className="p-6 text-center">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {settings.users.map(user => (
                            <tr key={user.id} className="group hover:bg-gray-50/50 transition-colors">
                                <td className="p-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-[var(--primary-light)] text-[var(--primary)] flex items-center justify-center font-black text-sm">
                                            {user.name.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="text-sm font-black text-slate-800">{user.name}</p>
                                            <p className="text-xs text-gray-400 font-medium">{user.email}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="p-6">
                                    <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg text-xs font-bold border border-indigo-100">{user.roleName || 'غير محدد'}</span>
                                </td>
                                <td className="p-6">
                                    {user.teamId ? (
                                        <div className="text-xs font-bold text-gray-500">
                                            {getName(settings.teams.find(t => t.id === user.teamId)?.name)}
                                        </div>
                                    ) : '-'}
                                </td>
                                <td className="p-6 text-center">
                                    <span className="inline-block w-2.5 h-2.5 rounded-full bg-green-500 shadow-sm"></span>
                                </td>
                                <td className="p-6 text-center">
                                    <button onClick={() => deleteUser(user.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                                        <Trash size={18} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {settings.users.length === 0 && (
                            <tr>
                                <td colSpan={5} className="p-10 text-center text-gray-400 font-bold">لا يوجد مستخدمين مسجلين</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-[40px] shadow-2xl w-full md:max-w-2xl overflow-hidden animate-in zoom-in-95">
                        <div className="p-8 bg-[var(--primary-light)] border-b border-[var(--primary-border)] flex justify-between items-center">
                            <h3 className="font-black text-xl text-slate-800 flex items-center gap-2"><User size={24} className="text-[var(--primary)]"/> إضافة مستخدم لنظام (NEXORA ERP System)</h3>
                            <button onClick={() => setIsModalOpen(false)} className="bg-white text-gray-400 p-2 rounded-full hover:bg-red-50 hover:text-red-500 transition-colors"><X size={20}/></button>
                        </div>
                        <div className="p-8 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="col-span-full">
                                    <label className={labelStyle}>الاسم الكامل للمستخدم</label>
                                    <input type="text" className={inputStyle} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="الاسم الرباعي..." />
                                </div>
                                <div className="col-span-full">
                                    <label className={labelStyle}>البريد الإلكتروني</label>
                                    <input type="email" className={inputStyle} value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="email@example.com" />
                                </div>
                                <CustomSelect 
                                    label="الدور الوظيفي" 
                                    name="roleId" 
                                    value={formData.roleName} 
                                    options={jobRoleOptions} 
                                    placeholder="اختر الدور..." 
                                    onChange={handleDropdownChange} 
                                />
                                <CustomSelect 
                                    label="مستوى التصعيد" 
                                    name="escalationLevelId" 
                                    value={formData.escalationLevelName} 
                                    options={escalationOptions} 
                                    placeholder="اختر المستوى..." 
                                    onChange={handleDropdownChange} 
                                />
                                <CustomSelect 
                                    label="فريق العمل المخصص" 
                                    name="teamId" 
                                    value={formData.teamName} 
                                    options={teamOptions} 
                                    placeholder="اختر الفريق..." 
                                    onChange={handleDropdownChange} 
                                    disabled={!formData.escalationLevelId}
                                />
                            </div>
                            <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 flex items-start gap-3">
                                <ShieldAlert size={20} className="text-amber-600 mt-0.5 shrink-0" />
                                <p className="text-xs text-amber-800 font-bold leading-relaxed">
                                    تنبيه: سيتم منح المستخدم كافة الصلاحيات المرتبطة بالدور الوظيفي المختار آلياً.
                                </p>
                            </div>
                            <button onClick={handleAddUser} className="w-full bg-[var(--primary)] text-white py-4 rounded-2xl font-black shadow-xl hover:bg-[var(--primary-hover)] transition-all">حفظ بيانات المستخدم</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserManagement;