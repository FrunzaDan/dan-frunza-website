import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { NavbarComponent } from './navbar.component';

@Component({ template: '' })
class EmptyPage {}

describe('NavbarComponent', () => {
  let fixture: ComponentFixture<NavbarComponent>;
  // The listener the navbar registers for the phone breakpoint, captured
  // from the matchMedia stub (jsdom has no matchMedia of its own).
  let onBreakpointChange: ((event: { matches: boolean }) => void) | undefined;

  const toggler = () =>
    fixture.nativeElement.querySelector('.hamburger') as HTMLButtonElement;
  const menu = () =>
    fixture.nativeElement.querySelector('#main-nav') as HTMLElement;

  const openMenu = async (): Promise<void> => {
    toggler().click();
    await fixture.whenStable();
    expect(menu().classList).toContain('show');
  };

  beforeEach(async () => {
    onBreakpointChange = undefined;
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        addEventListener: (
          _type: string,
          listener: (event: { matches: boolean }) => void,
        ) => (onBreakpointChange = listener),
        removeEventListener: vi.fn(),
      })),
    );

    TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [provideRouter([{ path: '**', component: EmptyPage }])],
    });
    fixture = TestBed.createComponent(NavbarComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('starts with the menu closed', () => {
    expect(menu().classList).not.toContain('show');
    expect(toggler().getAttribute('aria-expanded')).toBe('false');
    expect(toggler().getAttribute('aria-controls')).toBe('main-nav');
  });

  it('opens and closes the menu with the hamburger button', async () => {
    await openMenu();
    expect(toggler().getAttribute('aria-expanded')).toBe('true');

    toggler().click();
    await fixture.whenStable();

    expect(menu().classList).not.toContain('show');
    expect(menu().classList).not.toContain('navbar-collapse--instant');
  });

  it('closes the menu instantly when a link is followed', async () => {
    await openMenu();

    (menu().querySelector('a') as HTMLAnchorElement).click();
    await fixture.whenStable();

    expect(menu().classList).not.toContain('show');
    expect(menu().classList).toContain('navbar-collapse--instant');
  });

  it('closes the menu on any navigation, e.g. Back/Forward or a link elsewhere', async () => {
    await openMenu();

    await TestBed.inject(Router).navigateByUrl('/somewhere-else');
    await fixture.whenStable();

    expect(menu().classList).not.toContain('show');
  });

  it('animates the menu again the next time it is opened', async () => {
    await openMenu();
    await TestBed.inject(Router).navigateByUrl('/somewhere-else');
    await fixture.whenStable();
    expect(menu().classList).toContain('navbar-collapse--instant');

    await openMenu();

    expect(menu().classList).not.toContain('navbar-collapse--instant');
  });

  it('closes the menu on Escape and returns focus to the hamburger button', async () => {
    await openMenu();
    // jsdom applies the component CSS at a desktop width, where the button
    // is display: none and so cannot take focus; show it as on a phone.
    toggler().style.display = 'flex';
    (menu().querySelector('a') as HTMLAnchorElement).focus();

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await fixture.whenStable();

    expect(menu().classList).not.toContain('show');
    expect(document.activeElement).toBe(toggler());
  });

  it('closes the menu on a click outside the navbar, not inside it', async () => {
    await openMenu();

    (fixture.nativeElement.querySelector('nav') as HTMLElement).click();
    await fixture.whenStable();
    expect(menu().classList).toContain('show');

    document.body.click();
    await fixture.whenStable();
    expect(menu().classList).not.toContain('show');
  });

  it('closes the menu when the window grows past the phone breakpoint', async () => {
    await openMenu();
    expect(onBreakpointChange).toBeDefined();

    onBreakpointChange?.({ matches: true });
    await fixture.whenStable();

    expect(menu().classList).not.toContain('show');
  });

  it('marks only the current page link, with the red indicator', async () => {
    await TestBed.inject(Router).navigateByUrl('/experience');
    await fixture.whenStable();

    const current = fixture.nativeElement.querySelectorAll(
      '[aria-current="page"]',
    ) as NodeListOf<HTMLAnchorElement>;
    expect(current.length).toBe(1);
    expect(current[0].textContent?.trim()).toBe('Experience');
    expect(current[0].classList).toContain('active');

    const indicators = fixture.nativeElement.querySelectorAll('.nav-indicator');
    expect(indicators.length).toBe(1);
    expect(current[0].contains(indicators[0])).toBe(true);
  });
});
