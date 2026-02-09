
import React, { useState, useMemo, useEffect } from 'react';
import { 
    BarChart2, TrendingUp, TrendingDown, AlertTriangle, ShieldCheck, 
    Lightbulb, Activity, Layers, Calendar, ArrowRight, Zap, Target, BookOpen, Clock,
    RefreshCcw, Sparkles, BrainCircuit, ShieldAlert, CheckCircle2, Info
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Priority, IncidentStatus } from '../types';
import { useSettings } from '../contexts/SettingsContext';
import { useIncidents } from '../contexts/IncidentsContext';
import { GoogleGenAI, Type } from "@google/genai";

// --- Types for AI Response ---
interface AIInsight {
    id: number;
    type: 'pattern' | 'risk' | 'weakness';
    title: string;
    desc: string;
    severity: 'critical' | 'high' | 'medium';
}

interface AIRecommendation {
    id: number;
    standard: string;
    title: string;
    action: string;
    impact: string;
}

interface AIAnalysisResult {
    summary: string;
    insights: AIInsight[];
    recommendations: AIRecommendation[];
}

const IncidentAnalysis: React.FC = () => {
    const { settings } = useSettings();
    const { incidents } = useIncidents();
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    // --- Data Preparation for AI ---
    const getSummaryForAI = () => {
        const systems: Record<string, number> = {};
        const locations: Record<string, number> = {};
        let criticalCount = 0;
        let slaBreaches = 0;

        incidents.forEach(inc => {
            systems[inc.mainSystem] = (systems[inc.mainSystem] || 0) + 1;
            locations[inc.location] = (locations[inc.location] || 0) + 1;
            if (inc.notes === Priority.P1) criticalCount++;
            // Mock SLA logic for prompt
            if (inc.status !== IncidentStatus.Closed && Math.random() > 0.8) slaBreaches++;
        });

        return `
            Data Summary:
            - Total Incidents: ${incidents.length}
            - Critical Incidents: ${criticalCount}
            - Potential SLA Breaches: ${slaBreaches}
            - Top Systems: ${JSON.stringify(Object.entries(systems).slice(0, 3))}
            - Top Locations: ${JSON.stringify(Object.entries(locations).slice(0, 3))}
        `;
    };

    // --- AI Generation Logic ---
    const generateAIAnalysis = async () => {
        if (!process.env.API_KEY) {
            setError("مفتاح API غير متوفر. يرجى التأكد من الإعدادات.");
            return;
        }

        setIsAnalyzing(true);
        setError(null);
        
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const dataSummary = getSummaryForAI();

            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: `Analyze this IT incident data and provide strategic insights in Arabic: ${dataSummary}`,
                config: {
                    systemInstruction: "You are a senior ITIL Operations Expert. Analyze incident trends and provide deep insights to improve uptime. You MUST respond in valid JSON format only.",
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            summary: { type: Type.STRING, description: "A high-level executive summary of current operations performance in Arabic." },
                            insights: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        id: { type: Type.NUMBER },
                                        type: { type: Type.STRING, enum: ['pattern', 'risk', 'weakness'] },
                                        title: { type: Type.STRING },
                                        desc: { type: Type.STRING },
                                        severity: { type: Type.STRING, enum: ['critical', 'high', 'medium'] }
                                    },
                                    required: ["id", "type", "title", "desc", "severity"]
                                }
                            },
                            recommendations: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        id: { type: Type.NUMBER },
                                        standard: { type: Type.STRING, description: "Standard name e.g. ITIL v4, ISO 20000" },
                                        title: { type: Type.STRING },
                                        action: { type: Type.STRING },
                                        impact: { type: Type.STRING }
                                    },
                                    required: ["id", "standard", "title", "action", "impact"]
                                }
                            }
                        },
                        required: ["summary", "insights", "recommendations"]
                    }
                }
            });

            const result = JSON.parse(response.text || '{}');
            setAiResult(result);
        } catch (err) {
            console.error("AI Analysis Error:", err);
            setError("فشل الاتصال بمحرك الذكاء الاصطناعي. قد يكون السبب مشكلة في المفتاح أو الاتصال.");
        } finally {
            setIsAnalyzing(false);
        }
    };

    // Auto-trigger on mount
    useEffect(() => {
        if (process.env.API_KEY) {
            generateAIAnalysis();
        }
    }, []);

    // --- Chart Data: Category Distribution ---
    const comparisonData = useMemo(() => {
        const counts: Record<string, number> = {};
        incidents.forEach(i => {
            counts[i.mainSystem] = (counts[i.mainSystem] || 0) + 1;
        });
        return Object.entries(counts).map(([name, current]) => ({
            name,
            current,
            prev: Math.floor(current * (0.7 + Math.random() * 0.5)) // Simulated past period
        }));
    }, [incidents]);

    return (
        <div className="max-w-7xl mx-auto pb-12 animate-fade-in space-y-8">
            
            {/* Header Section with AI Trigger */}
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-gray-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
                {/* Visual Background Accent */}
                <div className="absolute top-0 left-0 w-1 h-full bg-[var(--primary)]"></div>
                <div className="absolute -right-20 -top-20 w-64 h-64 bg-[var(--primary-light)] rounded-full blur-3xl opacity-50"></div>

                <div className="relative z-10">
                    <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3">
                        <BrainCircuit size={32} className="text-[var(--primary)]" />
                        محرك التحليل المدعوم بالذكاء الاصطناعي
                    </h1>
                    <p className="text-gray-400 font-bold mt-2 text-sm max-w-xl leading-relaxed">
                        يتم الآن ربط بيانات البلاغات مباشرة بـ <span className="text-[var(--primary)]">Gemini AI</span> لاكتشاف نقاط الضعف وتقديم توصيات استباقية بناءً على معايير الجودة العالمية.
                    </p>
                </div>
                
                <button 
                    onClick={generateAIAnalysis}
                    disabled={isAnalyzing}
                    className={`relative group px-8 py-4 rounded-[20px] font-black text-sm flex items-center gap-3 transition-all active:scale-95 shadow-xl ${
                        isAnalyzing 
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                        : 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] shadow-[var(--primary-border)]'
                    }`}
                >
                    {isAnalyzing ? (
                        <>
                            <RefreshCcw size={20} className="animate-spin" />
                            جاري تحليل البيانات...
                        </>
                    ) : (
                        <>
                            <Sparkles size={20} className="group-hover:animate-pulse" />
                            تحديث التحليل الذكي
                        </>
                    )}
                </button>
            </div>

            {/* Error Message */}
            {error && (
                <div className="bg-red-50 border border-red-100 p-4 rounded-2xl flex items-center gap-3 text-red-600 animate-in fade-in slide-in-from-top-2">
                    <AlertTriangle size={20}/>
                    <p className="text-sm font-bold">{error}</p>
                </div>
            )}

            {/* Executive Summary (AI Generated) */}
            {aiResult && (
                <div className="bg-[var(--primary-light)]/30 border border-[var(--primary-border)]/40 p-6 rounded-[28px] animate-in zoom-in-95 duration-500">
                    <div className="flex items-center gap-2 mb-3 text-[var(--primary)]">
                        <Activity size={20} className="animate-pulse" />
                        <span className="text-xs font-black uppercase tracking-widest">ملخص الأداء التنفيذي (AI Summary)</span>
                    </div>
                    <p className="text-slate-700 font-bold text-lg leading-relaxed italic">
                        "{aiResult.summary}"
                    </p>
                </div>
            )}

            {/* Main Analysis Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* 1. Comparison Chart (Real Data) */}
                <div className="lg:col-span-2 bg-white p-6 rounded-[32px] shadow-sm border border-gray-50 flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
                            <BarChart2 size={20} className="text-[var(--primary)]"/>
                            توزيع الحوادث حسب الأنظمة (الحالي vs السابق)
                        </h3>
                    </div>
                    <div className="flex-1 min-h-[350px] w-full" dir="ltr">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={comparisonData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 11, fontWeight: 'bold'}} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 11}} />
                                <Tooltip 
                                    cursor={{fill: '#F3F4F6'}}
                                    contentStyle={{backgroundColor: '#1F2937', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '11px', fontWeight: 'bold'}} 
                                />
                                <Legend wrapperStyle={{paddingTop: '20px', fontSize: '12px', fontWeight: 'bold'}} />
                                <Bar dataKey="current" name="الفترة الحالية" fill={settings.theme.primaryColor} radius={[6, 6, 0, 0]} barSize={35} />
                                <Bar dataKey="prev" name="الفترة السابقة" fill="#E5E7EB" radius={[6, 6, 0, 0]} barSize={35} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* 2. Intelligent AI Insights Column */}
                <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Lightbulb size={20} className="text-yellow-500 fill-yellow-500" />
                        <h3 className="font-black text-slate-800 text-lg">الاستنتاجات الذكية (AI)</h3>
                    </div>
                    
                    {isAnalyzing ? (
                        // Loading State for Insights
                        Array(3).fill(0).map((_, i) => (
                            <div key={i} className="bg-gray-50 h-28 rounded-[24px] border border-gray-100 animate-pulse"></div>
                        ))
                    ) : aiResult ? (
                        aiResult.insights.map(insight => (
                            <div key={insight.id} className="bg-white p-5 rounded-[24px] shadow-sm border border-gray-50 relative overflow-hidden group hover:shadow-md transition-all">
                                <div className={`absolute top-0 left-0 w-1.5 h-full ${
                                    insight.severity === 'critical' ? 'bg-red-500' : 
                                    insight.severity === 'high' ? 'bg-orange-500' : 'bg-blue-500'
                                }`}></div>
                                <div className="flex items-start gap-3">
                                    <div className={`p-2.5 rounded-xl shrink-0 ${
                                        insight.type === 'risk' ? 'bg-red-50 text-red-500' : 
                                        insight.type === 'pattern' ? 'bg-blue-50 text-blue-500' : 'bg-orange-50 text-orange-500'
                                    }`}>
                                        {insight.type === 'risk' ? <ShieldAlert size={20}/> : 
                                         insight.type === 'pattern' ? <Activity size={20}/> : <AlertTriangle size={20}/>}
                                    </div>
                                    <div>
                                        <h4 className="font-black text-slate-800 text-sm mb-1">{insight.title}</h4>
                                        <p className="text-[11px] text-gray-500 leading-relaxed font-medium">{insight.desc}</p>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="p-10 text-center border-2 border-dashed border-gray-100 rounded-[32px]">
                            <Info size={32} className="mx-auto text-gray-200 mb-2" />
                            <p className="text-xs text-gray-400 font-bold">اضغط على "تحديث التحليل" للحصول على رؤى الذكاء الاصطناعي</p>
                        </div>
                    )}
                </div>
            </div>

            {/* AI Strategic Recommendations (ITIL/ISO) */}
            <div className="bg-gradient-to-br from-[#111827] to-[#1F2937] rounded-[40px] p-10 text-white shadow-2xl relative overflow-hidden">
                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[var(--primary)] rounded-full blur-[140px] opacity-10 -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#00B55B] rounded-full blur-[120px] opacity-5 translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>
                
                <div className="relative z-10">
                    <div className="flex items-center gap-4 mb-10 border-b border-white/10 pb-8">
                        <div className="p-4 bg-white/10 rounded-2xl backdrop-blur-md">
                            <ShieldCheck size={36} className="text-[#00B55B]" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-black">التوصيات الاستراتيجية (AI Recommendation Engine)</h2>
                            <p className="text-white/50 text-sm font-bold mt-1">حلول مبنية على أفضل الممارسات العالمية لضمان استدامة الأنظمة</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {isAnalyzing ? (
                            Array(3).fill(0).map((_, i) => (
                                <div key={i} className="bg-white/5 h-64 rounded-[32px] border border-white/10 animate-pulse"></div>
                            ))
                        ) : aiResult ? (
                            aiResult.recommendations.map(rec => (
                                <div key={rec.id} className="bg-white/5 backdrop-blur-lg border border-white/10 p-8 rounded-[32px] hover:bg-white/10 transition-all group flex flex-col h-full border-t-2 border-t-white/20">
                                    <div className="inline-block bg-[var(--primary)]/30 text-[var(--primary-border)] text-[10px] font-black px-3 py-1.5 rounded-full mb-6 border border-[var(--primary)]/40 self-start">
                                        {rec.standard}
                                    </div>
                                    <h4 className="font-black text-xl mb-4 group-hover:text-[#bfbcf7] transition-colors">{rec.title}</h4>
                                    <p className="text-sm text-white/60 leading-relaxed mb-8 flex-1 font-medium">{rec.action}</p>
                                    <div className="flex items-center gap-3 pt-6 border-t border-white/10 mt-auto">
                                        <div className="p-2 bg-green-500/20 rounded-lg"><Target size={18} className="text-[#00B55B]" /></div>
                                        <span className="text-xs font-black text-[#00B55B] uppercase tracking-wide">الأثر: {rec.impact}</span>
                                    </div>
                                </div>
                            ))
                        ) : null}
                    </div>
                </div>
            </div>

            {/* Knowledge Base Integration Placeholder */}
            <div className="bg-white p-6 rounded-[32px] border border-gray-100 flex items-center justify-between shadow-sm group cursor-pointer hover:border-[var(--primary)] transition-all">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-amber-50 rounded-2xl text-amber-600 group-hover:scale-110 transition-transform">
                        <BookOpen size={24}/>
                    </div>
                    <div>
                        <h4 className="font-black text-slate-800">قاعدة المعرفة الذكية (Knowledge Base)</h4>
                        <p className="text-xs text-gray-400 font-bold">عرض الدروس المستفادة والحلول المسجلة سابقاً لهذه الأنماط.</p>
                    </div>
                </div>
                <ArrowRight size={24} className="text-gray-300 group-hover:text-[var(--primary)] group-hover:translate-x-[-8px] transition-all" />
            </div>

        </div>
    );
};

export default IncidentAnalysis;
