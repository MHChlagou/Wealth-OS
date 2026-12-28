/** French text, keyed by the English source text. Keep every {placeholder} from the key. */
export const FR = {
  // Navigation and shell
  Wealth: 'Patrimoine',
  System: 'Système',
  'Recurring payments': 'Paiements récurrents',
  'Trading lab': 'Labo de trading',
  'Market journal': 'Journal de marché',
  'Main navigation': 'Navigation principale',
  Shortcuts: 'Raccourcis',
  'Skip to content': 'Aller au contenu',
  Home: 'Accueil',
  Close: 'Fermer',
  Delete: 'Supprimer',
  'Replace all data': 'Remplacer toutes les données',
  'Replace data?': 'Remplacer les données ?',
  'Delete everything?': 'Tout supprimer ?',
  'Delete everything': 'Tout supprimer',
  'Check the required fields, amounts and dates.':
    'Vérifie les champs obligatoires, les montants et les dates.',
  'No matching transactions': 'Aucune transaction correspondante',
  'Try another word, or clear the search.': 'Essaie un autre mot ou efface la recherche.',
  'Show {count} more': 'Afficher {count} de plus',
  'Clear search': 'Effacer la recherche',
  'No transactions this month': 'Aucune transaction ce mois-ci',
  'Missing symbol on CSV row {row}': 'Symbole manquant à la ligne {row} du CSV',
  'That value cannot be saved. Check the amounts and dates.':
    'Cette valeur ne peut pas être enregistrée. Vérifie les montants et les dates.',
  'Enter a valid date.': 'Saisis une date valide.',
  'Previous month': 'Mois précédent',
  'Next month': 'Mois suivant',
  'Nothing here yet': 'Rien pour le moment',

  'My account': 'Mon compte',
  // Notices and confirmations
  'Storage unavailable or full. Export a backup immediately.':
    'Stockage indisponible ou plein. Exporte une sauvegarde immédiatement.',
  'Record saved.': 'Enregistrement ajouté.',
  'Replace all current Wealth OS records with this backup? Export first if needed.':
    'Remplacer toutes les données Wealth OS actuelles par cette sauvegarde ? Exporte-les d’abord si nécessaire.',
  'Backup imported.': 'Sauvegarde importée.',
  'Import failed.': 'Échec de l’import.',
  'Import Reserve data and replace the current Wealth OS dataset? Export your current data first.':
    'Importer les données Reserve et remplacer les données Wealth OS actuelles ? Exporte d’abord tes données actuelles.',
  'Reserve backup imported. Review the imported records and totals.':
    'Sauvegarde Reserve importée. Vérifie les enregistrements et les totaux importés.',
  'Reserve import failed.': 'Échec de l’import Reserve.',
  'CSV exceeds 10 MB': 'Le fichier CSV dépasse 10 Mo',
  'Required headers: date,kind,amount,description. Optional: category,account,currency.':
    'En-têtes obligatoires : date,kind,amount,description. Facultatifs : category,account,currency.',
  'Required CSV headers: date,symbol,side,pnl. Optional: strategy,fees,currency,environment.':
    'En-têtes CSV obligatoires : date,symbol,side,pnl. Facultatifs : strategy,fees,currency,environment.',
  'Invalid date or amount on CSV row {row}': 'Date ou montant invalide à la ligne CSV {row}',
  'Invalid kind, currency or description on CSV row {row}':
    'Type, devise ou description invalide à la ligne CSV {row}',
  'Invalid side, currency or environment on CSV row {row}':
    'Sens, devise ou environnement invalide à la ligne CSV {row}',
  'Amount is below the smallest {currency} unit on CSV row {row}':
    'Montant inférieur à la plus petite unité {currency} à la ligne CSV {row}',
  'No new transactions to import (all rows were duplicates).':
    'Aucune nouvelle transaction à importer (toutes les lignes sont des doublons).',
  '{count} {count:transaction|transactions} imported.':
    '{count} {count:transaction importée|transactions importées}.',
  'Transaction CSV import failed.': 'Échec de l’import CSV des transactions.',
  'No trade rows found.': 'Aucune ligne de trade trouvée.',
  'No new trades to import (all rows were duplicates).':
    'Aucun nouveau trade à importer (toutes les lignes sont des doublons).',
  '{count} {count:trade|trades} imported.': '{count} {count:trade importé|trades importés}.',
  'CSV import failed.': 'Échec de l’import CSV.',
  'Encrypted backup downloaded. Keep the password safe; it cannot be recovered.':
    'Sauvegarde chiffrée téléchargée. Conserve bien le mot de passe : il est impossible de le récupérer.',
  'Replace the current Wealth OS dataset with this encrypted backup? Export your current data first.':
    'Remplacer les données Wealth OS actuelles par cette sauvegarde chiffrée ? Exporte d’abord tes données actuelles.',
  'Encrypted backup imported.': 'Sauvegarde chiffrée importée.',
  'Permanently delete all local Wealth OS data? Export a backup first.':
    'Supprimer définitivement toutes les données locales de Wealth OS ? Exporte d’abord une sauvegarde.',

  // Import and backup errors
  'The file is not valid JSON.': 'Le fichier n’est pas un JSON valide.',
  'The backup contains invalid data ({detail})': 'La sauvegarde contient des données invalides ({detail})',
  'Amount must be finite': 'Le montant doit être un nombre fini',
  'Invalid backup object': 'Sauvegarde invalide',
  'Unsupported backup schema version': 'Version de sauvegarde non prise en charge',
  'Backup exceeds 10 MB': 'La sauvegarde dépasse 10 Mo',
  'Reserve backup exceeds 10 MB': 'La sauvegarde Reserve dépasse 10 Mo',
  'Unsupported Reserve backup version': 'Version de sauvegarde Reserve non prise en charge',
  'This does not look like a supported Reserve backup':
    'Ce fichier ne ressemble pas à une sauvegarde Reserve prise en charge',
  'Unclosed quoted CSV field': 'Champ CSV entre guillemets non fermé',
  'No preserved recovery snapshot is available': 'Aucune donnée de récupération n’est disponible',
  'Use a backup password with at least 12 characters':
    'Utilise un mot de passe de sauvegarde d’au moins 12 caractères',
  'Secure Web Crypto is unavailable in this browser context':
    'Le chiffrement Web Crypto n’est pas disponible dans ce navigateur',
  'Encrypted backup exceeds the 10 MB safety limit': 'La sauvegarde chiffrée dépasse la limite de 10 Mo',
  'Backup password must contain at least 12 characters':
    'Le mot de passe de sauvegarde doit contenir au moins 12 caractères',
  'Unsupported or malformed encrypted backup': 'Sauvegarde chiffrée non prise en charge ou mal formée',
  'Encrypted backup integrity check failed': 'Échec du contrôle d’intégrité de la sauvegarde chiffrée',
  'Incorrect password or damaged encrypted backup':
    'Mot de passe incorrect ou sauvegarde chiffrée endommagée',

  // Overview
  'Net worth': 'Patrimoine net',
  '{count} {count:valuation is|valuations are} older than 30 days.':
    '{count} {count:évaluation date|évaluations datent} de plus de 30 jours.',
  '{count} {count:valuation date is|valuation dates are} in the future.':
    '{count} {count:date d’évaluation est|dates d’évaluation sont} dans le futur.',
  'Net worth history in {currency}, {count} {count:amount|amounts} kept':
    'Historique du patrimoine net en {currency}, {count} {count:montant gardé|montants gardés}',
  'Assets {assets} · Liabilities {liabilities}': 'Actifs {assets} · Passifs {liabilities}',
  Deadline: 'Échéance',
  'Monthly cash flow': 'Flux de trésorerie du mois',
  Income: 'Revenus',
  Expenses: 'Dépenses',
  'Recent activity': 'Activité récente',
  'No activity recorded': 'Aucune activité enregistrée',

  // Cash flow
  'Import CSV': 'Importer un CSV',
  'Add transaction': 'Ajouter une transaction',
  'Net cash flow': 'Flux net',
  Transactions: 'Transactions',
  '{count} {count:record|records}': '{count} {count:ligne|lignes}',
  'Search…': 'Rechercher…',
  Date: 'Date',
  Description: 'Description',
  Category: 'Catégorie',
  Account: 'Compte',
  Type: 'Type',
  Amount: 'Montant',
  'Transfers are excluded from income and expense totals to avoid double counting.':
    'Les virements sont exclus des totaux de revenus et de dépenses pour éviter un double comptage.',

  // Budgets
  'of {amount}': 'sur {amount}',
  '{percent} used': '{percent} utilisés',
  '{amount} over': '{amount} de dépassement',
  '{amount} remaining': '{amount} restants',
  'No budgets yet': 'Aucun budget pour le moment',

  // Assets and liabilities
  Assets: 'Actifs',
  'Add asset': 'Ajouter un actif',
  Class: 'Classe',
  Quantity: 'Quantité',
  'Cost basis': 'Prix de revient',
  'Unrealized P/L': 'Plus-value latente',
  Valuation: 'Évaluation',
  'Goal eligible': 'Compte pour l’objectif',
  Yes: 'Oui',
  No: 'Non',
  'Add liability': 'Ajouter un passif',
  Liability: 'Passif',
  Balance: 'Solde',
  Updated: 'Mis à jour',
  'Currencies are not converted or combined. Asset values are manual and may be stale.':
    'Les devises ne sont ni converties ni additionnées. Les valeurs des actifs sont manuelles et peuvent être périmées.',

  // Trading
  'Research & validation environment': 'Environnement de recherche et de validation',
  'Analytics only. No broker connection or order execution.':
    'Analyse uniquement. Aucune connexion à un courtier ni passage d’ordre.',
  'READ ONLY': 'LECTURE SEULE',
  'Trades recorded': 'Trades enregistrés',
  'Win rate': 'Taux de réussite',
  'Net P/L after fees': 'Résultat net après frais',
  'Profit factor': 'Facteur de profit',
  'Cumulative P/L': 'Résultat cumulé',
  'Imported trade results, not account balance': 'Résultats des trades importés, pas le solde du compte',
  'Performance metrics': 'Indicateurs de performance',
  'Based on closed trades and recorded fees': 'Basés sur les trades clôturés et les frais enregistrés',
  'Gross profit': 'Gains bruts',
  'Gross loss': 'Pertes brutes',
  'Expectancy / trade': 'Espérance / trade',
  'Average win': 'Gain moyen',
  'Average loss': 'Perte moyenne',
  'Max observed drawdown': 'Drawdown maximal observé',
  'Wins / losses': 'Gagnants / perdants',
  'Strategy breakdown': 'Détail par stratégie',
  'Grouped by strategy': 'Regroupé par stratégie',
  Strategy: 'Stratégie',
  Trades: 'Trades',
  'Net P/L': 'Résultat net',
  'Results shown': 'Résultats affichés',
  'Real, paper and backtest results are never added together.':
    'Les résultats réels, simulés et de backtest ne sont jamais additionnés.',
  'Trade journal': 'Journal des trades',
  'Backtest, paper and live results are labelled separately.':
    'Les résultats de backtest, de simulation et réels sont identifiés séparément.',
  'Add trade': 'Ajouter un trade',
  Symbol: 'Symbole',
  Side: 'Sens',
  Environment: 'Environnement',
  'Past performance does not predict future results. Backtests can be overfit. Do not use win rate or profit factor alone as proof of a durable edge.':
    'Les performances passées ne préjugent pas des résultats futurs. Un backtest peut être surajusté. Le taux de réussite ou le facteur de profit seuls ne prouvent pas un avantage durable.',
  'No trade history': 'Aucun historique de trades',
  'Import a CSV or add a closed trade.': 'Importe un CSV ou ajoute un trade clôturé.',
  'Cumulative profit and loss': 'Gains et pertes cumulés',

  // Position sizing
  'Position sizing calculator': 'Calculateur de taille de position',
  'Manual risk estimate · no order execution': 'Estimation manuelle du risque · aucun passage d’ordre',
  'Account equity': 'Capital du compte',
  'Risk per trade (%)': 'Risque par trade (%)',
  'Stop distance (price units)': 'Distance du stop (unités de prix)',
  'e.g. 0.0020': 'ex. 0,0020',
  'Value per 1 price unit / 1 position unit': 'Valeur pour 1 unité de prix / 1 unité de position',
  'Enter contract-specific value': 'Saisis la valeur propre au contrat',
  'Planned loss at stop': 'Perte prévue au stop',
  'Loss per position unit': 'Perte par unité de position',
  'Estimated position size': 'Taille de position estimée',
  '{size} units': '{size} unités',
  'Enter positive values for all fields. The calculator does not fetch contract specifications or pip values.':
    'Saisis des valeurs positives dans tous les champs. Le calculateur ne récupère ni les spécifications des contrats ni la valeur des pips.',
  'Estimates exclude spread, commissions, slippage, gaps and execution differences. Actual losses can exceed the planned amount. Verify contract specifications with your broker.':
    'Les estimations excluent le spread, les commissions, le slippage, les gaps et les écarts d’exécution. Les pertes réelles peuvent dépasser le montant prévu. Vérifie les spécifications du contrat auprès de ton courtier.',

  // Market journal
  'Market hypotheses': 'Hypothèses de marché',
  'No live prices, news feed, calendar or signals are connected.':
    'Aucun cours en direct, flux d’actualités, calendrier ou signal n’est connecté.',
  'New note': 'Nouvelle note',
  'Your market journal is empty': 'Ton journal de marché est vide',
  'Record a hypothesis, evidence, source and invalidation condition.':
    'Note une hypothèse, des preuves, une source et une condition d’invalidation.',
  'Record provider, timestamp and timezone in each note. This journal does not imply live market data.':
    'Indique le fournisseur, l’horodatage et le fuseau horaire dans chaque note. Ce journal ne contient pas de données de marché en direct.',

  // Settings
  Preferences: 'Préférences',
  'Name, currency, language and timezone are in My account.':
    'Le nom, la devise, la langue et le fuseau horaire se trouvent dans Mon compte.',
  'Display name': 'Nom affiché',
  'Primary currency': 'Devise principale',
  Language: 'Langue',
  Appearance: 'Apparence',
  Light: 'Clair',
  Dark: 'Sombre',
  'Goal currency (amounts are not converted)': 'Devise de l’objectif (montants non convertis)',
  'Target amount': 'Montant cible',
  'Backup & portability': 'Sauvegarde et portabilité',
  'Export JSON backup': 'Exporter une sauvegarde JSON',
  'Import Wealth OS backup': 'Importer une sauvegarde Wealth OS',
  'Import Reserve backup': 'Importer une sauvegarde Reserve',
  'Export encrypted backup': 'Exporter une sauvegarde chiffrée',
  'Import encrypted backup': 'Importer une sauvegarde chiffrée',
  'Download preserved recovery data': 'Télécharger les données de récupération conservées',
  'Backups contain sensitive data. Store them encrypted. Import replaces the current dataset after confirmation.':
    'Les sauvegardes contiennent des données sensibles. Conserve-les chiffrées. L’import remplace les données actuelles après confirmation.',
  'Privacy & security': 'Confidentialité et sécurité',
  'Local-first by design': 'Local par conception',
  'No bank credentials': 'Aucun identifiant bancaire',
  'No online banking passwords are requested.': 'Aucun mot de passe bancaire n’est demandé.',
  'No broker connection': 'Aucune connexion à un courtier',
  'No broker APIs or live orders.': 'Aucune API de courtier ni ordre réel.',
  'Back up regularly': 'Sauvegarde régulièrement',
  'Browser storage can be cleared.': 'Le stockage du navigateur peut être effacé.',
  'No remote sync': 'Aucune synchronisation distante',
  'Records stay in this browser.': 'Les données restent dans ce navigateur.',
  'Danger zone': 'Zone de danger',
  'This action cannot be undone': 'Cette action est irréversible',
  'Delete all local data': 'Supprimer toutes les données locales',

  'Your local profile': 'Ton profil local',
  'Personal workspace · stored on this device': 'Espace personnel · stocké sur cet appareil',
  'Email (optional)': 'E-mail (facultatif)',
  'Country / region': 'Pays / région',
  Timezone: 'Fuseau horaire',
  'Decides which day counts as today.': 'Détermine quel jour est considéré comme aujourd’hui.',
  'Workspace identity': 'Identité de l’espace',
  'Preferences used across your financial workspace': 'Préférences utilisées dans tout ton espace financier',
  'This is a local profile, not an authentication system. It does not create a password, remote identity or cloud account.':
    'Ceci est un profil local, pas un système d’authentification. Il ne crée ni mot de passe, ni identité distante, ni compte dans le cloud.',
  // Insights
  'Deterministic financial insights': 'Analyses financières déterministes',
  'Rule-based summaries from your records. No AI provider or external data is connected.':
    'Résumés de tes données fondés sur des règles. Aucune IA ni donnée externe n’est connectée.',
  'DATA ONLY': 'DONNÉES SEULES',
  'Average monthly expenses': 'Dépenses mensuelles moyennes',
  'Recurring monthly run-rate': 'Charge récurrente mensuelle',
  'Average savings rate': 'Taux d’épargne moyen',
  'Averages cover {count} {count:month|months} with records. Empty months are left out.':
    'Moyennes calculées sur {count} mois avec des données. Les mois vides ne comptent pas.',
  'Six-month cash flow': 'Flux de trésorerie sur six mois',
  'Recorded income and expenses only': 'Revenus et dépenses enregistrés uniquement',
  '{amount} net': '{amount} net',
  'No financial history': 'Aucun historique financier',
  'Add transactions to generate cash-flow insights.':
    'Ajoute des transactions pour générer des analyses de trésorerie.',
  'Top spending categories': 'Principales catégories de dépenses',
  'Current month · recorded expenses': 'Mois en cours · dépenses enregistrées',
  'No category data': 'Aucune donnée par catégorie',
  'Expense categories will appear when you record transactions.':
    'Les catégories de dépenses apparaîtront lorsque tu enregistreras des transactions.',
  'Observations & actions': 'Observations et actions',
  'Transparent rules, not predictions': 'Des règles transparentes, pas des prédictions',
  'Nothing to flag': 'Rien à signaler',
  'There is not enough recorded data to generate observations yet.':
    'Il n’y a pas encore assez de données pour générer des observations.',
  'Insights are descriptive, not financial advice. Missing transactions, manual valuations and unrecorded accounts can materially change the picture.':
    'Ces analyses sont descriptives et ne constituent pas un conseil financier. Des transactions manquantes, des évaluations manuelles ou des comptes non enregistrés peuvent changer nettement le tableau.',
  'No transactions are recorded yet. Add verified income and expenses before relying on any summary.':
    'Aucune transaction n’est encore enregistrée. Ajoute des revenus et des dépenses vérifiés avant de te fier à un résumé.',
  'Recorded expenses exceed recorded income for {month}. Review the largest categories and upcoming recurring commitments.':
    'Les dépenses enregistrées dépassent les revenus enregistrés pour {month}. Vérifie les catégories les plus importantes et les prochains engagements récurrents.',
  'Expenses are recorded but no income is recorded for {month}. The savings-rate figure is therefore not meaningful.':
    'Des dépenses sont enregistrées mais aucun revenu pour {month}. Le taux d’épargne n’est donc pas significatif.',
  'The largest recorded expense category this month is {category}.':
    'La plus grande catégorie de dépenses enregistrée ce mois-ci est : {category}.',
  'Active recurring commitments represent about {amount} per month, based on their configured billing intervals.':
    'Les engagements récurrents actifs représentent environ {amount} par mois, selon leur fréquence de facturation.',
  'The last three months contain no cash-flow activity. The averages may not reflect your current situation.':
    'Les trois derniers mois ne contiennent aucune activité. Les moyennes peuvent ne pas refléter ta situation actuelle.',

  'Financial intelligence': 'Assistant financier',
  'Private, local analysis · grounded in your recorded data':
    'Analyse privée et locale · fondée sur tes données enregistrées',
  'LOCAL ENGINE': 'MOTEUR LOCAL',
  'Savings goal': 'Objectif d’épargne',
  'Recurring costs': 'Coûts récurrents',
  'Explain my net worth': 'Explique mon patrimoine net',
  'How am I doing on my savings goal?': 'Où en est mon objectif d’épargne ?',
  'Analyse my monthly expenses': 'Analyse mes dépenses du mois',
  'Summarise my recurring payments': 'Résume mes paiements récurrents',
  'Ask a financial question': 'Poser une question financière',
  'Ask about your finances…': 'Ta question…',
  Ask: 'Demander',
  'Not investment advice. No predictions, trading signals, external market data or AI-generated recommendations.':
    'Ne constitue pas un conseil en investissement. Aucune prévision, aucun signal de trading, aucune donnée de marché externe ni recommandation générée par une IA.',
  'Your recorded net worth in {currency} is {net} ({assets} in assets and {liabilities} in liabilities). This excludes other currencies and uses your manual valuations.':
    'Ton patrimoine net enregistré en {currency} est de {net} ({assets} d’actifs et {liabilities} de passifs). Les autres devises sont exclues et les valeurs sont celles que tu as saisies.',
  'Your eligible liquid savings recorded for the goal are {saved}. The remaining gap is {remaining} by {date}. Unrealized gains and trading P/L are not counted as eligible liquid savings.':
    'L’épargne liquide enregistrée pour l’objectif est de {saved}. Il reste {remaining} à épargner d’ici le {date}. Les plus-values latentes et les résultats de trading ne comptent pas comme épargne liquide.',
  'Your active recurring commitments cost about {amount} per month. These are planning records and are not automatically posted as expenses.':
    'Tes engagements récurrents actifs coûtent environ {amount} par mois. Ce sont des prévisions, elles ne sont pas enregistrées automatiquement comme dépenses.',
  'For {month}, recorded income is {income}, expenses are {expenses}, and net cash flow is {net}.':
    'Pour {month}, les revenus enregistrés sont de {income}, les dépenses de {expenses} et le flux net de {net}.',
  'I can explain recorded cash flow, spending, recurring commitments, net worth and your savings objective. Try asking about one of these topics.':
    'Je peux expliquer la trésorerie enregistrée, les dépenses, les engagements récurrents, le patrimoine net et l’objectif d’épargne. Pose une question sur l’un de ces sujets.',
  // Recurring payments
  Monthly: 'Mensuel',
  'Every 2 months': 'Tous les 2 mois',
  Quarterly: 'Trimestriel',
  'Every 6 months': 'Tous les 6 mois',
  Yearly: 'Annuel',
  'Active payments': 'Paiements actifs',
  'Monthly equivalent': 'Équivalent mensuel',
  'Annual run-rate': 'Charge annuelle',
  'Recurring bills & subscriptions': 'Factures récurrentes et abonnements',
  'Add recurring item': 'Ajouter un paiement récurrent',
  Name: 'Nom',
  Frequency: 'Fréquence',
  'Next due': 'Prochaine échéance',
  Status: 'Statut',
  Active: 'Actif',
  Paused: 'En pause',

  // Record forms
  'Record closed trade': 'Enregistrer un trade clôturé',
  'New market hypothesis': 'Nouvelle hypothèse de marché',
  'Add recurring payment': 'Ajouter un paiement récurrent',
  Expense: 'Dépense',
  Transfer: 'Virement',
  'Asset name': 'Nom de l’actif',
  'Asset class': 'Classe d’actif',
  'Current value': 'Valeur actuelle',
  'Valuation date': 'Date d’évaluation',
  'Liability name': 'Nom du passif',
  'Outstanding balance': 'Solde restant dû',
  'Updated date': 'Date de mise à jour',
  Buy: 'Achat',
  Sell: 'Vente',
  'Gross P/L': 'Résultat brut',
  Fees: 'Frais',
  Backtest: 'Backtest',
  Paper: 'Simulation',
  Live: 'Réel',
  'Payment or subscription name': 'Nom du paiement ou de l’abonnement',
  'Rent, internet, cloud hosting…': 'Loyer, internet, hébergement cloud…',
  'Amount per occurrence': 'Montant par échéance',
  'Billing frequency': 'Fréquence de facturation',
  Instrument: 'Instrument',
  Bias: 'Biais',
  Neutral: 'Neutre',
  Bullish: 'Haussier',
  Bearish: 'Baissier',
  'Time horizon': 'Horizon de temps',
  'Thesis, evidence and source': 'Thèse, preuves et source',
  'What supports it? What invalidates it? Record source and timestamp.':
    'Qu’est-ce qui l’appuie ? Qu’est-ce qui l’invalide ? Note la source et l’horodatage.',
  Cancel: 'Annuler',
  'Save record': 'Enregistrer',

  // Encrypted backup form
  'Use at least 12 characters for the backup password.':
    'Utilise au moins 12 caractères pour le mot de passe de sauvegarde.',
  'The password confirmation does not match.': 'La confirmation du mot de passe ne correspond pas.',
  'Choose an encrypted backup file.': 'Choisis un fichier de sauvegarde chiffrée.',
  'Encrypted backup operation failed.': 'Échec de l’opération de sauvegarde chiffrée.',
  'Create encrypted backup': 'Créer une sauvegarde chiffrée',
  'Restore encrypted backup': 'Restaurer une sauvegarde chiffrée',
  'Encrypted backup file': 'Fichier de sauvegarde chiffrée',
  'Backup password': 'Mot de passe de sauvegarde',
  'Confirm password': 'Confirmer le mot de passe',
  'AES-256-GCM encryption with PBKDF2 key derivation. The password is never stored. If you lose it, this backup cannot be decrypted.':
    'Chiffrement AES-256-GCM avec dérivation de clé PBKDF2. Le mot de passe n’est jamais stocké. Si tu le perds, cette sauvegarde ne pourra pas être déchiffrée.',
  'Working…': 'En cours…',
  'Encrypt & export': 'Chiffrer et exporter',
  'Decrypt & restore': 'Déchiffrer et restaurer',

  // Everyday screens
  Today: 'Aujourd’hui',
  Spending: 'Dépenses',
  Settings: 'Réglages',
  Limits: 'Repères',
  Recurring: 'Récurrent',
  Analysis: 'Analyse',
  Results: 'Résultats',
  'Weekly check': 'Point de la semaine',
  'Your data, your rules': 'Tes données, tes règles',
  Edit: 'Modifier',
  'Edit {name}': 'Modifier {name}',
  Add: 'Ajouter',
  Undo: 'Annuler',
  Back: 'Retour',
  Later: 'Plus tard',
  Continue: 'Continuer',
  Finish: 'Terminer',
  Start: 'Commencer',
  'See all': 'Tout voir',
  From: 'À partir de',
  'Not now': 'Pas maintenant',
  Install: 'Installer',
  'Install the app': 'Installer l’application',
  'Its own icon, full screen, and it opens without a connection.':
    'Sa propre icône, en plein écran, et elle s’ouvre sans connexion.',
  'Press Share in your browser.': 'Appuie sur Partager dans ton navigateur.',
  'Choose “Add to Home Screen”, then Add.': 'Choisis « Sur l’écran d’accueil », puis Ajouter.',
  'On iPhone and iPad the installed app starts empty. If you have records here, export a backup first and import it there.':
    'Sur iPhone et iPad, l’application installée démarre vide. Si tu as déjà des données ici, exporte d’abord une sauvegarde, puis importe-la dans l’application.',
  'The app is installed on this device.': 'L’application est installée sur cet appareil.',
  'Open the menu of your browser and choose Install, or Add to Home Screen. If neither is there, the app may be installed already, or this browser cannot install it.':
    'Ouvre le menu de ton navigateur et choisis Installer, ou Ajouter à l’écran d’accueil. Si aucun des deux n’apparaît, l’application est peut-être déjà installée, ou ce navigateur ne peut pas l’installer.',
  'Kept on this device. No bank connection.': 'Gardé sur cet appareil. Aucun lien avec ta banque.',
  'Hide amounts': 'Masquer les montants',
  'Show amounts': 'Montrer les montants',
  'This is an example with invented figures. Nothing you do here is saved.':
    'Ceci est un exemple avec des chiffres inventés. Rien de ce que tu fais ici n’est enregistré.',
  'Use my own figures': 'Mettre mes chiffres',
  'Left to spend this week': 'Il te reste cette semaine',
  'This week you are over by': 'Cette semaine, tu dépasses de',
  '{spent} spent of {allowance} this week': '{spent} dépensés sur {allowance} cette semaine',
  'Until Sunday. What you do not spend carries over to the coming weeks.':
    'Jusqu’à dimanche. Ce que tu ne dépenses pas passe aux semaines suivantes.',
  'Until Sunday. What you do not spend carries over, then goes to {goal} at the end of the month.':
    'Jusqu’à dimanche. Ce que tu ne dépenses pas passe aux semaines suivantes, puis va vers {goal} à la fin du mois.',
  'The coming weeks adjust by themselves. No need to catch up in one go.':
    'Les semaines suivantes s’ajustent toutes seules. Pas besoin de tout rattraper d’un coup.',
  'Your bills and savings are higher than your income. Lower one of them in Settings.':
    'Tes prélèvements et ton épargne dépassent ton revenu. Baisse l’un des deux dans les Réglages.',
  'Spending by day this month': 'Dépenses jour par jour ce mois-ci',
  '{amount} spent': '{amount} dépensés',
  '{count} expenses': '{count} dépenses',
  '{day}: {detail}': '{day} : {detail}',
  '{name} due': '{name} à payer',
  'nothing recorded': 'rien de noté',
  'Note an expense': 'Note une dépense',
  'Coffee 3.20': 'Café 3,20',
  'Write a name and a price, such as Coffee 3.20.': 'Écris un nom et un prix, par exemple Café 3,20.',
  'Write the name and the price. The category is found for you.':
    'Écris le nom et le prix. La catégorie se devine.',
  '{name}, {amount}, noted in {category}.': '{name}, {amount}, noté dans {category}.',
  'This copy holds your own data, not the example.': 'Cette copie contient tes données, pas l’exemple.',
  'Note your first expense above, or bring in the file your bank gives you.':
    'Note ta première dépense au-dessus, ou apporte le fichier de ta banque.',
  'Upcoming payments': 'Prélèvements à venir',
  'Nothing due in the next month': 'Rien à payer dans le mois qui vient',
  'Add rent, subscriptions and bills so that they are set aside before you spend.':
    'Ajoute le loyer, les abonnements et les factures : ils seront mis de côté avant tes dépenses.',

  // First questions
  'Know what is left this week': 'Sache ce qu’il te reste cette semaine',
  'How much can you spend this week?': 'Combien peux-tu dépenser cette semaine ?',
  'Three questions, no account to create and no access to your bank.':
    'Trois questions, sans compte à créer et sans accès à ta banque.',
  'Your figures stay on this device. The code is public, so anyone can check.':
    'Tes chiffres restent sur cet appareil. Le code est public, chacun peut vérifier.',
  'See it with an example': 'Voir avec un exemple',
  'Three questions are enough to know. Your existing records stay as they are.':
    'Trois questions suffisent pour le savoir. Tes données restent telles quelles.',
  'Answer the three questions': 'Répondre aux trois questions',
  'How much do you receive each month?': 'Tu reçois combien chaque mois ?',
  'Net income': 'Revenu net',
  'A rough figure is enough. You can correct it later.': 'Un ordre de grandeur suffit. Tu pourras corriger.',
  Currency: 'Devise',
  'What goes out by itself?': 'Qu’est-ce qui part tout seul ?',
  '{count} recorded {count:payment|payments} already {count:counts|count}, {amount} per month. Add what is missing.':
    '{count} {count:paiement déjà noté compte|paiements déjà notés comptent}, soit {amount} par mois. Ajoute ce qui manque.',
  'Another payment': 'Un autre paiement',
  'Day of the month': 'Jour du mois',
  'Name, amount, then the day it is taken. Leave empty what you do not have.':
    'Le nom, le montant, puis le jour du prélèvement. Laisse vide ce que tu n’as pas.',
  'What do you want to put aside?': 'Que veux-tu mettre de côté ?',
  'Amount per month': 'Montant par mois',
  'Zero is a valid answer.': 'Zéro est une bonne réponse.',
  'What for (optional)': 'Pour quoi (facultatif)',
  'A trip, a deposit, a reserve…': 'Un voyage, un apport, une réserve…',
  'How much it takes (optional)': 'Combien il te faut (facultatif)',
  'What you can spend each week': 'Ce que tu peux dépenser chaque semaine',
  'Once your bills are paid and {amount} is put aside each month.':
    'Une fois tes prélèvements payés et {amount} mis de côté chaque mois.',
  'At this pace you reach {goal} in {month}.': 'À ce rythme, tu atteins {goal} en {month}.',
  'your goal': 'ton objectif',
  'Your bills and savings use up your income. Go back and lower one of them.':
    'Tes prélèvements et ton épargne prennent tout ton revenu. Reviens en arrière et baisse l’un des deux.',
  'Step {step} of {count}': 'Étape {step} sur {count}',
  'So far: {amount} per week': 'Pour l’instant : {amount} par semaine',
  'Open my week': 'Ouvrir ma semaine',
  'Enter an amount, such as 12.50.': 'Écris un montant, par exemple 12,50.',
  'Enter what you receive each month.': 'Écris ce que tu reçois chaque mois.',
  'Already have your data?': 'Tu as déjà tes données ?',
  'Bring back a Wealth OS backup. The other formats are in Settings.':
    'Reprends une sauvegarde Wealth OS. Les autres formats sont dans les Réglages.',
  'Skip the questions': 'Passer les questions',
  'Read the source code on GitHub': 'Lire le code source sur GitHub',
  'Nobody else sees your money': 'Personne d’autre ne voit ton argent',
  'There is no server and no account. Your records are kept by your browser, on your device.':
    'Il n’y a ni serveur ni compte. Tes données sont gardées par ton navigateur, sur ton appareil.',
  'Your bank file is enough': 'Le fichier de ta banque suffit',
  'Bring in the CSV statement as your bank gives it. It is read here, sorted, and never counted twice.':
    'Apporte le relevé CSV tel que ta banque le donne. Il est lu ici, classé, et jamais compté deux fois.',
  'A bad week is not a failure': 'Une mauvaise semaine n’est pas un échec',
  'Spend more one week and the next ones adjust. Spend less and the difference carries over.':
    'Tu dépenses plus une semaine, les suivantes s’ajustent. Tu dépenses moins, la différence est reportée.',
  Rent: 'Loyer',
  Electricity: 'Électricité',
  Internet: 'Internet',
  Phone: 'Téléphone',
  'Transport pass': 'Abonnement de transport',

  // Weekly check
  'Your weekly check is ready': 'Ton point de la semaine est prêt',
  'Bring in your statement, sort what is new, check your amounts. About five minutes.':
    'Apporte ton relevé, classe les nouveautés, vérifie tes montants. Compte cinq minutes.',
  'Your step: {action}.': 'Ton geste : {action}.',
  'Next one on {date}.': 'Le prochain : {date}.',
  'Do it now': 'Le faire maintenant',
  'Bring in your bank statement': 'Apporte le relevé de ta banque',
  'The CSV file as your bank gives it. What you noted already is not counted twice.':
    'Le fichier CSV tel que ta banque le donne. Ce que tu as déjà noté n’est pas compté deux fois.',
  'Choose the file': 'Choisir le fichier',
  'It is read here, in the app, and sent nowhere. No file this week? Continue without it.':
    'Il est lu ici, dans l’app, et n’est envoyé nulle part. Pas de fichier cette semaine ? Continue sans.',
  '{count} to sort': '{count} à classer',
  'Your choice applies to {count} purchases in this shop.':
    'Ton choix vaut pour {count} achats dans ce commerce.',
  'Leave as it is': 'Laisser comme ça',
  'Sorted in {category}.': 'Classé dans {category}.',
  'Everything is sorted': 'Tout est classé',
  'The next purchases in the same shops are sorted the same way.':
    'Les prochains achats dans les mêmes commerces seront classés pareil.',
  'Are these amounts still right?': 'Ces montants sont-ils encore bons ?',
  'Seen on {date}': 'Vu le {date}',
  'These amounts are right': 'Ces montants sont bons',
  'Add your accounts in Wealth when you want to follow what you own.':
    'Ajoute tes comptes dans Patrimoine quand tu voudras suivre ce que tu possèdes.',
  'What changed': 'Ce qui a changé',
  'Last week you spent {spent} of {allowance}.':
    'La semaine dernière, tu as dépensé {spent} sur {allowance}.',
  'Your wealth is up {amount} since {date}.': 'Ton patrimoine a pris {amount} depuis le {date}.',
  'Your wealth is down {amount} since {date}.': 'Ton patrimoine a perdu {amount} depuis le {date}.',
  '{category} is over its limit: {spent} of {limit}.': '{category} dépasse son repère : {spent} sur {limit}.',
  'All your monthly limits hold.': 'Tu tiens tous tes repères du mois.',
  'There is not enough recorded data to compare yet.': 'Il n’y a pas encore assez de données pour comparer.',
  'Pick one step, or none': 'Choisis un geste, ou aucun',
  'Spend less on {category} this week': 'Dépenser moins cette semaine : {category}',
  '{amount} over the limit this month': '{amount} au-dessus du repère ce mois-ci',
  'Raise the limit for {category}': 'Relever le repère : {category}',
  'If {amount} does not match your life': 'Si {amount} ne correspond pas à ta vie',
  'Decide whether to keep {name}': 'Décider si tu gardes : {name}',
  '{amount} each time': '{amount} à chaque fois',
  'Note every expense for seven days': 'Noter chaque dépense pendant sept jours',
  'It takes a few seconds each time': 'Quelques secondes à chaque fois',
  'Your week is up to date': 'Ta semaine est à jour',
  'Keep a copy of your data before you leave. Browsers can clear what they store.':
    'Garde une copie de tes données avant de partir. Un navigateur peut effacer ce qu’il stocke.',
  'Save a copy': 'Enregistrer une copie',
  'Back to my week': 'Revenir à ma semaine',

  // Statement import
  'Import a statement': 'Importer un relevé',
  'Add one, or bring in the CSV file your bank gives you.':
    'Ajoute-en une, ou apporte le fichier CSV de ta banque.',
  '{count} new {count:transaction|transactions}': '{count} {count:nouvelle opération|nouvelles opérations}',
  'Add {count}': 'Ajouter {count}',
  '{count} already recorded and left out.':
    '{count} {count:déjà notée, laissée|déjà notées, laissées} de côté.',
  '{count} {count:row|rows} could not be read': '{count} {count:ligne illisible|lignes illisibles}',
  'Row {line}': 'Ligne {line}',
  'Noted already under another name?': 'Déjà notée sous un autre nom ?',
  'The first {count} are listed. The others are added too.':
    'Les {count} premières sont affichées. Les autres sont ajoutées aussi.',
  'This file has no date, label and amount columns.':
    'Ce fichier n’a pas de colonnes date, libellé et montant.',
  'This file has no transactions.': 'Ce fichier ne contient aucune opération.',
  'Date not recognised': 'Date non reconnue',
  'Currency not recognised': 'Devise non reconnue',
  'Label missing': 'Libellé manquant',
  'Amount missing or zero': 'Montant manquant ou nul',

  // Wealth and goal
  'What you own, minus your debts': 'Ce que tu possèdes, dettes déduites',
  'Keep this amount': 'Garder ce montant',
  'Amount kept for {date}.': 'Montant gardé pour le {date}.',
  'Up {amount} since {date}.': 'En hausse de {amount} depuis le {date}.',
  'Down {amount} since {date}.': 'En baisse de {amount} depuis le {date}.',
  'Past amounts': 'Montants passés',
  'Each weekly check keeps the amount of the day. The curve starts with the second one.':
    'Chaque point de la semaine garde le montant du jour. La courbe commence au deuxième.',
  'Your accounts': 'Tes comptes',
  'Account or asset': 'Compte ou bien',
  'More details': 'Plus de détails',
  'Fewer details': 'Moins de détails',
  'No accounts yet': 'Aucun compte pour le moment',
  'Add what you own, starting with your current account and your savings.':
    'Ajoute ce que tu possèdes, en commençant par ton compte courant et ton épargne.',
  'Your debts': 'Tes dettes',
  'What is left to repay, not the monthly payments': 'Ce qu’il reste à rembourser, pas les mensualités',
  'Where it is': 'Où est ton argent',
  'What are you saving for?': 'Pour quoi épargnes-tu ?',
  'Name a goal and its amount. What you do not spend goes toward it.':
    'Nomme un objectif et son montant. Ce que tu ne dépenses pas ira vers lui.',
  'Set a goal': 'Fixer un objectif',
  '{saved} of {target}.': '{saved} sur {target}.',
  'Goal reached.': 'Objectif atteint.',
  'At {amount} per month, you get there in {month}.': 'À {amount} par mois, tu y es en {month}.',
  '{amount} per month gets you there by {date}.': '{amount} par mois te permettent d’y être le {date}.',
  'Only the accounts you marked for this goal count. Trading results never do.':
    'Seuls les comptes marqués pour cet objectif comptent. Jamais les résultats de trading.',
  'Share without amounts': 'Partager sans les montants',
  'No savings goal is set yet. Choose one in Settings.':
    'Aucun objectif d’épargne pour le moment. Choisis-en un dans les Réglages.',
  'My goal': 'Mon objectif',
  'Followed with Wealth OS, without giving access to my bank':
    'Suivi avec Wealth OS, sans donner accès à ma banque',
  'Picture saved. It shows no amount.': 'Image enregistrée. Elle ne montre aucun montant.',
  'This browser cannot create the picture': 'Ce navigateur ne peut pas créer l’image',

  // Limits, settings and forms
  'Monthly limits': 'Repères du mois',
  'A limit carries over each month until you change it.':
    'Un repère se reconduit chaque mois jusqu’à ce que tu le changes.',
  'No limits in {month}': 'Aucun repère en {month}',
  'Two or three limits are enough, on what tends to run away.':
    'Deux ou trois repères suffisent, sur ce qui a tendance à filer.',
  'Set a monthly limit': 'Fixer un repère',
  'Edit monthly limit': 'Modifier le repère',
  'Limit per month': 'Montant par mois au maximum',
  'It applies every month from then on, until you change it.':
    'Il vaut chaque mois à partir de là, jusqu’à ce que tu le changes.',
  'Due dates move on by themselves after each payment.':
    'Les échéances avancent toutes seules après chaque paiement.',
  'These payments are set aside before your weekly amount. When one shows up in your transactions, it is recognised and not counted twice.':
    'Ces paiements sont mis de côté avant ton montant de la semaine. Quand l’un d’eux apparaît dans tes opérations, il est reconnu et n’est pas compté deux fois.',
  'A due date': 'Une date d’échéance',
  'Later dates follow by themselves.': 'Les suivantes se calculent toutes seules.',
  'Your weekly amount': 'Ton montant de la semaine',
  'Income, minus your recurring payments and what you put aside, spread over the days of the month.':
    'Ton revenu, moins tes paiements récurrents et ce que tu mets de côté, réparti sur les jours du mois.',
  'Net income per month': 'Revenu net par mois',
  'Currency of the weekly amount (amounts are not converted)':
    'Devise du montant de la semaine (montants non convertis)',
  'Only spending and recurring payments in this currency count.':
    'Seuls les dépenses et les paiements récurrents dans cette devise comptent.',
  'The weekly amount has its own currency, in Settings.':
    'Le montant de la semaine a sa propre devise, dans Réglages.',
  'Put aside per month': 'Mis de côté par mois',
  'Hide amounts on every screen': 'Masquer les montants sur tous les écrans',
  'A space of its own. Its results never touch your budget or your wealth.':
    'Un espace à part. Ses résultats ne touchent jamais ton budget ni ton patrimoine.',
  'Open the lab': 'Ouvrir le labo',
  'Show the trading lab': 'Afficher le labo de trading',
  'A target you choose, not a forecast. Leave the amount empty for no goal.':
    'Une cible que tu choisis, pas une prévision. Laisse le montant vide pour ne pas avoir d’objectif.',
  'Already put aside elsewhere': 'Déjà mis de côté ailleurs',
  'Do not repeat accounts that already count toward the goal.':
    'Sans répéter les comptes qui comptent déjà pour l’objectif.',
  'Last copy on {date}.': 'Dernière copie le {date}.',
  'No copy yet. Your browser is the only place that holds your data.':
    'Aucune copie pour le moment. Ton navigateur est le seul endroit où sont tes données.',
  'No copy of your data for a month. Save one in Settings.':
    'Aucune copie de tes données depuis un mois. Enregistres-en une dans les Réglages.',
  'Change saved.': 'Modification enregistrée.',
  '{name} deleted.': '{name} supprimé.',
  'Edit transaction': 'Modifier l’opération',
  'Edit asset': 'Modifier l’actif',
  'Edit liability': 'Modifier la dette',
  'Edit trade': 'Modifier le trade',
  'Edit market hypothesis': 'Modifier l’hypothèse',
  'Edit recurring payment': 'Modifier le paiement récurrent',
  'Pays a recurring payment': 'Règle un paiement récurrent',
  'A bill is already taken off your weekly amount, so its payment is not counted again.':
    'Une facture est déjà retirée de ton montant de la semaine : son paiement n’est pas compté une deuxième fois.',
  'Decide automatically': 'Décider automatiquement',
  'No, count it as spending': 'Non, le compter comme une dépense',
  'What you paid. Leave empty to use the current value.':
    'Ce que tu as payé. Laisse vide pour reprendre la valeur actuelle.',
  'Count this money toward my savings goal': 'Compter cet argent pour mon objectif d’épargne',

  // Stored values: saved in English, translated only on screen
  Housing: 'Logement',
  Groceries: 'Courses',
  Transport: 'Transport',
  Utilities: 'Énergie et services',
  Insurance: 'Assurance',
  Health: 'Santé',
  Restaurants: 'Restaurants',
  Shopping: 'Achats',
  Travel: 'Voyages',
  Leisure: 'Loisirs',
  Subscriptions: 'Abonnements',
  Education: 'Éducation',
  Business: 'Professionnel',
  Salary: 'Salaire',
  'Side income': 'Revenus complémentaires',
  'Investment income': 'Revenus de placements',
  Other: 'Autre',
  'Main account': 'Compte principal',
  'Imported account': 'Compte importé',
  Imported: 'Importé',
  Unspecified: 'Non précisée',
  income: 'revenu',
  expense: 'dépense',
  transfer: 'virement',
  cash: 'liquidités',
  savings: 'épargne',
  equity: 'actions',
  etf: 'ETF',
  bond: 'obligations',
  crypto: 'crypto',
  commodity: 'matières premières',
  'real-estate': 'immobilier',
  other: 'autre',
  buy: 'achat',
  sell: 'vente',
  backtest: 'backtest',
  paper: 'simulation',
  live: 'réel',
  bullish: 'haussier',
  bearish: 'baissier',
  neutral: 'neutre',
}
