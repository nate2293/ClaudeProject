import type { AnimatedIconHandle } from '@/components/ui/types';
import { useReducedMotion } from 'motion/react';
import { useRef } from 'react';

/**
 * Plays an animated icon (from itshover) when the whole control around it is
 * hovered, tapped or focused, rather than only when the pointer is on the icon
 * itself. Spread `triggers` on the link or button and pass `ref` to the icon;
 * nothing plays for reduced-motion users.
 */
export function useAnimatedIcon() {
    const ref = useRef<AnimatedIconHandle>(null);
    const reduce = useReducedMotion();
    const play = () => {
        if (!reduce) ref.current?.startAnimation();
    };
    const settle = () => ref.current?.stopAnimation();

    return { ref, triggers: { onPointerEnter: play, onPointerDown: play, onPointerLeave: settle, onFocus: play, onBlur: settle } };
}
