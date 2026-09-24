import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const token = localStorage.getItem('token');

  if (token) {
    return true;  // connecté → accès autorisé
  }

  // Pas de token → rediriger vers le login
  router.navigate(['/login']);
  return false;
};