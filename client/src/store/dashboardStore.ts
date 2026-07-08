import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type WidgetId = 'entities' | 'returns' | 'tax' | 'types';

interface DashboardState {
  widgetOrder: WidgetId[];
  reorder: (from: number, to: number) => void;
  resetOrder: () => void;
}

const DEFAULT_ORDER: WidgetId[] = ['entities', 'returns', 'tax', 'types'];

export const useDashboardStore = create<DashboardState>()(
  persist(
    (set) => ({
      widgetOrder: DEFAULT_ORDER,
      reorder: (from, to) =>
        set((state) => {
          const order = [...state.widgetOrder];
          const [moved] = order.splice(from, 1);
          order.splice(to, 0, moved);
          return { widgetOrder: order };
        }),
      resetOrder: () => set({ widgetOrder: DEFAULT_ORDER }),
    }),
    { name: 'dashboard-widget-order-v2' }
  )
);
