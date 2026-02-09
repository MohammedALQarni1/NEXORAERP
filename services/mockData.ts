

import { Incident, IncidentStatus, Priority, EscalationLevel, ExemptionReason } from '../types';

const systems = ["الأنظمة الأمنية", "الشبكات", "تطبيقات الويب", "البنية التحتية", "الكاميرات"];
const locations = ["الرياض", "جدة", "الدمام", "مكة المكرمة", "حائل", "نجران", "الجوف"];
const remoteLocations = ["حائل", "نجران", "الجوف"]; // مناطق نائية
const entities = ["المقاول أ", "المقاول ب", "فريق الدعم الداخلي", "شركة الصيانة"];
const users = ["م. خالد العتيبي", "أ. سارة الماجد", "م. فهد القحطاني", "أ. نورة الشهري"];
const actions = ["لا يتطلب إجراء", "أمر تغيير (CAB)", "أمر عمل (WO)", "أمر شراء (PO)", "DFS"];

const generateRandomDate = (start: Date, end: Date) => {
    return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

export const generateMockIncidents = (count: number): Incident[] => {
    const incidents: Incident[] = [];
    const now = new Date();
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(now.getMonth() - 3);

    for (let i = 1; i <= count; i++) {
        const date = generateRandomDate(threeMonthsAgo, now);
        
        const randStatus = Math.random();
        let status = IncidentStatus.Open;
        if (randStatus > 0.75) status = IncidentStatus.Closed;
        else if (randStatus > 0.5) status = IncidentStatus.InProgress;
        else if (randStatus > 0.35) status = IncidentStatus.Pending;

        const escalationRand = Math.random();
        let escalation = EscalationLevel.None;
        if (escalationRand > 0.9) escalation = EscalationLevel.L3;
        else if (escalationRand > 0.7) escalation = EscalationLevel.L2;
        else if (escalationRand > 0.5) escalation = EscalationLevel.L1;

        const priorityRand = Math.random();
        let priority = Priority.P3; 
        if (priorityRand > 0.8) priority = Priority.P1;
        else if (priorityRand > 0.5) priority = Priority.P2;

        const selectedLocation = locations[Math.floor(Math.random() * locations.length)];
        const isRemote = remoteLocations.includes(selectedLocation);

        // Random Exemption Reason logic
        let exemption = ExemptionReason.None;
        if (Math.random() > 0.85) {
            const exemptions = [
                ExemptionReason.SpareParts, 
                ExemptionReason.AuthorityPermits, 
                ExemptionReason.ForceMajeure,
                ExemptionReason.SiteNotReady
            ];
            exemption = exemptions[Math.floor(Math.random() * exemptions.length)];
        }

        // Updated Ticket Format to INC-XXXX
        incidents.push({
            id: i.toString(),
            hassanTicketNo: `INC-${1000 + i}`,
            contractorTicketNo: escalation === EscalationLevel.L3 ? `CNT-${500 + i}` : undefined,
            reportDate: date.toISOString().split('T')[0],
            reportTime: `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`,
            mainSystem: systems[Math.floor(Math.random() * systems.length)],
            subSystem: "نظام فرعي 1",
            serviceName: "خدمة المراقبة",
            description: `انقطاع في الاتصال بالسيرفر رقم ${i}`,
            reporterName: "أحمد محمد",
            reporterPhone: "0500000000",
            outageType: Math.random() > 0.8 ? "كلي" : "جزئي",
            location: selectedLocation,
            isRemoteLocation: isRemote,
            incidentType: "تقني",
            escalationLevel: escalation,
            responsibleEntity: entities[Math.floor(Math.random() * entities.length)],
            affectedServices: "الإنترنت, المراقبة",
            requestType: "بلاغ",
            closureActionType: actions[Math.floor(Math.random() * actions.length)],
            status: status,
            closureDate: status === IncidentStatus.Closed ? new Date(date.getTime() + (Math.random() * 172800000)).toISOString().split('T')[0] : undefined, // 0-2 days later
            elapsedTime: status === IncidentStatus.Closed ? "24 ساعة" : "4 ساعات",
            notes: priority,
            escalatedBy: escalation !== EscalationLevel.None ? users[Math.floor(Math.random() * users.length)] : undefined,
            lastUpdatedBy: status === IncidentStatus.Pending ? "المقاول أ" : undefined,
            lastUpdateAction: status === IncidentStatus.Pending ? "إرسال طلب الإغلاق" : undefined,
            exemptionReason: exemption
        });
    }
    return incidents;
};

export const MOCK_INCIDENTS = generateMockIncidents(85);