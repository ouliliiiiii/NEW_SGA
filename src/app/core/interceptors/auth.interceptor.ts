//il « intercepte » automatiquement chaque requête HTTP que ton frontend envoie au backend, et y ajoute le token avant qu'elle parte.ou
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const token = localStorage.getItem('token');

  // Ajouter le token (sauf sur le login)
  if (token && !req.url.includes('/auth/login')) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  // Gérer les erreurs 401 (non autorisé / token expiré)
  return next(req).pipe(
    catchError((error) => {
      if (error.status === 401) {
        // Token invalide ou expiré → déconnecter et rediriger
        localStorage.removeItem('token');
        localStorage.removeItem('utilisateur');
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};