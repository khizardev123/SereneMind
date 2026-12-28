import { X, PhoneCall } from 'lucide-react';

interface CrisisModalProps {
    onClose: () => void;
}

export default function CrisisModal({ onClose }: CrisisModalProps) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="relative w-full max-w-md animate-fade-in rounded-2xl border border-error/50 bg-card p-6 shadow-elevated">
                <button
                    onClick={onClose}
                    className="absolute right-4 top-4 text-foreground-secondary transition-colors hover:text-foreground"
                >
                    <X className="h-6 w-6" />
                </button>

                <div className="mb-6 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-error/20 text-error">
                        <PhoneCall className="h-8 w-8" />
                    </div>
                    <h2 className="mb-2 font-serif text-2xl text-foreground">You Are Not Alone</h2>
                    <p className="text-foreground-secondary">
                        It looks like you might be going through a difficult time. Please reach out to someone who can help.
                    </p>
                </div>

                <div className="space-y-4">
                    <a
                        href="tel:03174288665"
                        className="block w-full rounded-xl bg-error py-4 text-center text-lg font-bold text-white transition-colors hover:bg-red-600"
                    >
                        Call Umang Helpline (24/7)
                    </a>
                    <a
                        href="tel:1122"
                        className="btn-secondary block w-full py-4 text-center text-lg font-bold"
                    >
                        Call Rescue 1122
                    </a>
                </div>

                <p className="mt-6 text-center text-xs text-foreground-secondary">
                    Confidential • Free • 24/7 Support
                </p>
            </div>
        </div>
    );
}
