import type { Card } from '@/screens/student/campus/campusStore';
import { AlternativesCard, ApplicationCard, ApprovalCard, BookingCard, ChipsCard, ConfirmCard, EquipmentCard, EventCard, GameCard, InterviewCard, OpenedCard, OptionsCard, PostCard, ProgressCard, ProposalCard, SummaryCard, TeamCard, TournamentCard } from './campusCards';
import { ActionCard, AnswerCard, MenuCard, MoneyCard, TicketCard, WatchCard, WhatIfCard } from './studentCards';

export { Shell, PersonChip } from './Shell';
export { default as cardStyles } from './cards.module.css';

/**
 * KAI card library (spec §5). Every KAI chat renders cards through this one switch, so a card looks and behaves the
 * same wherever it appears. Cards read the shared store, so they stay live after they're posted.
 */
export function CardView({ id, c }: { id: string; c: Card }) {
  switch (c.type) {
    case 'proposal': return <ProposalCard id={id} c={c} />;
    case 'booking': return <BookingCard bookingId={c.bookingId} />;
    case 'confirm': return <ConfirmCard id={id} c={c} />;
    case 'alternatives': return <AlternativesCard id={id} c={c} />;
    case 'opened': return <OpenedCard id={id} c={c} />;
    case 'approval': return <ApprovalCard id={id} c={c} />;
    case 'post': return <PostCard id={id} c={c} />;
    case 'options': return <OptionsCard id={id} c={c} />;
    case 'application': return <ApplicationCard id={id} c={c} />;
    case 'interview': return <InterviewCard id={id} c={c} />;
    case 'event': return <EventCard id={id} c={c} />;
    case 'summary': return <SummaryCard scope={c.scope} />;
    case 'game': return <GameCard id={id} c={c} />;
    case 'team': return <TeamCard teamId={c.teamId} />;
    case 'equipment': return <EquipmentCard id={id} c={c} />;
    case 'progress': return <ProgressCard />;
    case 'tournament': return <TournamentCard tournamentId={c.tournamentId} />;
    case 'chips': return <ChipsCard items={c.items} stacked={c.stacked} />;
    case 'action': return <ActionCard id={id} c={c} />;
    case 'menu': return <MenuCard c={c} />;
    case 'whatif': return <WhatIfCard c={c} />;
    case 'watch': return <WatchCard c={c} />;
    case 'ticket': return <TicketCard c={c} />;
    case 'money': return <MoneyCard />;
    case 'answer': return <AnswerCard c={c} />;
    default: return null;
  }
}
