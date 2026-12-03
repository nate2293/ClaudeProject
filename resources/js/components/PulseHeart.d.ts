// Types for React Bits' PulseHeart (PulseHeart.jsx, added with `npx shadcn add @react-bits/PulseHeart-JS-TW`).
import type { ReactElement, ReactNode } from 'react';

export interface PulseHeartProps {
    liked?: boolean;
    defaultLiked?: boolean;
    count?: number;
    onChange?: (liked: boolean, count: number) => void;
    showCount?: boolean;
    icon?: 'heart' | 'star' | 'thumb' | ReactNode;
    idleOutline?: boolean;
    size?: number;
    corner?: number;
    likedColor?: string;
    idleColor?: string;
    pillColor?: string;
    textColor?: string;
    duration?: number;
    dotSize?: number;
    overshoot?: number;
    beat?: number;
    rollDuration?: number;
    disabled?: boolean;
    label?: string;
    className?: string;
}

export default function PulseHeart(props: PulseHeartProps): ReactElement;
