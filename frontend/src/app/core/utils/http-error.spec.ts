import { HttpErrorResponse } from '@angular/common/http';
import { extractErrorMessage } from './http-error';

describe('extractErrorMessage', () => {
  it('should return "Serveur injoignable" when there is no response', () => {
    // Statut 0 : le navigateur n'a reçu aucune réponse
    expect(extractErrorMessage(new HttpErrorResponse({ status: 0 }))).toBe('Serveur injoignable');
  });

  it('should return "Serveur injoignable" when the proxy answers 504', () => {
    // 502, 503, 504 : un intermédiaire n'a pas pu joindre le back
    expect(extractErrorMessage(new HttpErrorResponse({ status: 504 }))).toBe('Serveur injoignable');
  });

  it('should return the message sent by the back-end', () => {
    // Format du RestExceptionHandler : { message: ... }
    const error = new HttpErrorResponse({ status: 400, error: { message: 'Invalid credentials' } });
    expect(extractErrorMessage(error)).toBe('Invalid credentials');
  });

  it('should return the detail of a Spring ProblemDetail', () => {
    // Format standard de Spring pour la validation : { detail: ... }
    const error = new HttpErrorResponse({ status: 400, error: { detail: 'Invalid request content.' } });
    expect(extractErrorMessage(error)).toBe('Invalid request content.');
  });

  it('should return "Erreur inconnue" when the error has no message', () => {
    // Une erreur sans message lisible
    expect(extractErrorMessage(new HttpErrorResponse({ status: 500 }))).toBe('Erreur inconnue');
  });
});