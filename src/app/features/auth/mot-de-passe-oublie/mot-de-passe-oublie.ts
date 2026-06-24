import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-mot-de-passe-oublie',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    ButtonModule, InputTextModule, PasswordModule, ToastModule
  ],
  providers: [MessageService],
  templateUrl: './mot-de-passe-oublie.html',
  styleUrl: './mot-de-passe-oublie.scss'
})
export class MotDePasseOublie implements OnInit {

  // etape 1 = saisie email ; etape 2 = saisie code + nouveau mot de passe
  etape: 1 | 2 = 1;
  chargement = false;
  emailEnvoye = '';

  emailForm: FormGroup;
  resetForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: Auth,
    private messageService: MessageService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.emailForm = this.fb.group({
      login: ['', [Validators.required, Validators.email]]
    });

    this.resetForm = this.fb.group({
      code:              ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
      nouveauMotDePasse: ['', [Validators.required, Validators.minLength(6)]],
      confirmation:      ['', Validators.required]
    });
  }

  ngOnInit() {
    // Pre-remplir l email s il a ete passe depuis la page login
    const emailPasse = this.route.snapshot.queryParamMap.get('email');
    if (emailPasse) {
      this.emailForm.patchValue({ login: emailPasse });
    }
  }

  // ETAPE 1 : demander le code
  demanderCode() {
    if (this.emailForm.invalid) {
      this.messageService.add({ severity: 'warn', summary: 'Verifiez', detail: 'Email invalide', life: 4000 });
      return;
    }
    this.chargement = true;
    const login = this.emailForm.value.login;

    this.authService.demanderReset(login).subscribe({
      next: () => {
        this.chargement = false;
        this.emailEnvoye = login;
        this.etape = 2;
        this.messageService.add({ severity: 'success', summary: 'Code envoye', detail: 'Verifiez votre boite mail', life: 5000 });
      },
      error: (err) => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Echec de l envoi', life: 5000 });
      }
    });
  }

  // ETAPE 2 : valider le code + nouveau mot de passe
  reinitialiser() {
    if (this.resetForm.invalid) {
      this.messageService.add({ severity: 'warn', summary: 'Verifiez', detail: 'Champs invalides', life: 4000 });
      return;
    }
    const f = this.resetForm.value;
    if (f.nouveauMotDePasse !== f.confirmation) {
      this.messageService.add({ severity: 'warn', summary: 'Verifiez', detail: 'La confirmation ne correspond pas', life: 4000 });
      return;
    }

    this.chargement = true;
    const data = {
      login:             this.emailEnvoye,
      code:              f.code,
      nouveauMotDePasse: f.nouveauMotDePasse
    };

    this.authService.reinitialiserMotDePasse(data).subscribe({
      next: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'success', summary: 'Succes', detail: 'Mot de passe reinitialise', life: 4000 });
        setTimeout(() => this.router.navigate(['/login']), 1500);
      },
      error: (err) => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Echec', life: 5000 });
      }
    });
  }

  // Revenir a l etape 1 (renvoyer un code)
  recommencer() {
    this.etape = 1;
    this.resetForm.reset();
  }
}