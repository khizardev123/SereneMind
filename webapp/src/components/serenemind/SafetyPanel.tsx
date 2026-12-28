import { Shield, Phone } from 'lucide-react';
import { useState } from 'react';
import CrisisModal from './CrisisModal';

export default function SafetyPanel() {
    const [showModal, setShowModal] = useState(false);

    const helplines = [
        { name: "Umang Pakistan", number: "0317-4288665", desc: "24/7 Mental Health Helpline" },
        { name: "Rozan Helpline", number: "0800-22444", desc: "Counseling for women & children" },
        { name: "Talk2Me", number: "0333-333-2222", desc: "Free mental health support" },
    ];

    return (
        <div className="card flex h-full flex-col gap-6 p-5">
            <div className="flex items-center gap-3 text-primary">
                <Shield className="h-6 w-6" />
                <h2 className="font-serif text-xl text-foreground">Safe Space</h2>
            </div>

            <div className="rounded-xl border border-border bg-background-secondary/60 p-4">
                <h3 className="mb-2 text-sm font-semibold text-foreground">Privacy Status</h3>
                <div className="flex items-center gap-2 text-sm text-success">
                    <div className="h-2 w-2 animate-pulse rounded-full bg-success" />
                    AES-256-GCM Encrypted
                </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2">
                <h3 className="mb-3 text-sm font-semibold text-foreground">Emergency Resources</h3>
                <div className="space-y-3">
                    {helplines.map((line, idx) => (
                        <div
                            key={idx}
                            className="rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40"
                        >
                            <div className="font-medium text-accent">{line.name}</div>
                            <div className="text-lg font-bold tracking-wide text-foreground">{line.number}</div>
                            <div className="text-xs text-foreground-secondary">{line.desc}</div>
                        </div>
                    ))}
                </div>
            </div>

            <button
                onClick={() => setShowModal(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-error/30 bg-error/10 py-3 font-semibold text-error transition-all hover:bg-error hover:text-white"
            >
                <Phone className="h-4 w-4" />
                Get Immediate Help
            </button>

            {showModal && <CrisisModal onClose={() => setShowModal(false)} />}
        </div>
    );
}
