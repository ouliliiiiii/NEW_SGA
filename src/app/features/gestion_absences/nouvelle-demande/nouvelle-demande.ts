import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-nouvelle-demande',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    ButtonModule, InputTextModule, TextareaModule,
    SelectModule, DatePickerModule, DialogModule, ToastModule
  ],
  providers: [MessageService],
  templateUrl: './nouvelle-demande.html',
  styleUrl: './nouvelle-demande.scss'
})
export class NouvelleDemande implements OnInit {

  demandeForm: FormGroup;
  chargement = false;
  today = new Date();

  agents: any[] = [];
  typesConge: any[] = [];
  typesFiltres: any[] = [];
  joursFeries: any[] = [];

  typeSelectionne: any = null;
  apercuJours: number | null = null;

  fichierJustificatif: File | null = null;
  nomFichier = '';

  // Modale de confirmation
  afficherConfirmation = false;

  categories = [
    { label: 'Déductible', value: 'DEDUCTIBLE' },
    { label: 'Non déductible', value: 'NON_DEDUCTIBLE' },
    { label: 'Sans solde', value: 'SANS_SOLDE' }
  ];

  moments = [
    { label: 'Journée complète', value: 'JOURNEE' },
    { label: 'Matin', value: 'MATIN' },
    { label: 'Après-midi', value: 'APRES_MIDI' }
  ];

  constructor(
    private fb: FormBuilder,
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {
    this.demandeForm = this.fb.group({
      idAgent:     [null, Validators.required],
      categorie:   [null, Validators.required],
      idTypeConge: [{ value: null, disabled: true }, Validators.required],
      dateDebut:   [null, Validators.required],
      momentDebut: ['JOURNEE'],
      dateFin:     [null, Validators.required],
      momentFin:   ['JOURNEE'],
      motif:       ['']
    });
  }

  ngOnInit() {
    this.authService.getAgents().subscribe(d => { this.agents = d; this.cdr.detectChanges(); });
    this.authService.getTypesConge().subscribe(d => { this.typesConge = d; this.cdr.detectChanges(); });
    this.authService.getJoursFeries().subscribe(d => { this.joursFeries = d; this.cdr.detectChanges(); });

    this.demandeForm.get('categorie')!.valueChanges.subscribe((cat) => {
      this.typesFiltres = this.typesConge.filter(t => t.categorie === cat);
      this.demandeForm.get('idTypeConge')!.reset();
      this.demandeForm.get('idTypeConge')!.enable();
      this.typeSelectionne = null;
      this.calculerApercu();
      this.cdr.detectChanges();
    });

    this.demandeForm.get('idTypeConge')!.valueChanges.subscribe(() => this.majTypeEtApercu());
    this.demandeForm.get('dateDebut')!.valueChanges.subscribe(() => this.calculerApercu());
    this.demandeForm.get('dateFin')!.valueChanges.subscribe(() => this.calculerApercu());
    this.demandeForm.get('momentDebut')!.valueChanges.subscribe(() => this.calculerApercu());
    this.demandeForm.get('momentFin')!.valueChanges.subscribe(() => this.calculerApercu());
  }

  majTypeEtApercu() {
    const idType = this.demandeForm.value.idTypeConge;
    this.typeSelectionne = this.typesFiltres.find(t => t.id === idType) || null;
    this.calculerApercu();
  }

  // Décompte dès que les 2 dates sont là.
  // Sans type choisi -> jours ouvrés par défaut. Avec type -> on respecte sa règle.
  calculerApercu() {
    const v = this.demandeForm.value;
    if (!v.dateDebut || !v.dateFin) {
      this.apercuJours = null;
      return;
    }

    const d1 = new Date(v.dateDebut);
    const d2 = new Date(v.dateFin);
    if (d2 < d1) { this.apercuJours = null; return; }

    // Par défaut jours ouvrés ; si un type est choisi, on suit sa règle
    const joursOuvres = this.typeSelectionne ? this.typeSelectionne.compteJoursOuvres : true;

    let compteur = 0;
    const courant = new Date(d1);
    while (courant <= d2) {
      if (joursOuvres) {
        const jour = courant.getDay();
        const estWeekend = (jour === 0 || jour === 6);
        if (!estWeekend && !this.estFerie(courant)) compteur++;
      } else {
        compteur++;
      }
      courant.setDate(courant.getDate() + 1);
    }

    let total = compteur;
    if (total > 0) {
      const memeJour = d1.getTime() === d2.getTime();
      if (memeJour) {
        if (v.momentDebut !== 'JOURNEE' || v.momentFin !== 'JOURNEE') total = 0.5;
      } else {
        if (v.momentDebut === 'APRES_MIDI') total -= 0.5;
        if (v.momentFin === 'MATIN') total -= 0.5;
      }
    }

    this.apercuJours = total;
    this.cdr.detectChanges();
  }

  estFerie(date: Date): boolean {
    const jour = date.getDate();
    const mois = date.getMonth() + 1;
    for (const f of this.joursFeries) {
      if (f.type === 'FIXE') {
        if (f.jour === jour && f.mois === mois) return true;
      } else if (f.type === 'MOBILE' && f.date) {
        const fd = new Date(f.date);
        if (fd.getDate() === jour && fd.getMonth() + 1 === mois && fd.getFullYear() === date.getFullYear()) return true;
      }
    }
    return false;
  }

  onFichierChoisi(event: any) {
    const fichier = event.target.files?.[0];
    if (fichier) { this.fichierJustificatif = fichier; this.nomFichier = fichier.name; }
  }

  retirerFichier() {
    this.fichierJustificatif = null;
    this.nomFichier = '';
  }

  // --- Helpers pour la modale récap (afficher des libellés lisibles) ---
  get nomAgentChoisi(): string {
    const a = this.agents.find(x => x.id === this.demandeForm.value.idAgent);
    return a ? `${a.nom} ${a.prenom} (${a.matricule})` : '—';
  }
  get libelleType(): string {
    return this.typeSelectionne ? this.typeSelectionne.libelle : '—';
  }
  libelleMoment(val: string): string {
    const m = this.moments.find(x => x.value === val);
    return m ? m.label : '—';
  }

  // Clic sur "Soumettre" -> on ouvre la modale au lieu d'envoyer
  ouvrirConfirmation() {
    if (this.demandeForm.invalid) {
      this.messageService.add({ severity: 'warn', summary: 'Formulaire incomplet', detail: 'Vérifiez les champs obligatoires', life: 4000 });
      return;
    }
    if (this.typeSelectionne?.justificatifRequis && !this.fichierJustificatif) {
      this.messageService.add({ severity: 'warn', summary: 'Justificatif requis', detail: 'Ce type de congé nécessite une pièce justificative', life: 5000 });
      return;
    }
    this.afficherConfirmation = true;
  }

  // "Modifier" dans la modale -> simplement la fermer
  fermerConfirmation() {
    this.afficherConfirmation = false;
  }

  // "Confirmer l'envoi" -> envoi réel
  confirmerEnvoi() {
    this.chargement = true;
    const v = this.demandeForm.getRawValue();

    // Demandeur = utilisateur connecté (depuis localStorage)
    const utilisateur = this.authService.getUtilisateurConnecte();

    const data = {
      idAgent:     v.idAgent,
      idDemandeur: utilisateur ? utilisateur.id : null,
      idTypeConge: v.idTypeConge,
      dateDebut:   this.formaterDate(v.dateDebut),
      dateFin:     this.formaterDate(v.dateFin),
      momentDebut: v.momentDebut,
      momentFin:   v.momentFin,
      motif:       v.motif
    };

    this.authService.creerDemandeConge(data).subscribe({
      next: (demande: any) => {
        if (this.fichierJustificatif) {
          this.authService.uploaderJustificatif(demande.id, this.fichierJustificatif).subscribe({
            next: () => this.succes(),
            error: () => {
              this.chargement = false;
              this.afficherConfirmation = false;
              this.messageService.add({ severity: 'warn', summary: 'Demande créée', detail: 'Mais le justificatif n a pas pu être envoyé', life: 5000 });
            }
          });
        } else {
          this.succes();
        }
      },
      error: (err) => {
        this.chargement = false;
        this.afficherConfirmation = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de la création', life: 5000 });
      }
    });
  }

  private succes() {
    this.chargement = false;
    this.afficherConfirmation = false;
    this.messageService.add({ severity: 'success', summary: 'Succès', detail: 'Demande de congé enregistrée', life: 4000 });
    this.demandeForm.reset({ momentDebut: 'JOURNEE', momentFin: 'JOURNEE' });
    this.demandeForm.get('idTypeConge')!.disable();
    this.retirerFichier();
    this.apercuJours = null;
    this.typeSelectionne = null;
    this.typesFiltres = [];
  }

  private formaterDate(date: any): string {
    const d = new Date(date);
    const an = d.getFullYear();
    const mois = String(d.getMonth() + 1).padStart(2, '0');
    const jour = String(d.getDate()).padStart(2, '0');
    return `${an}-${mois}-${jour}`;
  }
}