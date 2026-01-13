import React, { useState, useEffect } from 'react';
import { Plus, FileText, DollarSign, Users, Download, AlertCircle, CheckCircle, Building2, Trash2, X, Copy, Printer } from 'lucide-react';

const IPMAutomationSystem = () => {
  const [entreprises, setEntreprises] = useState([]);
  const [agents, setAgents] = useState([]);
  const [ordonnances, setOrdonnances] = useState([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedEntreprise, setSelectedEntreprise] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('');
  const [montant, setMontant] = useState('');
  const [typePrestation, setTypePrestation] = useState('');
  const [showAddEntreprise, setShowAddEntreprise] = useState(false);
  const [showAddAgent, setShowAddAgent] = useState(false);
  const [stats, setStats] = useState({ totalEntreprises: 0, totalAgents: 0, remboursements: 0, factures: 0 });
  const [facturePreview, setFacturePreview] = useState(null);
  const [showFactureModal, setShowFactureModal] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const showMessage = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  };

  const loadData = async () => {
    try {
      const entreprisesData = await window.storage.get('ipm_entreprises');
      const agentsData = await window.storage.get('ipm_agents');
      const ordonnancesData = await window.storage.get('ipm_ordonnances');
      
      if (entreprisesData) setEntreprises(JSON.parse(entreprisesData.value));
      if (agentsData) setAgents(JSON.parse(agentsData.value));
      if (ordonnancesData) setOrdonnances(JSON.parse(ordonnancesData.value));
      
      calculateStats(
        entreprisesData ? JSON.parse(entreprisesData.value) : [],
        agentsData ? JSON.parse(agentsData.value) : [], 
        ordonnancesData ? JSON.parse(ordonnancesData.value) : []
      );
    } catch (error) {
      const defaultEntreprises = [
        { id: 'ENT001', nom: 'SARPA LOGISTICS', adresse: 'Dakar, Sénégal', telephone: '33 123 45 67', email: 'contact@sarpa.sn' },
        { id: 'ENT002', nom: 'ABS EXPERTS SARL', adresse: 'Sacré Coeur 3, Dakar', telephone: '33 867 33 28', email: 'contact@abs.sn' },
      ];
      
      const defaultAgents = [
        { matricule: 'SAR001', prenom: 'MAMADOU', nom: 'FALL', entrepriseId: 'ENT001', taux: 70, cotisationSalariale: 10000, cotisationPatronale: 10000, fraisMedicaux: 0, plafondAnnuel: 1000000, dateAdhesion: '2024-01-15' },
        { matricule: 'SAR002', prenom: 'FATOU', nom: 'DIOP', entrepriseId: 'ENT001', taux: 60, cotisationSalariale: 7000, cotisationPatronale: 7000, fraisMedicaux: 0, plafondAnnuel: 1000000, dateAdhesion: '2024-02-20' },
        { matricule: 'ABS001', prenom: 'AMADOU', nom: 'BOKOUM', entrepriseId: 'ENT002', taux: 70, cotisationSalariale: 10000, cotisationPatronale: 10000, fraisMedicaux: 30000, plafondAnnuel: 1000000, dateAdhesion: '2024-01-10' },
        { matricule: 'ABS002', prenom: 'ABDOU LATIF', nom: 'DIAO', entrepriseId: 'ENT002', taux: 70, cotisationSalariale: 10000, cotisationPatronale: 10000, fraisMedicaux: 42305, plafondAnnuel: 1000000, dateAdhesion: '2024-01-10' },
      ];
      
      setEntreprises(defaultEntreprises);
      setAgents(defaultAgents);
      window.storage.set('ipm_entreprises', JSON.stringify(defaultEntreprises));
      window.storage.set('ipm_agents', JSON.stringify(defaultAgents));
      calculateStats(defaultEntreprises, defaultAgents, []);
    }
  };

  const calculateStats = (entreprisesList, agentsList, ordonnancesList) => {
    setStats({
      totalEntreprises: entreprisesList.length,
      totalAgents: agentsList.length,
      remboursements: ordonnancesList.reduce((sum, ord) => sum + (ord.montantRembourse || 0), 0),
      factures: agentsList.reduce((sum, agent) => sum + agent.fraisMedicaux, 0)
    });
  };

  const calculerRemboursement = (montant, taux, agent) => {
    const montantNum = parseFloat(montant);
    const remboursement = (montantNum * taux) / 100;
    const quotePart = montantNum - remboursement;
    const nouveauTotal = agent.fraisMedicaux + quotePart;
    
    return {
      montantTotal: montantNum,
      montantRembourse: remboursement,
      quotePart: quotePart,
      depassementPlafond: nouveauTotal > agent.plafondAnnuel,
      nouveauTotal
    };
  };

  const ajouterEntreprise = (e) => {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const nom = formData.get('nom');
    const adresse = formData.get('adresse');
    const telephone = formData.get('telephone');
    const email = formData.get('email');
    
    if (!nom || !adresse || !telephone || !email) {
      showMessage('❌ Veuillez remplir tous les champs', 'error');
      return;
    }
    
    const nouvelleEntreprise = {
      id: `ENT${String(entreprises.length + 1).padStart(3, '0')}`,
      nom: nom.toUpperCase(),
      adresse: adresse,
      telephone: telephone,
      email: email
    };

    const updatedEntreprises = [...entreprises, nouvelleEntreprise];
    setEntreprises(updatedEntreprises);
    
    window.storage.set('ipm_entreprises', JSON.stringify(updatedEntreprises)).then(() => {
      calculateStats(updatedEntreprises, agents, ordonnances);
      setShowAddEntreprise(false);
      showMessage(`✅ Entreprise "${nouvelleEntreprise.nom}" ajoutée avec succès!`);
      e.target.reset();
    });
  };

  const ajouterAgent = (e) => {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const entrepriseId = formData.get('entreprise');
    const prenom = formData.get('prenom');
    const nom = formData.get('nom');
    const taux = formData.get('taux');
    const cotisationSalariale = formData.get('cotisationSalariale');
    const cotisationPatronale = formData.get('cotisationPatronale');
    
    if (!entrepriseId || !prenom || !nom || !taux || !cotisationSalariale || !cotisationPatronale) {
      showMessage('❌ Veuillez remplir tous les champs obligatoires', 'error');
      return;
    }
    
    const entreprise = entreprises.find(e => e.id === entrepriseId);
    if (!entreprise) {
      showMessage('❌ Entreprise non trouvée', 'error');
      return;
    }
    
    const prefix = entreprise.nom.substring(0, 3).toUpperCase().replace(/\s/g, '');
    const numero = agents.filter(a => a.entrepriseId === entrepriseId).length + 1;
    
    const nouvelAgent = {
      matricule: `${prefix}${String(numero).padStart(3, '0')}`,
      prenom: prenom.toUpperCase(),
      nom: nom.toUpperCase(),
      entrepriseId: entrepriseId,
      taux: parseInt(taux),
      cotisationSalariale: parseInt(cotisationSalariale),
      cotisationPatronale: parseInt(cotisationPatronale),
      fraisMedicaux: 0,
      plafondAnnuel: parseInt(formData.get('plafond') || 1000000),
      dateAdhesion: new Date().toISOString().split('T')[0]
    };

    const updatedAgents = [...agents, nouvelAgent];
    setAgents(updatedAgents);
    
    window.storage.set('ipm_agents', JSON.stringify(updatedAgents)).then(() => {
      calculateStats(entreprises, updatedAgents, ordonnances);
      setShowAddAgent(false);
      showMessage(`✅ Agent ${nouvelAgent.prenom} ${nouvelAgent.nom} ajouté! Matricule: ${nouvelAgent.matricule}`);
      e.target.reset();
    });
  };

  const ajouterOrdonnance = () => {
    if (!selectedAgent || !montant || !typePrestation) {
      showMessage('❌ Veuillez remplir tous les champs', 'error');
      return;
    }

    const agent = agents.find(a => a.matricule === selectedAgent);
    if (!agent) {
      showMessage('❌ Agent non trouvé', 'error');
      return;
    }

    const calcul = calculerRemboursement(montant, agent.taux, agent);
    
    if (calcul.depassementPlafond) {
      const confirmer = window.confirm(`⚠️ ATTENTION: Le plafond annuel de ${agent.plafondAnnuel.toLocaleString()} FCFA sera dépassé (${calcul.nouveauTotal.toLocaleString()} FCFA). Continuer ?`);
      if (!confirmer) return;
    }

    const nouvelleOrdonnance = {
      id: Date.now(),
      date: new Date().toLocaleDateString('fr-FR'),
      matricule: agent.matricule,
      prenom: agent.prenom,
      nom: agent.nom,
      entrepriseId: agent.entrepriseId,
      taux: agent.taux,
      typePrestation,
      ...calcul
    };

    const updatedOrdonnances = [...ordonnances, nouvelleOrdonnance];
    setOrdonnances(updatedOrdonnances);
    window.storage.set('ipm_ordonnances', JSON.stringify(updatedOrdonnances));

    const updatedAgents = agents.map(a => 
      a.matricule === agent.matricule 
        ? { ...a, fraisMedicaux: a.fraisMedicaux + calcul.quotePart }
        : a
    );
    setAgents(updatedAgents);
    window.storage.set('ipm_agents', JSON.stringify(updatedAgents));

    calculateStats(entreprises, updatedAgents, updatedOrdonnances);

    setSelectedAgent('');
    setMontant('');
    setTypePrestation('');
    showMessage(`✅ Ordonnance enregistrée! Remboursement IPM: ${calcul.montantRembourse.toLocaleString()} FCFA | Quote-part: ${calcul.quotePart.toLocaleString()} FCFA`);
  };

  const supprimerEntreprise = (entrepriseId) => {
    const entreprise = entreprises.find(e => e.id === entrepriseId);
    const agentsEntreprise = agents.filter(a => a.entrepriseId === entrepriseId);
    
    if (agentsEntreprise.length > 0) {
      const confirmer = window.confirm(`⚠️ ATTENTION: Cette entreprise a ${agentsEntreprise.length} agent(s). Supprimer l'entreprise supprimera également tous ses agents. Continuer ?`);
      if (!confirmer) return;
    } else {
      const confirmer = window.confirm(`Voulez-vous vraiment supprimer l'entreprise "${entreprise.nom}" ?`);
      if (!confirmer) return;
    }
    
    const updatedEntreprises = entreprises.filter(e => e.id !== entrepriseId);
    const updatedAgents = agents.filter(a => a.entrepriseId !== entrepriseId);
    const updatedOrdonnances = ordonnances.filter(o => o.entrepriseId !== entrepriseId);
    
    setEntreprises(updatedEntreprises);
    setAgents(updatedAgents);
    setOrdonnances(updatedOrdonnances);
    
    window.storage.set('ipm_entreprises', JSON.stringify(updatedEntreprises));
    window.storage.set('ipm_agents', JSON.stringify(updatedAgents));
    window.storage.set('ipm_ordonnances', JSON.stringify(updatedOrdonnances));
    
    calculateStats(updatedEntreprises, updatedAgents, updatedOrdonnances);
    showMessage(`✅ Entreprise "${entreprise.nom}" supprimée`);
  };

  const supprimerAgent = (matricule) => {
    const agent = agents.find(a => a.matricule === matricule);
    const confirmer = window.confirm(`Supprimer l'agent "${agent.prenom} ${agent.nom}" (${matricule}) ?`);
    if (!confirmer) return;
    
    const updatedAgents = agents.filter(a => a.matricule !== matricule);
    const updatedOrdonnances = ordonnances.filter(o => o.matricule !== matricule);
    
    setAgents(updatedAgents);
    setOrdonnances(updatedOrdonnances);
    
    window.storage.set('ipm_agents', JSON.stringify(updatedAgents));
    window.storage.set('ipm_ordonnances', JSON.stringify(updatedOrdonnances));
    
    calculateStats(entreprises, updatedAgents, updatedOrdonnances);
    showMessage(`✅ Agent "${agent.prenom} ${agent.nom}" supprimé`);
  };

  const convertirEnLettres = (nombre) => {
    if (nombre === 0) return 'Zéro';
    if (nombre >= 1000000000) return nombre.toLocaleString();

    const convertirCentaines = (n) => {
      const unites = ['', 'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf'];
      const dizaines = ['', '', 'Vingt', 'Trente', 'Quarante', 'Cinquante', 'Soixante', 'Soixante', 'Quatre-vingt', 'Quatre-vingt'];
      const teens = ['Dix', 'Onze', 'Douze', 'Treize', 'Quatorze', 'Quinze', 'Seize', 'Dix-sept', 'Dix-huit', 'Dix-neuf'];
      
      let resultat = '';
      const centaines = Math.floor(n / 100);
      if (centaines > 0) resultat += (centaines === 1 ? 'Cent ' : unites[centaines] + ' Cent ');
      
      const reste = n % 100;
      if (reste >= 10 && reste < 20) {
        resultat += teens[reste - 10];
      } else {
        const diz = Math.floor(reste / 10);
        const unit = reste % 10;
        if (diz > 0) {
          resultat += dizaines[diz];
          if (diz === 7 || diz === 9) {
            resultat += '-' + (unit === 0 ? 'Dix' : teens[unit]);
          } else {
            if (unit > 0) resultat += (unit === 1 && diz > 1 ? ' et Un' : '-' + unites[unit]);
            else if (diz === 8) resultat += 's';
          }
        } else if (unit > 0) {
          resultat += unites[unit];
        }
      }
      return resultat;
    };

    let resultat = '';
    const millions = Math.floor(nombre / 1000000);
    if (millions > 0) {
      resultat += (millions === 1 ? 'Un Million ' : convertirCentaines(millions) + ' Millions ');
      nombre %= 1000000;
    }

    const milliers = Math.floor(nombre / 1000);
    if (milliers > 0) {
      resultat += (milliers === 1 ? 'Mille ' : convertirCentaines(milliers) + ' Mille ');
      nombre %= 1000;
    }

    if (nombre > 0) resultat += convertirCentaines(nombre);
    return resultat.trim();
  };

  const genererFacture = (entrepriseId) => {
    const entreprise = entreprises.find(e => e.id === entrepriseId);
    if (!entreprise) {
      showMessage('❌ Entreprise non trouvée', 'error');
      return;
    }

    const agentsEntreprise = agents.filter(a => a.entrepriseId === entrepriseId);
    if (agentsEntreprise.length === 0) {
      showMessage('❌ Aucun agent pour cette entreprise', 'error');
      return;
    }

    const maintenant = new Date();
    const mois = maintenant.toLocaleDateString('fr-FR', { month: 'long' }).toUpperCase();
    const annee = maintenant.getFullYear();
    const dateFacture = maintenant.toLocaleDateString('fr-FR');
    const numeroFacture = `ESC/${String(Math.floor(Math.random() * 999999)).padStart(6, '0')}/25/${entreprise.nom.substring(0, 3).toUpperCase().replace(/\s/g, '')}`;

    let factureText = `                        IPM ESCULAPE
                SACRE CŒUR 3 VDN N°157
        Tel : 33 867 33 28 / 77 408 89 37
    Email : manageripm@esculape.sn / ipmesculape@gmail.com

================================================================================
                            FACTURE N°${numeroFacture}
                              ${dateFacture}
                          Période: ${mois} ${annee}
================================================================================

CLIENT:
${entreprise.nom}
${entreprise.adresse}
Tel: ${entreprise.telephone}
Email: ${entreprise.email}

================================================================================
DÉTAIL DE LA FACTURATION:

N°  MATRICULE   PRENOM          NOM             TAUX  Part Sal.  Part Pat.  Frais Méd.
--- ----------  --------------  --------------  ----  ---------  ---------  ----------
`;

    let totalSalariale = 0;
    let totalPatronale = 0;
    let totalFrais = 0;

    agentsEntreprise.forEach((agent, index) => {
      totalSalariale += agent.cotisationSalariale;
      totalPatronale += agent.cotisationPatronale;
      totalFrais += agent.fraisMedicaux;
      
      factureText += `${String(index + 1).padEnd(3)} ${agent.matricule.padEnd(11)} ${agent.prenom.substring(0, 14).padEnd(15)} ${agent.nom.substring(0, 14).padEnd(15)} ${(agent.taux + '%').padEnd(5)} ${agent.cotisationSalariale.toLocaleString().padStart(9)}  ${agent.cotisationPatronale.toLocaleString().padStart(9)}  ${agent.fraisMedicaux.toLocaleString().padStart(10)}\n`;
    });

    const montantTotal = totalSalariale + totalPatronale + totalFrais;
    const montantEnLettres = convertirEnLettres(montantTotal);

    factureText += `
================================================================================
                                              TOTAL
    Part Salariale  : ${totalSalariale.toLocaleString().padStart(15)} FCFA
    Part Patronale  : ${totalPatronale.toLocaleString().padStart(15)} FCFA
    Frais Médicaux  : ${totalFrais.toLocaleString().padStart(15)} FCFA
                      --------------------
    MONTANT TOTAL   : ${montantTotal.toLocaleString().padStart(15)} FCFA

================================================================================
Arrêter la présente facture à la somme de:
    ${montantEnLettres} Francs CFA

================================================================================
MODALITÉS DE PAIEMENT:
    - Date limite: 10 du mois suivant
    - Mode: Virement bancaire ou Chèque
    
DÉTAILS BANCAIRES IPM ESCULAPE:
    - Banque: [Votre banque]
    - RIB: [Votre RIB]

================================================================================
Nombre total d'agents: ${agentsEntreprise.length}

Contact: IPM ESCULAPE - 33 867 33 28 / manageripm@esculape.sn

                                                    Le Gérant
                                                    IPM ESCULAPE

================================================================================
                    Document généré le ${dateFacture}
================================================================================
`;

    setFacturePreview({
      texte: factureText,
      nomFichier: `Facture_${entreprise.nom.replace(/\s/g, '_')}_${mois}_${annee}.txt`,
      entreprise: entreprise.nom,
      montantTotal: montantTotal
    });
    setShowFactureModal(true);
  };

  const copierFacture = () => {
    if (!facturePreview) return;
    navigator.clipboard.writeText(facturePreview.texte).then(() => {
      showMessage('✅ Facture copiée! Collez avec Ctrl+V');
    }).catch(() => {
      showMessage('❌ Erreur de copie', 'error');
    });
  };

  const imprimerFacture = () => {
    if (!facturePreview) return;
    try {
      const printWindow = window.open('', '_blank', 'width=800,height=600');
      if (!printWindow) {
        showMessage('❌ Impossible d\'ouvrir la fenêtre d\'impression', 'error');
        return;
      }
      
      printWindow.document.write(`<html><head><title>Facture IPM - ${facturePreview.entreprise}</title><style>body {font-family: "Courier New", monospace; white-space: pre; font-size: 12px; margin: 20px;} @media print {body {margin: 0;}}</style></head><body>${facturePreview.texte}</body></html>`);
      printWindow.document.close();
      setTimeout(() => { printWindow.focus(); printWindow.print(); }, 250);
      showMessage('✅ Fenêtre d\'impression ouverte!');
    } catch (error) {
      showMessage('❌ Erreur d\'impression', 'error');
    }
  };

  const agentsFiltres = selectedEntreprise ? agents.filter(a => a.entrepriseId === selectedEntreprise) : agents;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {message && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-lg shadow-lg ${message.type === 'success' ? 'bg-green-600' : 'bg-red-600'} text-white max-w-md`}>
          <div className="flex items-start gap-2">
            <span className="flex-1">{message.text}</span>
            <button onClick={() => setMessage(null)} className="text-white hover:text-gray-200"><X size={18} /></button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-indigo-900 mb-2">IPM ESCULAPE - Système Multi-Entreprises</h1>
          <p className="text-gray-600">Gestion automatisée des remboursements médicaux</p>
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {['dashboard', 'entreprises', 'agents', 'ordonnances'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`px-6 py-3 rounded-lg font-semibold transition whitespace-nowrap ${activeTab === tab ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700 hover:bg-indigo-50'}`}>
              {tab === 'dashboard' && <><DollarSign className="inline mr-2" size={20} />Tableau de bord</>}
              {tab === 'entreprises' && <><Building2 className="inline mr-2" size={20} />Entreprises ({entreprises.length})</>}
              {tab === 'agents' && <><Users className="inline mr-2" size={20} />Agents ({agents.length})</>}
              {tab === 'ordonnances' && <><FileText className="inline mr-2" size={20} />Ordonnances ({ordonnances.length})</>}
            </button>
          ))}
        </div>

        {activeTab === 'dashboard' && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
                <Building2 size={32} className="mb-2" />
                <h3 className="text-lg font-semibold">Entreprises</h3>
                <p className="text-3xl font-bold">{stats.totalEntreprises}</p>
              </div>
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
                <Users size={32} className="mb-2" />
                <h3 className="text-lg font-semibold">Total Agents</h3>
                <p className="text-3xl font-bold">{stats.totalAgents}</p>
              </div>
              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
                <CheckCircle size={32} className="mb-2" />
                <h3 className="text-lg font-semibold">Remboursements</h3>
                <p className="text-2xl font-bold">{stats.remboursements.toLocaleString()} FCFA</p>
              </div>
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-lg p-6 text-white">
                <FileText size={32} className="mb-2" />
                <h3 className="text-lg font-semibold">Frais Médicaux</h3>
                <p className="text-2xl font-bold">{stats.factures.toLocaleString()} FCFA</p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">🧾 Facturation par Entreprise</h2>
              <div className="space-y-4">
                {entreprises.length === 0 ? (
                  <div className="text-center py-12">
                    <Building2 size={48} className="mx-auto mb-4 text-gray-300" />
                    <p className="text-lg font-semibold mb-2">Aucune entreprise</p>
                    <button onClick={() => setActiveTab('entreprises')} className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700">
                      <Plus className="inline mr-2" size={20} />Ajouter une entreprise
                    </button>
                  </div>
                ) : (
                  entreprises.map(entreprise => {
                    const agentsEntreprise = agents.filter(a => a.entrepriseId === entreprise.id);
                    const totalCotisations = agentsEntreprise.reduce((sum, a) => sum + a.cotisationSalariale + a.cotisationPatronale, 0);
                    const totalFraisMedicaux = agentsEntreprise.reduce((sum, a) => sum + a.fraisMedicaux, 0);
                    const montantTotal = totalCotisations + totalFraisMedicaux;
                    
                    return (
                      <div key={entreprise.id} className="border-2 border-gray-200 rounded-lg p-6 hover:border-indigo-300 transition">
                        <div className="flex justify-between items-start flex-wrap gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Building2 size={24} className="text-indigo-600" />
                              <h3 className="text-xl font-bold text-gray-800">{entreprise.nom}</h3>
                            </div>
                            <p className="text-sm text-gray-600 mb-3">{agentsEntreprise.length} agent(s)</p>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <div className="bg-blue-50 px-3 py-2 rounded">
                                <p className="text-gray-600">Cotisations</p>
                                <p className="font-bold text-blue-700">{totalCotisations.toLocaleString()} FCFA</p>
                              </div>
                              <div className="bg-orange-50 px-3 py-2 rounded">
                                <p className="text-gray-600">Frais médicaux</p>
                                <p className="font-bold text-orange-700">{totalFraisMedicaux.toLocaleString()} FCFA</p>
                              </div>
                            </div>
                            <div className="mt-3 pt-3 border-t">
                              <p className="text-lg font-bold text-indigo-600">Total: {montantTotal.toLocaleString()} FCFA</p>
                            </div>
                          </div>
                          <button onClick={() => genererFacture(entreprise.id)} disabled={agentsEntreprise.length === 0} className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:bg-gray-400">
                            <FileText className="inline mr-2" size={16} />Générer Facture
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'entreprises' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">🏢 Gestion des Entreprises</h2>
              <button type="button" onClick={() => setShowAddEntreprise(!showAddEntreprise)} className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700">
                <Plus className="inline mr-2" size={20} />{showAddEntreprise ? 'Annuler' : 'Nouvelle Entreprise'}
              </button>
            </div>

            {showAddEntreprise && (
              <form onSubmit={ajouterEntreprise} className="bg-indigo-50 border-2 border-indigo-200 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-semibold text-indigo-900 mb-4">Ajouter une entreprise</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div><label className="block text-sm font-semibold mb-2">Nom *</label><input name="nom" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" /></div>
                  <div><label className="block text-sm font-semibold mb-2">Téléphone *</label><input name="telephone" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" /></div>
                  <div><label className="block text-sm font-semibold mb-2">Adresse *</label><input name="adresse" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" /></div>
                  <div><label className="block text-sm font-semibold mb-2">Email *</label><input name="email" type="email" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" /></div>
                </div>
                <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700"><CheckCircle className="inline mr-2" size={18} />Enregistrer</button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {entreprises.map(entreprise => (
                <div key={entreprise.id} className="border-2 border-gray-200 rounded-lg p-6 hover:border-indigo-300 transition">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center flex-1">
                      <Building2 size={32} className="text-indigo-600 mr-3" />
                      <div><h3 className="text-xl font-bold">{entreprise.nom}</h3><p className="text-sm text-gray-500">{entreprise.id}</p></div>
                    </div>
                    <button onClick={() => supprimerEntreprise(entreprise.id)} className="bg-red-500 text-white p-2 rounded-lg hover:bg-red-600"><Trash2 size={18} /></button>
                  </div>
                  <div className="space-y-2 text-sm mb-4">
                    <p>📍 {entreprise.adresse}</p>
                    <p>📞 {entreprise.telephone}</p>
                    <p>✉️ {entreprise.email}</p>
                  </div>
                  <div className="border-t pt-4"><p className="text-lg font-semibold text-indigo-600">{agents.filter(a => a.entrepriseId === entreprise.id).length} agent(s)</p></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'agents' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">👥 Gestion des Agents</h2>
              <button type="button" onClick={() => setShowAddAgent(!showAddAgent)} className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700">
                <Plus className="inline mr-2" size={20} />{showAddAgent ? 'Annuler' : 'Nouvel Agent'}
              </button>
            </div>

            {showAddAgent && (
              <form onSubmit={ajouterAgent} className="bg-indigo-50 border-2 border-indigo-200 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-semibold text-indigo-900 mb-4">Ajouter un agent</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div><label className="block text-sm font-semibold mb-2">Entreprise *</label><select name="entreprise" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"><option value="">Sélectionner</option>{entreprises.map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}</select></div>
                  <div><label className="block text-sm font-semibold mb-2">Prénom *</label><input name="prenom" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" /></div>
                  <div><label className="block text-sm font-semibold mb-2">Nom *</label><input name="nom" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" /></div>
                  <div><label className="block text-sm font-semibold mb-2">Taux *</label><select name="taux" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"><option value="">Sélectionner</option><option value="50">50%</option><option value="60">60%</option><option value="70">70%</option><option value="80">80%</option></select></div>
                  <div><label className="block text-sm font-semibold mb-2">Cotisation Salariale *</label><input name="cotisationSalariale" type="number" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" /></div>
                  <div><label className="block text-sm font-semibold mb-2">Cotisation Patronale *</label><input name="cotisationPatronale" type="number" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" /></div>
                  <div><label className="block text-sm font-semibold mb-2">Plafond Annuel</label><input name="plafond" type="number" defaultValue="1000000" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" /></div>
                </div>
                <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700"><CheckCircle className="inline mr-2" size={18} />Enregistrer</button>
              </form>
            )}

            <div className="mb-4"><label className="block text-sm font-semibold mb-2">Filtrer</label><select value={selectedEntreprise} onChange={(e) => setSelectedEntreprise(e.target.value)} className="w-full md:w-1/3 px-4 py-2 border rounded-lg"><option value="">Toutes</option>{entreprises.map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}</select></div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Matricule</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Entreprise</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Prénom</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Nom</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Taux</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Cotis. Sal.</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Cotis. Pat.</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Frais Méd.</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {agentsFiltres.length === 0 ? (
                    <tr><td colSpan="9" className="px-4 py-8 text-center text-gray-500">Aucun agent</td></tr>
                  ) : (
                    agentsFiltres.map(agent => {
                      const entreprise = entreprises.find(e => e.id === agent.entrepriseId);
                      return (
                        <tr key={agent.matricule} className="border-t hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm font-mono font-semibold">{agent.matricule}</td>
                          <td className="px-4 py-3 text-sm">{entreprise?.nom}</td>
                          <td className="px-4 py-3 text-sm">{agent.prenom}</td>
                          <td className="px-4 py-3 text-sm">{agent.nom}</td>
                          <td className="px-4 py-3 text-center"><span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded font-semibold">{agent.taux}%</span></td>
                          <td className="px-4 py-3 text-sm text-right">{agent.cotisationSalariale.toLocaleString()}</td>
                          <td className="px-4 py-3 text-sm text-right">{agent.cotisationPatronale.toLocaleString()}</td>
                          <td className="px-4 py-3 text-sm text-right font-semibold text-orange-600">{agent.fraisMedicaux.toLocaleString()}</td>
                          <td className="px-4 py-3 text-center"><button onClick={() => supprimerAgent(agent.matricule)} className="bg-red-500 text-white p-2 rounded hover:bg-red-600"><Trash2 size={16} /></button></td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'ordonnances' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold mb-6">📋 Traitement des Ordonnances</h2>
            
            <div className="bg-indigo-50 border-2 border-indigo-200 rounded-lg p-6 mb-6">
              <h3 className="text-lg font-semibold text-indigo-900 mb-4">Nouvelle Ordonnance</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div><label className="block text-sm font-semibold mb-2">Entreprise *</label><select value={selectedEntreprise} onChange={(e) => { setSelectedEntreprise(e.target.value); setSelectedAgent(''); }} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"><option value="">Sélectionner</option>{entreprises.map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}</select></div>
                <div><label className="block text-sm font-semibold mb-2">Agent *</label><select value={selectedAgent} onChange={(e) => setSelectedAgent(e.target.value)} disabled={!selectedEntreprise} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:bg-gray-100"><option value="">Sélectionner</option>{agentsFiltres.map(agent => <option key={agent.matricule} value={agent.matricule}>{agent.matricule} - {agent.prenom} {agent.nom} ({agent.taux}%)</option>)}</select></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div><label className="block text-sm font-semibold mb-2">Type *</label><select value={typePrestation} onChange={(e) => setTypePrestation(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"><option value="">Sélectionner</option><option value="Actes médicaux">Actes médicaux</option><option value="Pharmacie">Pharmacie</option><option value="Hospitalisation">Hospitalisation</option><option value="Analyses">Analyses</option><option value="Radiographie">Radiographie</option><option value="Accouchement">Accouchement</option></select></div>
                <div><label className="block text-sm font-semibold mb-2">Montant (FCFA) *</label><input type="number" value={montant} onChange={(e) => setMontant(e.target.value)} placeholder="50000" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none" /></div>
              </div>

              {selectedAgent && montant && (() => {
                const agent = agents.find(a => a.matricule === selectedAgent);
                if (!agent) return null;
                const calcul = calculerRemboursement(montant, agent.taux, agent);
                return (
                  <div className="bg-white rounded-lg p-4 mb-4 border-2 border-indigo-300">
                    <h4 className="font-semibold text-indigo-900 mb-3 flex items-center"><CheckCircle size={20} className="mr-2" />Calcul Automatique</h4>
                    <div className="space-y-2 text-sm">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-blue-50 p-2 rounded"><p className="text-xs text-gray-600">Agent</p><p className="font-bold">{agent.prenom} {agent.nom}</p></div>
                        <div className="bg-blue-50 p-2 rounded"><p className="text-xs text-gray-600">Taux IPM</p><p className="font-bold">{agent.taux}%</p></div>
                      </div>
                      <div className="border-t pt-2">
                        <div className="bg-green-50 p-3 rounded mb-2"><p className="text-xs text-gray-600">Remboursement IPM</p><p className="font-bold text-green-600 text-xl">{calcul.montantRembourse.toLocaleString()} FCFA</p></div>
                        <div className="bg-orange-50 p-3 rounded"><p className="text-xs text-gray-600">Quote-part agent</p><p className="font-bold text-orange-600 text-xl">{calcul.quotePart.toLocaleString()} FCFA</p></div>
                      </div>
                      {calcul.depassementPlafond && <div className="bg-red-50 border border-red-200 p-3 rounded flex items-center"><AlertCircle size={20} className="text-red-600 mr-2" /><p className="text-red-600 font-bold text-sm">Dépassement plafond {agent.plafondAnnuel.toLocaleString()} FCFA!</p></div>}
                    </div>
                  </div>
                );
              })()}

              <button onClick={ajouterOrdonnance} className="w-full bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700"><CheckCircle className="inline mr-2" size={20} />Enregistrer</button>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">📜 Historique</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Entreprise</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Agent</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Type</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Montant</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Remboursé</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Quote-part</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordonnances.length === 0 ? (
                      <tr><td colSpan="7" className="px-4 py-12 text-center"><FileText size={48} className="mx-auto mb-2 text-gray-300" /><p>Aucune ordonnance</p></td></tr>
                    ) : (
                      ordonnances.map(ord => {
                        const entreprise = entreprises.find(e => e.id === ord.entrepriseId);
                        return (
                          <tr key={ord.id} className="border-t hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm">{ord.date}</td>
                            <td className="px-4 py-3 text-sm">{entreprise?.nom}</td>
                            <td className="px-4 py-3 text-sm">{ord.prenom} {ord.nom}</td>
                            <td className="px-4 py-3 text-sm">{ord.typePrestation}</td>
                            <td className="px-4 py-3 text-sm text-right font-semibold">{ord.montantTotal.toLocaleString()}</td>
                            <td className="px-4 py-3 text-sm text-right text-green-600 font-semibold">{ord.montantRembourse.toLocaleString()}</td>
                            <td className="px-4 py-3 text-sm text-right text-orange-600 font-semibold">{ord.quotePart.toLocaleString()}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {showFactureModal && facturePreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="bg-indigo-600 text-white p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold flex items-center"><FileText className="mr-2" size={24} />Prévisualisation Facture</h2>
              <button onClick={() => setShowFactureModal(false)} className="text-white hover:text-gray-200 text-2xl font-bold"><X size={28} /></button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 bg-gray-50">
              <div className="bg-white p-6 rounded-lg border shadow-sm">
                <pre className="text-xs font-mono whitespace-pre overflow-x-auto">{facturePreview.texte}</pre>
              </div>
            </div>
            
            <div className="bg-gray-100 p-4 border-t">
              <div className="flex justify-between items-center flex-wrap gap-4 mb-3">
                <div className="text-sm">
                  <p className="font-semibold text-lg">{facturePreview.entreprise}</p>
                  <p className="text-indigo-600 font-bold">Total: {facturePreview.montantTotal.toLocaleString()} FCFA</p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button onClick={copierFacture} className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 flex items-center"><Copy className="mr-2" size={18} />Copier</button>
                  <button onClick={imprimerFacture} className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 flex items-center"><Printer className="mr-2" size={18} />Imprimer/PDF</button>
                  <button onClick={() => {
                    const dataStr = "data:text/plain;charset=utf-8," + encodeURIComponent(facturePreview.texte);
                    const downloadAnchorNode = document.createElement('a');
                    downloadAnchorNode.setAttribute("href", dataStr);
                    downloadAnchorNode.setAttribute("download", facturePreview.nomFichier);
                    document.body.appendChild(downloadAnchorNode);
                    downloadAnchorNode.click();
                    downloadAnchorNode.remove();
                    showMessage('✅ Facture téléchargée');
                  }} className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 flex items-center"><Download className="mr-2" size={18} />Télécharger</button>
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-800">
                <p className="font-semibold mb-1">💡 Options:</p>
                <p><strong>Copier:</strong> Coller dans Word/Email</p>
                <p><strong>Imprimer/PDF:</strong> "Enregistrer en PDF" dans la fenêtre d'impression</p>
                <p><strong>Télécharger:</strong> Fichier .txt direct</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IPMAutomationSystem;