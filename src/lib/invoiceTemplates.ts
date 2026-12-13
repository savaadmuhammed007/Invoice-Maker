export type InvoiceTemplateId =
  | 'classic-indigo'
  | 'minimal-light'
  | 'emerald-rail'
  | 'modern-split'
  | 'executive-noir'
  | 'creative-coral';

export type TemplateLayout =
  | 'classic'
  | 'minimal'
  | 'rail'
  | 'split-card'
  | 'ledger'
  | 'creative';

export interface TemplateColors {
  ink: string;
  inkMid: string;
  inkSoft: string;
  inkFaint: string;
  surface: string;
  surfaceAlt: string;
  accent: string;
  accentDark: string;
  accentLight: string;
  rule: string;
  white: string;
  danger: string;
}

export interface InvoiceTemplate {
  id: InvoiceTemplateId;
  name: string;
  badge: string;
  description: string;
  layout: TemplateLayout;
  colors: TemplateColors;
}

export const DEFAULT_TEMPLATE_ID: InvoiceTemplateId = 'classic-indigo';

export const INVOICE_TEMPLATES: InvoiceTemplate[] = [
  {
    id: 'classic-indigo',
    name: 'Classic Band',
    badge: 'Classic',
    description: 'Solid dark header band, full-width meta strip, two-column addresses, and shaded table rows.',
    layout: 'classic',
    colors: {
      ink: '#0F1117',
      inkMid: '#282C37',
      inkSoft: '#646A78',
      inkFaint: '#A0A5B0',
      surface: '#F8F8FA',
      surfaceAlt: '#F2F3F6',
      accent: '#6366F1',
      accentDark: '#4338CA',
      accentLight: '#EEF2FF',
      rule: '#E2E4E9',
      white: '#FFFFFF',
      danger: '#DC2626',
    },
  },
  {
    id: 'minimal-light',
    name: 'Swiss Minimal',
    badge: 'Minimalist',
    description: 'Clean open white canvas with hairline rules, 3-column boxed metadata, and an unboxed total.',
    layout: 'minimal',
    colors: {
      ink: '#18181B',
      inkMid: '#27272A',
      inkSoft: '#52525B',
      inkFaint: '#A1A1AA',
      surface: '#FAFAFA',
      surfaceAlt: '#F4F4F5',
      accent: '#0284C7',
      accentDark: '#0369A1',
      accentLight: '#E0F2FE',
      rule: '#E4E4E7',
      white: '#FFFFFF',
      danger: '#DC2626',
    },
  },
  {
    id: 'emerald-rail',
    name: 'Sidebar Rail',
    badge: 'Boxed Cards',
    description: 'Full-height left accent stripe with rounded sender/recipient cards and structured framing.',
    layout: 'rail',
    colors: {
      ink: '#064E3B',
      inkMid: '#1F2937',
      inkSoft: '#4B5563',
      inkFaint: '#9CA3AF',
      surface: '#F9FAFB',
      surfaceAlt: '#F3F4F6',
      accent: '#059669',
      accentDark: '#047857',
      accentLight: '#D1FAE5',
      rule: '#E5E7EB',
      white: '#FFFFFF',
      danger: '#DC2626',
    },
  },
  {
    id: 'modern-split',
    name: 'Split Summary',
    badge: 'Header Card',
    description: 'Two-column header featuring a monogram badge on the left and a highlighted summary card on the right.',
    layout: 'split-card',
    colors: {
      ink: '#0F172A',
      inkMid: '#334155',
      inkSoft: '#64748B',
      inkFaint: '#94A3B8',
      surface: '#F8FAFC',
      surfaceAlt: '#F1F5F9',
      accent: '#7C3AED',
      accentDark: '#5B21B6',
      accentLight: '#F3E8FF',
      rule: '#E2E8F0',
      white: '#FFFFFF',
      danger: '#DC2626',
    },
  },
  {
    id: 'executive-noir',
    name: 'Formal Ledger',
    badge: 'Grid Ledger',
    description: 'Structured financial statement style with a full-bordered item grid and side-by-side notes & totals.',
    layout: 'ledger',
    colors: {
      ink: '#111827',
      inkMid: '#1F2937',
      inkSoft: '#6B7280',
      inkFaint: '#9CA3AF',
      surface: '#FAFAF9',
      surfaceAlt: '#F5F5F4',
      accent: '#D97706',
      accentDark: '#B45309',
      accentLight: '#FEF3C7',
      rule: '#D6D3D1',
      white: '#FFFFFF',
      danger: '#DC2626',
    },
  },
  {
    id: 'creative-coral',
    name: 'Bold Agency',
    badge: 'Callout Pills',
    description: 'Vibrant accent banner, pill-shaped date tags, and left-bordered FROM / BILL TO callout blocks.',
    layout: 'creative',
    colors: {
      ink: '#1E293B',
      inkMid: '#334155',
      inkSoft: '#64748B',
      inkFaint: '#94A3B8',
      surface: '#FFFDFD',
      surfaceAlt: '#F8FAFC',
      accent: '#E11D48',
      accentDark: '#BE123C',
      accentLight: '#FFE4E6',
      rule: '#E2E8F0',
      white: '#FFFFFF',
      danger: '#DC2626',
    },
  },
];

export type TemplateColorId =
  | 'auto'
  | 'indigo'
  | 'sky'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'coral'
  | 'teal'
  | 'charcoal';

export interface TemplateColorTheme {
  id: TemplateColorId;
  name: string;
  swatch: string;
  colors?: Partial<TemplateColors>;
}

export const DEFAULT_COLOR_THEME_ID: TemplateColorId = 'auto';

export const TEMPLATE_COLOR_THEMES: TemplateColorTheme[] = [
  { id: 'auto', name: 'Template Default', swatch: '#64748B' },
  {
    id: 'indigo',
    name: 'Indigo',
    swatch: '#6366F1',
    colors: {
      ink: '#0F1117',
      accent: '#6366F1',
      accentDark: '#4338CA',
      accentLight: '#EEF2FF',
    },
  },
  {
    id: 'sky',
    name: 'Ocean Blue',
    swatch: '#0284C7',
    colors: {
      ink: '#0F172A',
      accent: '#0284C7',
      accentDark: '#0369A1',
      accentLight: '#E0F2FE',
    },
  },
  {
    id: 'emerald',
    name: 'Emerald',
    swatch: '#059669',
    colors: {
      ink: '#064E3B',
      accent: '#059669',
      accentDark: '#047857',
      accentLight: '#D1FAE5',
    },
  },
  {
    id: 'violet',
    name: 'Royal Violet',
    swatch: '#7C3AED',
    colors: {
      ink: '#1E1B4B',
      accent: '#7C3AED',
      accentDark: '#5B21B6',
      accentLight: '#F3E8FF',
    },
  },
  {
    id: 'amber',
    name: 'Amber Gold',
    swatch: '#D97706',
    colors: {
      ink: '#111827',
      accent: '#D97706',
      accentDark: '#B45309',
      accentLight: '#FEF3C7',
    },
  },
  {
    id: 'coral',
    name: 'Rose Coral',
    swatch: '#E11D48',
    colors: {
      ink: '#1E293B',
      accent: '#E11D48',
      accentDark: '#BE123C',
      accentLight: '#FFE4E6',
    },
  },
  {
    id: 'teal',
    name: 'Teal Slate',
    swatch: '#0D9488',
    colors: {
      ink: '#134E4A',
      accent: '#0D9488',
      accentDark: '#0F766E',
      accentLight: '#CCFBF1',
    },
  },
  {
    id: 'charcoal',
    name: 'Monochrome',
    swatch: '#3F3F46',
    colors: {
      ink: '#18181B',
      accent: '#3F3F46',
      accentDark: '#27272A',
      accentLight: '#F4F4F5',
    },
  },
];

export function isTemplateColorId(value: unknown): value is TemplateColorId {
  return TEMPLATE_COLOR_THEMES.some((c) => c.id === value);
}

export function resolveTemplateColors(
  templateId?: string | null,
  colorThemeId?: string | null
): TemplateColors {
  const tpl = getInvoiceTemplate(templateId);
  const theme = TEMPLATE_COLOR_THEMES.find((c) => c.id === colorThemeId);
  if (!theme || theme.id === 'auto' || !theme.colors) {
    return tpl.colors;
  }
  return { ...tpl.colors, ...theme.colors };
}

export function isInvoiceTemplateId(value: unknown): value is InvoiceTemplateId {
  return INVOICE_TEMPLATES.some((t) => t.id === value);
}

export function getInvoiceTemplate(id?: string | null): InvoiceTemplate {
  return INVOICE_TEMPLATES.find((t) => t.id === id) || INVOICE_TEMPLATES[0];
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [15, 17, 23];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

const TEMPLATE_STORAGE_PREFIX = 'invopilot_template_';
const COLOR_STORAGE_PREFIX = 'invopilot_template_color_';

export function getStoredInvoiceTemplate(companyId?: string | null): InvoiceTemplateId {
  try {
    if (companyId) {
      const scoped = localStorage.getItem(`${TEMPLATE_STORAGE_PREFIX}${companyId}`);
      if (isInvoiceTemplateId(scoped)) return scoped;
    }
    const globalVal = localStorage.getItem(`${TEMPLATE_STORAGE_PREFIX}default`);
    if (isInvoiceTemplateId(globalVal)) return globalVal;
  } catch {
    // Ignore storage access errors in SSR/restricted contexts
  }
  return DEFAULT_TEMPLATE_ID;
}

export function setStoredInvoiceTemplate(
  templateId: InvoiceTemplateId,
  companyId?: string | null
): void {
  try {
    if (companyId) {
      localStorage.setItem(`${TEMPLATE_STORAGE_PREFIX}${companyId}`, templateId);
    }
    localStorage.setItem(`${TEMPLATE_STORAGE_PREFIX}default`, templateId);
  } catch {
    // Ignore storage access errors
  }
}

export function getStoredColorTheme(companyId?: string | null): TemplateColorId {
  try {
    if (companyId) {
      const scoped = localStorage.getItem(`${COLOR_STORAGE_PREFIX}${companyId}`);
      if (isTemplateColorId(scoped)) return scoped;
    }
    const globalVal = localStorage.getItem(`${COLOR_STORAGE_PREFIX}default`);
    if (isTemplateColorId(globalVal)) return globalVal;
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_COLOR_THEME_ID;
}

export function setStoredColorTheme(
  colorThemeId: TemplateColorId,
  companyId?: string | null
): void {
  try {
    if (companyId) {
      localStorage.setItem(`${COLOR_STORAGE_PREFIX}${companyId}`, colorThemeId);
    }
    localStorage.setItem(`${COLOR_STORAGE_PREFIX}default`, colorThemeId);
  } catch {
    // Ignore storage access errors
  }
}
