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
  echusALaDate: number | null = null;

  typeSelectionne: any = null;
  apercuJours: number | null = null;
  erreurDates = '';

  // Le champ Type n'est visible que pour la catégorie NON_DEDUCTIBLE
  afficherChampType = false;

  fichierJustificatif: File | null = null;
  nomFichier = '';

  // false = formulaire visible ; true = récap dans la carte de droite
  modeRecap = false;

  // Solde de l'agent sélectionné (pour la règle des congés échus)
  soldeAgentChoisi: any = null;
  chargementSolde = false;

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
   this.authService.getAgents().subscribe(d => {
      const user = this.authService.getUtilisateurConnecte();

      let liste = d;
            if (user) {
        const codeProfil = (user.codeProfil || '').toString().toUpperCase();
        const estCsr = codeProfil === 'CSR';

        // Cas CSR (régional) : filtrer par la CSUR (unité)
        if (estCsr && user.idUnite != null) {
          liste = d.filter((a: any) =>
            a.idUniteo === user.idUnite || a.id === user.idAgent
          );
        }
        // Cas siège : filtrer par direction
        else if (user.idDirection != null) {
          liste = d.filter((a: any) =>
            a.idDirection === user.idDirection || a.id === user.idAgent
          );
        }
        // Sinon (admin, etc.) : liste complète
      }

      liste.sort((a: any, b: any) => {
        const nomA = `${a.prenom} ${a.nom}`.toLowerCase();
        const nomB = `${b.prenom} ${b.nom}`.toLowerCase();

        return nomA.localeCompare(nomB);
      });

       liste = liste.map((a: any) => ({
        ...a,
        nomComplet: `${a.prenom} ${a.nom} — ${a.matricule}`
      }));
      this.agents = liste;
      this.cdr.detectChanges();
    });

    this.authService.getTypesConge().subscribe(d => {
      this.typesConge = d;
      // Si une catégorie est déjà choisie, (re)jouer l'auto-sélection du type
      // maintenant que les types sont chargés (évite idTypeConge = null).
      this.appliquerTypeSelonCategorie();
      this.cdr.detectChanges();
    });
    this.authService.getJoursFeries().subscribe(d => { this.joursFeries = d; this.cdr.detectChanges(); });

    // Quand on choisit un agent, on charge son solde (pour la règle des échus)
    this.demandeForm.get('idAgent')!.valueChanges.subscribe((idAgent) => {
      this.soldeAgentChoisi = null;
      if (idAgent) {
        this.chargementSolde = true;
        this.authService.getSolde(idAgent).subscribe({
          next: (s: any) => {
            this.soldeAgentChoisi = s;
            this.chargementSolde = false;
            this.appliquerBlocageDates();
            this.cdr.detectChanges();
          },
          error: () => { this.chargementSolde = false; this.cdr.detectChanges(); }
        });
      }
      this.appliquerBlocageDates();
      this.cdr.detectChanges();
    });

    this.demandeForm.get('categorie')!.valueChanges.subscribe(() => {
      this.demandeForm.get('idTypeConge')!.reset(null, { emitEvent: false });
      this.typeSelectionne = null;
      this.appliquerTypeSelonCategorie();
      this.calculerApercu();
      this.appliquerBlocageDates();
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

        this.demandeForm.get('dateDebut')!.valueChanges.subscribe((date) => {
      const idAgent = this.demandeForm.get('idAgent')?.value;
      if (idAgent && date && this.estDeductible) {
        // Formater la date en AAAA-MM-JJ
        const d = new Date(date);
        const dateStr = d.toISOString().split('T')[0];
        this.authService.getEchusADate(idAgent, dateStr).subscribe({
          next: (res) => {
            this.echusALaDate = res.echus;
            this.cdr.detectChanges();
          },
          error: () => { this.echusALaDate = null; }
        });
      } else {
        this.echusALaDate = null;
      }
    });

    this.demandeForm.get('dateFin')!.valueChanges.subscribe(() => this.calculerApercu());
    this.demandeForm.get('momentDebut')!.valueChanges.subscribe(() => this.calculerApercu());
    this.demandeForm.get('momentFin')!.valueChanges.subscribe(() => this.calculerApercu());
  }

  // Filtre les types selon la catégorie choisie, et auto-sélectionne le type
  // quand il n'y en a qu'un (DEDUCTIBLE / SANS_SOLDE). Peut être rappelée à tout
  // moment (au chargement des types, ou au changement de catégorie).
  appliquerTypeSelonCategorie() {
    const cat = this.demandeForm.get('categorie')!.value;
    if (!cat) { this.typesFiltres = []; return; }

    this.typesFiltres = this.typesConge.filter(t => t.categorie === cat);

    const ctrlType = this.demandeForm.get('idTypeConge')!;

    if (cat === 'NON_DEDUCTIBLE') {
      // Plusieurs types possibles -> l'utilisateur choisit
      this.afficherChampType = true;
      ctrlType.enable({ emitEvent: false });
    } else {
      // DEDUCTIBLE ou SANS_SOLDE -> un seul type, auto-sélection
      this.afficherChampType = false;
      if (this.typesFiltres.length > 0) {
        const unique = this.typesFiltres[0];
        ctrlType.setValue(unique.id, { emitEvent: false });
        this.typeSelectionne = unique;
      } else {
        // Sécurité : aucun type pour cette catégorie -> on prévient l'utilisateur
        ctrlType.setValue(null, { emitEvent: false });
        this.typeSelectionne = null;
        this.messageService.add({
          severity: 'warn',
          summary: 'Type de congé manquant',
          detail: 'Aucun type de congé n\'est configuré pour cette catégorie. Contactez l\'administrateur.',
          life: 6000
        });
      }
      ctrlType.disable({ emitEvent: false });
    }
  }

  // Désactive les champs de date si l'agent n'a aucun congé échu (déductible),
  // sinon les réactive.
  appliquerBlocageDates() {
    const dd = this.demandeForm.get('dateDebut')!;
    const df = this.demandeForm.get('dateFin')!;
    const md = this.demandeForm.get('momentDebut')!;
    const mf = this.demandeForm.get('momentFin')!;

    if (this.aucunEchus) {
      // On vide et on désactive
      dd.setValue(null, { emitEvent: false });
      df.setValue(null, { emitEvent: false });
      dd.disable({ emitEvent: false });
      df.disable({ emitEvent: false });
      md.disable({ emitEvent: false });
      mf.disable({ emitEvent: false });
      this.apercuJours = null;
    } else {
      dd.enable({ emitEvent: false });
      df.enable({ emitEvent: false });
      md.enable({ emitEvent: false });
      mf.enable({ emitEvent: false });
    }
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

  // ===== RÈGLE DES CONGÉS ÉCHUS =====

  // Congés échus disponibles de l'agent choisi
  get echusDisponibles(): number {
    return this.soldeAgentChoisi ? (this.soldeAgentChoisi.nbCongesEchus ?? 0) : 0;
  }

  // La demande est-elle déductible ?
  get estDeductible(): boolean {
    return this.demandeForm.value.categorie === 'DEDUCTIBLE';
  }

  // Le blocage se fait maintenant à la date de début (via echusALaDate / echusInsuffisants).
  // On ne bloque plus les champs de date à l'avance.
  get aucunEchus(): boolean {
    return false;
  }
   // Blocage : congé déductible mais échus insuffisants À LA DATE DE DÉBUT choisie
  get echusInsuffisants(): boolean {
    if (!this.estDeductible) return false;
    // Tant que la date de début n'est pas choisie, on ne bloque pas
    if (this.echusALaDate === null) return false;
    // Pas de congés échus disponibles à la date de début
    if (this.echusALaDate <= 0) return true;
    // La durée demandée dépasse les échus disponibles à la date de début
    if (this.apercuJours != null && this.apercuJours > this.echusALaDate) return true;
    return false;
  }

  // Message d'alerte à afficher
  get messageEchus(): string {
    if (this.echusDisponibles <= 0) {
      return "Cet agent n'a aucun congé échu disponible : il ne peut pas prendre de congé déductible pour le moment.";
    }
    if (this.apercuJours != null && this.apercuJours > this.echusDisponibles) {
      return `La durée demandée (${this.apercuJours} j) dépasse les congés échus disponibles (${this.echusDisponibles} j).`;
    }
    return '';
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
    // Sécurité : type de congé bien sélectionné (évite idTypeConge = null côté backend)
    if (!this.demandeForm.getRawValue().idTypeConge) {
      this.messageService.add({ severity: 'warn', summary: 'Type de congé manquant', detail: 'Aucun type de congé n\'est sélectionné pour cette catégorie.', life: 5000 });
      return;
    }
    // Règle des congés échus (déductible)
    if (this.echusInsuffisants) {
      this.messageService.add({ severity: 'warn', summary: 'Congés échus insuffisants', detail: this.messageEchus, life: 5000 });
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
    this.soldeAgentChoisi = null;
  }

  private formaterDate(date: any): string {
    const d = new Date(date);
    const an = d.getFullYear();
    const mois = String(d.getMonth() + 1).padStart(2, '0');
    const jour = String(d.getDate()).padStart(2, '0');
    return `${an}-${mois}-${jour}`;
  }
}