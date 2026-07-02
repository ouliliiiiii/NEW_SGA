import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { Droits } from '../../../core/services/droits';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';

@Component({
  selector: 'app-directions',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, ToastModule, DialogModule, InputTextModule],
  providers: [MessageService],
  templateUrl: './directions.html',
  styleUrl: './directions.scss'
})
export class Directions implements OnInit {

  ongletActif: 'actives' | 'archivees' = 'actives';

  actives: any[] = [];
  archivees: any[] = [];

  modaleVisible = false;
  modeEdition = false;
  courante: any = { code: '', libelle: '' };

  constructor(
    private authService: Auth,
    public droits: Droits,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.chargerActives();
    this.chargerArchivees();
  }

  chargerActives() {
    this.authService.getDirectionsGestion().subscribe({
      next: (data) => { this.actives = data; this.cdr.detectChanges(); }
    });
  }

  chargerArchivees() {
    this.authService.getDirectionsArchivees().subscribe({
      next: (data) => { this.archivees = data; this.cdr.detectChanges(); }
    });
  }

  ouvrirCreation() {
    this.modeEdition = false;
    this.courante = { code: '', libelle: '' };
    this.modaleVisible = true;
  }

  ouvrirEdition(d: any) {
    this.modeEdition = true;
    this.courante = { id: d.id, code: d.code, libelle: d.libelle };
    this.modaleVisible = true;
  }

  enregistrer() {
    const d = this.courante;
    if (!d.code || !d.libelle) {
      this.messageService.add({ severity: 'warn', summary: 'Champs requis', detail: 'Code et libellé obligatoires', life: 4000 });
      return;
    }
    const payload = { code: d.code, libelle: d.libelle };
    const obs = this.modeEdition
      ? this.authService.modifierDirection(d.id, payload)
      : this.authService.creerDirection(payload);

    obs.subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: this.modeEdition ? 'Modifiée' : 'Créée', detail: 'Enregistré', life: 3000 });
        this.modaleVisible = false;
        this.chargerActives();
      },
      error: (err) => this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec', life: 4000 })
    });
  }

  archiver(d: any) {
    this.authService.archiverDirection(d.id).subscribe({
      next: () => {
        this.messageService.add({ severity: 'info', summary: 'Archivée', detail: 'Direction archivée', life: 3000 });
        this.chargerActives();
        this.chargerArchivees();
      },
      error: (err) => this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec', life: 4000 })
    });
  }

  restaurer(d: any) {
    this.authService.restaurerDirection(d.id).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Restaurée', detail: 'Direction restaurée', life: 3000 });
        this.chargerActives();
        this.chargerArchivees();
      },
      error: (err) => this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec', life: 4000 })
    });
  }
}