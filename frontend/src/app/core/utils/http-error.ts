import { HttpErrorResponse } from '@angular/common/http';

export function extractErrorMessage(error: HttpErrorResponse): string {
  if (error.status === 0 || (error.status >= 502 && error.status <= 504)) {
    return 'Serveur injoignable';
  }
  return error.error?.message ?? error.error?.detail ?? 'Erreur inconnue';
}