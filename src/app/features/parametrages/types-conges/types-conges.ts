import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { Droits } from '../../../core/services/droits';

@Component({
  selector: 'app-types-conges',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    ButtonModule, DialogModule, InputTextModule, InputNumberModule,
    SelectModule, CheckboxModule, ToastModule
  ],
  providers: [MessageService],
  templateUrl: './types-conges.html',
  styleUrl: './types-conges.scss'
})
export class TypesConges implements OnInit {

  typesConge: any[] = [];
  chargement = false;

  // Modale
  afficherModale = false;
  typeEnModification: any = null;
  enregistrement = false;
  typeForm: FormGroup;

  categories = [
    { label: 'Déductible', value: 'DEDUCTIBLE' },
    { label: 'Non déductible', value: 'NON_DEDUCTIBLE' },
    { label: 'Sans solde', value: 'SANS_SOLDE' }
  ];

  constructor(
    private fb: FormBuilder,
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    public droits: Droits
  ) {
    this.typeForm = this.fb.group({
      libelle:           ['', Validators.required],
      code:              ['', Validators.required],
      categorie:         [null, Validators.required],
      dureeMaximale:     [null],
      justificatifRequis:[false],
      reserveFemme:      [false],
      compteJoursOuvres: [true],
      actif:             [true]
    });
  }

  ngOnInit() {
    this.chargerTypes();
  }

  chargerTypes() {
    this.chargement = true;
    this.authService.getTousTypesConge().subscribe({
      next: (d) => { this.typesConge = d; this.chargement = false; this.cdr.detectChanges(); },
      error: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger les types de congé', life: 4000 });
      }
    });
  }

  get typesSansSolde(): any[] { return this.typesConge.filter(t => t.categorie === 'SANS_SOLDE'); }
  get typesDeductibles(): any[] { return this.typesConge.filter(t => t.categorie === 'DEDUCTIBLE'); }
  get typesNonDeductibles(): any[] { return this.typesConge.filter(t => t.categorie === 'NON_DEDUCTIBLE'); }

  // ===== AJOUT =====
  ouvrirAjout(categorie: string) {
    this.typeEnModification = null;
    this.typeForm.reset({
      categorie: categorie,
      justificatifRequis: false,
      reserveFemme: false,
      compteJoursOuvres: true,
      actif: true
    });
    this.afficherModale = true;
  }

  // ===== ÉDITION =====
  ouvrirEdition(type: any) {
    this.typeEnModification = type;
    this.typeForm.patchValue({
      libelle:            type.libelle,
      code:               type.code,
      categorie:          type.categorie,
      dureeMaximale:      type.dureeMaximale,
      justificatifRequis: type.justificatifRequis,
      reserveFemme:       type.reserveFemme,
      compteJoursOuvres:  type.compteJoursOuvres,
      actif:              type.actif
    });
    this.afficherModale = true;
  }

  fermerModale() {
    this.afficherModale = false;
    this.typeEnModification = null;
  }

  enregistrer() {
    if (this.typeForm.invalid) {
      this.messageService.add({ severity: 'warn', summary: 'Formulaire incomplet', detail: 'Renseignez les champs obligatoires', life: 4000 });
      return;
    }
    this.enregistrement = true;
    const data = this.typeForm.value;

    const appel = this.typeEnModification
      ? this.authService.modifierTypeConge(this.typeEnModification.id, data)
      : this.authService.creerTypeConge(data);

    appel.subscribe({
      next: () => {
        this.enregistrement = false;
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: this.typeEnModification ? 'Type modifié' : 'Type créé',
          life: 3000
        });
        this.fermerModale();
        this.chargerTypes();
      },
      error: (err) => {
        this.enregistrement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de l\'enregistrement', life: 5000 });
      }
    });
  }

  // ===== SUPPRESSION =====
  archiverType(type: any) {
    if (!confirm('Archiver le type « ' + type.libelle + ' » ? Il ne sera plus proposé dans les nouvelles demandes.')) return;
 
    this.authService.archiverTypeConge(type.id).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Archivé', detail: 'Type archivé', life: 3000 });
        this.chargerTypes();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de l\'archivage', life: 5000 });
      }
    });
  }
 
  desarchiverType(type: any) {
    this.authService.desarchiverTypeConge(type.id).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Réactivé', detail: 'Type réactivé', life: 3000 });
        this.chargerTypes();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de la réactivation', life: 5000 });
      }
    });
  }
}