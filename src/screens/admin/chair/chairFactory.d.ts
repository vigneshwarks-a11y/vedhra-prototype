import type { ComponentType } from 'react';

export type ChairApi = {
  Home: ComponentType<{ orig: ComponentType; classic?: boolean }>;
  Route: ComponentType;
  nav: () => unknown;
  title: (path: string) => string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  parts: Record<string, any>;
};
export function chairFactory(deps: Record<string, unknown>): ChairApi;
