'use server';

// SECURITY: sendPushNotification se eliminó de aquí. Como server action
// exportada permitía a cualquiera enviar push arbitrarios a cualquier usuario.
// El envío vive ahora en lib/notifications-server.ts (solo servidor).

// Re-export savePushSubscription just in case existing imports rely on it.
// Ideally, update imports to point to subscription-actions.ts
import { savePushSubscription as savePushSub } from './subscription-actions';
export const savePushSubscription = savePushSub;
