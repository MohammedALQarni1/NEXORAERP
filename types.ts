
export enum IncidentStatus {
    Open = "مفتوح",
    InProgress = "قيد المعالجة",
    Pending = "معلق",
    Closed = "مغلق"
}

// تحديث مستويات الأولوية بناءً على السياسة (P1-P4)
export enum Priority {
    P1 = "P1 - حرج جداً",
    P2 = "P2 - عالي",
    P3 = "P3 - متوسط",
    P4 = "P4 - منخفض"
}

// تعريف مستويات التأثير (Impact)
export enum ImpactLevel {
    I1 = "I1 - تأثير شامل (توقف كلي)",
    I2 = "I2 - تأثير كبير (عدة جهات)",
    I3 = "I3 - تأثير متوسط (جهة واحدة)",
    I4 = "I4 - تأثير محدود (مستخدم فردي)"
}

// تعريف مستويات الإلحاح (Urgency)
export enum UrgencyLevel {
    U1 = "U1 - فوري (لا يوجد بديل)",
    U2 = "U2 - عالي (بديل محدود)",
    U3 = "U3 - متوسط (بديل متاح)",
    U4 = "U4 - منخفض (لا تأثير مباشر)"
}

export enum EscalationLevel {
    None = "لا يوجد",
    L1 = "L1",
    L2 = "L2",
    L3 = "L3"
}

// أسباب الاستثناء من حساب وقت التوقف (بناءً على المعيار 6.3.4)
export enum ExemptionReason {
    None = "لا يوجد استثناء",
    SpareParts = "انتظار قطع غيار (معتمد)", // 6.3.4.2
    AuthorityPermits = "تأخير تصاريح (جهات أمنية)", // 6.3.4.3
    ForceMajeure = "قوة قاهرة", // 6.3.4.5
    SiteNotReady = "عدم جاهزية الموقع/لم يتم التفعيل", // 6.3.4.1
    SoftwareUpdate = "تحديث برمجيات (مجدول)" 
}

export interface Incident {
    id: string;
    hassanTicketNo?: string;
    contractorTicketNo?: string;
    reportDate: string;
    reportTime: string;
    mainSystem: string;
    subSystem: string;
    serviceName: string;
    description: string;
    reporterName: string;
    reporterPhone: string;
    outageType: "كلي" | "جزئي" | "لا يوجد";
    sector?: string; 
    location: string;
    isRemoteLocation?: boolean; // 6.3.4.4: للمواقع النائية
    incidentType: "تقني" | "تشغيلي" | "أمني" | "طارئ";
    escalationLevel: EscalationLevel;
    escalationDate?: string;
    escalationTime?: string;
    responsibleEntity?: string;
    affectedServices: string;
    requestType: "حادث" | "بلاغ" | "طلب خدمة" | "شكوى";
    closureActionType: string;
    relatedProcedureNo?: string;
    relatedProcedureStatus?: string;
    procedureApprovalDate?: string;
    estimatedDuration?: number;
    solutionActivities?: string;
    rootCause?: string;
    status: IncidentStatus;
    closureDate?: string;
    closureTime?: string;
    elapsedTime?: string;
    notes?: string; // Used for Priority Display usually
    priority?: Priority; // Typed Priority
    impact?: ImpactLevel;
    urgency?: UrgencyLevel;
    attachmentName?: string; 
    createdBy?: string; 
    lastUpdatedBy?: string;
    lastUpdateAction?: string;
    escalatedBy?: string; 
    respondedBy?: string; 
    closedBy?: string;
    exemptionReason?: ExemptionReason; // سبب الاستثناء من SLA
}

export interface KPI {
    total: number;
    open: number;
    closed: number;
    critical: number;
    high: number;
    normal: number;
    mttr: number;
    mttrTarget: number;
    mtta: number;
    mttaTarget: number;
    slaCompliance: number;
}
