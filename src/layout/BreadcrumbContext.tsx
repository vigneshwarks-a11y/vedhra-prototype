import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Ctx = { crumb: string | null; setCrumb: (c: string | null) => void };
const BreadcrumbContext = createContext<Ctx | null>(null);

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [crumb, setCrumb] = useState<string | null>(null);
  return <BreadcrumbContext.Provider value={{ crumb, setCrumb }}>{children}</BreadcrumbContext.Provider>;
}

export function useBreadcrumbOverride() {
  return useContext(BreadcrumbContext)?.crumb ?? null;
}

/** A screen calls this to replace the default nav-label breadcrumb while it is mounted. */
export function usePageBreadcrumb(crumb: string) {
  const ctx = useContext(BreadcrumbContext);
  const setCrumb = ctx?.setCrumb;
  useEffect(() => {
    setCrumb?.(crumb);
    return () => setCrumb?.(null);
  }, [crumb, setCrumb]);
}
