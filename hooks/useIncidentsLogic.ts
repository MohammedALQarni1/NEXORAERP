
import { useState, useMemo, useCallback } from 'react';
import { MOCK_INCIDENTS } from '../services/mockData';
import { Incident, IncidentStatus } from '../types';

export const useIncidentsLogic = () => {
    const [data, setData] = useState<Incident[]>(MOCK_INCIDENTS);
    const [loading, setLoading] = useState(false);

    // دالة للبحث والفلترة المتقدمة (تعمل بكفاءة عالية)
    const filterData = useCallback((filters: any) => {
        return data.filter(inc => {
            const matchSearch = !filters.search || 
                inc.hassanTicketNo?.toLowerCase().includes(filters.search.toLowerCase()) ||
                inc.description.toLowerCase().includes(filters.search.toLowerCase());
            
            const matchStatus = filters.status === 'all' || inc.status === filters.status;
            const matchSystem = filters.system === 'all' || inc.mainSystem === filters.system;
            
            return matchSearch && matchStatus && matchSystem;
        });
    }, [data]);

    // دالة لإضافة حادث جديد (محاكاة)
    const addIncident = useCallback((newInc: Incident) => {
        setData(prev => [newInc, ...prev]);
    }, []);

    // دالة لتحديث حالة حادث
    const updateStatus = useCallback((id: string, status: IncidentStatus, action: string, user: string) => {
        setData(prev => prev.map(inc => inc.id === id ? {
            ...inc,
            status,
            lastUpdateAction: action,
            lastUpdatedBy: user
        } : inc));
    }, []);

    return {
        data,
        loading,
        filterData,
        addIncident,
        updateStatus
    };
};
