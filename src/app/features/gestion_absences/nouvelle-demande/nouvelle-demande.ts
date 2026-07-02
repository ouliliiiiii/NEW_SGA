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
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-nouvelle-demande',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    ButtonModule, InputTextModule, TextareaModule,
    SelectModule, DatePickerModule, ToastModule
  ],
  providers: [MessageService],
  templateUrl: './nouvelle-demande.html',
  styleUrl: './nouvelle-demande.scss'
})
export class NouvelleDemande implements OnInit {

  demandeForm: FormGroup;
  chargement = false;
  today = new Date();
  minDateFin: Date = new Date();

  agents: any[] = [];
  typesConge: any[] = [];
  typesFiltres: any[] = [];
  joursFeries: any[] = [];

  typeSelectionne: any = null;
  apercuJours: number | null = null;
  erreurDates = '';

  // Le champ Type n'est visible que pour la catégorie NON_DEDUCTIBLE
  afficherChampType = false;

  fichierJustificatif: File | null = null;
  nomFichier = '';

  // false = formulaire visible ; true = récap dans la carte de droite
  modeRecap = false;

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
    // Chargement des agents filtrés par la direction de l'utilisateur connecté,
    // puis triés par ordre alphabétique (prénom, nom).
    this.authService.getAgents().subscribe(d => {
      const user = this.authService.getUtilisateurConnecte();
      const idDirectionUser = user ? user.idDirection : null;

      let liste = (idDirectionUser != null)
        ? d.filter((a: any) => a.idDirection === idDirectionUser)
        : d;

      liste.sort((a: any, b: any) => {
        const nomA = `${a.prenom} ${a.nom}`.toLowerCase();
        const nomB = `${b.prenom} ${b.nom}`.toLowerCase();
        return nomA.localeCompare(nomB);
      });

      this.agents = liste;
      this.cdr.detectChanges();
    });

    this.authService.getTypesConge().subscribe(d => { this.typesConge = d; this.cdr.detectChanges(); });
    this.authService.getJoursFeries().subscribe(d => { this.joursFeries = d; this.cdr.detectChanges(); });

    this.demandeForm.get('categorie')!.valueChanges.subscribe((cat) => {
      this.typesFiltres = this.typesConge.filter(t => t.categorie === cat);
      this.demandeForm.get('idTypeConge')!.reset();
      this.typeSelectionne = null;

      // Le champ Type ne s'affiche que pour NON_DEDUCTIBLE (plusieurs types).
      // Pour DEDUCTIBLE et SANS_SOLDE, il n'y a qu'un type -> auto-sélection.
      if (cat === 'NON_DEDUCTIBLE') {
        this.afficherChampType = true;
        this.demandeForm.get('idTypeConge')!.enable();
      } else {
        this.afficherChampType = false;
        if (this.typesFiltres.length > 0) {
          const unique = this.typesFiltres[0];
          this.demandeForm.get('idTypeConge')!.setValue(unique.id);
          this.typeSelectionne = unique;
        }
        this.demandeForm.get('idTypeConge')!.disable();
      }

      this.calculerApercu();
      this.cdr.detectChanges();
    });

    this.demandeForm.get('idTypeConge')!.valueChanges.subscribe(() => this.majTypeEtApercu());

    // Date de début : met à jour le minimum de la date de fin
    this.demandeForm.get('dateDebut')!.valueChanges.subscribe((d) => {
      if (d) {
        this.minDateFin = new Date(d);
        const fin = this.demandeForm.value.dateFin;
        if (fin && new Date(fin) < new Date(d)) {
          this.demandeForm.get('dateFin')!.setValue(null);
        }
      }
      this.calculerApercu();
    });

    this.demandeForm.get('dateFin')!.valueChanges.subscribe(() => this.calculerApercu());
    this.demandeForm.get('momentDebut')!.valueChanges.subscribe(() => this.calculerApercu());
    this.demandeForm.get('momentFin')!.valueChanges.subscribe(() => this.calculerApercu());
  }

  majTypeEtApercu() {
    const idType = this.demandeForm.value.idTypeConge;
    this.typeSelectionne = this.typesFiltres.find(t => t.id === idType) || null;
    this.calculerApercu();
  }

  calculerApercu() {
    const v = this.demandeForm.getRawValue();
    this.erreurDates = '';

    if (!v.dateDebut || !v.dateFin) { this.apercuJours = null; this.cdr.detectChanges(); return; }

    const d1 = new Date(v.dateDebut);
    const d2 = new Date(v.dateFin);

    if (d2 < d1) {
      this.erreurDates = 'La date de fin doit être postérieure ou égale à la date de début.';
      this.apercuJours = null;
      this.cdr.detectChanges();
      return;
    }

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

  // Libellés lisibles pour le récap
  get nomAgentChoisi(): string {
    const a = this.agents.find(x => x.id === this.demandeForm.value.idAgent);
    return a ? `${a.prenom} ${a.nom} (${a.matricule})` : '—';
  }
  get libelleType(): string {
    return this.typeSelectionne ? this.typeSelectionne.libelle : '—';
  }
  libelleMoment(val: string): string {
    const m = this.moments.find(x => x.value === val);
    return m ? m.label : '—';
  }

  // Données figées affichées dans le récap (capturées avant le disable)
  recapData: any = null;

  passerEnRecap() {
    if (this.demandeForm.invalid) {
      this.messageService.add({ severity: 'warn', summary: 'Formulaire incomplet', detail: 'Vérifiez les champs obligatoires', life: 4000 });
      return;
    }
    if (this.erreurDates) {
      this.messageService.add({ severity: 'warn', summary: 'Dates invalides', detail: this.erreurDates, life: 4000 });
      return;
    }
    if (this.typeSelectionne?.justificatifRequis && !this.fichierJustificatif) {
      this.messageService.add({ severity: 'warn', summary: 'Justificatif requis', detail: 'Ce type de congé nécessite une pièce justificative', life: 5000 });
      return;
    }

    const v = this.demandeForm.getRawValue();
    const cat = this.categories.find(c => c.value === v.categorie);
    this.recapData = {
      agent:       this.nomAgentChoisi,
      categorie:   cat ? cat.label : '—',
      type:        this.afficherChampType && this.typeSelectionne ? this.typeSelectionne.libelle : null,
      dateDebut:   v.dateDebut,
      momentDebut: this.libelleMoment(v.momentDebut),
      dateFin:     v.dateFin,
      momentFin:   this.libelleMoment(v.momentFin),
      duree:       this.apercuJours,
      motif:       v.motif,
      justificatif: this.nomFichier || 'Aucun'
    };

    this.modeRecap = true;
    this.demandeForm.disable({ emitEvent: false });
    this.cdr.detectChanges();
  }

  retourFormulaire() {
    this.modeRecap = false;
    this.demandeForm.enable({ emitEvent: false });
    if (!this.afficherChampType) {
      this.demandeForm.get('idTypeConge')!.disable({ emitEvent: false });
    }
    this.cdr.detectChanges();
  }

  confirmerEnvoi() {
    this.chargement = true;
    const v = this.demandeForm.getRawValue();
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
              this.messageService.add({ severity: 'warn', summary: 'Demande créée', detail: 'Mais le justificatif n a pas pu être envoyé', life: 5000 });
            }
          });
        } else {
          this.succes();
        }
      },
      error: (err) => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de la création', life: 5000 });
      }
    });
  }

  private succes() {
    this.chargement = false;
    this.modeRecap = false;
    this.messageService.add({ severity: 'success', summary: 'Succès', detail: 'Demande de congé enregistrée', life: 4000 });
    this.demandeForm.reset({ momentDebut: 'JOURNEE', momentFin: 'JOURNEE' });
    this.demandeForm.get('idTypeConge')!.disable();
    this.retirerFichier();
    this.apercuJours = null;
    this.typeSelectionne = null;
    this.typesFiltres = [];
    this.erreurDates = '';
    this.afficherChampType = false;
  }

  private formaterDate(date: any): string {
    const d = new Date(date);
    const an = d.getFullYear();
    const mois = String(d.getMonth() + 1).padStart(2, '0');
    const jour = String(d.getDate()).padStart(2, '0');
    return `${an}-${mois}-${jour}`;
  }
}