"use client";
import { useState } from 'react';
import {
    BarChart2, TrendingUp, PieChart, Cpu, Bot, Sparkles, X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LineChart, Line, BarChart, Bar, RadarChart, Radar,
    PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

interface AnalyticsEntry {
    label: string;
    crisis_prob: number;
    emotion: string;
    confidence: number;
    mental_state: string;
    severity: number;
    tags: string[];
    text_emotion?: string;
    face_emotion?: string | null;
    final_avatar_emotion?: string;
    is_stress?: boolean;
}

interface Props {
    entries?: AnalyticsEntry[];
    totalEntries?: number;
    onClose?: () => void;
}

const MENTAL_COLORS: Record<string, string> = {
    normal: '#22c55e', stable: '#22c55e',
    anxiety: '#a78bfa', depression: '#60a5fa',
    stress: '#fb923c', grief: '#f87171',
    anger: '#facc15', fear: '#8b5cf6',
    crisis: '#ef4444', joy: '#34d399',
};

const CHART_GRID = 'rgba(148,163,184,0.1)';
const CHART_TICK = '#94a3b8';

const TABS = [
    { id: 'trends', label: 'Trends', Icon: TrendingUp },
    { id: 'insights', label: 'Insights', Icon: BarChart2 },
    { id: 'avatar', label: 'Avatar', Icon: Bot },
    { id: 'dist', label: 'Balance', Icon: PieChart },
    { id: 'training', label: 'Metrics', Icon: Cpu },
];

const TRAINING_RADAR = [
    { metric: 'Accuracy', A: 74 },
    { metric: 'Macro F1', A: 78 },
    { metric: 'Crisis Rec', A: 65 },
    { metric: 'Depr F1', A: 85 },
    { metric: 'Stress F1', A: 100 },
];
const MODEL_INFO = [
    {
        name: 'Unified Mental Health Model v2.0',
        algo: 'TF-IDF (word 1-3gram + char 3-5gram) + CalibratedLinearSVC',
        accuracy: '73.8%',
        size: '12.64 MB',
        latency: '~15 ms',
    },
];

function SidebarCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    return (
        <div className={`rounded-lg border border-border/60 bg-card/75 p-2 shadow-sm transition duration-200 hover:border-border/80 hover:shadow-md ${className}`}>
            {children}
        </div>
    );
}

function MetricTile({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg border border-border/60 bg-background-secondary/30 px-1.5 py-1 transition duration-200 hover:border-primary/20 hover:shadow-sm">
            <p className="text-[8px] font-medium uppercase tracking-wide text-foreground-secondary">{label}</p>
            <p className="mt-0.5 text-[11px] font-semibold capitalize text-foreground">{value}</p>
        </div>
    );
}

function Tip({ active, payload, label }: any) {
    if (!active || !payload?.length) return null;
    return (
        <div className="rounded-lg border border-border bg-card px-2 py-1.5 text-[10px] shadow-md">
            <p className="mb-1 text-foreground-secondary">{label}</p>
            {payload.map((p: any) => (
                <p key={p.name} style={{ color: p.color }}>
                    {p.name}: {typeof p.value === 'number' ? p.value.toFixed(3) : p.value}
                </p>
            ))}
        </div>
    );
}

function ChartSkeleton() {
    return <div className="h-[58px] animate-pulse rounded-lg bg-background-secondary/40" />;
}

function EmptyHint({ text }: { text: string }) {
    return <p className="py-4 text-center text-[9px] text-foreground-secondary/70">{text}</p>;
}

export default function AnalyticsPanel({ entries = [], totalEntries, onClose }: Props) {
    const [activeTab, setActiveTab] = useState('trends');
    const hasData = entries.length > 0;
    const latest = entries[entries.length - 1];

    const trendData = entries.map(e => ({
        name: e.label,
        'Crisis Prob': +e.crisis_prob.toFixed(3),
        'Confidence': +e.confidence.toFixed(3),
        'Intensity': +(e.severity / 10).toFixed(2),
    }));

    const emotionFreq: Record<string, number> = {};
    entries.forEach(e => { emotionFreq[e.emotion] = (emotionFreq[e.emotion] || 0) + 1; });
    const emotionBarData = Object.entries(emotionFreq)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count }));

    const mentalFreq: Record<string, number> = {};
    entries.forEach(e => {
        mentalFreq[e.mental_state.toLowerCase()] = (mentalFreq[e.mental_state.toLowerCase()] || 0) + 1;
    });
    const mentalBarData = Object.entries(mentalFreq).map(([name, value]) => ({ name, value }));

    const avgCrisis = hasData
        ? (entries.reduce((a, b) => a + b.crisis_prob, 0) / entries.length * 100).toFixed(1) + '%'
        : '—';
    const avgConf = hasData
        ? (entries.reduce((a, b) => a + b.confidence, 0) / entries.length * 100).toFixed(1) + '%'
        : '—';
    const avgSeverity = hasData
        ? (entries.reduce((a, b) => a + (b.severity || 0), 0) / entries.length).toFixed(1)
        : '—';
    const topEmotion = hasData
        ? Object.entries(emotionFreq).sort((a, b) => b[1] - a[1])[0]?.[0] || '—'
        : '—';

    const allTags: Record<string, number> = {};
    entries.forEach(e => (e.tags || []).forEach(t => { allTags[t] = (allTags[t] || 0) + 1; }));
    const topTags = Object.entries(allTags).sort((a, b) => b[1] - a[1]).slice(0, 8);

    const avatarEmotionFreq: Record<string, number> = {};
    const faceEmotionFreq: Record<string, number> = {};
    let stressCount = 0;
    entries.forEach(e => {
        const final = e.final_avatar_emotion || e.emotion;
        avatarEmotionFreq[final] = (avatarEmotionFreq[final] || 0) + 1;
        if (e.face_emotion) faceEmotionFreq[e.face_emotion] = (faceEmotionFreq[e.face_emotion] || 0) + 1;
        if (e.is_stress) stressCount++;
    });
    const weeklyDominant = Object.entries(avatarEmotionFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }));
    const stressPct = hasData ? Math.round((stressCount / entries.length) * 100) : 0;

    const currentEmotion = hasData && latest
        ? (latest.final_avatar_emotion || latest.text_emotion || latest.emotion)
        : '—';
    const currentConfidence = hasData && latest ? `${(latest.confidence * 100).toFixed(1)}%` : '—';
    const currentIntensity = hasData && latest ? `${latest.severity}/10` : '—';
    const currentMentalState = hasData && latest ? latest.mental_state : '—';

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="flex h-full max-h-full w-full flex-col overflow-hidden rounded-xl bg-transparent"
        >
            <div className="flex-shrink-0 border-b border-border/60 px-3 py-2.5">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <h2 className="text-xs font-semibold text-foreground">
                            <span aria-hidden className="mr-1">🧠</span>
                            AI Wellness Insights
                        </h2>
                        {hasData ? (
                            <span className="mt-1 inline-flex rounded-full border border-success/20 bg-success/10 px-2 py-0.5 text-[9px] font-medium text-success">
                                Live analysis
                            </span>
                        ) : (
                            <p className="mt-1 text-[9px] text-foreground-secondary">Awaiting your first reply</p>
                        )}
                        <p className="mt-1.5 text-[9px] leading-relaxed text-foreground-secondary/90">
                            Supporting your conversation
                        </p>
                    </div>
                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border border-border/60 bg-background/80 text-foreground-secondary transition duration-200 hover:border-border hover:bg-hover-bg hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                            aria-label="Close AI Wellness Insights"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>
            </div>

            <div className="flex-shrink-0 border-b border-border/50 p-2">
                <div className="grid grid-cols-2 gap-1.5">
                    <MetricTile label="Emotion" value={currentEmotion} />
                    <MetricTile label="Confidence" value={currentConfidence} />
                    <MetricTile label="Intensity" value={currentIntensity} />
                    <MetricTile label="Mental state" value={currentMentalState} />
                </div>
            </div>

            <div className="flex flex-shrink-0 gap-1 overflow-x-auto border-b border-border/50 px-2 py-1.5 scrollbar-none">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex-shrink-0 rounded-md px-1.5 py-1 text-[9px] font-medium transition-colors duration-200 ${activeTab === tab.id
                            ? 'bg-primary/10 text-primary'
                            : 'text-foreground-secondary hover:bg-hover-bg/50 hover:text-foreground'
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div
                className="min-h-0 flex-1 overflow-y-auto p-2.5"
                style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(79,70,229,0.2) transparent' }}
            >
                <AnimatePresence mode="wait">
                    {activeTab === 'trends' && (
                        <motion.div key="trends" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="space-y-1.5">
                            <SidebarCard>
                                <p className="mb-1 text-[9px] font-medium text-foreground-secondary">Session trend</p>
                                {hasData ? (
                                    <>
                                        <ResponsiveContainer width="100%" height={58}>
                                            <LineChart data={trendData} margin={{ top: 0, right: 0, left: -12, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} vertical={false} />
                                                <XAxis dataKey="name" tick={{ fontSize: 7, fill: CHART_TICK }} axisLine={false} tickLine={false} />
                                                <YAxis tick={{ fontSize: 7, fill: CHART_TICK }} domain={[0, 1]} width={20} axisLine={false} tickLine={false} />
                                                <Tooltip content={<Tip />} />
                                                <Line type="monotone" dataKey="Crisis Prob" stroke="#f87171" strokeWidth={1.5} dot={false} isAnimationActive animationDuration={400} />
                                                <Line type="monotone" dataKey="Intensity" stroke="#fb923c" strokeWidth={1.25} strokeDasharray="3 2" dot={false} isAnimationActive animationDuration={400} />
                                            </LineChart>
                                        </ResponsiveContainer>
                                        <ResponsiveContainer width="100%" height={54}>
                                            <LineChart data={trendData} margin={{ top: 0, right: 0, left: -12, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} vertical={false} />
                                                <XAxis dataKey="name" tick={{ fontSize: 7, fill: CHART_TICK }} axisLine={false} tickLine={false} />
                                                <YAxis tick={{ fontSize: 7, fill: CHART_TICK }} domain={[0, 1]} width={20} axisLine={false} tickLine={false} />
                                                <Tooltip content={<Tip />} />
                                                <Line type="monotone" dataKey="Confidence" stroke="#818cf8" strokeWidth={1.5} dot={false} isAnimationActive animationDuration={400} />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    </>
                                ) : (
                                    <ChartSkeleton />
                                )}
                            </SidebarCard>
                        </motion.div>
                    )}

                    {activeTab === 'insights' && (
                        <motion.div key="insights" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="space-y-1.5">
                            <SidebarCard>
                                <p className="mb-1 text-[9px] font-medium text-foreground-secondary">Emotion distribution</p>
                                {hasData ? (
                                    <ResponsiveContainer width="100%" height={62}>
                                        <BarChart data={emotionBarData} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                                            <XAxis type="number" tick={{ fontSize: 7, fill: CHART_TICK }} hide />
                                            <YAxis dataKey="name" type="category" tick={{ fontSize: 7, fill: CHART_TICK }} width={38} axisLine={false} tickLine={false} />
                                            <Tooltip content={<Tip />} />
                                            <Bar dataKey="count" fill="#818cf8" radius={[0, 3, 3, 0]} isAnimationActive animationDuration={400} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <ChartSkeleton />
                                )}
                            </SidebarCard>
                            <div className="grid grid-cols-2 gap-1">
                                <MetricTile label="Avg distress" value={avgCrisis} />
                                <MetricTile label="Avg confidence" value={avgConf} />
                                <MetricTile label="Avg intensity" value={avgSeverity === '—' ? '—' : `${avgSeverity}/10`} />
                                <MetricTile label="Top emotion" value={topEmotion} />
                            </div>
                            {topTags.length > 0 && (
                                <SidebarCard>
                                    <p className="mb-1 flex items-center gap-1 text-[9px] font-medium text-foreground-secondary">
                                        <Sparkles className="h-3 w-3 text-primary/70" />
                                        AI insights
                                    </p>
                                    <div className="flex flex-wrap gap-1">
                                        {topTags.map(([tag, count]) => (
                                            <span key={tag} className="rounded-full border border-primary/20 bg-primary/5 px-1.5 py-0.5 text-[8px] capitalize text-primary">
                                                {tag} ×{count}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="mt-1.5 text-[8px] text-foreground-secondary">
                                        Stress moments: <span className="font-medium text-foreground">{stressPct}%</span>
                                    </div>
                                </SidebarCard>
                            )}
                        </motion.div>
                    )}

                    {activeTab === 'avatar' && (
                        <motion.div key="avatar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="space-y-1.5">
                            {hasData && latest ? (
                                <SidebarCard className="space-y-1">
                                    {[
                                        { label: 'Text', value: latest.text_emotion || latest.emotion },
                                        { label: 'Face', value: latest.face_emotion || '—' },
                                        { label: 'Avatar', value: latest.final_avatar_emotion || latest.emotion },
                                    ].map(row => (
                                        <div key={row.label} className="flex justify-between text-[9px]">
                                            <span className="text-foreground-secondary">{row.label}</span>
                                            <span className="font-medium capitalize text-foreground">{row.value}</span>
                                        </div>
                                    ))}
                                </SidebarCard>
                            ) : (
                                <EmptyHint text="Avatar data appears after your first reply." />
                            )}
                            {weeklyDominant.length > 0 && (
                                <SidebarCard>
                                    <ResponsiveContainer width="100%" height={56}>
                                        <BarChart data={weeklyDominant} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                                            <XAxis type="number" hide />
                                            <YAxis dataKey="name" type="category" tick={{ fontSize: 7, fill: CHART_TICK }} width={42} axisLine={false} tickLine={false} />
                                            <Tooltip content={<Tip />} />
                                            <Bar dataKey="count" fill="#34d399" radius={[0, 3, 3, 0]} isAnimationActive animationDuration={400} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </SidebarCard>
                            )}
                            <MetricTile label="Face samples" value={String(Object.values(faceEmotionFreq).reduce((a, b) => a + b, 0))} />
                        </motion.div>
                    )}

                    {activeTab === 'dist' && (
                        <motion.div key="dist" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="space-y-1.5">
                            <SidebarCard>
                                <p className="mb-1 text-[9px] font-medium text-foreground-secondary">Mental state balance</p>
                                {hasData ? (
                                    <>
                                        <ResponsiveContainer width="100%" height={62}>
                                            <BarChart data={mentalBarData} margin={{ top: 0, right: 0, left: -14, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} vertical={false} />
                                                <XAxis dataKey="name" tick={{ fontSize: 6, fill: CHART_TICK }} axisLine={false} tickLine={false} />
                                                <YAxis tick={{ fontSize: 7, fill: CHART_TICK }} width={16} axisLine={false} tickLine={false} />
                                                <Tooltip content={<Tip />} />
                                                <Bar dataKey="value" fill="#818cf8" radius={[3, 3, 0, 0]} isAnimationActive animationDuration={400}>
                                                    {mentalBarData.map((entry, idx) => (
                                                        <Cell key={idx} fill={MENTAL_COLORS[entry.name] || '#818cf8'} />
                                                    ))}
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                        <div className="mt-2 space-y-1">
                                            {mentalBarData.map(entry => (
                                                <div key={entry.name} className="flex justify-between text-[8px] capitalize text-foreground-secondary">
                                                    <span>{entry.name}</span>
                                                    <span>{entry.value}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <ChartSkeleton />
                                )}
                            </SidebarCard>
                        </motion.div>
                    )}

                    {activeTab === 'training' && (
                        <motion.div key="training" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="space-y-1.5">
                            <SidebarCard>
                                <ResponsiveContainer width="100%" height={72}>
                                    <RadarChart data={TRAINING_RADAR} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
                                        <PolarGrid stroke={CHART_GRID} />
                                        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 6, fill: CHART_TICK }} />
                                        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                                        <Radar name="%" dataKey="A" stroke="#818cf8" fill="#818cf8" fillOpacity={0.15} isAnimationActive animationDuration={400} />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </SidebarCard>
                            {MODEL_INFO.map(m => (
                                <SidebarCard key={m.name} className="text-[8px] text-foreground-secondary">
                                    <p className="mb-1 font-semibold text-foreground">{m.name}</p>
                                    <p className="mb-1 leading-relaxed">{m.algo}</p>
                                    <p>Accuracy: <span className="text-success">{m.accuracy}</span> · Latency: <span className="text-primary">{m.latency}</span></p>
                                </SidebarCard>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <div className="flex flex-shrink-0 items-center justify-between border-t border-border/50 px-3 py-2">
                <span className="text-[9px] text-foreground-secondary">
                    {hasData ? `${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}` : 'Awaiting messages'}
                </span>
            </div>
        </motion.div>
    );
}
