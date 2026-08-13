/**
 * Панели трёх магазинов и выбор семян для посадки.
 * Магазин открывается тапом по зданию за периметром фермы.
 */

import React from 'react';
import { useGameStore } from '../../../../store/gameStore';
import {
  ANIMALS,
  ANIMAL_ORDER,
  CROPS,
  CROP_ORDER,
  FARM_VIEW,
  PEN,
  SHOPS,
  type AnimalKind,
  type CropId,
} from '../../shared/farmConfig';
import { animalsInPen, useFarmStore } from '../../shared/farmStore';
import { Button, Row, Sheet, colors } from '../uiKit';

function SeedsShop() {
  const coins = useFarmStore((s) => s.coins);
  const seeds = useFarmStore((s) => s.seeds);
  const harvest = useFarmStore((s) => s.harvest);
  const buySeed = useFarmStore((s) => s.buySeed);
  const sellHarvest = useFarmStore((s) => s.sellHarvest);
  const close = useFarmStore((s) => s.setOpenShop);

  const totalHarvest = CROP_ORDER.reduce((sum, id) => sum + harvest[id], 0);

  return (
    <Sheet
      title={`${SHOPS.seeds.emoji} ${SHOPS.seeds.title}`}
      subtitle={`Монеты: ${coins} 🪙 · Тапните грядку, чтобы посадить`}
      onClose={() => close(null)}
    >
      <div style={{ fontSize: 12, color: colors.textDim, margin: '4px 0 8px' }}>Купить семена</div>
      {CROP_ORDER.map((id) => {
        const def = CROPS[id];
        return (
          <Row
            key={id}
            emoji={def.emoji}
            title={def.name}
            subtitle={`${def.seedPrice} 🪙 · рост ${def.growSeconds} c · урожай ×${def.yield} · в наличии ${seeds[id]}`}
            right={
              <>
                <Button onClick={() => buySeed(id, 1)} disabled={coins < def.seedPrice} style={{ padding: '10px 12px' }}>
                  +1
                </Button>
                <Button
                  tone="ghost"
                  onClick={() => buySeed(id, 5)}
                  disabled={coins < def.seedPrice * 5}
                  style={{ padding: '10px 12px' }}
                >
                  +5
                </Button>
              </>
            }
          />
        );
      })}

      <div style={{ fontSize: 12, color: colors.textDim, margin: '14px 0 8px' }}>
        Продать урожай {totalHarvest > 0 ? `(всего ${totalHarvest})` : ''}
      </div>
      {CROP_ORDER.map((id) => {
        const def = CROPS[id];
        return (
          <Row
            key={`sell-${id}`}
            emoji={def.emoji}
            title={def.name}
            subtitle={`${def.sellPrice} 🪙 за штуку · на складе ${harvest[id]}`}
            right={
              <>
                <Button onClick={() => sellHarvest(id, 1)} disabled={harvest[id] <= 0} style={{ padding: '10px 12px' }}>
                  −1
                </Button>
                <Button
                  tone="ghost"
                  onClick={() => sellHarvest(id, harvest[id])}
                  disabled={harvest[id] <= 0}
                  style={{ padding: '10px 12px' }}
                >
                  Всё
                </Button>
              </>
            }
          />
        );
      })}
    </Sheet>
  );
}

function PensShop() {
  const coins = useFarmStore((s) => s.coins);
  const pens = useFarmStore((s) => s.pens);
  const animals = useFarmStore((s) => s.animals);
  const startPenPlacement = useFarmStore((s) => s.startPenPlacement);
  const close = useFarmStore((s) => s.setOpenShop);

  return (
    <Sheet
      title={`${SHOPS.pens.emoji} ${SHOPS.pens.title}`}
      subtitle={`Монеты: ${coins} 🪙 · Загонов на ферме: ${pens.length}`}
      onClose={() => close(null)}
    >
      <Row
        emoji="⭕"
        title="Круглый загон"
        subtitle={`${PEN.price} 🪙 · радиус ${PEN.radius} м · до ${PEN.capacity} животных`}
        right={
          <Button onClick={startPenPlacement} disabled={coins < PEN.price}>
            Купить
          </Button>
        }
      />

      <div style={{ fontSize: 12, color: colors.textDim, margin: '14px 0 8px' }}>Ваши загоны</div>
      {pens.length === 0 && (
        <div style={{ fontSize: 13, color: colors.textDim, padding: '6px 4px 10px' }}>
          Пока ни одного. Купите загон и поставьте его внутри забора — без загона животных купить нельзя.
        </div>
      )}
      {pens.map((pen, i) => {
        const inside = animalsInPen(animals, pen.id).length;
        return (
          <Row
            key={pen.id}
            emoji="⭕"
            title={`Загон №${i + 1}`}
            subtitle={`Занято ${inside} из ${pen.capacity}`}
            right={<b style={{ fontSize: 15 }}>{inside}/{pen.capacity}</b>}
          />
        );
      })}
    </Sheet>
  );
}

function AnimalsShop() {
  const coins = useFarmStore((s) => s.coins);
  const pens = useFarmStore((s) => s.pens);
  const animals = useFarmStore((s) => s.animals);
  const products = useFarmStore((s) => s.products);
  const buyAnimal = useFarmStore((s) => s.buyAnimal);
  const sellProduct = useFarmStore((s) => s.sellProduct);
  const close = useFarmStore((s) => s.setOpenShop);

  const capacity = pens.reduce((sum, pen) => sum + pen.capacity, 0);
  const free = capacity - animals.length;

  return (
    <Sheet
      title={`${SHOPS.animals.emoji} ${SHOPS.animals.title}`}
      subtitle={`Монеты: ${coins} 🪙 · Свободных мест в загонах: ${Math.max(0, free)}`}
      onClose={() => close(null)}
    >
      {pens.length === 0 && (
        <div
          style={{
            fontSize: 13,
            color: colors.gold,
            background: 'rgba(255, 215, 107, 0.12)',
            border: '1px solid rgba(255, 215, 107, 0.35)',
            borderRadius: 12,
            padding: 10,
            marginBottom: 10,
          }}
        >
          Сначала купите круглый загон во втором магазине — животным нужно где-то жить.
        </div>
      )}

      <div style={{ fontSize: 12, color: colors.textDim, margin: '4px 0 8px' }}>Купить животных</div>
      {ANIMAL_ORDER.map((kind: AnimalKind) => {
        const def = ANIMALS[kind];
        const count = animals.filter((a) => a.kind === kind).length;
        return (
          <Row
            key={kind}
            emoji={def.emoji}
            title={def.name}
            subtitle={`${def.price} 🪙 · ${def.productEmoji} ${def.productName} каждые ${def.produceSeconds} c · у вас ${count}`}
            right={
              <Button onClick={() => buyAnimal(kind)} disabled={coins < def.price || free <= 0}>
                Купить
              </Button>
            }
          />
        );
      })}

      <div style={{ fontSize: 12, color: colors.textDim, margin: '14px 0 8px' }}>Продать продукты</div>
      {ANIMAL_ORDER.map((kind: AnimalKind) => {
        const def = ANIMALS[kind];
        return (
          <Row
            key={`product-${kind}`}
            emoji={def.productEmoji}
            title={def.productName}
            subtitle={`${def.productPrice} 🪙 за штуку · на складе ${products[kind]}`}
            right={
              <>
                <Button onClick={() => sellProduct(kind, 1)} disabled={products[kind] <= 0} style={{ padding: '10px 12px' }}>
                  −1
                </Button>
                <Button
                  tone="ghost"
                  onClick={() => sellProduct(kind, products[kind])}
                  disabled={products[kind] <= 0}
                  style={{ padding: '10px 12px' }}
                >
                  Всё
                </Button>
              </>
            }
          />
        );
      })}
    </Sheet>
  );
}

function PlantPicker() {
  const bedId = useFarmStore((s) => s.plantingBedId);
  const seeds = useFarmStore((s) => s.seeds);
  const plant = useFarmStore((s) => s.plant);
  const setPlantingBed = useFarmStore((s) => s.setPlantingBed);

  if (!bedId) return null;

  const hasAny = CROP_ORDER.some((id) => seeds[id] > 0);

  return (
    <Sheet title="🌱 Что посадить?" subtitle="Выберите семена из склада" onClose={() => setPlantingBed(null)}>
      {!hasAny && (
        <div style={{ fontSize: 13, color: colors.textDim, padding: '6px 4px 12px' }}>
          Семян нет. Загляните в лавку семян за забором — она прямо перед входом на ферму.
        </div>
      )}
      {CROP_ORDER.map((id: CropId) => {
        const def = CROPS[id];
        return (
          <Row
            key={id}
            emoji={def.emoji}
            title={def.name}
            subtitle={`В наличии ${seeds[id]} · рост ${def.growSeconds} c`}
            right={
              <Button onClick={() => plant(bedId, id)} disabled={seeds[id] <= 0}>
                Посадить
              </Button>
            }
          />
        );
      })}
    </Sheet>
  );
}

export function ShopSheets() {
  const currentView = useGameStore((s) => s.currentView);
  const openShop = useFarmStore((s) => s.openShop);

  if (currentView !== FARM_VIEW) return null;

  return (
    <>
      {openShop === 'seeds' && <SeedsShop />}
      {openShop === 'pens' && <PensShop />}
      {openShop === 'animals' && <AnimalsShop />}
      <PlantPicker />
    </>
  );
}
