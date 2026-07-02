import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Router,ActivatedRoute } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { TooltipModule } from 'primeng/tooltip';
import { ToastModule } from 'primeng/toast';
import { TabsModule } from 'primeng/tabs';
import { Droits } from '../../../core/services/droits';

@Component({
  selector: 'app-employes',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule,
    ButtonModule, InputTextModule, InputNumberModule, DialogModule,
    TableModule, SelectModule, DatePickerModule,
    TooltipModule, ToastModule, TabsModule
  ],
  providers: [MessageService],
  templateUrl: './employes.html',
  styleUrl: './employes.scss'
})
export class Employes implements OnInit {

  afficherModale = false;
  chargement = false;
  employes: any[] = [];
  today = new Date();
  employeEnModification: any = null;

  // Champs solde calcules (lecture seule) affiches en modif
  soldeLectureSeule: any = {};

  lieuxTravail: any[] = [];
  directions: any[] = [];
  fonctions: any[] = [];
  categoriesSocioPro: any[] = [];
  profils: any[] = [];
  agents: any[] = [];

  sexes = [
    { label: 'Masculin', value: 'M' },
    { label: 'Feminin', value: 'F' }
  ];

  statutsAgent = [
    { label: 'Actif', value: 'ACTIF' },
    { label: 'Suspendu', value: 'SUSPENDU' },
    { label: 'Sorti', value: 'SORTI' }
  ];

  employeForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
      public droits: Droits
  ) {
    this.employeForm = this.fb.group({
      matricule:          ['', Validators.required],
      nom:                ['', Validators.required],
      prenom:             ['', Validators.required],
      dateNaissance:      [null],
      dateEmbauche:       [null, Validators.required],
      cni:                [''],
      sexe:               [null],
      idLieuTravail:      [null, Validators.required],
      idDirection:        [null],
      statut:             ['ACTIF', Validators.required],
      idFonction:         [null],
      idCategorieSocioPro:[null],
      idSuperieur:        [null],
      telephone:          [''],
      noPoste:            [''],
      emailPersonnel:     [''],
      emailProfessionnel: ['', [Validators.required, Validators.email]],
      adresse1:           [''],
      adresse2:           [''],
      ville:              [''],
      idProfil:           [null, Validators.required],
      enfants:            this.fb.array([]),
      solde:              this.fb.group({
        nbCongesAcquis:         [0],
        nbCongesReliquat:       [0],
        nbCongesSupplementaire: [0],
        nbJourSansSolde:        [0]
      })
    });
  }

 ngOnInit() {
  this.chargerReferentiels();

  // On charge les employés, puis on vérifie s'il faut ouvrir une modif
  this.authService.getAgents().subscribe(d => {
    this.employes = d;
    this.cdr.detectChanges();

    // Si l'URL contient ?modifier=ID, on ouvre la modale sur cet employé
    const idModif = this.route.snapshot.queryParamMap.get('modifier');
    if (idModif) {
      const employe = this.employes.find(e => e.id === Number(idModif));
      if (employe) {
        this.ouvrirModaleModification(employe);
      }
      // On nettoie l'URL pour ne pas rouvrir la modale au refresh
      this.router.navigate([], { queryParams: {} });
    }
  });
}

  get enfantsArray(): FormArray {
    return this.employeForm.get('enfants') as FormArray;
  }

  get soldeGroup(): FormGroup {
    return this.employeForm.get('solde') as FormGroup;
  }

  // Creation d'une ligne enfant (avec id cache pour l'update cible en modif)
  creerLigneEnfant(enfant?: any): FormGroup {
    return this.fb.group({
      id:            [enfant?.id ?? null],
      prenom:        [enfant?.prenom ?? ''],
      dateNaissance: [enfant?.dateNaissance ? new Date(enfant.dateNaissance) : null, Validators.required]
    });
  }

  ajouterLigneEnfant() { this.enfantsArray.push(this.creerLigneEnfant()); }
  supprimerLigneEnfant(i: number) { this.enfantsArray.removeAt(i); }

  chargerReferentiels() {
    this.authService.getLieuxTravail().subscribe(d => { this.lieuxTravail = d; this.cdr.detectChanges(); });
    this.authService.getDirections().subscribe(d => { this.directions = d; this.cdr.detectChanges(); });
    this.authService.getFonctions().subscribe(d => { this.fonctions = d; this.cdr.detectChanges(); });
    this.authService.getCategoriesSocioPro().subscribe(d => { this.categoriesSocioPro = d; this.cdr.detectChanges(); });
    this.authService.getProfils().subscribe(d => { this.profils = d; this.cdr.detectChanges(); });
    this.authService.getAgentsReferentiel().subscribe(d => { this.agents = d; this.cdr.detectChanges(); });
  }

  chargerEmployes() {
    this.authService.getAgents().subscribe(d => { this.employes = d; this.cdr.detectChanges(); });
  }

  ouvrirModale() {
    this.employeEnModification = null;
    this.soldeLectureSeule = {};
    while (this.enfantsArray.length) this.enfantsArray.removeAt(0);
    this.employeForm.reset({ statut: 'ACTIF' });
    this.soldeGroup.reset({ nbCongesAcquis: 0, nbCongesReliquat: 0, nbCongesSupplementaire: 0, nbJourSansSolde: 0 });
    this.afficherModale = true;
  }

  fermerModale() {
    this.afficherModale = false;
    this.employeEnModification = null;
  }

  // MODIFICATION : on recharge le detail complet (enfants + solde + IDs plats) via getEmploye
  ouvrirModaleModification(employe: any) {
    this.employeEnModification = employe;
    this.soldeLectureSeule = {};
    while (this.enfantsArray.length) this.enfantsArray.removeAt(0);
    this.afficherModale = true;

    this.authService.getEmploye(employe.id).subscribe({
      next: (detail: any) => {
        // 1) Champs simples + IDs plats des referentiels
        this.employeForm.patchValue({
          matricule:           detail.matricule,
          nom:                 detail.nom,
          prenom:              detail.prenom,
          dateNaissance:       detail.dateNaissance ? new Date(detail.dateNaissance) : null,
          dateEmbauche:        detail.dateEmbauche ? new Date(detail.dateEmbauche) : null,
          cni:                 detail.cni,
          sexe:                detail.sexe,
          idLieuTravail:       detail.idLieuTravail,
          idDirection:         detail.idDirection,
          statut:              detail.statut,
          idFonction:          detail.idFonction,
          idCategorieSocioPro: detail.idCategorieSocioPro,
          idSuperieur:         detail.idSuperieur,
          telephone:           detail.telephone,
          noPoste:             detail.noPoste,
          emailPersonnel:      detail.emailPersonnel,
          emailProfessionnel:  detail.email,
          adresse1:            detail.adresse1,
          adresse2:            detail.adresse2,
          ville:               detail.ville,
          idProfil:            detail.idProfil
        });

        // 2) Enfants
        (detail.enfants || []).forEach((enf: any) => {
          this.enfantsArray.push(this.creerLigneEnfant(enf));
        });

        // 3) Solde - partie ajustable
        const s = detail.solde || {};
        this.soldeGroup.patchValue({
          nbCongesAcquis:         s.nbCongesAcquis ?? 0,
          nbCongesReliquat:       s.nbCongesReliquat ?? 0,
          nbCongesSupplementaire: s.nbCongesSupplementaire ?? 0,
          nbJourSansSolde:        s.nbJourSansSolde ?? 0
        });

        // 4) Solde - partie lecture seule
        this.soldeLectureSeule = {
          nbJourPrisDeductible: s.nbJourPrisDeductible ?? 0,
          nbCongesEncours:      s.nbCongesEncours ?? 0,
          nbCongesEchus:        s.nbCongesEchus ?? 0,
          dateDernierCalcul:    s.dateDernierCalcul
        };

        this.cdr.detectChanges();
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger le detail de l\'employe', life: 5000 });
      }
    });
  }

  onSubmit() {
    if (this.employeForm.invalid) return;
    this.chargement = true;
    const f = this.employeForm.value;

    const data: any = {
      matricule:           f.matricule,
      nom:                 f.nom,
      prenom:              f.prenom,
      dateNaissance:       f.dateNaissance,
      dateEmbauche:        f.dateEmbauche,
      cni:                 f.cni,
      sexe:                f.sexe,
      nbEnfants:           f.enfants?.length || 0,
      idEntite:            f.idLieuTravail,
      idDirection:         f.idDirection,
      statut:              f.statut,
      idFonction:          f.idFonction,
      idCategorieSocioPro: f.idCategorieSocioPro,
      idSuperieur:         f.idSuperieur,
      telephone:           f.telephone,
      noPoste:             f.noPoste,
      emailPersonnel:      f.emailPersonnel,
      email:               f.emailProfessionnel,
      adresse1:            f.adresse1,
      adresse2:            f.adresse2,
      ville:               f.ville,
      idProfil:            f.idProfil,
      enfants:             f.enfants || []
    };

    // Le solde n'est envoye qu'en modification
    if (this.employeEnModification) {
      data.solde = f.solde;
    }

    const appel = this.employeEnModification
      ? this.authService.modifierEmploye(this.employeEnModification.id, data)
      : this.authService.creerEmploye(data);

    appel.subscribe({
      next: () => {
        this.chargement = false;
        this.messageService.add({
          severity: 'success',
          summary: 'Succes',
          detail: this.employeEnModification
            ? 'Employe modifie avec succes'
            : `Compte cree ! Email envoye a ${f.emailProfessionnel}`,
          life: 6000
        });
        this.employeEnModification = null;
        while (this.enfantsArray.length) this.enfantsArray.removeAt(0);
        this.employeForm.reset({ statut: 'ACTIF' });
        this.fermerModale();
        this.chargerEmployes();
      },
      error: (err) => {
        this.chargement = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: err.error || 'Une erreur est survenue',
          life: 6000
        });
      }
    });
  }

  consulterEmploye(employe: any) {
    this.router.navigate(['/employes', employe.id]);
  }

  modifierEmploye(employe: any) {
    this.ouvrirModaleModification(employe);
  }

  changerStatutAgent(employe: any, nouveauStatut: string) {
    const action = nouveauStatut === 'ACTIF' ? 'activer' :
                   nouveauStatut === 'SUSPENDU' ? 'suspendre' : 'marquer comme sorti';
    if (confirm(`Voulez-vous ${action} le compte de ${employe.nom} ${employe.prenom} ?`)) {
      this.authService.changerStatutAgent(employe.id, nouveauStatut).subscribe({
        next: () => {
          employe.statut = nouveauStatut;
          this.cdr.detectChanges();
          this.messageService.add({ severity: 'success', summary: 'Succes', detail: `Statut mis a jour : ${nouveauStatut}`, life: 4000 });
        },
        error: (err) => {
          this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Erreur', life: 5000 });
        }
      });
    }
  }
}