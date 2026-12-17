import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  AiBrain01Icon,
  Alert01Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  Clock01Icon,
  Delete02Icon,
  Download01Icon,
  File02Icon,
  Image01Icon,
  Location01Icon,
  Upload04Icon,
  UserIcon,
  ViewIcon,
  ArrowRight02Icon,
  BookOpen01Icon,
  Calendar03Icon,
  Camera01Icon,
  Calendar04Icon,
  CheckListIcon,
  CustomerSupportIcon,
  Home01Icon,
  InformationCircleIcon,
  Idea01Icon,
  Layers01Icon,
  Message01Icon,
  Mic01Icon,
  Mortarboard01Icon,
  Note01Icon,
  Notification01Icon,
  PencilEdit02Icon,
  PlusSignIcon,
  QuestionIcon,
  Search01Icon,
  Cancel01Icon,
  Settings02Icon,
  SidebarLeftIcon,
  SentIcon,
  SparklesIcon,
  TaskAdd01Icon,
  Tick02Icon,
  UserGroupIcon,
  UserSearch01Icon,
  Wallet01Icon,
  Analytics01Icon,
  FlashIcon,
  Briefcase01Icon,
  Building03Icon,
  Restaurant01Icon,
  Target02Icon,
  Logout01Icon,
  ArrowUp02Icon,
  Attachment01Icon,
  Award01Icon,
  BankIcon,
  ChartDecreaseIcon,
  ChartIncreaseIcon,
  CommandIcon,
  Copy01Icon,
  CreditCardIcon,
  FavouriteIcon,
  FilterIcon,
  Globe02Icon,
  GridViewIcon,
  Link01Icon,
  LockIcon,
  Mail01Icon,
  Moon02Icon,
  MoreHorizontalIcon,
  PlayIcon,
  Refresh01Icon,
  Shield01Icon,
  SmartPhone01Icon,
  Sorting05Icon,
  StarIcon,
  StudentIcon,
  Video01Icon,
  Wifi01Icon,
  WifiOff01Icon,
  Basketball01Icon,
  PauseIcon,
  Bookmark02Icon,
  BookmarkCheck02Icon,
  DragDropVerticalIcon,
} from '@hugeicons/core-free-icons';

/**
 * Icon registry. Keys match the Figma component names `icon/<name>`.
 * Each mapping was verified by comparing the Figma SVG path data against the
 * Hugeicons stroke-rounded set (v4.4.0), not by name.
 */
export const icons = {
  'ai-brain': AiBrain01Icon,
  alert: Alert01Icon,
  'arrow-right': ArrowRight02Icon,
  attendance: CheckListIcon,
  bell: Notification01Icon,
  book: BookOpen01Icon,
  calendar: Calendar03Icon,
  camera: Camera01Icon,
  check: Tick02Icon,
  'chevron-down': ArrowDown01Icon,
  'chevron-left': ArrowLeft01Icon,
  'chevron-right': ArrowRight01Icon,
  'chevron-up': ArrowUp01Icon,
  clock: Clock01Icon,
  delete: Delete02Icon,
  download: Download01Icon,
  edit: PencilEdit02Icon,
  event: Calendar04Icon,
  eye: ViewIcon,
  file: File02Icon,
  image: Image01Icon,
  location: Location01Icon,
  exam: Note01Icon,
  home: Home01Icon,
  info: InformationCircleIcon,
  idea: Idea01Icon,
  interview: UserSearch01Icon,
  layers: Layers01Icon,
  message: Message01Icon,
  mic: Mic01Icon,
  plus: PlusSignIcon,
  quiz: QuestionIcon,
  search: Search01Icon,
  send: SentIcon,
  close: Cancel01Icon,
  settings: Settings02Icon,
  sidebar: SidebarLeftIcon,
  sparkles: SparklesIcon,
  support: CustomerSupportIcon,
  task: TaskAdd01Icon,
  thesis: Mortarboard01Icon,
  upload: Upload04Icon,
  user: UserIcon,
  users: UserGroupIcon,
  wallet: Wallet01Icon,
  'mail': Mail01Icon,
  'trend-up': ChartIncreaseIcon,
  'trend-down': ChartDecreaseIcon,
  'copy': Copy01Icon,
  'filter': FilterIcon,
  'refresh': Refresh01Icon,
  'link': Link01Icon,
  'student': StudentIcon,
  'grid': GridViewIcon,
  'more': MoreHorizontalIcon,
  'sort': Sorting05Icon,
  'command': CommandIcon,
  'attach': Attachment01Icon,
  'arrow-up': ArrowUp02Icon,
  'lock': LockIcon,
  'star': StarIcon,
  'moon': Moon02Icon,
  'wifi': Wifi01Icon,
  'trophy': Award01Icon,
  'heart': FavouriteIcon,
  'shield': Shield01Icon,
  'bank': BankIcon,
  'card': CreditCardIcon,
  'play': PlayIcon,
  'video': Video01Icon,
  'globe': Globe02Icon,
  'phone': SmartPhone01Icon,
  'offline': WifiOff01Icon,
  chart: Analytics01Icon,
  flash: FlashIcon,
  sports: Basketball01Icon,
  pause: PauseIcon,
  briefcase: Briefcase01Icon,
  building: Building03Icon,
  restaurant: Restaurant01Icon,
  target: Target02Icon,
  logout: Logout01Icon,
  bookmark: Bookmark02Icon,
  'bookmark-check': BookmarkCheck02Icon,
  drag: DragDropVerticalIcon,
} satisfies Record<string, IconSvgElement>;

export type IconName = keyof typeof icons;
export type IconSize = 12 | 14 | 16 | 20 | 24;

/** Sizes and stroke widths are paired (DESIGN §5). */
const STROKE: Record<IconSize, number> = { 12: 1, 14: 1.15, 16: 1.25, 20: 1.4, 24: 1.5 };

type IconProps = {
  /** A registry name, or any Hugeicons glyph imported from '@hugeicons/core-free-icons'
   *  (verify it against the Figma SVG with `node scripts/match-icons.mjs <dir>`). */
  name: IconName | IconSvgElement;
  size?: IconSize;
  className?: string;
  /** Only for icons that carry meaning on their own. Decorative icons stay hidden. */
  label?: string;
  /** Escape hatch for Figma exceptions only (the Checkbox tick is 14px at stroke 2). */
  strokeWidth?: number;
};

/** Colour comes from the parent via `currentColor`. */
export function Icon({ name, size = 16, className, label, strokeWidth }: IconProps) {
  return (
    <HugeiconsIcon
      icon={typeof name === 'string' ? icons[name] : name}
      size={size}
      strokeWidth={strokeWidth ?? STROKE[size]}
      color="currentColor"
      className={className ? `hi-icon ${className}` : 'hi-icon'}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable={false}
    />
  );
}
