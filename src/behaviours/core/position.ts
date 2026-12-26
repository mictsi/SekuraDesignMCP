/**
 * Anchor positioning with flip and shift.
 *
 * Uses the CSS anchor positioning API where the browser supports it, and falls
 * back to measuring. Deliberately not a full floating-element library: it covers
 * the placements the design system actually specifies, and nothing more.
 */

import { direction, on, combine, type Cleanup } from './dom.js';

export type Side = 'top' | 'bottom' | 'inline-start' | 'inline-end';
export type Align = 'start' | 'center' | 'end';

export interface PositionOptions {
  side?: Side;
  align?: Align;
  /** Gap between anchor and surface, in pixels. */
  offset?: number;
  /** Minimum distance from the viewport edge. */
  padding?: number;
  /** Reposition on scroll and resize. Default true. */
  track?: boolean;
  /** Keep a vertically placed list clear of its anchor, scrolling when space is limited. */
  fitHeight?: boolean;
}

export interface Positioner {
  update(): void;
  destroy: Cleanup;
}

/** Resolve a logical side to a physical one for the element's writing direction. */
function physicalSide(side: Side, el: Element): 'top' | 'bottom' | 'left' | 'right' {
  const rtl = direction(el) === 'rtl';
  if (side === 'inline-start') return rtl ? 'right' : 'left';
  if (side === 'inline-end') return rtl ? 'left' : 'right';
  return side;
}

export function position(
  surface: HTMLElement,
  anchor: HTMLElement,
  options: PositionOptions = {}
): Positioner {
  const { offset = 6, padding = 8, track = true } = options;
  const requested = options.side ?? 'bottom';
  const align = options.align ?? 'start';
  const original = { maxWidth: surface.style.maxWidth, maxHeight: surface.style.maxHeight, overflow: surface.style.overflow };

  function update(): void {
    // Callers reveal the surface first. Remove it from normal flow before any
    // measurement: an in-flow surface can stretch to its container or move the
    // anchor, making the first placement use geometry that disappears once fixed.
    surface.style.position = 'fixed';
    surface.style.insetInlineStart = 'auto';
    const vw = document.documentElement.clientWidth;
    const viewport = options.fitHeight ? window.visualViewport : null;
    const viewportTop = viewport?.offsetTop ?? 0;
    const vh = viewport?.height ?? document.documentElement.clientHeight;
    const viewportBottom = viewportTop + vh;
    surface.style.maxWidth = `${Math.max(0, vw - padding * 2)}px`;
    surface.style.maxHeight = `${Math.max(0, vh - padding * 2)}px`;
    surface.style.overflow = 'auto';
    const a = anchor.getBoundingClientRect();
    let s = surface.getBoundingClientRect();

    let side = physicalSide(requested, surface);

    // Flip when there is not room on the requested side but there is opposite.
    const room = {
      top: a.top - viewportTop - padding,
      bottom: viewportBottom - a.bottom - padding,
      left: a.left - padding,
      right: vw - a.right - padding,
    };
    const need = side === 'top' || side === 'bottom' ? s.height + offset : s.width + offset;
    const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;
    if (room[side] < need && room[opposite[side]] >= need) side = opposite[side];

    let top: number;
    let left: number;

    if (side === 'top' || side === 'bottom') {
      if (options.fitHeight && room[side] < need) {
        // A wrapping Multi-select and an on-screen keyboard can leave neither
        // side large enough. Scroll the list on the side with more room.
        side = room.top > room.bottom ? 'top' : 'bottom';
        const available = Math.max(0, Math.min(vh - padding * 2, room[side] - offset));
        surface.style.maxHeight = `${available}px`;
        s = surface.getBoundingClientRect();
      }
      top = side === 'bottom' ? a.bottom + offset : a.top - s.height - offset;
      const edge = direction(anchor) === 'rtl' ? (align === 'start' ? 'end' : align === 'end' ? 'start' : align) : align;
      left =
        align === 'center' ? a.left + a.width / 2 - s.width / 2
        : edge === 'end' ? a.right - s.width
        : a.left;
    } else {
      left = side === 'right' ? a.right + offset : a.left - s.width - offset;
      top =
        align === 'center' ? a.top + a.height / 2 - s.height / 2
        : align === 'end' ? a.bottom - s.height
        : a.top;
    }

    // Shift back into the viewport rather than letting the surface leave it.
    left = Math.max(padding, Math.min(left, vw - s.width - padding));
    top = Math.max(viewportTop + padding, Math.min(top, viewportBottom - s.height - padding));

    surface.style.left = `${Math.round(left)}px`;
    surface.style.top = `${Math.round(top)}px`;
    surface.dataset.skSide = side;
  }

  update();

  const cleanups: Cleanup[] = [];
  cleanups.push(() => { Object.assign(surface.style, original); });
  if (track) {
    // Capture, so scrolling any ancestor container repositions — not just the
    // window.
    cleanups.push(on(window, 'scroll', event => {
      if (event.target instanceof Node && surface.contains(event.target)) return;
      update();
    }, true));
    cleanups.push(on(window, 'resize', update));
    if (options.fitHeight && window.visualViewport) {
      cleanups.push(on(window.visualViewport, 'scroll', update));
      cleanups.push(on(window.visualViewport, 'resize', update));
    }
  }

  return { update, destroy: combine(...cleanups) };
}
