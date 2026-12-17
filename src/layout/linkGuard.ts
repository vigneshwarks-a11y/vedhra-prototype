import { createContext, useContext } from 'react';

/**
 * Role-based links (admin portal): the shell provides a check, and buttons that link to a page the current role cannot
 * open are not shown. Other portals keep the default, which allows every link.
 */
export const LinkGuard = createContext<(to: string) => boolean>(() => true);
export const useLinkGuard = () => useContext(LinkGuard);
