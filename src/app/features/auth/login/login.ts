import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { NgIf } from '@angular/common';

// Import du Service Auth qu'on vient de créer
import { Auth } from '../../../core/services/auth';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    InputTextModule,
    PasswordModule,
    ButtonModule,
    CheckboxModule,
    NgIf,
    RouterLink
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private fb = inject(FormBuilder);
  private router = inject(Router);

  // Injection du service Auth (Angular le fournit automatiquement)
  private authService = inject(Auth);

  // Message d'erreur à afficher si la connexion échoue
  messageErreur: string = '';

  // On garde "email" comme nom de champ dans le formulaire (inchangé)
  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', Validators.required]
  });

  onSubmit() {
    if (this.loginForm.invalid) {
      return;
    }

    this.messageErreur = '';

    // On récupère la valeur du champ "email"...
    const loginValue = this.loginForm.value.email!;
    const motDePasseValue = this.loginForm.value.motDePasse!;

    // ...mais on l'envoie comme "login" au backend (qui attend ce nom précis)
    this.authService.login(loginValue, motDePasseValue).subscribe({
      next: (reponse: any) => {
        // Sauvegarder l'utilisateur connecté pour le header
        localStorage.setItem('utilisateur', JSON.stringify(reponse));
        // Sauvegarder le token JWT pour l'authentification des requêtes
        localStorage.setItem('token', reponse.token);
        this.router.navigate(['/accueil']);
      },
      error: (erreur) => {
        console.log('Erreur de connexion', erreur);
        this.messageErreur = erreur.error || 'Une erreur est survenue';
      }
    });
  }
  allerMotDePasseOublie() {
  const email = this.loginForm.value.email || '';
  this.router.navigate(['/mot-de-passe-oublie'], { queryParams: { email } });
}
}