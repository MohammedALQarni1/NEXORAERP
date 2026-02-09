
import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { Incident, IncidentStatus } from '../types';
import { MOCK_INCIDENTS } from '../services/mockData';

interface IncidentsContextType {
    incidents: Incident[];
    addIncident: (incident: Incident) => void;
    updateIncident: (id: string, updates: Partial<Incident>) => void;
    deleteIncident: (id: string) => void;
    getIncidentById: (id: string) => Incident | undefined;
}

const IncidentsContext = createContext<IncidentsContextType | undefined>(undefined);

export const IncidentsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [incidents, setIncidents] = useState<Incident[]>(MOCK_INCIDENTS);

    const addIncident = useCallback((incident: Incident) => {
        setIncidents(prev => [incident, ...prev]);
    }, []);

    const updateIncident = useCallback((id: string, updates: Partial<Incident>) => {
        setIncidents(prev => prev.map(inc => inc.id === id ? { ...inc, ...updates } : inc));
    }, []);

    const deleteIncident = useCallback((id: string) => {
        setIncidents(prev => prev.filter(inc => inc.id !== id));
    }, []);

    const getIncidentById = useCallback((id: string) => {
        return incidents.find(inc => inc.id === id);
    }, [incidents]);

    return (
        <IncidentsContext.Provider value={{ incidents, addIncident, updateIncident, deleteIncident, getIncidentById }}>
            {children}
        </IncidentsContext.Provider>
    );
};

export const useIncidents = () => {
    const context = useContext(IncidentsContext);
    if (!context) throw new Error('useIncidents must be used within an IncidentsProvider');
    return context;
};
