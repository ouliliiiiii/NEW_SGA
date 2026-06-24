import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ToastModule } from 'primeng/toast';
import { TabsModule } from 'primeng/tabs';

@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    ButtonModule, InputTextModule, PasswordModule, ToastModule, TabsModule
  ],
  providers: [MessageService],
  templateUrl: './profil.html',
  styleUrl: './profil.scss'
})
export class Profil implements OnInit {

  employe: any = null;
  chargement = true;
  enregistrement = false;
  changementMdp = false;

  // Formulaire infos modifiables (contacts + adresse)
  infoForm: FormGroup;
  // Formulaire mot de passe
  mdpForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {
    this.infoForm = this.fb.group({
      telephone:      [''],
      noPoste:        [''],
      emailPersonnel: ['', Validators.email],
      adresse1:       [''],
      adresse2:       [''],
      ville:          ['']
    });

    this.mdpForm = this.fb.group({
      ancienMotDePasse:  ['', Validators.required],
      nouveauMotDePasse: ['', [Validators.required, Validators.minLength(6)]],
      confirmation:      ['', Validators.required]
    });
  }

  ngOnInit() {
    this.chargerProfil();
  }

  chargerProfil() {
    const user = this.authService.getUtilisateurConnecte();
    if (!user || !user.id) {
      this.chargement = false;
      this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Aucun utilisateur connecte', life: 5000 });
      return;
    }

    this.authService.getMonProfil(user.id).subscribe({
      next: (detail: any) => {
        this.employe = detail;
        // Pre-remplir le formulaire des infos modifiables
        this.infoForm.patchValue({
          telephone:      detail.telephone,
          noPoste:        detail.noPoste,
          emailPersonnel: detail.emailPersonnel,
          adresse1:       detail.adresse1,
          adresse2:       detail.adresse2,
          ville:          detail.ville
        });
        this.chargement = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger le profil', life: 5000 });
        this.cdr.detectChanges();
      }
    });
  }

  // Enregistrer les contacts/adresse via le PUT employe existant
  enregistrerInfos() {
    if (this.infoForm.invalid) {
      this.messageService.add({ severity: 'warn', summary: 'Verifiez', detail: 'Email personnel invalide', life: 4000 });
      return;
    }
    this.enregistrement = true;
    const f = this.infoForm.value;

    // On renvoie l'employe complet en ne changeant que les champs autorises.
    // Le backend (PUT /employes/{id}) attend le format CreerEmployeRequest.
    const data: any = {
      matricule:           this.employe.matricule,
      nom:                 this.employe.nom,
      prenom:              this.employe.prenom,
      dateNaissance:       this.employe.dateNaissance,
      dateEmbauche:        this.employe.dateEmbauche,
      cni:                 this.employe.cni,
      sexe:                this.employe.sexe,
      idEntite:            this.employe.idLieuTravail,
      idDirection:         this.employe.idDirection,
      statut:              this.employe.statut,
      idFonction:          this.employe.idFonction,
      idCategorieSocioPro: this.employe.idCategorieSocioPro,
      idSuperieur:         this.employe.idSuperieur,
      idProfil:            this.employe.idProfil,
      email:               this.employe.email,
      // Champs reellement modifies :
      telephone:           f.telephone,
      noPoste:             f.noPoste,
      emailPersonnel:      f.emailPersonnel,
      adresse1:            f.adresse1,
      adresse2:            f.adresse2,
      ville:               f.ville,
      // On ne touche pas aux enfants ni au solde ici : on renvoie les enfants existants
      enfants:             (this.employe.enfants || []).map((e: any) => ({
                              id: e.id, prenom: e.prenom, dateNaissance: e.dateNaissance
                            }))
    };

    this.authService.modifierEmploye(this.employe.id, data).subscribe({
      next: () => {
        this.enregistrement = false;
        this.messageService.add({ severity: 'success', summary: 'Succes', detail: 'Informations mises a jour', life: 4000 });
        this.chargerProfil();
      },
      error: (err) => {
        this.enregistrement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Echec de la mise a jour', life: 5000 });
      }
    });
  }

  // Changer le mot de passe
  changerMotDePasse() {
    if (this.mdpForm.invalid) {
      this.messageService.add({ severity: 'warn', summary: 'Verifiez', detail: 'Champs invalides (min. 6 caracteres)', life: 4000 });
      return;
    }
    const f = this.mdpForm.value;
    if (f.nouveauMotDePasse !== f.confirmation) {
      this.messageService.add({ severity: 'warn', summary: 'Verifiez', detail: 'La confirmation ne correspond pas', life: 4000 });
      return;
    }

    this.changementMdp = true;
    const user = this.authService.getUtilisateurConnecte();
    const data = {
      userId:            user.id,
      ancienMotDePasse:  f.ancienMotDePasse,
      nouveauMotDePasse: f.nouveauMotDePasse
    };

    this.authService.changerMotDePasse(data).subscribe({
      next: () => {
        this.changementMdp = false;
        this.messageService.add({ severity: 'success', summary: 'Succes', detail: 'Mot de passe modifie', life: 4000 });
        this.mdpForm.reset();
      },
      error: (err) => {
        this.changementMdp = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Echec du changement', life: 5000 });
      }
    });
  }
}