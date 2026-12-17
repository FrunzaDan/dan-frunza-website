import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ContactMeForm } from '../../interfaces/contact-me-form';
import { SendEmailService } from '../../services/send-email.service';
import { ContactComponent } from './contact.component';
import { emptyContactForm } from './contact-form';

describe('ContactComponent', () => {
  let fixture: ComponentFixture<ContactComponent>;
  let component: ContactComponent;
  let sendEmailService: { sendEmailJS: ReturnType<typeof vi.fn> };

  const validForm: ContactMeForm = {
    name: 'Jane Doe',
    email: 'jane@example.com',
    phone: '',
    message: 'Hello there, nice website!',
  };

  const dialog = (): HTMLDialogElement =>
    fixture.nativeElement.querySelector('dialog');

  const submitForm = async (): Promise<void> => {
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    sendEmailService = { sendEmailJS: vi.fn() };

    // jsdom has no modal dialog support, so opening and closing only toggle `open`.
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.open = false;
    };

    TestBed.configureTestingModule({
      imports: [ContactComponent],
      providers: [{ provide: SendEmailService, useValue: sendEmailService }],
    });

    fixture = TestBed.createComponent(ContactComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  describe('validation', () => {
    it('requires the name, email and message', () => {
      expect(component.contactForm().invalid()).toBe(true);
      expect(component.contactForm.name().errors()[0].message).toBe(
        'Please enter your name.',
      );
      expect(component.contactForm.email().errors()[0].message).toBe(
        'Please enter your email address.',
      );
      expect(component.contactForm.message().errors()[0].message).toBe(
        'Please enter a message.',
      );
    });

    it('leaves the phone number optional but checks its format', () => {
      expect(component.contactForm.phone().valid()).toBe(true);

      component.model.set({ ...validForm, phone: 'call me' });

      expect(component.contactForm.phone().errors()[0].message).toBe(
        'Please enter a valid phone number.',
      );
    });

    it('flags an invalid email format', () => {
      component.model.set({ ...validForm, email: 'not-an-email' });

      expect(component.contactForm.email().errors()[0].message).toBe(
        'Please enter a valid email address.',
      );
    });

    it('does not accept a name or message of only spaces', () => {
      component.model.set({
        ...validForm,
        name: '   ',
        message: '           ',
      });

      expect(component.contactForm.name().invalid()).toBe(true);
      expect(component.contactForm.message().invalid()).toBe(true);
    });

    it('accepts a filled-in form', () => {
      component.model.set(validForm);

      expect(component.contactForm().valid()).toBe(true);
    });
  });

  describe('validation messages', () => {
    it('shows each message under its field and links it with aria-describedby', async () => {
      await submitForm();

      const input: HTMLInputElement =
        fixture.nativeElement.querySelector('#contact-name');
      const describedBy = input.getAttribute('aria-describedby');

      expect(describedBy).toBe('contact-name-error');
      expect(
        fixture.nativeElement.querySelector(`#${describedBy}`).textContent,
      ).toContain('Please enter your name.');
    });
  });

  describe('submitting', () => {
    const submitButton = (): HTMLButtonElement =>
      fixture.nativeElement.querySelector('button[type="submit"]');
    const okButton = (): HTMLButtonElement => dialog().querySelector('button')!;

    it('does not call the email service when the form is invalid', async () => {
      await submitForm();

      expect(sendEmailService.sendEmailJS).not.toHaveBeenCalled();
      expect(dialog().open).toBe(false);
    });

    it('keeps the popup open and shows the sending state until the email is sent', async () => {
      let finishSending!: () => void;
      sendEmailService.sendEmailJS.mockReturnValue(
        new Promise<void>((resolve) => (finishSending = resolve)),
      );
      component.model.set(validForm);

      await submitForm();

      expect(component.status()).toBe('sending');
      expect(dialog().open).toBe(true);
      expect(dialog().textContent).toContain('Sending...');
      expect(submitButton().disabled).toBe(true);
      expect(submitButton().textContent).toContain('Sending');

      // Neither OK nor Escape closes it yet.
      expect(okButton().getAttribute('aria-disabled')).toBe('true');
      okButton().click();
      expect(dialog().open).toBe(true);
      const cancel = new Event('cancel', { cancelable: true });
      dialog().dispatchEvent(cancel);
      expect(cancel.defaultPrevented).toBe(true);

      finishSending();
      await fixture.whenStable();

      expect(component.status()).toBe('sent');
      expect(okButton().hasAttribute('aria-disabled')).toBe(false);
      expect(submitButton().disabled).toBe(false);
      expect(submitButton().textContent).toContain('Send Message');
    });

    it('shows a success message and resets the form when the email is sent', async () => {
      sendEmailService.sendEmailJS.mockResolvedValue(undefined);
      component.model.set(validForm);

      await submitForm();

      expect(sendEmailService.sendEmailJS).toHaveBeenCalledWith(validForm);
      expect(dialog().open).toBe(true);
      expect(component.emailPopUpHeader()).toBe('Hi, Jane Doe');
      expect(component.status()).toBe('sent');
      expect(dialog().textContent).toContain(
        'Your message was successfully sent!',
      );
      expect(component.model()).toEqual(emptyContactForm());
    });

    it('shows a failure message and keeps what was typed when sending fails', async () => {
      sendEmailService.sendEmailJS.mockRejectedValue(new Error('network'));
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      component.model.set(validForm);

      await submitForm();

      expect(component.status()).toBe('error');
      expect(dialog().textContent).toContain('Something went wrong');
      expect(component.model()).toEqual(validForm);
    });

    it('closes the popup with the OK button or Escape once the email is sent', async () => {
      sendEmailService.sendEmailJS.mockResolvedValue(undefined);
      component.model.set(validForm);
      await submitForm();

      const cancel = new Event('cancel', { cancelable: true });
      dialog().dispatchEvent(cancel);
      expect(cancel.defaultPrevented).toBe(false);

      okButton().click();

      expect(dialog().open).toBe(false);
    });
  });
});
