import { Component, ElementRef, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-hamburger-button',
  templateUrl: './hamburger-button.component.html',
  styleUrl: './hamburger-button.component.css',
})
export class HamburgerButtonComponent {
  readonly isOpen = input(false);
  readonly controls = input<string>();
  /** The button's accessible name; `aria-expanded` tells its state. */
  readonly label = input('Toggle navigation menu');
  readonly toggleMenu = output<boolean>();

  private readonly button =
    viewChild.required<ElementRef<HTMLButtonElement>>('button');

  toggleNavbar(): void {
    this.toggleMenu.emit(!this.isOpen());
  }

  /** Moves keyboard focus to the button (e.g. after Escape closes the menu). */
  focus(): void {
    this.button().nativeElement.focus();
  }
}
