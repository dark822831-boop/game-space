/** Общие мобильные UI-элементы фермы: кнопки, нижние панели, строки товаров. */

import React from 'react';

export const UI_Z = {
  layer: 5,
  hud: 20,
  sheet: 40,
  toast: 60,
};

export const colors = {
  panel: 'rgba(28, 34, 24, 0.94)',
  panelSoft: 'rgba(46, 56, 38, 0.9)',
  accent: '#7ed957',
  accentDark: '#3f8f3f',
  warn: '#e8a33f',
  text: '#f4f7ef',
  textDim: 'rgba(244, 247, 239, 0.65)',
  gold: '#ffd76b',
};

export const stopTouch = {
  onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
  onPointerMove: (e: React.PointerEvent) => e.stopPropagation(),
  onPointerUp: (e: React.PointerEvent) => e.stopPropagation(),
};

export function Button({
  children,
  onClick,
  tone = 'primary',
  disabled,
  style,
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  style?: React.CSSProperties;
}) {
  const palette =
    tone === 'primary'
      ? { bg: colors.accentDark, border: colors.accent, color: '#ffffff' }
      : tone === 'danger'
        ? { bg: 'rgba(150, 55, 45, 0.9)', border: '#e8503f', color: '#ffffff' }
        : { bg: 'rgba(255,255,255,0.08)', border: 'rgba(255,255,255,0.22)', color: colors.text };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      {...stopTouch}
      style={{
        minHeight: 44,
        padding: '10px 16px',
        borderRadius: 14,
        border: `1px solid ${palette.border}`,
        background: palette.bg,
        color: palette.color,
        fontSize: 15,
        fontWeight: 600,
        opacity: disabled ? 0.45 : 1,
        cursor: disabled ? 'default' : 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
        ...style,
      }}
    >
      {children}
    </button>
  );
}

export function RoundButton({
  children,
  onClick,
  title,
  size = 48,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title?: string;
  size?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={title}
      {...stopTouch}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        border: '1px solid rgba(255,255,255,0.22)',
        background: colors.panel,
        color: colors.text,
        fontSize: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      {children}
    </button>
  );
}

export function Sheet({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      {...stopTouch}
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: UI_Z.sheet,
        background: colors.panel,
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
        borderTop: '1px solid rgba(255,255,255,0.14)',
        boxShadow: '0 -18px 44px rgba(0,0,0,0.45)',
        color: colors.text,
        padding: '10px 14px calc(16px + env(safe-area-inset-bottom))',
        maxHeight: '62vh',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div
        style={{
          width: 44,
          height: 5,
          borderRadius: 3,
          background: 'rgba(255,255,255,0.25)',
          margin: '2px auto 10px',
        }}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 12, color: colors.textDim, marginTop: 2 }}>{subtitle}</div>}
        </div>
        <RoundButton onClick={onClose} title="Закрыть" size={38}>
          ✕
        </RoundButton>
      </div>

      <div style={{ overflowY: 'auto', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}>
        {children}
      </div>
    </div>
  );
}

export function Row({
  emoji,
  title,
  subtitle,
  right,
}: {
  emoji: string;
  title: string;
  subtitle?: string;
  right: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 10px',
        background: colors.panelSoft,
        borderRadius: 16,
        marginBottom: 8,
      }}
    >
      <div style={{ fontSize: 30, width: 38, textAlign: 'center' }}>{emoji}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 600 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: colors.textDim, marginTop: 2 }}>{subtitle}</div>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{right}</div>
    </div>
  );
}
