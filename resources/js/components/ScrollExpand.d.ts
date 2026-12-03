// Types for React Bits' ScrollExpand (ScrollExpand.jsx, added with `npx shadcn add @react-bits/ScrollExpand-JS-TW`).
import type { CSSProperties, HTMLAttributes, ReactElement, ReactNode } from 'react';

export interface ScrollExpandProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    /** Any content to show in the frame instead of `src` (an addition for Loom & Lane). */
    media?: ReactNode;
    src?: string;
    mediaType?: 'image' | 'video';
    poster?: string;
    alt?: string;
    title?: ReactNode;
    scrollHint?: ReactNode;
    /** Starting frame size, as a percentage of the stage. */
    startWidth?: number;
    startHeight?: number;
    startRadius?: number;
    endRadius?: number;
    mediaZoom?: number;
    /** Scroll needed to open the frame, in screen heights. */
    scrollDistance?: number;
    /** Extra scroll the open frame stays pinned for, in screen heights. */
    holdDistance?: number;
    smoothing?: number;
    overlayScrim?: number;
    useWindowScroll?: boolean;
    enabled?: boolean;
    children?: ReactNode;
    className?: string;
    style?: CSSProperties;
}

export default function ScrollExpand(props: ScrollExpandProps): ReactElement;
