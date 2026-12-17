import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  NavigationSkipped,
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { HamburgerButtonComponent } from '../hamburger-button/hamburger-button.component';

interface NavLink {
  readonly path: string;
  readonly label: string;
}

/** From this width up the navbar is always expanded (Bootstrap's sm). */
const EXPANDED_NAVBAR_QUERY = '(min-width: 576px)';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, HamburgerButtonComponent],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class NavbarComponent {
  protected readonly navLinks: readonly NavLink[] = [
    { path: '/projects', label: 'Projects' },
    { path: '/experience', label: 'Experience' },
    { path: '/contact', label: 'Contact' },
  ];

  readonly isMenuOpen = signal(false);
  /**
   * Set when the menu closes because the page is changing: it then shuts at
   * once instead of sliding up, since the page's View Transition already
   * carries the motion. Cleared the next time the menu is toggled.
   */
  protected readonly instantClose = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly hamburger = viewChild.required(HamburgerButtonComponent);

  constructor() {
    // Any page change closes the menu, however it was started: a menu link,
    // the logo, the footer, a link on the page, or Back/Forward. Closing on
    // NavigationStart shuts it before the View Transition snapshots the old
    // page. A link to the page you are already on is skipped by the router;
    // the menu then closes with its usual animation.
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (
          event instanceof NavigationStart ||
          event instanceof NavigationEnd
        ) {
          this.closeMenu(true);
        } else if (event instanceof NavigationSkipped) {
          this.closeMenu();
        }
      });

    // Widening the window past the phone breakpoint shows the links inline;
    // the menu must not still be "open" when the window narrows again.
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // Browsers always have matchMedia; jsdom (unit tests) does not.
      if (typeof matchMedia !== 'function') {
        return;
      }
      const expanded = matchMedia(EXPANDED_NAVBAR_QUERY);
      const onChange = (event: MediaQueryListEvent): void => {
        if (event.matches) {
          this.closeMenu(true);
        }
      };
      expanded.addEventListener('change', onChange);
      destroyRef.onDestroy(() =>
        expanded.removeEventListener('change', onChange),
      );
    });
  }

  onToggleMenu(isOpen: boolean): void {
    this.instantClose.set(false);
    this.isMenuOpen.set(isOpen);
  }

  /**
   * Closes the menu, sliding it up unless `instant`. An instant close also
   * cuts short a slide already under way: a click on a link elsewhere on
   * the page starts one (outside click) around the time the router's
   * NavigationStart arrives, in either order.
   */
  closeMenu(instant = false): void {
    if (instant) {
      this.instantClose.set(true);
    } else if (this.isMenuOpen()) {
      this.instantClose.set(false);
    }
    this.isMenuOpen.set(false);
  }

  protected onEscape(): void {
    if (!this.isMenuOpen()) {
      return;
    }
    this.closeMenu();
    // The focused link is about to be hidden; give focus back to the button
    // that opened the menu.
    this.hamburger().focus();
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (
      this.isMenuOpen() &&
      !this.host.nativeElement.contains(event.target as Node | null)
    ) {
      this.closeMenu();
    }
  }
}
