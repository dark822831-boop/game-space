/**
 * Стартовый модуль игры «Ферма»: переключает приложение в вид фермы.
 * Слот 'initializer' ядро не рендерит, поэтому модуль живёт в слоте 'ui'
 * и ничего не показывает на экране.
 */

import { useEffect } from 'react';
import { useGameStore } from '../../../store/gameStore';
import { FARM_VIEW } from '../shared/farmConfig';

export function FarmBootstrap() {
  useEffect(() => {
    const store = useGameStore.getState();
    if (store.currentView !== FARM_VIEW) store.setView(FARM_VIEW);
    document.title = 'Ферма';
  }, []);

  return null;
}
