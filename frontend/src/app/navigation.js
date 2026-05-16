import { BarChart3, Brain, History, Home, Target, UserRound, WalletCards, WalletMinimal } from 'lucide-react';

export const navigationItems = [
  { id: 'home', label: 'home', icon: Home, mobile: true, desktop: true },
  { id: 'stats', label: 'stats', icon: BarChart3, mobile: true, desktop: true },
  { id: 'outing', label: 'outing', icon: WalletCards, mobile: true, desktop: true, featured: true },
  { id: 'history', label: 'history', icon: History, mobile: true, desktop: true },
  { id: 'account', label: 'account', icon: UserRound, mobile: true, desktop: true },
  { id: 'ai', label: 'askAI', icon: Brain, mobile: false, desktop: true },
  { id: 'budgets', label: 'viewBudgets', icon: WalletMinimal, mobile: false, desktop: true },
  { id: 'goals', label: 'goals', icon: Target, mobile: false, desktop: true }
];
