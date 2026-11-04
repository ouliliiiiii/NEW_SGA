import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const data = localStorage.getItem('utilisateur');
  const token = data ? JSON.parse(data).token : null;

  // Ajouter le token (sauf sur le login)
  if (token && !req.url.includes('/auth/login')) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  // Gérer les erreurs 401 (token expiré) → déconnexion + redirection login
  return next(req).pipe(
    catchError((error) => {
      if (error.status === 401) {
        localStorage.removeItem('utilisateur');
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};