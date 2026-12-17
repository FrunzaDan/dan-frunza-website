import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  DOCUMENT,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, skip } from 'rxjs';
import { FooterComponent } from './components/footer/footer.component';
import { NavbarComponent } from './components/navbar/navbar.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, FooterComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injector = inject(Injector);

  constructor() {
    // After every navigation but the first, move focus to the new page's heading
    // so screen readers announce it.
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        skip(1),
        takeUntilDestroyed(),
      )
      // NavigationEnd fires before the new page has rendered (and, with
      // View Transitions, before the old one is gone), so wait for the render.
      .subscribe(() =>
        afterNextRender(() => this.focusMainHeading(), {
          injector: this.injector,
        }),
      );
  }

  /**
   * Moves focus to the main content in place. Following the `#main-content` link
   * would resolve against `<base href="/">` and open the home page instead.
   */
  protected skipToMainContent(event: Event): void {
    event.preventDefault();
    this.document.getElementById('main-content')?.focus();
  }

  private focusMainHeading(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const heading = this.document.querySelector<HTMLElement>('main h1');
    if (!heading) {
      return;
    }

    if (!heading.hasAttribute('tabindex')) {
      heading.setAttribute('tabindex', '-1');
    }
    heading.focus({ preventScroll: true });
  }
}
