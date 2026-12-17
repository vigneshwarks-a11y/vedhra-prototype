import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { Card } from '@/components/composites';
import { Badge } from '@/components/primitives';
import { allowedFor, useConnectors, type PortalKey } from '@/store/connectors';
import { connectorsBase } from './ConnectedAccounts';
import s from './connectors.module.css';

/** Row at the top of the KAI settings pages that opens Connected accounts */
export function ConnectedAccountsLink({ portal }: { portal: PortalKey }) {
  const st = useConnectors();
  const on = st.personal[portal].connected && allowedFor(st, portal);
  return (
    <Card>
      <Link to={connectorsBase(portal)} className={s.link}>
        <span className={s.tile}>
          <Icon name="mail" size={20} />
        </span>
        <span className={`${s.text} heading-sm text-primary`}>Connected accounts</span>
        {on && <Badge tone="success">Connected</Badge>}
        <Icon name="chevron-right" size={16} className={s.chev} />
      </Link>
    </Card>
  );
}
