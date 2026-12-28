"use client";
import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, AlertTriangle, Brain, Heart, Zap, ChevronDown, Activity, Tag, Shield, Star, Camera, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { chat } from '@/lib/serenemind/api';
import Avatar from './Avatar';
import CrisisModal from './CrisisModal';
import { CurrentEmotionIndicator } from './CurrentEmotionIndicator';
import { SessionDivider, type SessionDividerItem } from './SessionDivider';
import { SessionSummaryModal, type SessionEmotionSummary } from './SessionSummaryModal';
import { normalizeAvatarEmotion, isStressEmotion } from '@/lib/serenemind/emotionFusion';
import { useAvatarSpeech } from '@/hooks/serenemind/useAvatarSpeech';
import { useMediaPipeFaceMesh } from '@/hooks/serenemind/useMediaPipeFaceMesh';
import { useStreamBuffer } from '@/hooks/serenemind/useStreamBuffer';
import { createPipelineTimer } from '@/lib/serenemind/pipelineTiming';
import FaceTrackingDebugOverlay from './FaceTrackingDebugOverlay';
import { inferFaceEmotionFromSignals } from '@/lib/serenemind/faceEmotionInference';
import {
    onUserAuthenticated,
    readScopedSessionId,
    readScopedTranscript,
    removeScopedSessionId,
    writeScopedSessionId,
    writeScopedTranscript,
} from '@/lib/client/userScopedStorage';

// ─── Unified Model Analysis Types ───────────────────────────────────────────
interface UnifiedAnalysis {
    // Core
    mental_state: string;
    raw_label: string;
    emotion: string;
    // Crisis
    crisis_risk: string;           // LOW | MEDIUM | HIGH | CRISIS
    crisis_probability: number;
    requires_immediate_action: boolean;
    // New unified fields
    severity_rating: number;       // 1–10
    tags: string[];
    confidence: number;
    all_scores: Record<string, number>;
    semantic_summary: string;
    triggered_by: string;
    // Meta
    processing_time_ms: number;
    model_version: string;
    emotion_rules_applied?: string[];
    ml_raw_label?: string;
    assessment?: string;
    text_emotion?: string;
    face_emotion?: string | null;
    face_confidence?: number;
    fusion_active?: boolean;
    fusion_note?: string | null;
}

interface ChatMessage {
    kind?: 'chat';
    role: 'user' | 'avatar';
    text: string;
    analysis?: UnifiedAnalysis;
    sessionId?: string;
}

type TranscriptItem = ChatMessage | SessionDividerItem;

function isChatMessage(item: TranscriptItem): item is ChatMessage {
    return item.kind !== 'divider';
}

function countCompletedSessions(items: TranscriptItem[]): number {
    return items.filter((i) => i.kind === 'divider').length;
}

// ─── Emoji & color maps ──────────────────────────────────────────────────────
const EMOTION_EMOJI: Record<string, string> = {
    sadness: '😢', joy: '😊', anger: '😠',
    fear: '😨', neutral: '😐', love: '❤️', surprise: '😲',
    stress: '😰', anxiety: '😟',
};
const STATE_EMOJI: Record<string, string> = {
    depression: '🌧️', anxiety: '⚡', stress: '🔥', grief: '🕊️',
    anger: '🌋', joy: '☀️', fear: '🌑', crisis: '🚨', normal: '✅', stable: '✅',
};
const RISK_COLORS: Record<string, string> = {
    LOW: 'text-success bg-success/10 border-success/30',
    MEDIUM: 'text-warning bg-warning/10 border-warning/30',
    HIGH: 'text-orange-300 bg-orange-500/10 border-orange-500/30',
    CRISIS: 'text-error bg-error/10 border-error/30',
};
const RISK_BAR_COLOR: Record<string, string> = {
    LOW: '#22c55e', MEDIUM: '#eab308', HIGH: '#f97316', CRISIS: '#ef4444',
};
const SEVERITY_COLOR = (s: number) => {
    if (s <= 3) return '#22c55e';
    if (s <= 5) return '#84cc16';
    if (s <= 7) return '#f97316';
    return '#ef4444';
};

// ─── Model Analysis Dropdown (Expanded unified output) ───────────────────────
function ModelAnalysisDropdown({ analysis }: { analysis: UnifiedAnalysis }) {
    const [open, setOpen] = useState(false);
    const scores = analysis.all_scores || {};
    const topScores = Object.entries(scores)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
    const processingMs =
        typeof analysis.processing_time_ms === 'number' && !Number.isNaN(analysis.processing_time_ms)
            ? analysis.processing_time_ms
            : 0;
    const confidencePct = ((analysis.confidence ?? 0) * 100).toFixed(1);
    const crisisPct = ((analysis.crisis_probability ?? 0) * 100).toFixed(1);
    const severity = analysis.severity_rating ?? 0;
    const crisisRisk = analysis.crisis_risk || 'LOW';
    const assessment = analysis.semantic_summary || analysis.assessment || '';

    return (
        <div className="mt-2.5 overflow-hidden rounded-xl border border-border/80 bg-card/80 text-xs shadow-sm transition duration-200 hover:border-primary/20 hover:shadow-md">
            {/* Toggle */}
            <button
                onClick={() => setOpen(v => !v)}
                className="flex w-full items-center justify-between px-3 py-2.5 text-foreground-secondary transition-colors hover:bg-hover-bg hover:text-foreground"
            >
                <span className="flex items-center gap-1.5">
                    <Brain className="h-3.5 w-3.5 text-primary" />
                    <span className="font-medium text-foreground">🧠 AI Mental Health Analysis</span>
                    <span className="text-foreground-secondary/70">• {processingMs.toFixed(1)} ms</span>
                    <span className="ml-1 rounded-full border border-border bg-background-secondary px-1.5 py-0.5 text-[9px] text-foreground-secondary">
                        v{analysis.model_version || '2.0'}
                    </span>
                </span>
                <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    <ChevronDown className="h-3.5 w-3.5" />
                </motion.span>
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden border-t border-border bg-background-secondary/50"
                    >
                        <div className="space-y-4 p-3">

                            {/* ── Severity Meter ── */}
                            <div>
                                <div className="mb-1.5 flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 font-semibold text-foreground-secondary">
                                        <Star className="h-3 w-3 text-warning" /> Current Emotional Intensity
                                    </span>
                                    <span className="text-sm font-bold text-foreground">
                                        {severity}<span className="text-xs text-foreground-secondary">/10</span>
                                    </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-border/60">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${severity * 10}%` }}
                                        transition={{ duration: 0.6, ease: 'easeOut' }}
                                        className="h-full rounded-full"
                                        style={{ background: SEVERITY_COLOR(severity) }}
                                    />
                                </div>
                                <div className="mt-0.5 flex justify-between text-[9px] text-foreground-secondary/60">
                                    <span>Minimal</span><span>Moderate</span><span>Severe</span>
                                </div>
                            </div>

                            <div className="border-t border-border/70" />

                            {/* ── Mental State + Emotion ── */}
                            <div>
                                <div className="mb-2 flex items-center gap-1.5 font-semibold text-foreground-secondary">
                                    <span>Mental health model</span>
                                </div>
                                <div className="mb-2 grid grid-cols-2 gap-2">
                                    <div className="rounded-xl border border-border bg-card p-2.5">
                                        <div className="mb-0.5 text-[10px] text-foreground-secondary">Mental State</div>
                                        <div className="flex items-center gap-1 font-semibold text-foreground">
                                            {STATE_EMOJI[analysis.raw_label] || '💭'} {analysis.mental_state}
                                        </div>
                                    </div>
                                    <div className="rounded-xl border border-border bg-card p-2.5">
                                        <div className="mb-0.5 text-[10px] text-foreground-secondary">Emotion</div>
                                        <div className="flex items-center gap-1 font-semibold text-foreground">
                                            {EMOTION_EMOJI[analysis.emotion] || '😐'} {analysis.emotion}
                                        </div>
                                    </div>
                                </div>
                                {/* All class scores */}
                                <div className="space-y-1">
                                    {topScores.map(([cls, prob]) => (
                                        <div key={cls} className="flex items-center gap-2">
                                            <span className="w-16 text-[10px] capitalize text-foreground-secondary">{cls}</span>
                                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border/60">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${prob * 100}%` }}
                                                    transition={{ duration: 0.5, delay: 0.05 }}
                                                    className="h-full rounded-full"
                                                    style={{ background: cls === analysis.raw_label ? 'var(--primary)' : 'var(--border)' }}
                                                />
                                            </div>
                                            <span className="w-9 text-right text-[10px] text-foreground-secondary">
                                                {(prob * 100).toFixed(1)}%
                                            </span>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-2 flex items-center justify-between text-[10px]">
                                    <span className="text-foreground-secondary">Confidence</span>
                                    <span className="font-semibold text-primary">
                                        {confidencePct}%
                                    </span>
                                </div>
                            </div>

                            <div className="border-t border-border/70" />

                            {/* ── Crisis Risk ── */}
                            <div>
                                <div className="mb-2 flex items-center gap-1.5 font-semibold text-foreground-secondary">
                                    <Shield className="h-3 w-3 text-error" /> Crisis assessment
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="flex-1">
                                        <div className="mb-1 flex justify-between">
                                            <span className="text-[10px] text-foreground-secondary">Crisis probability</span>
                                            <span className="text-[10px] font-bold" style={{ color: RISK_BAR_COLOR[crisisRisk] || RISK_BAR_COLOR.LOW }}>
                                                {crisisPct}%
                                            </span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-border/60">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${(analysis.crisis_probability ?? 0) * 100}%` }}
                                                transition={{ duration: 0.5, delay: 0.2 }}
                                                className="h-full rounded-full"
                                                style={{ background: RISK_BAR_COLOR[crisisRisk] || RISK_BAR_COLOR.LOW }}
                                            />
                                        </div>
                                    </div>
                                    <span className={`flex-shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${RISK_COLORS[crisisRisk] || RISK_COLORS.LOW}`}>
                                        {crisisRisk}
                                    </span>
                                </div>
                            </div>

                            <div className="border-t border-border/70" />

                            {/* ── Contextual Tags ── */}
                            {(analysis.tags?.length ?? 0) > 0 && (
                                <div>
                                    <div className="mb-2 flex items-center gap-1.5 font-semibold text-foreground-secondary">
                                        <Tag className="h-3 w-3 text-primary" /> Tags
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {analysis.tags.map(tag => (
                                            <span key={tag} className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] capitalize text-foreground-secondary">
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ── Semantic Summary ── */}
                            {analysis.emotion_rules_applied && analysis.emotion_rules_applied.length > 0 && (
                                <div className="text-[10px] text-foreground-secondary/80">
                                    Rules: {analysis.emotion_rules_applied.join(', ')}
                                </div>
                            )}
                            {assessment && (
                                <div className="rounded-xl border border-border bg-card p-2.5">
                                    <div className="mb-1 text-[10px] font-medium text-foreground-secondary">Assessment</div>
                                    <p className="text-[11px] leading-relaxed text-foreground">{assessment}</p>
                                </div>
                            )}

                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

// ─── Main JournalArea ────────────────────────────────────────────────────────
export default function JournalArea({
    onNewEntry,
    onResponseComplete,
}: {
    onNewEntry?: (entry: {
        emotion: string; confidence: number; crisis_prob: number;
        mental_state: string; severity: number; tags: string[];
        text_emotion?: string;
        face_emotion?: string | null;
        final_avatar_emotion?: string;
        is_stress?: boolean;
    }) => void;
    /** Fired once when a live streamed assistant reply finishes (not session history hydration). */
    onResponseComplete?: () => void;
}) {
    const [content, setContent] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [messages, setMessages] = useState<TranscriptItem[]>([]);
    const [textEmotion, setTextEmotion] = useState('neutral');
    const [currentEmotionConfidence, setCurrentEmotionConfidence] = useState<number | null>(null);
    const [hasEmotionSignal, setHasEmotionSignal] = useState(false);
    const [sessionSummary, setSessionSummary] = useState<SessionEmotionSummary | null>(null);
    const [summaryModalMode, setSummaryModalMode] = useState<'end' | 'view'>('end');
    const [isEndingSession, setIsEndingSession] = useState(false);
    const [isStartingSession, setIsStartingSession] = useState(false);
    /** After End Session until Start New Session — chat stays, input paused. */
    const [awaitingNewSession, setAwaitingNewSession] = useState(false);
    const [faceEmotion, setFaceEmotion] = useState<string | null>(null);
    const [faceConfidence, setFaceConfidence] = useState(0);
    const [finalAvatarEmotion, setFinalAvatarEmotion] = useState('neutral');
    const [currentRisk, setCurrentRisk] = useState('LOW');
    const [currentSeverity, setCurrentSeverity] = useState(0);
    const [showCrisis, setShowCrisis] = useState(false);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [ttsEnabled, setTtsEnabled] = useState(true);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const activeStreamRef = useRef(0);
    const avatarMsgIndexRef = useRef(-1);
    const readyToPersistRef = useRef(false);
    const userIdRef = useRef<string | null>(null);

    const { speakText, stopSpeech, resetSpeakDedup, isSpeaking, mouthOpen } = useAvatarSpeech();
    const streamBuffer = useStreamBuffer();
    const {
        faceTracking,
        trackingEnabled,
        setTrackingEnabled,
        initialized,
        error: faceTrackingError,
        videoRef,
        landmarksRef,
    } = useMediaPipeFaceMesh(false);

    useEffect(() => {
        setFinalAvatarEmotion(normalizeAvatarEmotion(textEmotion));
    }, [textEmotion]);

    useEffect(() => {
        if (!readyToPersistRef.current || !userIdRef.current) return;
        writeScopedTranscript(userIdRef.current, messages);
    }, [messages]);

    useEffect(() => {
        let cancelled = false;

        async function hydrateForAuthenticatedUser() {
            try {
                const res = await fetch('/api/me', { credentials: 'same-origin' });
                if (!res.ok || cancelled) return;

                const data = (await res.json()) as { user?: { id: string } };
                const uid = data.user?.id;
                if (!uid || cancelled) return;

                onUserAuthenticated(uid);
                userIdRef.current = uid;

                const storedTranscript = readScopedTranscript<TranscriptItem[]>(uid);
                const storedSession = readScopedSessionId(uid);

                if (storedTranscript && storedTranscript.length > 0) {
                    setMessages(storedTranscript);
                    const lastDividerIdx = [...storedTranscript]
                        .map((item, i) => (item.kind === 'divider' ? i : -1))
                        .filter((i) => i >= 0)
                        .pop();
                    const afterDivider =
                        lastDividerIdx == null
                            ? storedTranscript
                            : storedTranscript.slice(lastDividerIdx + 1);
                    const lastAnalysis = [...afterDivider]
                        .reverse()
                        .find((m): m is ChatMessage => isChatMessage(m) && !!m.analysis)?.analysis;
                    if (lastAnalysis && storedSession) {
                        setTextEmotion(lastAnalysis.emotion);
                        setCurrentEmotionConfidence(lastAnalysis.confidence);
                        setHasEmotionSignal(true);
                        setCurrentRisk(lastAnalysis.crisis_risk);
                        setCurrentSeverity(lastAnalysis.severity_rating);
                    }
                    if (!storedSession && storedTranscript.some((i) => i.kind === 'divider')) {
                        setAwaitingNewSession(true);
                    }
                }

                readyToPersistRef.current = true;

                if (!storedSession || cancelled) return;

                setSessionId(storedSession);
                chat.getHistory(storedSession)
                    .then((historyRes) => {
                        if (cancelled) return;
                        const loaded = (historyRes.data.messages || []) as ChatMessage[];
                        setMessages((prev) => {
                            // Prefer continuous local transcript; only replace if empty
                            if (prev.length > 0) return prev;
                            return loaded.map((m) => ({
                                ...m,
                                kind: 'chat' as const,
                                sessionId: storedSession,
                            }));
                        });
                        const lastAnalysis = [...loaded].reverse().find((m) => m.analysis)?.analysis;
                        if (lastAnalysis) {
                            setTextEmotion(lastAnalysis.emotion);
                            setCurrentEmotionConfidence(lastAnalysis.confidence);
                            setHasEmotionSignal(true);
                            setCurrentRisk(lastAnalysis.crisis_risk);
                            setCurrentSeverity(lastAnalysis.severity_rating);
                        } else {
                            setCurrentRisk('LOW');
                            setCurrentSeverity(0);
                        }
                        loaded.forEach((m) => {
                            if (m.role !== 'avatar' || !m.analysis) return;
                            const a = m.analysis;
                            const textNorm = normalizeAvatarEmotion(a.text_emotion || a.emotion);
                            onNewEntry?.({
                                emotion: a.emotion,
                                confidence: a.confidence,
                                crisis_prob: a.crisis_probability,
                                mental_state: a.mental_state,
                                severity: a.severity_rating,
                                tags: a.tags,
                                text_emotion: textNorm,
                                face_emotion: a.face_emotion ? normalizeAvatarEmotion(a.face_emotion) : null,
                                final_avatar_emotion: textNorm,
                                is_stress: isStressEmotion(a.emotion) || isStressEmotion(a.mental_state),
                            });
                        });
                    })
                    .catch(() => {
                        if (userIdRef.current) removeScopedSessionId(userIdRef.current);
                        setSessionId(null);
                    });
            } catch {
                /* unauthenticated — empty chat */
            }
        }

        hydrateForAuthenticatedUser();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        scrollToBottom();
        const t = setTimeout(scrollToBottom, 200);
        return () => clearTimeout(t);
    }, [messages, isAnalyzing]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit();
    };

    const applySideEffects = (data: Record<string, any>) => {
        const nextSessionId = data.session_id as string;
        if (nextSessionId && userIdRef.current) {
            writeScopedSessionId(userIdRef.current, nextSessionId);
            setSessionId(nextSessionId);
        }

        const raw = (data.analysis || {}) as UnifiedAnalysis;
        const emotionVal = typeof raw.emotion === 'string' ? raw.emotion : 'neutral';
        const unified: UnifiedAnalysis = {
            mental_state: raw.mental_state,
            raw_label: raw.raw_label,
            emotion: emotionVal,
            crisis_risk: raw.crisis_risk || (data.crisis as string) || 'LOW',
            crisis_probability: raw.crisis_probability ?? 0,
            requires_immediate_action: raw.requires_immediate_action ?? false,
            severity_rating: raw.severity_rating,
            tags: raw.tags || [],
            confidence: raw.confidence ?? 0,
            all_scores: raw.all_scores || {},
            semantic_summary: raw.semantic_summary || raw.assessment || '',
            triggered_by: raw.triggered_by || 'model',
            processing_time_ms: raw.processing_time_ms || 0,
            model_version: raw.model_version || '4.0.0',
            emotion_rules_applied: raw.emotion_rules_applied,
            ml_raw_label: raw.ml_raw_label,
            assessment: raw.assessment,
            text_emotion: raw.text_emotion,
            face_emotion: raw.face_emotion,
            face_confidence: raw.face_confidence,
            fusion_active: raw.fusion_active,
            fusion_note: raw.fusion_note,
        };

        setTextEmotion(unified.emotion);
        setCurrentEmotionConfidence(unified.confidence);
        setHasEmotionSignal(true);
        setFaceEmotion(unified.face_emotion ?? (data.face_emotion as string | null) ?? null);
        setFaceConfidence(unified.face_confidence ?? (data.face_confidence as number) ?? 0);
        setFinalAvatarEmotion(normalizeAvatarEmotion(unified.emotion));
        setCurrentRisk(unified.crisis_risk);
        setCurrentSeverity(unified.severity_rating);

        if (data.show_crisis) setShowCrisis(true);

        const textNorm = normalizeAvatarEmotion(unified.text_emotion || unified.emotion);
        const faceNorm = unified.face_emotion ? normalizeAvatarEmotion(unified.face_emotion) : null;

        onNewEntry?.({
            emotion: unified.emotion,
            confidence: unified.confidence,
            crisis_prob: unified.crisis_probability,
            mental_state: unified.mental_state,
            severity: unified.severity_rating,
            tags: unified.tags,
            text_emotion: textNorm,
            face_emotion: faceNorm,
            final_avatar_emotion: textNorm,
            is_stress: isStressEmotion(unified.emotion) || isStressEmotion(unified.mental_state),
        });

        return unified;
    };

    const updateStreamingText = (text: string, streamId: number) => {
        if (streamId !== activeStreamRef.current) return;
        const idx = avatarMsgIndexRef.current;
        if (idx < 0) return;
        setMessages(prev => {
            const item = prev[idx];
            if (!item || !isChatMessage(item) || item.role !== 'avatar') return prev;
            const updated = [...prev];
            updated[idx] = { ...item, text };
            return updated;
        });
    };

    const finalizeAvatarMessage = (
        data: Record<string, any>,
        replyText: string,
        streamId: number,
    ) => {
        if (streamId !== activeStreamRef.current) return;
        const unified = applySideEffects(data);
        const idx = avatarMsgIndexRef.current;
        const activeSid = (data.session_id as string) || sessionId || undefined;

        setMessages((prev) => {
            if (idx >= 0 && idx < prev.length) {
                const item = prev[idx];
                if (isChatMessage(item) && item.role === 'avatar') {
                    const updated = [...prev];
                    updated[idx] = {
                        ...item,
                        text: replyText,
                        analysis: unified,
                        sessionId: activeSid,
                    };
                    return updated;
                }
            }
            const updated = [...prev];
            for (let i = updated.length - 1; i >= 0; i--) {
                const item = updated[i];
                if (isChatMessage(item) && item.role === 'avatar') {
                    updated[i] = {
                        ...item,
                        text: replyText,
                        analysis: unified,
                        sessionId: activeSid,
                    };
                    return updated;
                }
            }
            updated.push({
                kind: 'chat',
                role: 'avatar',
                text: replyText,
                analysis: unified,
                sessionId: activeSid,
            });
            return updated;
        });

        avatarMsgIndexRef.current = -1;
        onResponseComplete?.();
    };

    const resetEmotionChipForNewSession = () => {
        setTextEmotion('neutral');
        setCurrentEmotionConfidence(null);
        setHasEmotionSignal(false);
        setCurrentRisk('LOW');
        setCurrentSeverity(0);
    };

    const dismissSummaryModal = () => {
        setSessionSummary(null);
        setSummaryModalMode('end');
    };

    const handleStartNewSession = async () => {
        if (isStartingSession || isAnalyzing) return;
        setIsStartingSession(true);
        setError(null);
        try {
            const res = await chat.createSession();
            const newId = (res.data as { session_id?: string })?.session_id;
            if (!newId) throw new Error('No session_id returned');
            if (userIdRef.current) writeScopedSessionId(userIdRef.current, newId);
            setSessionId(newId);
            setAwaitingNewSession(false);
            resetEmotionChipForNewSession();
            dismissSummaryModal();
            stopSpeech();
            resetSpeakDedup();
        } catch (err) {
            const msg =
                err instanceof Error
                    ? err.message
                    : 'Could not start a new session. Please try again.';
            setError(msg);
        } finally {
            setIsStartingSession(false);
        }
    };

    const handleEndSession = async () => {
        if (!sessionId || isEndingSession || isAnalyzing || awaitingNewSession) return;
        setIsEndingSession(true);
        setError(null);
        try {
            const res = await chat.endSession(sessionId);
            const summary = res.data as SessionEmotionSummary;
            const endedAt = summary.ended_at || new Date().toISOString();
            const closedSessionId = sessionId;

            setMessages((prev) => {
                if (prev.some((i) => i.kind === 'divider' && i.sessionId === closedSessionId)) {
                    return prev;
                }
                const divider: SessionDividerItem = {
                    kind: 'divider',
                    sessionId: closedSessionId,
                    sessionNumber: countCompletedSessions(prev) + 1,
                    endedAt,
                    dominantEmotion: summary.dominant_emotion,
                    emotionTransitions: summary.emotion_transitions,
                    summary,
                };
                return [...prev, divider];
            });

            if (userIdRef.current) removeScopedSessionId(userIdRef.current);
            setSessionId(null);
            setAwaitingNewSession(true);
            resetEmotionChipForNewSession();
            setSummaryModalMode('end');
            setSessionSummary(summary);
            stopSpeech();
            resetSpeakDedup();
        } catch (err) {
            const msg =
                err instanceof Error
                    ? err.message
                    : 'Could not end session. Please try again.';
            setError(msg);
        } finally {
            setIsEndingSession(false);
        }
    };

    const handleSubmit = async () => {
        if (!content.trim() || isAnalyzing || awaitingNewSession) return;
        const userText = content.trim();
        setContent('');
        setError(null);
        setIsAnalyzing(true);
        const streamId = ++activeStreamRef.current;
        stopSpeech();
        resetSpeakDedup();
        streamBuffer.reset();
        avatarMsgIndexRef.current = -1;

        setMessages(prev => {
            avatarMsgIndexRef.current = prev.length + 1;
            return [
                ...prev,
                { kind: 'chat', role: 'user', text: userText, sessionId: sessionId || undefined },
                { kind: 'chat', role: 'avatar', text: '', sessionId: sessionId || undefined },
            ];
        });

        let gotFirstChunk = false;
        const pipelineTimer = createPipelineTimer();

        const inferred = trackingEnabled && faceTracking.faceDetected
            ? inferFaceEmotionFromSignals(faceTracking)
            : { emotion: 'neutral', confidence: 0 };
        const sendFace = inferred.confidence > 0 ? inferred.emotion : undefined;

        try {
            await chat.sendMessageStream(
                {
                    session_id: sessionId || undefined,
                    message: userText,
                    face_emotion: sendFace,
                    face_confidence: inferred.confidence,
                },
                {
                    onMeta: (data) => {
                        if (streamId !== activeStreamRef.current) return;
                        pipelineTimer.mark('meta');
                        if (data.session_id && userIdRef.current) {
                            writeScopedSessionId(userIdRef.current, data.session_id as string);
                            setSessionId(data.session_id as string);
                        }
                    },
                    onChunk: (chunk) => {
                        if (streamId !== activeStreamRef.current) return;
                        if (!gotFirstChunk) {
                            gotFirstChunk = true;
                            pipelineTimer.mark('firstChunk');
                            setIsAnalyzing(false);
                        }
                        streamBuffer.appendChunk(chunk, (text) => updateStreamingText(text, streamId));
                    },
                    onDone: (data) => {
                        if (streamId !== activeStreamRef.current) return;
                        pipelineTimer.mark('done');
                        const replyText = (data.reply || data.text || '') as string;
                        streamBuffer.setFinal(replyText);
                        streamBuffer.flushNow((text) => updateStreamingText(text, streamId));
                        finalizeAvatarMessage(data, replyText, streamId);
                        pipelineTimer.mark('avatarUpdate');
                        const serverTiming = data.pipeline_timing as Record<string, number> | undefined;
                        pipelineTimer.logBreakdown(serverTiming);
                        if (ttsEnabled && replyText.trim()) {
                            requestAnimationFrame(() => {
                                requestAnimationFrame(() => {
                                    if (streamId === activeStreamRef.current) {
                                        pipelineTimer.mark('ttsStart');
                                        speakText(replyText, {
                                            onAudioStart: () => pipelineTimer.mark('audioPlayback'),
                                            onComplete: () => {
                                                pipelineTimer.logBreakdown(serverTiming);
                                            },
                                        });
                                    }
                                });
                            });
                        }
                    },
                },
            );
        } catch (err: any) {
            console.error('Analysis error:', err);
            const detail = err?.message;
            let errMsg = 'Connection error — is the AI service running?';
            if (typeof detail === 'string' && detail.length < 200) errMsg = detail;

            setError(errMsg);
            setMessages(prev => {
                const idx = avatarMsgIndexRef.current;
                const fallback = "Your words matter to me. I'm having a brief connection issue — please try again in a moment. 💙";
                if (idx >= 0 && idx < prev.length) {
                    const item = prev[idx];
                    if (isChatMessage(item) && item.role === 'avatar') {
                        const updated = [...prev];
                        updated[idx] = { ...item, text: fallback };
                        return updated;
                    }
                }
                const withoutEmpty = prev.filter((m, i) => {
                    if (i !== prev.length - 1) return true;
                    return !(isChatMessage(m) && m.role === 'avatar' && !m.text);
                });
                return [...withoutEmpty, { kind: 'chat', role: 'avatar', text: fallback }];
            });
            avatarMsgIndexRef.current = -1;
        } finally {
            setIsAnalyzing(false);
        }
    };

    const riskStyle = RISK_COLORS[currentRisk] || RISK_COLORS.LOW;
    const emotionEmoji = EMOTION_EMOJI[textEmotion] || EMOTION_EMOJI[finalAvatarEmotion] || '😐';

    const hasActiveSessionMessages = messages.some((item, idx) => {
        if (!isChatMessage(item) || item.role !== 'user') return false;
        const laterDivider = messages.slice(idx + 1).some((m) => m.kind === 'divider');
        return !laterDivider;
    });
    const canEndSession =
        !!sessionId && hasActiveSessionMessages && !awaitingNewSession && !isAnalyzing;

    return (
        <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden px-0.5 sm:px-1 md:px-2" style={{ maxHeight: '100%' }}>
            {/* Webcam: visible in dev overlay, hidden in production */}
            {process.env.NODE_ENV !== 'development' && trackingEnabled && (
                <video ref={videoRef} className="hidden" muted playsInline autoPlay />
            )}
            <FaceTrackingDebugOverlay
                active={trackingEnabled}
                videoRef={videoRef}
                landmarksRef={landmarksRef}
                tracking={faceTracking}
                textEmotion={textEmotion}
                faceEmotion={faceEmotion}
                faceConfidence={faceConfidence}
            />

            {/* Avatar + Status bar */}
            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="flex flex-shrink-0 items-center gap-3 rounded-2xl border border-border/50 bg-gradient-to-r from-card/95 to-background-secondary/20 px-3 py-2.5 shadow-[0_4px_20px_-10px_rgba(79,70,229,0.08)] md:rounded-2xl md:px-4 md:py-3"
            >
                <div className="avatar-speaking-shell flex-shrink-0">
                    <AnimatePresence>
                        {isSpeaking && (
                            <motion.div
                                key="speaking-glow"
                                className="avatar-speaking-glow"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.35, ease: 'easeOut' }}
                                aria-hidden
                            />
                        )}
                    </AnimatePresence>
                    <AnimatePresence>
                        {isSpeaking && (
                            <motion.div
                                key="speaking-ring"
                                className="avatar-speaking-ring"
                                initial={{ opacity: 0, scale: 0.96 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                transition={{ duration: 0.35, ease: 'easeOut' }}
                                aria-hidden
                            />
                        )}
                    </AnimatePresence>
                    <Avatar
                        emotion={finalAvatarEmotion}
                        isThinking={isAnalyzing}
                        mouthOpen={mouthOpen}
                        isSpeaking={isSpeaking}
                        faceTracking={trackingEnabled ? faceTracking : null}
                    />
                    <AnimatePresence>
                        {isSpeaking && (
                            <motion.div
                                key="speaking-label"
                                className="avatar-speaking-label"
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 2 }}
                                transition={{ duration: 0.3, ease: 'easeOut' }}
                                role="status"
                                aria-live="polite"
                            >
                                <span aria-hidden>🎙</span>
                                <span>Speaking...</span>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
                <div className="min-w-0 flex-1">
                    <h2 className="font-serif text-[15px] leading-tight text-foreground">SereneMind</h2>
                    <p className="text-[11px] leading-tight text-foreground-secondary">
                        {isSpeaking ? 'Speaking with you…' : 'Avatar · Voice · Memory-aware'}
                    </p>
                    {messages.length > 0 && (
                        <div className="mt-1 hidden flex-wrap items-center gap-1 sm:flex">
                            <span className="chat-status-chip">
                                <Brain className="h-2.5 w-2.5 text-primary" />
                                Text: {emotionEmoji} {normalizeAvatarEmotion(textEmotion)}
                            </span>
                            {trackingEnabled && initialized && faceTracking.faceDetected && (
                                <span className="chat-status-chip">
                                    <Camera className="h-2.5 w-2.5 text-primary" />
                                    Face: {faceEmotion || '—'} ({(faceConfidence * 100).toFixed(0)}%)
                                </span>
                            )}
                            {trackingEnabled && initialized && !faceTracking.faceDetected && (
                                <span className="chat-status-chip">
                                    <Camera className="h-2.5 w-2.5" />
                                    No face
                                </span>
                            )}
                            {faceTrackingError && (
                                <span className="chat-status-chip" title={faceTrackingError}>
                                    <Camera className="h-2.5 w-2.5 text-warning" />
                                    Camera off
                                </span>
                            )}
                            <span className="chat-status-chip">
                                Avatar: {normalizeAvatarEmotion(finalAvatarEmotion)}
                            </span>
                            <span className={`chat-status-chip ${riskStyle}`}>
                                <Zap className="h-2.5 w-2.5" />
                                {currentRisk}
                            </span>
                            {currentSeverity > 0 && (
                                <span
                                    className="chat-status-chip"
                                    style={{
                                        color: SEVERITY_COLOR(currentSeverity),
                                        borderColor: SEVERITY_COLOR(currentSeverity) + '40',
                                        background: SEVERITY_COLOR(currentSeverity) + '15',
                                    }}
                                >
                                    <Star className="h-2.5 w-2.5" />
                                    Intensity {currentSeverity}/10
                                </span>
                            )}
                        </div>
                    )}
                </div>
                <div className="flex flex-shrink-0 items-center gap-2">
                    <CurrentEmotionIndicator
                        emotion={textEmotion}
                        confidence={currentEmotionConfidence}
                        hasSignal={hasEmotionSignal}
                    />
                    {canEndSession && (
                        <button
                            type="button"
                            onClick={() => void handleEndSession()}
                            disabled={isEndingSession || isAnalyzing}
                            className="inline-flex h-8 items-center rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-foreground-secondary transition hover:bg-hover-bg disabled:opacity-50"
                            title="End session and view emotional summary"
                        >
                            {isEndingSession ? 'Ending…' : 'End session'}
                        </button>
                    )}
                    {awaitingNewSession && (
                        <button
                            type="button"
                            onClick={() => void handleStartNewSession()}
                            disabled={isStartingSession}
                            className="inline-flex h-8 items-center rounded-lg border border-primary/40 bg-hover-bg px-2.5 text-[11px] font-medium text-primary transition hover:bg-primary/10 disabled:opacity-50"
                            title="Start a new logical session — previous messages stay visible"
                        >
                            {isStartingSession ? 'Starting…' : 'Start New Session'}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setTtsEnabled(v => !v)}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs transition ${ttsEnabled ? 'border-primary/40 bg-hover-bg text-primary' : 'border-border bg-card text-foreground-secondary hover:bg-hover-bg'}`}
                        title="Toggle voice"
                    >
                        <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setTrackingEnabled(v => !v)}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs transition ${trackingEnabled ? 'border-primary/40 bg-hover-bg text-primary' : 'border-border bg-card text-foreground-secondary hover:bg-hover-bg'}`}
                        title="Toggle face tracking (MediaPipe)"
                    >
                        <Camera className="h-3.5 w-3.5" />
                    </button>
                    {isAnalyzing && (
                        <div className="hidden items-center gap-1.5 text-xs text-primary sm:flex">
                            <Activity className="h-3.5 w-3.5 animate-pulse" />
                            <span>Thinking…</span>
                        </div>
                    )}
                </div>
            </motion.div>

            {/* Messages — only this region scrolls; expands to fill remaining viewport height */}
            <div
                className="flex min-h-0 flex-1 flex-col gap-5 overflow-x-hidden overflow-y-auto scroll-smooth px-2 py-1 sm:px-3 md:px-5 lg:px-6"
                style={{ flexBasis: '0px' }}
            >
                {messages.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex h-full flex-col items-center justify-center px-6 text-center"
                    >
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-hover-bg text-2xl shadow-card">
                            🌿
                        </div>
                        <h3 className="mb-1 font-serif text-lg text-foreground">This is your safe space</h3>
                        <p className="max-w-sm text-sm leading-relaxed text-foreground-secondary">
                            Share how you&apos;re feeling or just say hello. SereneMind remembers your conversation and supports you naturally.
                        </p>
                    </motion.div>
                )}

                <AnimatePresence initial={false}>
                    {messages.map((msg, idx) => {
                        if (msg.kind === 'divider') {
                            return (
                                <motion.div
                                    key={`divider-${msg.sessionId}-${idx}`}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.28, ease: 'easeOut' }}
                                >
                                    <SessionDivider
                                        item={msg}
                                        onViewSummary={(summary) => {
                                            setSummaryModalMode('view');
                                            setSessionSummary(summary);
                                        }}
                                    />
                                </motion.div>
                            );
                        }

                        return (
                        <motion.div
                            key={`chat-${idx}-${msg.role}`}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.28, ease: 'easeOut' }}
                        >
                            <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                {msg.role === 'avatar' && (
                                    <div className="mr-3 mt-1.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-hover shadow-sm">
                                        <Heart className="h-3.5 w-3.5 text-white" />
                                    </div>
                                )}
                                <div className={`max-w-[min(100%,50rem)] ${msg.role === 'user' ? 'flex w-full flex-col items-end' : ''}`}>
                                    <div className={`${msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-assistant'} px-4 py-3 text-[15px] leading-[1.65]`}>
                                        {msg.role === 'avatar' && !msg.text && isAnalyzing ? (
                                            <span className="flex items-center gap-2 py-1" aria-label="Typing">
                                                <span className="typing-dot" style={{ animationDelay: '0ms' }} />
                                                <span className="typing-dot" style={{ animationDelay: '160ms' }} />
                                                <span className="typing-dot" style={{ animationDelay: '320ms' }} />
                                            </span>
                                        ) : (
                                            msg.text
                                        )}
                                    </div>
                                    {msg.role === 'avatar' && msg.analysis && (
                                        <ModelAnalysisDropdown analysis={msg.analysis} />
                                    )}
                                </div>
                            </div>
                        </motion.div>
                        );
                    })}
                </AnimatePresence>

                <div ref={messagesEndRef} />
            </div>

            {/* Error */}
            {error && (
                <div className="alert-warning mx-auto flex w-full max-w-2xl items-center gap-2 text-xs">
                    <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {/* Input — fixed at bottom; does not scroll with messages */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className="mx-auto w-full max-w-3xl flex-shrink-0 px-2 pt-1 sm:px-3 md:px-5 lg:px-6"
            >
            {awaitingNewSession ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/50 bg-card/95 p-4 text-center shadow-[0_4px_24px_-10px_rgba(79,70,229,0.12)] md:p-5">
                    <p className="text-sm text-foreground-secondary">
                        Session complete. Your conversation history stays above — start a new session when you&apos;re ready to continue.
                    </p>
                    <button
                        type="button"
                        onClick={() => void handleStartNewSession()}
                        disabled={isStartingSession}
                        className="btn-primary px-5 py-2 text-sm"
                    >
                        {isStartingSession ? 'Starting…' : 'Start New Session'}
                    </button>
                </div>
            ) : (
            <div className="flex flex-col gap-2 rounded-2xl border border-border/50 bg-card/95 p-3 shadow-[0_4px_24px_-10px_rgba(79,70,229,0.12)] transition duration-200 focus-within:border-primary/30 focus-within:shadow-[0_8px_32px_-12px_rgba(79,70,229,0.16)] md:rounded-2xl md:p-3.5">
                <textarea
                    ref={textareaRef}
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="What's on your mind today? (Ctrl+Enter to send)"
                    rows={2}
                    className="w-full resize-none border-none bg-transparent text-[15px] leading-relaxed text-foreground placeholder:text-foreground-secondary/70 focus:outline-none"
                />
                <div className="flex items-center justify-between border-t border-border/70 pt-1.5">
                    <span className="text-xs text-foreground-secondary">{content.length} chars · Private</span>
                    <button
                        onClick={handleSubmit}
                        disabled={!content.trim() || isAnalyzing}
                        className="btn-primary gap-2 px-5 py-2 text-sm"
                    >
                        {isAnalyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                        {isAnalyzing ? 'Thinking…' : 'Share'}
                    </button>
                </div>
            </div>
            )}
            </motion.div>

            {showCrisis && <CrisisModal onClose={() => setShowCrisis(false)} />}
            {sessionSummary && (
                <SessionSummaryModal
                    summary={sessionSummary}
                    primaryLabel={
                        summaryModalMode === 'view'
                            ? 'Close'
                            : isStartingSession
                              ? 'Starting…'
                              : 'Start New Session'
                    }
                    onPrimary={
                        summaryModalMode === 'view'
                            ? dismissSummaryModal
                            : () => void handleStartNewSession()
                    }
                    onDismiss={
                        summaryModalMode === 'view'
                            ? dismissSummaryModal
                            : dismissSummaryModal
                    }
                />
            )}
        </div>
    );
}
