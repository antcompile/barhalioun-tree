import { select, type Selection } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import 'd3-transition';

export const MIN_K = 0.05;
export const MAX_K = 3;
export const READABLE_K = 1;

export function reducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface Camera {
  behaviour: ZoomBehavior<SVGSVGElement, unknown>;
  svg: Selection<SVGSVGElement, unknown, null, undefined>;
  current(): ZoomTransform;
  set(t: ZoomTransform, animate?: boolean): void;
  scaleBy(f: number): void;
}

export function makeCamera(svgEl: SVGSVGElement, onZoom: (t: ZoomTransform) => void): Camera {
  const svg = select(svgEl);
  const behaviour = zoom<SVGSVGElement, unknown>()
    .scaleExtent([MIN_K, MAX_K])
    .on('zoom', (ev) => onZoom(ev.transform));
  svg.call(behaviour);
  const duration = (ms: number) => (reducedMotion() ? 0 : ms);
  return {
    behaviour,
    svg,
    current: () => (svgEl as unknown as { __zoom?: ZoomTransform }).__zoom ?? zoomIdentity,
    set(t, animate = true) {
      if (animate && duration(300) > 0) svg.transition().duration(300).call(behaviour.transform, t);
      else svg.call(behaviour.transform, t);
    },
    scaleBy(f) {
      if (duration(300) > 0) svg.transition().duration(300).call(behaviour.scaleBy, f);
      else svg.call(behaviour.scaleBy, f);
    },
  };
}

export { zoomIdentity };
