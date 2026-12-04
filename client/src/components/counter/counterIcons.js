import {
  Utensils,
  Droplets,
  Coffee,
  Dumbbell,
  BookOpen,
  Pill,
  Moon,
  Sun,
  Heart,
  Flame,
  Footprints,
  Apple,
  Brain,
  Music,
  Code,
  Wallet,
  CheckCircle2,
  Star,
  Zap,
  Clock,
  Smile,
  Leaf,
  Bike,
  CupSoda,
  Hash,
} from 'lucide-react';

export const COUNTER_ICONS = [
  { key: 'utensils', label: 'Eat / Meal', icon: Utensils },
  { key: 'droplets', label: 'Water', icon: Droplets },
  { key: 'coffee', label: 'Coffee', icon: Coffee },
  { key: 'cup-soda', label: 'Drink', icon: CupSoda },
  { key: 'apple', label: 'Fruit / Nutrition', icon: Apple },
  { key: 'dumbbell', label: 'Workout', icon: Dumbbell },
  { key: 'footprints', label: 'Steps / Walk', icon: Footprints },
  { key: 'bike', label: 'Cycling', icon: Bike },
  { key: 'book-open', label: 'Reading', icon: BookOpen },
  { key: 'code', label: 'Coding', icon: Code },
  { key: 'brain', label: 'Focus / Study', icon: Brain },
  { key: 'music', label: 'Music', icon: Music },
  { key: 'pill', label: 'Medicine', icon: Pill },
  { key: 'heart', label: 'Health', icon: Heart },
  { key: 'moon', label: 'Sleep', icon: Moon },
  { key: 'sun', label: 'Sunlight / Morning', icon: Sun },
  { key: 'flame', label: 'Streak / Habit', icon: Flame },
  { key: 'zap', label: 'Energy', icon: Zap },
  { key: 'check-circle', label: 'Completed', icon: CheckCircle2 },
  { key: 'star', label: 'Highlight', icon: Star },
  { key: 'clock', label: 'Time / Session', icon: Clock },
  { key: 'smile', label: 'Mood', icon: Smile },
  { key: 'leaf', label: 'Mindfulness', icon: Leaf },
  { key: 'wallet', label: 'Spending', icon: Wallet },
];

const ICON_MAP = new Map(COUNTER_ICONS.map((item) => [item.key, item.icon]));

/**
 * Resolve a counter icon key to a lucide-react component, falling back to Hash.
 */
export function getCounterIcon(iconKey) {
  if (!iconKey) return Hash;
  return ICON_MAP.get(iconKey) || Flame || Hash;
}

/**
 * Get human-readable label for an icon key.
 */
export function getCounterIconLabel(iconKey) {
  const found = COUNTER_ICONS.find((item) => item.key === iconKey);
  return found ? found.label : 'Counter';
}
