type LoadingScreenProps = {
  message?: string;
};

export function LoadingScreen({ message = "Loading…" }: LoadingScreenProps) {
  return (
    <div className="page-shell flex items-center justify-center px-6">
      <div className="glass-panel flex flex-col items-center gap-4 px-8 py-10 text-center fade-in">
        <div className="loading-spinner" aria-hidden />
        <p className="text-sm text-foreground-secondary">{message}</p>
      </div>
    </div>
  );
}
