/** French text, keyed by the English source text. Keep every {placeholder} from the key. */
export const FR = {
  // Navigation and shell
  Workspace: 'Espace de travail',
  Wealth: 'Patrimoine',
  Intelligence: 'Analyse',
  System: 'Système',
  Overview: 'Vue d’ensemble',
  'Financial insights': 'Analyses financières',
  'Cash flow': 'Flux de trésorerie',
  Budgets: 'Budgets',
  'Recurring payments': 'Paiements récurrents',
  'Assets & liabilities': 'Actifs et passifs',
  'Trading lab': 'Labo de trading',
  'Market journal': 'Journal de marché',
  'Settings & data': 'Paramètres et données',
  'Private workspace': 'Espace privé',
  LAB: 'LABO',
  'Main navigation': 'Navigation principale',
  Shortcuts: 'Raccourcis',
  'Skip to content': 'Aller au contenu',
  Home: 'Accueil',
  Cash: 'Trésorerie',
  Menu: 'Menu',
  Close: 'Fermer',
  Delete: 'Supprimer',
  'Delete {name}': 'Supprimer {name}',
  'Replace all data': 'Remplacer toutes les données',
  'Replace data?': 'Remplacer les données ?',
  'Import records?': 'Importer les enregistrements ?',
  Import: 'Importer',
  'Delete everything?': 'Tout supprimer ?',
  'Delete everything': 'Tout supprimer',
  'Check the required fields, amounts and dates.':
    'Vérifiez les champs obligatoires, les montants et les dates.',
  'No matching transactions': 'Aucune transaction correspondante',
  'Try another word, or clear the search.': 'Essayez un autre mot ou effacez la recherche.',
  'Show {count} more': 'Afficher {count} de plus',
  'Clear search': 'Effacer la recherche',
  'No transactions this month': 'Aucune transaction ce mois-ci',
  'Add one, or import a CSV file with date, kind, amount and description columns.':
    'Ajoutez-en une ou importez un fichier CSV avec les colonnes date, kind, amount et description.',
  'Missing symbol on CSV row {row}': 'Symbole manquant à la ligne {row} du CSV',
  'That value cannot be saved. Check the amounts and dates.':
    'Cette valeur ne peut pas être enregistrée. Vérifiez les montants et les dates.',
  'Enter a valid date.': 'Saisissez une date valide.',
  'Switch to light theme': 'Passer au thème clair',
  'Switch to dark theme': 'Passer au thème sombre',
  'Previous month': 'Mois précédent',
  'Next month': 'Mois suivant',
  'Local-first storage': 'Stockage local',
  'No bank or broker connection': 'Aucune connexion bancaire ou courtier',
  'A clear view of your money, assets and financial activity.':
    'Une vue claire de votre argent, de vos actifs et de votre activité financière.',
  'Measure system performance. Keep research separate from real capital.':
    'Mesurez la performance de vos systèmes. Séparez la recherche du capital réel.',
  'Record hypotheses and evidence, not signals.': 'Notez des hypothèses et des preuves, pas des signaux.',
  'Manage your financial data with transparent records.':
    'Gérez vos données financières avec des enregistrements transparents.',
  'Export backup': 'Exporter une sauvegarde',
  'WEALTH OS · LOCAL-FIRST FINANCIAL WORKSPACE': 'WEALTH OS · ESPACE FINANCIER LOCAL',
  'Educational analytics · Not investment advice':
    'Analyses à but éducatif · Ne constitue pas un conseil en investissement',
  'Nothing here yet': 'Rien pour le moment',
  'Add your first record to get started.': 'Ajoutez un premier enregistrement pour commencer.',

  'My account': 'Mon compte',
  'These details identify your local Wealth OS workspace. No online account is created.':
    'Ces informations identifient votre espace Wealth OS local. Aucun compte en ligne n’est créé.',
  // Notices and confirmations
  'Storage unavailable or full. Export a backup immediately.':
    'Stockage indisponible ou plein. Exportez une sauvegarde immédiatement.',
  'Record saved.': 'Enregistrement ajouté.',
  'Delete this record?': 'Supprimer cet enregistrement ?',
  'Replace all current Wealth OS records with this backup? Export first if needed.':
    'Remplacer toutes les données Wealth OS actuelles par cette sauvegarde ? Exportez-les d’abord si nécessaire.',
  'Backup imported.': 'Sauvegarde importée.',
  'Import failed.': 'Échec de l’import.',
  'Import Reserve data and replace the current Wealth OS dataset? Export your current data first.':
    'Importer les données Reserve et remplacer les données Wealth OS actuelles ? Exportez d’abord vos données actuelles.',
  'Reserve backup imported. Review the imported records and totals.':
    'Sauvegarde Reserve importée. Vérifiez les enregistrements et les totaux importés.',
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
  'Import {count} new transactions? Duplicate rows were skipped.':
    'Importer {count} nouvelle(s) transaction(s) ? Les doublons ont été ignorés.',
  '{count} transactions imported.': '{count} transaction(s) importée(s).',
  'Transaction CSV import failed.': 'Échec de l’import CSV des transactions.',
  'No trade rows found.': 'Aucune ligne de trade trouvée.',
  'No new trades to import (all rows were duplicates).':
    'Aucun nouveau trade à importer (toutes les lignes sont des doublons).',
  'Import {count} new trades? Duplicate rows were skipped.':
    'Importer {count} nouveau(x) trade(s) ? Les doublons ont été ignorés.',
  '{count} trades imported.': '{count} trade(s) importé(s).',
  'CSV import failed.': 'Échec de l’import CSV.',
  'Net worth snapshot saved for {date}.': 'Relevé du patrimoine net enregistré pour le {date}.',
  'Encrypted backup downloaded. Keep the password safe; it cannot be recovered.':
    'Sauvegarde chiffrée téléchargée. Conservez bien le mot de passe : il est impossible de le récupérer.',
  'Replace the current Wealth OS dataset with this encrypted backup? Export your current data first.':
    'Remplacer les données Wealth OS actuelles par cette sauvegarde chiffrée ? Exportez d’abord vos données actuelles.',
  'Encrypted backup imported.': 'Sauvegarde chiffrée importée.',
  'Permanently delete all local Wealth OS data? Export a backup first.':
    'Supprimer définitivement toutes les données locales de Wealth OS ? Exportez d’abord une sauvegarde.',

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
    'Utilisez un mot de passe de sauvegarde d’au moins 12 caractères',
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
  'Based only on records you enter.': 'Basé uniquement sur les données que vous saisissez.',
  'Net worth': 'Patrimoine net',
  'Goal progress': 'Progression de l’objectif',
  'Asset valuations need attention.': 'Des évaluations d’actifs sont à vérifier.',
  '{count} valuation(s) are older than 30 days.': '{count} évaluation(s) datent de plus de 30 jours.',
  '{count} valuation date(s) are in the future.': '{count} date(s) d’évaluation sont dans le futur.',
  'Review assets': 'Vérifier les actifs',
  'Net worth history': 'Historique du patrimoine net',
  'Manual snapshots · {currency} only': 'Relevés manuels · {currency} uniquement',
  'Capture today': 'Enregistrer aujourd’hui',
  'Net worth history in {currency}, {count} captured snapshots':
    'Historique du patrimoine net en {currency}, {count} relevé(s)',
  'Assets {assets} · Liabilities {liabilities}': 'Actifs {assets} · Passifs {liabilities}',
  'No historical snapshots yet': 'Aucun relevé pour le moment',
  'Capture a snapshot after reviewing your asset and liability valuations. Past values are never reconstructed.':
    'Enregistrez un relevé après avoir vérifié la valeur de vos actifs et passifs. Les valeurs passées ne sont jamais reconstituées.',
  "Snapshots are point-in-time records of entered values. Capturing again on the same date replaces that date's snapshot.":
    'Les relevés enregistrent les valeurs saisies à un instant donné. Un nouveau relevé à la même date remplace le précédent.',
  '2027 savings objective': 'Objectif d’épargne 2027',
  'Liquid savings only · no speculative returns': 'Épargne liquide uniquement · sans gains spéculatifs',
  'Still to save': 'Reste à épargner',
  'Monthly pace needed': 'Effort mensuel requis',
  Deadline: 'Échéance',
  'Trading gains and unrealized market returns are excluded.':
    'Les gains de trading et les plus-values latentes sont exclus.',
  'Monthly cash flow': 'Flux de trésorerie du mois',
  'Income less expenses': 'Revenus moins dépenses',
  Income: 'Revenus',
  Expenses: 'Dépenses',
  'View transactions': 'Voir les transactions',
  'Recent activity': 'Activité récente',
  'No activity recorded': 'Aucune activité enregistrée',
  'Add your first income or expense in Cash flow.':
    'Ajoutez un premier revenu ou une première dépense dans Flux de trésorerie.',
  'Wealth allocation': 'Répartition du patrimoine',
  'Manually recorded asset values': 'Valeurs d’actifs saisies manuellement',
  'No assets tracked': 'Aucun actif suivi',
  'Add cash, savings or investment holdings.': 'Ajoutez des liquidités, de l’épargne ou des placements.',
  'Open wealth': 'Ouvrir le patrimoine',
  'Trading performance': 'Performance de trading',
  '{count} live trades · net {amount}': '{count} trade(s) en réel · net {amount}',
  'Privacy by design': 'Confidentialité intégrée',
  'Your records remain in this browser profile.': 'Vos données restent dans ce profil de navigateur.',

  // Cash flow
  'Import CSV': 'Importer un CSV',
  'Add transaction': 'Ajouter une transaction',
  'Net cash flow': 'Flux net',
  Transactions: 'Transactions',
  '{count} records': '{count} enregistrement(s)',
  'Search description, category…': 'Rechercher une description, une catégorie…',
  Date: 'Date',
  Description: 'Description',
  Category: 'Catégorie',
  Account: 'Compte',
  Type: 'Type',
  Amount: 'Montant',
  'Transfers are excluded from income and expense totals to avoid double counting.':
    'Les virements sont exclus des totaux de revenus et de dépenses pour éviter un double comptage.',

  // Budgets
  'Monthly spending limits': 'Limites de dépenses mensuelles',
  'Compare actual expenses with category budgets.':
    'Comparez les dépenses réelles aux budgets par catégorie.',
  'Create budget': 'Créer un budget',
  'of {amount}': 'sur {amount}',
  '{percent} used': '{percent} utilisés',
  '{amount} over': '{amount} de dépassement',
  '{amount} remaining': '{amount} restants',
  'No budgets yet': 'Aucun budget pour le moment',
  'Create a monthly category limit to monitor spending.':
    'Créez une limite mensuelle par catégorie pour suivre vos dépenses.',
  'Create first budget': 'Créer un premier budget',

  // Assets and liabilities
  Assets: 'Actifs',
  Liabilities: 'Passifs',
  'Manual valuations · no live price feed': 'Évaluations manuelles · aucun cours en direct',
  'Add asset': 'Ajouter un actif',
  Asset: 'Actif',
  Class: 'Classe',
  Quantity: 'Quantité',
  'Cost basis': 'Prix de revient',
  'Market value': 'Valeur de marché',
  'Unrealized P/L': 'Plus-value latente',
  Valuation: 'Évaluation',
  'Goal eligible': 'Compte pour l’objectif',
  Yes: 'Oui',
  No: 'Non',
  'Outstanding balances, not monthly payments': 'Soldes restants dus, pas les mensualités',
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
  'Import a CSV or add a closed trade.': 'Importez un CSV ou ajoutez un trade clôturé.',
  'Cumulative profit and loss': 'Gains et pertes cumulés',

  // Position sizing
  'Position sizing calculator': 'Calculateur de taille de position',
  'Manual risk estimate · no order execution': 'Estimation manuelle du risque · aucun passage d’ordre',
  'Account equity': 'Capital du compte',
  'Risk per trade (%)': 'Risque par trade (%)',
  'Stop distance (price units)': 'Distance du stop (unités de prix)',
  'e.g. 0.0020': 'ex. 0,0020',
  'Value per 1 price unit / 1 position unit': 'Valeur pour 1 unité de prix / 1 unité de position',
  'Enter contract-specific value': 'Saisissez la valeur propre au contrat',
  'Planned loss at stop': 'Perte prévue au stop',
  'Loss per position unit': 'Perte par unité de position',
  'Estimated position size': 'Taille de position estimée',
  '{size} units': '{size} unités',
  'Enter positive values for all fields. The calculator does not fetch contract specifications or pip values.':
    'Saisissez des valeurs positives dans tous les champs. Le calculateur ne récupère ni les spécifications des contrats ni la valeur des pips.',
  'Estimates exclude spread, commissions, slippage, gaps and execution differences. Actual losses can exceed the planned amount. Verify contract specifications with your broker.':
    'Les estimations excluent le spread, les commissions, le slippage, les gaps et les écarts d’exécution. Les pertes réelles peuvent dépasser le montant prévu. Vérifiez les spécifications du contrat auprès de votre courtier.',

  // Market journal
  'Market hypotheses': 'Hypothèses de marché',
  'No live prices, news feed, calendar or signals are connected.':
    'Aucun cours en direct, flux d’actualités, calendrier ou signal n’est connecté.',
  'New note': 'Nouvelle note',
  'Your market journal is empty': 'Votre journal de marché est vide',
  'Record a hypothesis, evidence, source and invalidation condition.':
    'Notez une hypothèse, des preuves, une source et une condition d’invalidation.',
  'Record provider, timestamp and timezone in each note. This journal does not imply live market data.':
    'Indiquez le fournisseur, l’horodatage et le fuseau horaire dans chaque note. Ce journal ne contient pas de données de marché en direct.',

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
  'Savings objective': 'Objectif d’épargne',
  'Planning target, not a forecast': 'Cible de planification, pas une prévision',
  'Goal currency (amounts are not converted)': 'Devise de l’objectif (montants non convertis)',
  'Target amount': 'Montant cible',
  'Starting liquid savings': 'Épargne liquide de départ',
  'Backup & portability': 'Sauvegarde et portabilité',
  'Stored in this browser profile': 'Stocké dans ce profil de navigateur',
  'Export JSON backup': 'Exporter une sauvegarde JSON',
  'Import Wealth OS backup': 'Importer une sauvegarde Wealth OS',
  'Import Reserve backup': 'Importer une sauvegarde Reserve',
  'Export encrypted backup': 'Exporter une sauvegarde chiffrée',
  'Import encrypted backup': 'Importer une sauvegarde chiffrée',
  'Download preserved recovery data': 'Télécharger les données de récupération conservées',
  'Backups contain sensitive data. Store them encrypted. Import replaces the current dataset after confirmation.':
    'Les sauvegardes contiennent des données sensibles. Conservez-les chiffrées. L’import remplace les données actuelles après confirmation.',
  'Privacy & security': 'Confidentialité et sécurité',
  'Local-first by design': 'Local par conception',
  'No bank credentials': 'Aucun identifiant bancaire',
  'No online banking passwords are requested.': 'Aucun mot de passe bancaire n’est demandé.',
  'No broker connection': 'Aucune connexion à un courtier',
  'No broker APIs or live orders.': 'Aucune API de courtier ni ordre réel.',
  'Back up regularly': 'Sauvegardez régulièrement',
  'Browser storage can be cleared.': 'Le stockage du navigateur peut être effacé.',
  'No remote sync': 'Aucune synchronisation distante',
  'Records stay in this browser.': 'Les données restent dans ce navigateur.',
  'Danger zone': 'Zone de danger',
  'This action cannot be undone': 'Cette action est irréversible',
  'Delete all local data': 'Supprimer toutes les données locales',

  'Your local profile': 'Votre profil local',
  'Personal workspace · stored on this device': 'Espace personnel · stocké sur cet appareil',
  'Email (optional)': 'E-mail (facultatif)',
  'Country / region': 'Pays / région',
  Timezone: 'Fuseau horaire',
  'Decides which day counts as today.': 'Détermine quel jour est considéré comme aujourd’hui.',
  'Workspace identity': 'Identité de l’espace',
  'Preferences used across your financial workspace':
    'Préférences utilisées dans tout votre espace financier',
  'This is a local profile, not an authentication system. It does not create a password, remote identity or cloud account.':
    'Ceci est un profil local, pas un système d’authentification. Il ne crée ni mot de passe, ni identité distante, ni compte dans le cloud.',
  // Insights
  'Deterministic financial insights': 'Analyses financières déterministes',
  'Rule-based summaries from your records. No AI provider or external data is connected.':
    'Résumés de vos données fondés sur des règles. Aucune IA ni donnée externe n’est connectée.',
  'DATA ONLY': 'DONNÉES SEULES',
  'Average monthly expenses': 'Dépenses mensuelles moyennes',
  'Recurring monthly run-rate': 'Charge récurrente mensuelle',
  'Average savings rate': 'Taux d’épargne moyen',
  'Averages cover {count} month(s) with records. Empty months are left out.':
    'Moyennes calculées sur {count} mois avec des données. Les mois vides ne comptent pas.',
  'Six-month cash flow': 'Flux de trésorerie sur six mois',
  'Recorded income and expenses only': 'Revenus et dépenses enregistrés uniquement',
  '{amount} net': '{amount} net',
  'No financial history': 'Aucun historique financier',
  'Add transactions to generate cash-flow insights.':
    'Ajoutez des transactions pour générer des analyses de trésorerie.',
  'Top spending categories': 'Principales catégories de dépenses',
  'Current month · recorded expenses': 'Mois en cours · dépenses enregistrées',
  'No category data': 'Aucune donnée par catégorie',
  'Expense categories will appear when you record transactions.':
    'Les catégories de dépenses apparaîtront lorsque vous enregistrerez des transactions.',
  'Observations & actions': 'Observations et actions',
  'Transparent rules, not predictions': 'Des règles transparentes, pas des prédictions',
  'Nothing to flag': 'Rien à signaler',
  'There is not enough recorded data to generate observations yet.':
    'Il n’y a pas encore assez de données pour générer des observations.',
  'Insights are descriptive, not financial advice. Missing transactions, manual valuations and unrecorded accounts can materially change the picture.':
    'Ces analyses sont descriptives et ne constituent pas un conseil financier. Des transactions manquantes, des évaluations manuelles ou des comptes non enregistrés peuvent changer nettement le tableau.',
  'No transactions are recorded yet. Add verified income and expenses before relying on any summary.':
    'Aucune transaction n’est encore enregistrée. Ajoutez des revenus et des dépenses vérifiés avant de vous fier à un résumé.',
  'Recorded expenses exceed recorded income for {month}. Review the largest categories and upcoming recurring commitments.':
    'Les dépenses enregistrées dépassent les revenus enregistrés pour {month}. Vérifiez les catégories les plus importantes et les prochains engagements récurrents.',
  'Expenses are recorded but no income is recorded for {month}. The savings-rate figure is therefore not meaningful.':
    'Des dépenses sont enregistrées mais aucun revenu pour {month}. Le taux d’épargne n’est donc pas significatif.',
  'The largest recorded expense category this month is {category}.':
    'La plus grande catégorie de dépenses enregistrée ce mois-ci est : {category}.',
  'Active recurring commitments represent about {amount} per month, based on their configured billing intervals.':
    'Les engagements récurrents actifs représentent environ {amount} par mois, selon leur fréquence de facturation.',
  'The last three months contain no cash-flow activity. The averages may not reflect your current situation.':
    'Les trois derniers mois ne contiennent aucune activité. Les moyennes peuvent ne pas refléter votre situation actuelle.',

  'Financial intelligence': 'Assistant financier',
  'Private, local analysis · grounded in your recorded data':
    'Analyse privée et locale · fondée sur vos données enregistrées',
  'LOCAL ENGINE': 'MOTEUR LOCAL',
  'Savings goal': 'Objectif d’épargne',
  'Recurring costs': 'Coûts récurrents',
  'Explain my net worth': 'Explique mon patrimoine net',
  'How am I doing on my savings goal?': 'Où en est mon objectif d’épargne ?',
  'Analyse my monthly expenses': 'Analyse mes dépenses du mois',
  'Summarise my recurring payments': 'Résume mes paiements récurrents',
  'Ask a financial question': 'Poser une question financière',
  'Ask about your finances…': 'Votre question…',
  Ask: 'Demander',
  'Not investment advice. No predictions, trading signals, external market data or AI-generated recommendations.':
    'Ne constitue pas un conseil en investissement. Aucune prévision, aucun signal de trading, aucune donnée de marché externe ni recommandation générée par une IA.',
  'Your recorded net worth in {currency} is {net} ({assets} in assets and {liabilities} in liabilities). This excludes other currencies and uses your manual valuations.':
    'Votre patrimoine net enregistré en {currency} est de {net} ({assets} d’actifs et {liabilities} de passifs). Les autres devises sont exclues et les valeurs sont celles que vous avez saisies.',
  'Your eligible liquid savings recorded for the goal are {saved}. The remaining gap is {remaining} by {date}. Unrealized gains and trading P/L are not counted as eligible liquid savings.':
    'L’épargne liquide enregistrée pour l’objectif est de {saved}. Il reste {remaining} à épargner d’ici le {date}. Les plus-values latentes et les résultats de trading ne comptent pas comme épargne liquide.',
  'Your active recurring commitments cost about {amount} per month. These are planning records and are not automatically posted as expenses.':
    'Vos engagements récurrents actifs coûtent environ {amount} par mois. Ce sont des prévisions, elles ne sont pas enregistrées automatiquement comme dépenses.',
  'For {month}, recorded income is {income}, expenses are {expenses}, and net cash flow is {net}.':
    'Pour {month}, les revenus enregistrés sont de {income}, les dépenses de {expenses} et le flux net de {net}.',
  'I can explain recorded cash flow, spending, recurring commitments, net worth and your savings objective. Try asking about one of these topics.':
    'Je peux expliquer la trésorerie enregistrée, les dépenses, les engagements récurrents, le patrimoine net et l’objectif d’épargne. Posez une question sur l’un de ces sujets.',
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
  'Planned commitments, separate from posted transactions.':
    'Engagements prévus, distincts des transactions enregistrées.',
  'Add recurring item': 'Ajouter un paiement récurrent',
  Name: 'Nom',
  Frequency: 'Fréquence',
  'Next due': 'Prochaine échéance',
  Status: 'Statut',
  Active: 'Actif',
  Paused: 'En pause',
  Pause: 'Suspendre',
  'Recurring items are planning records only. They do not automatically create expenses or change cash balances. Update next due dates after each payment.':
    'Les paiements récurrents servent uniquement à la planification. Ils ne créent pas de dépenses et ne modifient pas les soldes. Mettez à jour la prochaine échéance après chaque paiement.',

  // Record forms
  'Create monthly budget': 'Créer un budget mensuel',
  'Record closed trade': 'Enregistrer un trade clôturé',
  'New market hypothesis': 'Nouvelle hypothèse de marché',
  'Add recurring payment': 'Ajouter un paiement récurrent',
  Expense: 'Dépense',
  Transfer: 'Virement',
  'Asset name': 'Nom de l’actif',
  'Asset class': 'Classe d’actif',
  'Current value': 'Valeur actuelle',
  'Valuation date': 'Date d’évaluation',
  'Include as liquid goal savings (cash / eligible savings only)':
    'Inclure dans l’épargne liquide de l’objectif (liquidités / épargne éligible uniquement)',
  'Liability name': 'Nom du passif',
  'Outstanding balance': 'Solde restant dû',
  'Updated date': 'Date de mise à jour',
  Month: 'Mois',
  Limit: 'Limite',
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
  'Next due date': 'Date de prochaine échéance',
  Instrument: 'Instrument',
  Bias: 'Biais',
  Neutral: 'Neutre',
  Bullish: 'Haussier',
  Bearish: 'Baissier',
  'Time horizon': 'Horizon de temps',
  'Thesis, evidence and source': 'Thèse, preuves et source',
  'What supports it? What invalidates it? Record source and timestamp.':
    'Qu’est-ce qui l’appuie ? Qu’est-ce qui l’invalide ? Notez la source et l’horodatage.',
  Cancel: 'Annuler',
  'Save record': 'Enregistrer',

  // Encrypted backup form
  'Use at least 12 characters for the backup password.':
    'Utilisez au moins 12 caractères pour le mot de passe de sauvegarde.',
  'The password confirmation does not match.': 'La confirmation du mot de passe ne correspond pas.',
  'Choose an encrypted backup file.': 'Choisissez un fichier de sauvegarde chiffrée.',
  'Encrypted backup operation failed.': 'Échec de l’opération de sauvegarde chiffrée.',
  'Create encrypted backup': 'Créer une sauvegarde chiffrée',
  'Restore encrypted backup': 'Restaurer une sauvegarde chiffrée',
  'Encrypted backup file': 'Fichier de sauvegarde chiffrée',
  'Backup password': 'Mot de passe de sauvegarde',
  'Confirm password': 'Confirmer le mot de passe',
  'AES-256-GCM encryption with PBKDF2 key derivation. The password is never stored. If you lose it, this backup cannot be decrypted.':
    'Chiffrement AES-256-GCM avec dérivation de clé PBKDF2. Le mot de passe n’est jamais stocké. Si vous le perdez, cette sauvegarde ne pourra pas être déchiffrée.',
  'Working…': 'En cours…',
  'Encrypt & export': 'Chiffrer et exporter',
  'Decrypt & restore': 'Déchiffrer et restaurer',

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
