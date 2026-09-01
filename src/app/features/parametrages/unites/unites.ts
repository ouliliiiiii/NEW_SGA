import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { Droits } from '../../../core/services/droits';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';

@Component({
  selector: 'app-unites',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ButtonModule, ToastModule,
    DialogModule, SelectModule, InputTextModule,TableModule
  ],
  providers: [MessageService],
  templateUrl: './unites.html',
  styleUrl: './unites.scss'
})
export class Unites implements OnInit {

  ongletActif: 'actives' | 'archivees' = 'actives';

  unitesActives: any[] = [];
  unitesArchivees: any[] = [];
  directions: any[] = [];
  lieux: any[] = [];

  // Options du sélecteur de type
  typesUnite = [
    { label: 'Division (siège)', value: 'DIVISION' },
    { label: 'Service régional', value: 'SERVICE_REGIONAL' }
  ];

  // Modale formulaire
  modaleVisible = false;
  modeEdition = false;
  uniteCourante: any = { code: '', libelle: '', type: 'DIVISION', idDirection: null, idLieuTravail: null };

  constructor(
    private authService: Auth,
    public droits: Droits,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.chargerReferentiels();
    this.chargerActives();
    this.chargerArchivees();
  }

  chargerReferentiels() {
    this.authService.getDirections().subscribe({
      next: (data) => { this.directions = data; this.cdr.detectChanges(); }
    });
    this.authService.getLieuxTravail().subscribe({
      next: (data) => {
        // On ne garde que les agences régionales pour les services régionaux
        this.lieux = data.filter((l: any) => l.typeEntite === 'REGIONAL' || l.type === 'REGIONAL');
        this.cdr.detectChanges();
      }
    });
  }

  chargerActives() {
    this.authService.getUnites().subscribe({
      next: (data) => { this.unitesActives = data; this.cdr.detectChanges(); }
    });
  }

  chargerArchivees() {
    this.authService.getUnitesArchivees().subscribe({
      next: (data) => { this.unitesArchivees = data; this.cdr.detectChanges(); }
    });
  }

  // Libellé du rattachement à afficher dans le tableau
  rattachement(u: any): string {
    if (u.type === 'DIVISION') return u.libelleDirection || '—';
    return u.libelleLieuTravail || '—';
  }

 libelleType(u: any): string {
  if (u.type === 'SERVICE_REGIONAL') return 'CSUR';
  if (u.type === 'DIVISION') return 'Division';
  return u.type;
}

  // === MODALE ===
  ouvrirCreation() {
    this.modeEdition = false;
    this.uniteCourante = { code: '', libelle: '', type: 'DIVISION', idDirection: null, idLieuTravail: null };
    this.modaleVisible = true;
  }

  ouvrirEdition(u: any) {
    this.modeEdition = true;
    this.uniteCourante = {
      id: u.id,
      code: u.code,
      libelle: u.libelle,
      type: u.type,
      idDirection: u.idDirection,
      idLieuTravail: u.idLieuTravail
    };
    this.modaleVisible = true;
  }

  // Quand on change le type, on réinitialise le rattachement inverse
  onChangeType() {
    if (this.uniteCourante.type === 'DIVISION') {
      this.uniteCourante.idLieuTravail = null;
    } else {
      this.uniteCourante.idDirection = null;
    }
  }

  enregistrer() {
    const u = this.uniteCourante;
    if (!u.code || !u.libelle || !u.type) {
      this.messageService.add({ severity: 'warn', summary: 'Champs requis', detail: 'Code, libellé et type sont obligatoires', life: 4000 });
      return;
    }
    if (u.type === 'DIVISION' && !u.idDirection) {
      this.messageService.add({ severity: 'warn', summary: 'Direction requise', detail: 'Choisissez une direction', life: 4000 });
      return;
    }
    if (u.type === 'SERVICE_REGIONAL' && !u.idLieuTravail) {
      this.messageService.add({ severity: 'warn', summary: 'Agence requise', detail: 'Choisissez une agence régionale', life: 4000 });
      return;
    }

    const payload = {
      code: u.code,
      libelle: u.libelle,
      type: u.type,
      idDirection: u.type === 'DIVISION' ? u.idDirection : null,
      idLieuTravail: u.type === 'SERVICE_REGIONAL' ? u.idLieuTravail : null
    };

    const obs = this.modeEdition
      ? this.authService.modifierUnite(u.id, payload)
      : this.authService.creerUnite(payload);

    obs.subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: this.modeEdition ? 'Modifiée' : 'Créée', detail: 'Enregistré', life: 3000 });
        this.modaleVisible = false;
        this.chargerActives();
      },
      error: (err) => this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec', life: 4000 })
    });
  }

  archiver(u: any) {
    this.authService.archiverUnite(u.id).subscribe({
      next: () => {
        this.messageService.add({ severity: 'info', summary: 'Archivée', detail: 'Unité archivée', life: 3000 });
        this.chargerActives();
        this.chargerArchivees();
      },
      error: (err) => this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec', life: 4000 })
    });
  }

  restaurer(u: any) {
    this.authService.restaurerUnite(u.id).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Restaurée', detail: 'Unité restaurée', life: 3000 });
        this.chargerActives();
        this.chargerArchivees();
      },
      error: (err) => this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec', life: 4000 })
    });
  }
}