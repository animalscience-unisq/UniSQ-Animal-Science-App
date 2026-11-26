import type { ReactNode } from 'react';

interface PanelProps {
  headerBg?: string;
  headerBorder?: string;
  onBack?: () => void;
  backLabel?: string;
  header: ReactNode;
  children: ReactNode;
}

// Shared full-screen slide-over used by every station flow step and
// the admin panel — mirrors the original app's single #panel element,
// just as a reusable component instead of an innerHTML swap.
export default function Panel({ headerBg, headerBorder, onBack, backLabel = '← Back', header, children }: PanelProps) {
  return (
    <div className="panel-scrim">
      <div className="pan-head" style={{ background: headerBg, borderBottomColor: headerBorder }}>
        {onBack && (
          <button className="pan-back" onClick={onBack}>
            {backLabel}
          </button>
        )}
        {header}
      </div>
      {children}
    </div>
  );
}

export function CenteredResult({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '30px 20px', textAlign: 'center' }}>
      {children}
    </div>
  );
}
