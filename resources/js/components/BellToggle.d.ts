// Types for React Bits' BellToggle (BellToggle.jsx, added with `npx shadcn add @react-bits/BellToggle-JS-TW`).
import type { ReactElement, ReactNode } from 'react';

export interface BellToggleProps {
    offLabel?: string;
    onLabel?: string;
    icon?: ReactNode;
    /** Accessible name; the on/off state is given by aria-pressed. */
    label?: string;
    color?: string;
    background?: string;
    onColor?: string;
    onBackground?: string;
    size?: 'sm' | 'md' | 'lg';
    radius?: number;
    ringAmplitude?: number;
    ringPasses?: number;
    ringDecay?: number;
    ringDuration?: number;
    ringPivot?: number;
    crossfadeMs?: number;
    revealBounce?: number;
    count?: number;
    badge?: boolean;
    badgeColor?: string;
    badgeTextColor?: string;
    waves?: boolean;
    clapper?: boolean;
    pressed?: boolean;
    defaultPressed?: boolean;
    onChange?: (pressed: boolean) => void;
    disabled?: boolean;
    className?: string;
}

export default function BellToggle(props: BellToggleProps): ReactElement;
