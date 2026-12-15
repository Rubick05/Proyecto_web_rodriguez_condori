import React from 'react'
import {
  ArrowRight,
  Star,
  CheckCircle2,
  Lightbulb,
  Rocket,
  TrendingUp,
  AlertTriangle,
  Heart,
  Shield,
  Code2,
  Calendar,
  Sparkles,
  Target,
  Zap,
  Layers,
  MessageSquare,
} from 'lucide-react'

export interface IconOption {
  name: string
  label: string
  Component: React.FC<{ className?: string; style?: React.CSSProperties }>
}

export const ICON_CATALOG: IconOption[] = [
  { name: 'Star', label: 'Estrella', Component: Star },
  { name: 'CheckCircle2', label: 'Check', Component: CheckCircle2 },
  { name: 'Rocket', label: 'Cohete', Component: Rocket },
  { name: 'Lightbulb', label: 'Idea', Component: Lightbulb },
  { name: 'TrendingUp', label: 'Gráfico', Component: TrendingUp },
  { name: 'ArrowRight', label: 'Flecha', Component: ArrowRight },
  { name: 'Sparkles', label: 'Destello', Component: Sparkles },
  { name: 'Target', label: 'Objetivo', Component: Target },
  { name: 'Zap', label: 'Rayo', Component: Zap },
  { name: 'Shield', label: 'Escudo', Component: Shield },
  { name: 'Code2', label: 'Código', Component: Code2 },
  { name: 'Layers', label: 'Capas', Component: Layers },
  { name: 'MessageSquare', label: 'Mensaje', Component: MessageSquare },
  { name: 'Calendar', label: 'Fecha', Component: Calendar },
  { name: 'Heart', label: 'Corazón', Component: Heart },
  { name: 'AlertTriangle', label: 'Alerta', Component: AlertTriangle },
]

export const ICON_COLORS = [
  '#4f46e5', // Indigo
  '#0ea5e9', // Sky
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ef4444', // Rose
  '#8b5cf6', // Violet
  '#0f172a', // Slate Dark
  '#ffffff', // White
]

export function getIconComponent(name?: string) {
  return ICON_CATALOG.find((i) => i.name === name)?.Component || Star
}
