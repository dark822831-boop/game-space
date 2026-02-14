import React, { useEffect } from 'react';
import { globalBus } from '../../../core/eventBus/EventBus';
import { useGameStore } from '../../../store/gameStore';

type TelegramUser = {
  id: number;
  first_name?: string;
  last_name?: string;
};

type TelegramWebApp = {
  initDataUnsafe?: {
    user?: TelegramUser;
  };
};

type TelegramWindow = Window & {
  Telegram?: {
    WebApp?: TelegramWebApp;
  };
};

export function TelegramAuth(_props: any) {
  useEffect(() => {
    const tg = (window as TelegramWindow).Telegram?.WebApp;
    if (!tg) return;

    const user = tg.initDataUnsafe?.user;
    if (!user) return;

    const id = String(user.id);
    const name = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();

    const player = {
      id,
      name,
      level: 1,
      experience: 0,
    };

    useGameStore.getState().setPlayer(player);

    (globalBus as any).emit('playerAuthenticated', player);

    const visitedKey = `player_${id}_visited`;
    const visited = (() => {
      try {
        return localStorage.getItem(visitedKey);
      } catch {
        return null;
      }
    })();

    if (!visited) {
      try {
        localStorage.setItem(visitedKey, '1');
      } catch {
        // ignore
      }
      (globalBus as any).emit('firstTimePlayer', { userId: id });
    }
  }, []);

  return null;
}
