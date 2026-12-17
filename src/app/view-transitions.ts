import { ViewTransitionInfo } from '@angular/router';

/** The pages in the navbar's order; moving right through it slides forward. */
const PAGE_ORDER = ['', 'projects', 'experience', 'contact'];

function pagePath(info: ViewTransitionInfo['to']): string | undefined {
  return info.firstChild?.routeConfig?.path;
}

/**
 * Called by the router for every page change it animates (browser only).
 * Skips the animation when the page stays the same (only a fragment or query
 * changed) and tags the transition 'forward' or 'back' so styles.css can
 * slide the new page in from the side it comes from.
 */
export function onViewTransitionCreated({
  transition,
  from,
  to,
}: ViewTransitionInfo): void {
  const fromPath = pagePath(from);
  const toPath = pagePath(to);

  if (fromPath === toPath) {
    transition.skipTransition();
    return;
  }

  const fromIndex = PAGE_ORDER.indexOf(fromPath ?? '');
  const toIndex = PAGE_ORDER.indexOf(toPath ?? '');
  if (fromIndex === -1 || toIndex === -1) {
    return;
  }

  // Transition types are newer than the View Transitions API itself.
  const types = (transition as { types?: Set<string> }).types;
  types?.add(toIndex > fromIndex ? 'forward' : 'back');
}
