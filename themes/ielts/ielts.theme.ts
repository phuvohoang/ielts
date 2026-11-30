// Theme editor owns ielts.settings.ts; these deliberate glass overrides survive regeneration.
import {defineTheme} from '@astryxdesign/core/theme';
import {ieltsSettings} from './ielts.settings';

const glass = {
  backgroundColor: 'color-mix(in srgb, var(--color-background-card) 82%, transparent)',
  backgroundImage: 'linear-gradient(180deg, rgb(255 255 255 / .045), transparent)',
  backdropFilter: 'blur(18px) saturate(1.4)',
  WebkitBackdropFilter: 'blur(18px) saturate(1.4)',
  border: '1px solid color-mix(in srgb, var(--color-text-secondary) 16%, transparent)',
  borderRadius: 'var(--radius-container)',
  boxShadow: '0 16px 40px rgb(2 6 23 / .24), inset 0 1px 0 rgb(255 255 255 / .04)',
};

export const ieltsTheme = defineTheme({
  extends: ieltsSettings,
  name: 'ielts',
  tokens: {
    '--color-background-body': ['#f1f1f1', '#020617'],
    '--color-background-surface': ['#ffffff', '#0b1220'],
    '--color-background-card': ['#ffffff', '#0f172a'],
    '--color-background-popover': ['#ffffff', '#0f172a'],
    '--color-background-muted': ['#f1f1f1', '#18253b'],
    '--color-text-primary': ['#000000', '#e2e8f0'],
    '--color-text-secondary': ['#474747', '#cbd5e1'],
    '--color-icon-primary': ['#000000', '#e2e8f0'],
    '--color-icon-secondary': ['#6a6a6a', '#b4c3d9'],
    '--color-border': ['#d4d4d4', '#334155'],
    '--color-accent': ['#528cd5', '#60a5fa'],
  },
  components: {
    'app-shell': {base: {'@dark': {
      backgroundColor: 'var(--color-background-body)',
      backgroundImage: 'radial-gradient(ellipse at 82% 0%, rgb(37 99 235 / .16), transparent 50%), radial-gradient(ellipse at 0% 85%, rgb(124 58 237 / .09), transparent 50%)',
    }}},
    'app-shell-header': {base: {'@dark': {
      backgroundColor: 'color-mix(in srgb, var(--color-background-surface) 88%, transparent)',
      backdropFilter: 'blur(18px)',
      WebkitBackdropFilter: 'blur(18px)',
      borderBottom: '1px solid color-mix(in srgb, var(--color-border) 60%, transparent)',
    }}},
    'app-shell-sidenav': {base: {'@dark': {
      backgroundColor: 'color-mix(in srgb, var(--color-background-surface) 72%, transparent)',
      backdropFilter: 'blur(18px)',
      WebkitBackdropFilter: 'blur(18px)',
      borderRight: '1px solid color-mix(in srgb, var(--color-border) 60%, transparent)',
    }}},
    section: {'variant:section': {'@dark': glass}},
    card: {base: {'@dark': glass}},
    'side-nav-item': {'selected': {'@dark': {
      backgroundColor: 'color-mix(in srgb, var(--color-accent) 16%, transparent)',
      color: 'var(--color-text-accent)',
    }}},
  },
});
