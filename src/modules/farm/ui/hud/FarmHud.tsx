/** Верхний интерфейс фермы: монеты, склад, кнопки камеры, подсказки, уведомления. */

import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../../../store/gameStore';
import { ANIMALS, ANIMAL_ORDER, CROPS, CROP_ORDER, FARM_VIEW, PEN } from '../../shared/farmConfig';
import { farmCamera, focusCamera, resetCamera, rotateCamera, zoomCamera } from '../../shared/farmCameraState';
import { useFarmStore } from '../../shared/farmStore';
import { Button, RoundButton, Row, Sheet, UI_Z, colors, stopTouch } from '../uiKit';

const HINT_KEY = 'farm_hint_seen_v1';

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '8px 12px',
        borderRadius: 999,
        background: colors.panel,
        border: '1px solid rgba(255,255,255,0.16)',
        color: colors.text,
        fontSize: 15,
        fontWeight: 700,
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      {children}
    </div>
  );
}

function Toast() {
  const toast = useFarmStore((s) => s.toast);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!toast) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 2400);
    return () => clearTimeout(timer);
  }, [toast?.id]);

  if (!toast || !visible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 'calc(74px + env(safe-area-inset-top))',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: UI_Z.toast,
        maxWidth: '86vw',
        padding: '10px 16px',
        borderRadius: 14,
        background: toast.tone === 'ok' ? 'rgba(46, 110, 46, 0.95)' : 'rgba(120, 70, 30, 0.95)',
        border: '1px solid rgba(255,255,255,0.2)',
        color: '#fff',
        fontSize: 14,
        fontWeight: 600,
        textAlign: 'center',
        fontFamily: 'system-ui, sans-serif',
        pointerEvents: 'none',
      }}
    >
      {toast.text}
    </div>
  );
}

function Hint({ onClose }: { onClose: () => void }) {
  return (
    <div
      {...stopTouch}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: UI_Z.toast,
        background: 'rgba(8, 12, 8, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: 360,
          width: '100%',
          background: colors.panel,
          border: '1px solid rgba(255,255,255,0.16)',
          borderRadius: 20,
          padding: 20,
          color: colors.text,
        }}
      >
        <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 12 }}>🚜 Моя ферма</div>
        <div style={{ fontSize: 14, lineHeight: 1.55, color: colors.textDim }}>
          <div style={{ marginBottom: 8 }}>👆 <b style={{ color: colors.text }}>Один палец</b> — двигать камеру по ферме.</div>
          <div style={{ marginBottom: 8 }}>🤏 <b style={{ color: colors.text }}>Щипок двумя пальцами</b> — приблизить/отдалить.</div>
          <div style={{ marginBottom: 8 }}>🔄 <b style={{ color: colors.text }}>Поворот двумя пальцами</b> — вращать вид, движение вверх/вниз — наклон.</div>
          <div style={{ marginBottom: 8 }}>👉 <b style={{ color: colors.text }}>Короткий тап</b> — открыть магазин, посадить семена, собрать урожай или продукт.</div>
          <div>🏪 Три магазина стоят за забором перед входом: семена, загоны и животные.</div>
        </div>
        <Button onClick={onClose} style={{ width: '100%', marginTop: 18 }}>
          Начать игру
        </Button>
      </div>
    </div>
  );
}

function InventorySheet() {
  const open = useFarmStore((s) => s.inventoryOpen);
  const setOpen = useFarmStore((s) => s.setInventoryOpen);
  const seeds = useFarmStore((s) => s.seeds);
  const harvest = useFarmStore((s) => s.harvest);
  const products = useFarmStore((s) => s.products);
  const animals = useFarmStore((s) => s.animals);
  const pens = useFarmStore((s) => s.pens);

  if (!open) return null;

  return (
    <Sheet
      title="Склад"
      subtitle={`Загонов: ${pens.length} · Животных: ${animals.length}`}
      onClose={() => setOpen(false)}
    >
      <div style={{ fontSize: 12, color: colors.textDim, margin: '4px 0 8px' }}>Семена</div>
      {CROP_ORDER.map((id) => (
        <Row
          key={`seed-${id}`}
          emoji={CROPS[id].emoji}
          title={`Семена: ${CROPS[id].name}`}
          subtitle={`Растёт ${CROPS[id].growSeconds} c · урожай ×${CROPS[id].yield}`}
          right={<b style={{ fontSize: 16 }}>{seeds[id]}</b>}
        />
      ))}

      <div style={{ fontSize: 12, color: colors.textDim, margin: '12px 0 8px' }}>Урожай</div>
      {CROP_ORDER.map((id) => (
        <Row
          key={`crop-${id}`}
          emoji={CROPS[id].emoji}
          title={CROPS[id].name}
          subtitle={`Цена продажи ${CROPS[id].sellPrice} 🪙`}
          right={<b style={{ fontSize: 16 }}>{harvest[id]}</b>}
        />
      ))}

      <div style={{ fontSize: 12, color: colors.textDim, margin: '12px 0 8px' }}>Продукты животных</div>
      {ANIMAL_ORDER.map((kind) => (
        <Row
          key={`product-${kind}`}
          emoji={ANIMALS[kind].productEmoji}
          title={ANIMALS[kind].productName}
          subtitle={`Цена продажи ${ANIMALS[kind].productPrice} 🪙`}
          right={<b style={{ fontSize: 16 }}>{products[kind]}</b>}
        />
      ))}
    </Sheet>
  );
}

function PlacementBar() {
  const placement = useFarmStore((s) => s.placement);
  const placePen = useFarmStore((s) => s.placePen);
  const cancel = useFarmStore((s) => s.cancelPlacement);

  if (!placement) return null;

  return (
    <div
      {...stopTouch}
      style={{
        position: 'fixed',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: 'calc(24px + env(safe-area-inset-bottom))',
        zIndex: UI_Z.sheet,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        padding: '12px 14px',
        borderRadius: 18,
        background: colors.panel,
        border: '1px solid rgba(255,255,255,0.18)',
        color: colors.text,
        fontFamily: 'system-ui, sans-serif',
        maxWidth: '92vw',
      }}
    >
      <div style={{ fontSize: 13, textAlign: 'center' }}>
        ⭕ Установка загона: коснитесь свободного места внутри забора
        <br />
        <span style={{ color: colors.textDim }}>или наведите зелёный круг и нажмите кнопку</span>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <Button onClick={() => placePen(farmCamera.curX, farmCamera.curZ)}>Поставить здесь · {PEN.price} 🪙</Button>
        <Button tone="ghost" onClick={cancel}>
          Отмена
        </Button>
      </div>
    </div>
  );
}

export function FarmHud() {
  const currentView = useGameStore((s) => s.currentView);
  const coins = useFarmStore((s) => s.coins);
  const setInventoryOpen = useFarmStore((s) => s.setInventoryOpen);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(HINT_KEY)) setHint(true);
    } catch {
      setHint(true);
    }
  }, []);

  if (currentView !== FARM_VIEW) return null;

  const closeHint = () => {
    setHint(false);
    try {
      localStorage.setItem(HINT_KEY, '1');
    } catch {
      // приватный режим — не страшно
    }
  };

  return (
    <>
      {/* Верхняя панель */}
      <div
        style={{
          position: 'fixed',
          top: 'calc(12px + env(safe-area-inset-top))',
          left: 12,
          right: 12,
          zIndex: UI_Z.hud,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          pointerEvents: 'none',
        }}
      >
        <div style={{ pointerEvents: 'auto' }}>
          <Pill>
            <span style={{ fontSize: 18 }}>🪙</span>
            {coins}
          </Pill>
        </div>

        <div style={{ flex: 1 }} />

        <div style={{ pointerEvents: 'auto', display: 'flex', gap: 8 }}>
          <RoundButton onClick={() => setInventoryOpen(true)} title="Склад">
            🎒
          </RoundButton>
          <RoundButton onClick={() => setHint(true)} title="Управление">
            ❓
          </RoundButton>
        </div>
      </div>

      {/* Кнопки камеры (дублируют жесты) */}
      <div
        style={{
          position: 'fixed',
          right: 12,
          bottom: 'calc(20px + env(safe-area-inset-bottom))',
          zIndex: UI_Z.hud,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <RoundButton onClick={() => zoomCamera(0.82)} title="Приблизить">
          ➕
        </RoundButton>
        <RoundButton onClick={() => zoomCamera(1.22)} title="Отдалить">
          ➖
        </RoundButton>
        <div style={{ display: 'flex', gap: 8 }}>
          <RoundButton onClick={() => rotateCamera(-Math.PI / 8)} title="Повернуть влево">
            ↺
          </RoundButton>
          <RoundButton onClick={() => rotateCamera(Math.PI / 8)} title="Повернуть вправо">
            ↻
          </RoundButton>
        </div>
      </div>

      {/* Быстрые переходы */}
      <div
        style={{
          position: 'fixed',
          left: 12,
          bottom: 'calc(20px + env(safe-area-inset-bottom))',
          zIndex: UI_Z.hud,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <RoundButton
          onClick={() => {
            resetCamera();
            focusCamera(0, 0, farmCamera.fitDist);
          }}
          title="К ферме"
        >
          🚜
        </RoundButton>
        <RoundButton onClick={() => focusCamera(0, 26, farmCamera.fitDist * 1.25)} title="К магазинам">
          🏪
        </RoundButton>
      </div>

      <PlacementBar />
      <InventorySheet />
      <Toast />
      {hint && <Hint onClose={closeHint} />}
    </>
  );
}
