import type { User } from 'firebase/auth';
import { useState } from 'react';
import { CURRENT_TERMS_VERSION } from '../types';
import { AD_TECH_LOGO_SRC, TERMS_SECTIONS } from './TermsView';

interface TermsAcceptanceModalProps {
  user: User;
  submitting: boolean;
  errorMsg: string | null;
  onAccept: () => Promise<void>;
  onDecline: () => Promise<void>;
}

export function TermsAcceptanceModal({
  user,
  submitting,
  errorMsg,
  onAccept,
  onDecline,
}: TermsAcceptanceModalProps) {
  const [checked, setChecked] = useState(false);
  const displayName = user.displayName?.trim() || user.email?.split('@')[0] || 'Customer';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B2246]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] bg-white border border-[#CBD9EC] rounded-lg flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#CBD9EC] shrink-0 space-y-2">
          <div className="flex items-center justify-between gap-4">
            <div className="h-12 w-[82px] flex items-center bg-white">
              <img
                src={AD_TECH_LOGO_SRC}
                alt="Adeola Technologies"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-mono-num text-xs text-[#3A547A]">
              Ref {CURRENT_TERMS_VERSION}
            </span>
          </div>

          <h2
            id="terms-modal-title"
            className="font-display text-2xl font-semibold text-[#0B2246] tracking-tight"
          >
            Terms &amp; Conditions for {displayName}
          </h2>
          <p className="text-xs text-[#3A547A] leading-relaxed">
            Prepared for{' '}
            <span className="font-medium text-[#0B2246]">{user.email}</span> · Please review and
            accept your account agreement to continue ordering from live Adeola Technologies inventory.
          </p>
        </div>

        {/* Scrollable Terms Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-[#CBD9EC]">
          {TERMS_SECTIONS.map((sec) => (
            <article key={sec.title} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
              <h3 className="font-display text-sm font-semibold text-[#0B2246]">
                {sec.title}
              </h3>
              {sec.body.map((paragraph, idx) => (
                <p key={idx} className="text-xs text-[#3A547A] leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </article>
          ))}
        </div>

        {/* Acceptance Footer */}
        <div className="px-6 py-4 border-t border-[#CBD9EC] bg-[#EFF5FC] shrink-0 space-y-3">
          <label className="flex items-start gap-2.5 text-xs text-[#0B2246] leading-snug cursor-pointer select-none">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-[#93B5E1] accent-[#1D4ED8] shrink-0 cursor-pointer"
            />
            <span>
              I, <span className="font-medium">{displayName}</span> ({user.email}), have read and
              agree to the Adeola Technologies Terms &amp; Conditions ({CURRENT_TERMS_VERSION}).
            </span>
          </label>

          {errorMsg && <p className="text-xs text-[#B91C1C]">{errorMsg}</p>}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void onDecline()}
              className="px-4 py-2 text-xs font-medium text-[#3A547A] border border-[#CBD9EC] bg-white hover:text-[#0B2246] hover:bg-[#E5EEF9] rounded-md cursor-pointer disabled:opacity-50"
            >
              Decline &amp; sign out
            </button>
            <button
              type="button"
              disabled={!checked || submitting}
              onClick={() => void onAccept()}
              className="px-5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#93B5E1] disabled:text-[#475569] rounded-md cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Recording agreement…' : 'Accept Terms & Conditions'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
