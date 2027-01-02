import type { StarGoal } from './stars';
import {
  AchievementId,
  DailyQuestProgress,
  HazardAlertKind,
  HatId,
  PowerUpKind,
  Language,
  RunModifierId,
  SkinId,
  TitleId,
  TrailId,
  WorldConfig,
  WorldId,
} from './types';

export interface WorldText {
  name: string;
  subtitle: string;
  trait: string;
  hazardSummary: string;
}

export interface ItemText {
  name: string;
  description: string;
}

export interface TranslationBundle {
  langCode: string;
  switchLabel: string;
  switchAria: string;
  appTitle: string;
  appSubtitle: string;
  lobby: {
    best: string;
    bestModified: string;
    runs: string;
    shield: string;
    boost: string;
    quests: string;
    shop: string;
    profile: string;
    muteAria: string;
    settings: string;
    streak: (days: number) => string;
    streakToday: (reward: number) => string;
    nextStar: string;
    allStars: string;
    unmuteAria: string;
    installApp: string;
    updateApp: string;
    startRun: string;
    controlsHint: string;
    mobileControlsHint: string;
    selectBiomeAria: 'Select world biome' | string;
    modeSolo: string;
    modeRelay: string;
    modeDaily: string;
    relayTitle: string;
    relayTrait: string;
    relaySummary: string;
    dailyTitle: string;
    dailyTrait: string;
    dailySummary: (worldName: string, dateKey: string) => string;
    ghostReady: string;
    modifiersBtn: string;
    modifiersBonus: (pct: number) => string;
    modifiersNone: string;
    practiceBtn: string;
  };
  practice: {
    title: string;
    subtitle: string;
    closeAria: string;
    world: string;
    speed: string;
    speeds: string[];
    start: string;
  };
  challenge: {
    title: string;
    intro: (name: string) => string;
    target: string;
    rules: string;
    help: (shield: boolean, headStart: boolean) => string;
    accept: string;
    later: string;
    invalid: string;
    won: (name: string) => string;
    lost: (missing: number, name: string) => string;
    toBeat: string;
    notRanked: string;
  };
  modifiersModal: {
    title: string;
    subtitle: string;
    closeAria: string;
    activeBonus: (pct: number) => string;
    clearAll: string;
    apply: string;
    hardcoreNotice: string;
    items: Record<RunModifierId, { name: string; description: string; bonus: string }>;
  };
  hud: {
    pauseAria: string;
    shieldTitle: string;
    shield: string;
    duck: string;
    jump: string;
    relayTag: string;
    practiceTag: string;
    challengeTag: string;
    powerUps: Record<PowerUpKind, string>;
    powerUpPopups: Record<PowerUpKind, string>;
    spareShield: (coins: number) => string;
    dailyTag: string;
    nearMissTag: string;
    nearMissPopup: string;
    overtakePopup: string;
    ghostTag: string;
    frenzyWarning: string;
    frenzyActive: string;
    frenzyClearedPopup: string;
    starfallWarning: string;
    starfallActive: string;
    starfallPopup: string;
    alphaBossWarning: string;
    alphaBossPass: (pass: number, total: number) => string;
    alphaBossDuck: string;
    alphaBossJump: string;
    alphaDefeatedPopup: string;
    modifiersHud: (pct: number) => string;
    hardcoreTag: string;
    tutorial: {
      jumpTouch: string;
      jumpKeys: string;
      duckTouch: string;
      duckKeys: string;
      go: string;
      skip: string;
    };
    hazards: Record<HazardAlertKind, string>;
    tiers: Record<number, string>;
  };
  pause: {
    title: string;
    score: string;
    resume: string;
    restart: string;
    lobby: string;
  };
  settings: {
    title: string;
    closeAria: string;
    sound: string;
    music: string;
    effects: string;
    vibration: string;
    replayTutorial: string;
    accessibility: string;
    highContrast: string;
    highContrastHint: string;
    reducedEffects: string;
    reducedEffectsHint: string;
  };
  stars: {
    tab: string;
    intro: string;
    won: string;
    /** Read aloud in place of the icons */
    count: (won: number, total: number) => string;
    goal: (goal: StarGoal) => string;
  };
  share: {
    title: string;
    closeAria: string;
    points: string;
    imageAlt: string;
    button: string;
    copy: string;
    saveImage: string;
    challengeTitle: string;
    challengeHint: (score: number) => string;
    challengeButton: string;
    challengeMessage: (score: number, where: string) => string;
    copied: string;
    failed: string;
    message: (score: number, where: string, daily: boolean) => string;
  };
  gameOver: {
    title: string;
    newBest: string;
    score: string;
    best: string;
    cleared: string;
    peak: string;
    nearMisses: (count: number, maxCombo: number) => string;
    frenziesCleared: (count: number) => string;
    eventsCleared: (count: number) => string;
    bossesDefeated: (count: number) => string;
    modifierBonus: (pct: number) => string;
    ghostBeaten: string;
    starsWon: (count: number, coins: number) => string;
    streakReward: (day: number, coins: number) => string;
    nextGoals: string;
    recordGoal: (missing: number) => string;
    starGoal: (missing: number) => string;
    relayLabel: string;
    dailyLabel: string;
    earned: (n: number) => string;
    breakdown: (track: number, bonus: number, modifiers: number) => string;
    balance: string;
    playAgain: string;
    quests: string;
    shop: string;
    profile: string;
    share: string;
    lobby: string;
    hotkeyHint: string;
  };
  shop: {
    title: string;
    closeAria: string;
    hatLabel: string;
    trailLabel: string;
    hatTintLabel: string;
    hatTintDefault: string;
    hatTintCustom: string;
    hatTintSelectHint: string;
    tabSkins: string;
    tabHats: string;
    tabTrails: string;
    tabBoosts: string;
    equipped: string;
    equip: string;
    unlock: string;
    level: string;
    permanentUpgrade: string;
    upgrade: string;
    maxLevel: string;
    stocked: string;
    autoNextRun: string;
    full: string;
    buy: string;
    magnetName: string;
    magnetDesc: string;
    greedName: string;
    greedDesc: (pct: number) => string;
    shieldName: string;
    shieldDesc: string;
    headStartName: string;
    headStartDesc: string;
  };
  quests: {
    title: string;
    closeAria: string;
    dailyReset: string;
    tabDaily: string;
    tabAchievements: string;
    claimAll: string;
    claimed: string;
    claim: string;
    locked: string;
  };
  profile: {
    title: string;
    closeAria: string;
    defaultName: string;
    editName: string;
    saveName: string;
    cancelEdit: string;
    namePlaceholder: string;
    memberSince: (date: string) => string;
    runsSummary: (runs: number) => string;
    tabOverview: string;
    tabRecords: string;
    tabTitles: string;
    tabSave: string;
    bestScore: string;
    totalRuns: string;
    totalScore: string;
    totalCoinsEarned: string;
    walletBalance: string;
    obstaclesCleared: string;
    trackCoins: string;
    nearMisses: string;
    bestCombo: string;
    peakSpeed: string;
    relayRuns: string;
    frenziesCleared: string;
    ghostsBeaten: string;
    eventsCleared: string;
    bossesDefeated: string;
    powerUps: string;
    biomesExplored: string;
    collectionTitle: string;
    skinsLabel: string;
    hatsLabel: string;
    trailsLabel: string;
    achievementsLabel: string;
    relayTitle: string;
    relayDesc: string;
    dailyRecordTitle: string;
    dailyDesc: (dateKey: string, worldName: string) => string;
    runsCount: (n: number) => string;
    historyTitle: string;
    historyStreak: (days: number, best: number) => string;
    historyNone: string;
    bestLabel: string;
    modifiedBest: (score: string) => string;
    ghostSaved: string;
    noGhost: string;
    titlesTitle: string;
    equipTitle: string;
    equippedTitle: string;
    titleLocked: string;
    saveTitle: string;
    saveDescription: string;
    exportBtn: string;
    importBtn: string;
    importSuccess: string;
    importError: string;
    importPrompt: (coins: number, runs: number) => string;
    importConfirmBtn: string;
    resetBtn: string;
    resetPrompt: string;
    resetConfirmBtn: string;
    resetDone: string;
  };
  worlds: Record<WorldId, WorldText>;
  skins: Record<SkinId, ItemText>;
  hats: Record<HatId, ItemText>;
  trails: Record<TrailId, ItemText>;
  titles: Record<TitleId, ItemText>;
  achievements: Record<AchievementId, ItemText>;
  questTitle: (q: DailyQuestProgress, worldName?: string) => string;
  questDesc: (q: DailyQuestProgress, worldName?: string) => string;
}

const FR_BUNDLE: TranslationBundle = {
  langCode: 'FR',
  switchLabel: 'FR',
  switchAria: 'Changer de langue (Français / Anglais)',
  appTitle: 'DINO HORS LIGNE',
  appSubtitle: "Aucune connexion Internet · Choisissez un biome et foncez vers l'horizon",
  lobby: {
    best: 'Record',
    bestModified: 'Record avec modificateurs',
    runs: 'Courses',
    shield: 'Bouclier',
    boost: 'Boost',
    quests: 'Quêtes',
    shop: 'Boutique',
    profile: 'Profil',
    muteAria: 'Couper le son',
    settings: 'Réglages',
    streak: (days) => `Série : ${days} ${days > 1 ? 'jours' : 'jour'}`,
    streakToday: (reward) => `+${reward} pièces aujourd’hui`,
    nextStar: 'Prochaine étoile',
    allStars: 'Les 3 étoiles sont gagnées',
    unmuteAria: 'Activer le son',
    installApp: 'Installer',
    updateApp: 'Mettre à jour',
    startRun: 'Lancer la Course',
    controlsHint: "Espace / Haut Sauter · Bas S'accroupir · Échap Pause",
    mobileControlsHint: 'Touchez pour Sauter · Maintenez Baisser',
    selectBiomeAria: 'Sélectionner un biome',
    modeSolo: 'Biome Libre',
    modeRelay: 'Tour du Monde',
    modeDaily: 'Défi du Jour',
    relayTitle: 'Tour du Monde',
    relayTrait: 'Relais tous les 450 pts',
    relaySummary: 'Tous les biomes en relais continu · Fantôme du record actif',
    dailyTitle: 'Défi du Jour',
    dailyTrait: 'Parcours fixé du jour',
    dailySummary: (worldName, dateKey) =>
      `${worldName} (${dateKey}) · Même parcours à chaque essai aujourd'hui`,
    ghostReady: 'Fantôme prêt',
    modifiersBtn: 'Modificateurs',
    modifiersBonus: (pct) => `+${pct}% Pièces`,
    modifiersNone: 'Standard',
    practiceBtn: 'Entraînement',
  },
  practice: {
    title: 'ENTRAÎNEMENT',
    subtitle: 'La vitesse reste la même et chaque chute relance la course aussitôt. Ni record ni pièces.',
    closeAria: 'Fermer l’entraînement',
    world: 'Monde',
    speed: 'Vitesse',
    speeds: ['Départ', 'Soutenue', 'Rapide', 'Extrême'],
    start: 'S’entraîner',
  },
  challenge: {
    title: 'DÉFI REÇU',
    intro: (name) => (name ? `${name} vous défie sur son parcours.` : 'On vous défie sur ce parcours.'),
    target: 'Score à battre',
    rules: 'Vous aurez exactement les mêmes obstacles et les mêmes bonus. Recommencez autant de fois que vous voulez : vous gagnez des pièces, mais vos records ne changent pas.',
    help: (shield, headStart) =>
      `Offert pour jouer à égalité : ${[shield && 'bouclier', headStart && 'départ supersonique'].filter(Boolean).join(' et ')}.`,
    accept: 'Relever le défi',
    later: 'Plus tard',
    invalid: 'Ce lien de défi est incomplet ou vient d’une autre version du jeu.',
    won: (name) => (name ? `Défi gagné : vous battez ${name} !` : 'Défi gagné !'),
    lost: (missing, name) =>
      `Encore ${missing} ${missing > 1 ? 'points' : 'point'} pour battre ${name || 'ce score'}`,
    toBeat: 'À battre',
    notRanked: 'Course de défi : vos records ne changent pas.',
  },
  modifiersModal: {
    title: 'MODIFICATEURS DE COURSE',
    subtitle: 'Pimentez vos courses avec des règles extrêmes et cumulez les bonus de pièces. Ces courses ont leurs propres records.',
    closeAria: 'Fermer les modificateurs',
    activeBonus: (pct) => (pct > 0 ? `Multiplicateur actif : +${pct}% pièces` : 'Aucun modificateur actif'),
    clearAll: 'Tout désactiver',
    apply: 'Valider',
    hardcoreNotice: 'Mode Sans Erreur actif : vos boucliers et départs supersoniques en stock sont préservés mais désactivés.',
    items: {
      'turbo-15': {
        name: 'Vitesse ×1,5',
        description: 'Démarrez directement à 150 % de vitesse avec un plafond de pointe relevé.',
        bonus: '+35% pièces',
      },
      'inverted-gravity': {
        name: 'Gravité Inversée',
        description: 'Des portails vous font tomber vers le plafond, puis revenir au sol. Les obstacles vous y attendent.',
        bonus: '+50% pièces',
      },
      'chaos-waves': {
        name: 'Chaos Météo',
        description: 'Dangers de biome plus fréquents, oiseaux précoces et intervalles resserrés.',
        bonus: '+40% pièces',
      },
      'hardcore-zero-error': {
        name: 'Zéro Erreur (Hardcore)',
        description: 'Aucun bouclier ni départ boosté autorisé : 1 seul impact fatal, montée en vitesse accrue.',
        bonus: '×2 pièces (+100%)',
      },
    },
  },
  hud: {
    pauseAria: 'Mettre en pause',
    shieldTitle: 'Bulle Bouclier Active',
    shield: 'Bouclier',
    duck: 'Baisser',
    jump: 'Sauter',
    relayTag: 'Relais',
    practiceTag: 'Entraînement',
    challengeTag: 'Défi',
    powerUps: { shield: 'Bouclier', 'slow-motion': 'Ralenti', 'double-coins': 'Pièces ×2' },
    powerUpPopups: {
      shield: 'BOUCLIER !',
      'slow-motion': 'RALENTI !',
      'double-coins': 'PIÈCES ×2 !',
    },
    spareShield: (coins) => `BOUCLIER EN TROP +${coins}`,
    dailyTag: 'Défi du Jour',
    nearMissTag: 'Frôlé',
    nearMissPopup: 'FRÔLÉ',
    overtakePopup: 'DÉPASSÉ !',
    ghostTag: 'RECORD',
    frenzyWarning: 'Vague Frénésie Imminente !',
    frenzyActive: 'FRÉNÉSIE',
    frenzyClearedPopup: 'FRÉNÉSIE SURVÉCUE +6',
    starfallWarning: 'Pluie d’Étoiles Dorées !',
    starfallActive: 'PLUIE D’ÉTOILES',
    starfallPopup: 'ÉTOILES DORÉES !',
    alphaBossWarning: 'Ptérodactyle Alpha en approche !',
    alphaBossPass: (pass, total) => `BOSS ALPHA ${pass}/${total}`,
    alphaBossDuck: 'BAISSER !',
    alphaBossJump: 'SAUTER !',
    alphaDefeatedPopup: 'COFFRE BOSS +15',
    modifiersHud: (pct) => `+${pct}% Pièces`,
    hardcoreTag: 'HARDCORE',
    tutorial: {
      jumpTouch: 'Touchez l’écran pour sauter',
      jumpKeys: 'Appuyez sur Espace pour sauter',
      duckTouch: 'Maintenez « Baisser » pour passer dessous',
      duckKeys: 'Maintenez la flèche du bas pour passer dessous',
      go: 'Bravo ! La course commence',
      skip: 'Passer',
    },
    hazards: {
      none: '',
      sandstorm: 'Rafale de Sable',
      eruption: 'Geyser de Lave !',
      tailwind: 'Vent Arrière →',
      headwind: '← Vent Contraire',
      'sakura-wind': 'Tourbillon Sakura',
      meteor: 'Météore Lunaire !',
      log: 'Tronc Dévalant !',
      puffer: 'Poisson-Globe !',
    },
    tiers: {
      1: 'Échauffement',
      2: 'Montée en Rythme',
      3: 'Embuscade Céleste',
      4: 'Vent Violent',
      5: 'Sprint Ultime',
    },
  },
  pause: {
    title: 'PAUSE',
    score: 'Score',
    resume: 'Reprendre',
    restart: 'Recommencer',
    lobby: 'Salon des Mondes',
  },
  settings: {
    title: 'RÉGLAGES',
    closeAria: 'Fermer les réglages',
    sound: 'Son',
    music: 'Musique',
    effects: 'Bruitages',
    vibration: 'Vibrations',
    replayTutorial: 'Revoir le tutoriel',
    accessibility: 'Accessibilité',
    highContrast: 'Obstacles contrastés',
    highContrastHint: 'Encadre ce qu’il faut éviter et estompe le décor',
    reducedEffects: 'Moins d’effets',
    reducedEffectsHint: 'Ni secousses, ni flashs, ni météo à l’écran',
  },
  stars: {
    tab: 'Étoiles',
    won: 'Gagnée',
    intro: 'Trois étoiles par monde, à gagner en Biome Libre. Chaque objectif se réussit en une seule course.',
    count: (won, total) => `${won} étoiles sur ${total}`,
    goal: ({ kind, target }) =>
      ({
        score: `Atteindre ${target} points`,
        coins: `Ramasser ${target} pièces`,
        'near-misses': `Frôler ${target} obstacles`,
        combo: `Enchaîner un combo ×${target}`,
        obstacles: `Franchir ${target} obstacles`,
        frenzies: 'Survivre à une frénésie',
        starfalls: 'Traverser une pluie d’étoiles',
        bosses: 'Vaincre le Boss Alpha',
      })[kind],
  },
  share: {
    button: 'Partager',
    title: 'PARTAGER',
    closeAria: 'Fermer le partage',
    points: 'points',
    imageAlt: 'Image de votre score',
    copy: 'Copier le message',
    saveImage: 'Enregistrer l’image',
    challengeTitle: 'Défier un ami',
    challengeHint: (score) =>
      `Un lien pour courir ce parcours précis, avec vos ${score} points à battre. Votre pseudo y figure si vous en avez un.`,
    challengeButton: 'Envoyer le défi',
    challengeMessage: (score, where) =>
      `🦖 Je te défie sur Dino Offline : ${score} points (${where}). Tu auras le même parcours que moi !`,
    copied: 'Copié !',
    failed: 'Copie impossible',
    message: (score, where, daily) =>
      `🦖 ${score} points sur Dino Offline (${where}). ${
        daily ? 'Le parcours est le même pour tous aujourd’hui : tu fais mieux ?' : 'Tu fais mieux ?'
      }`,
  },
  gameOver: {
    title: 'FIN DE PARTIE',
    newBest: 'Nouveau Record',
    score: 'Score',
    best: 'Record',
    cleared: 'Franchis',
    peak: 'Pic',
    nearMisses: (count, maxCombo) =>
      maxCombo > 1 ? `${count} Frôlés · Combo ×${maxCombo}` : `${count} Frôlés`,
    frenziesCleared: (count) =>
      count === 1 ? '1 Frénésie survécue' : `${count} Frénésies survécues`,
    eventsCleared: (count) =>
      count === 1 ? '1 Pluie d’étoiles' : `${count} Pluies d’étoiles`,
    bossesDefeated: (count) =>
      count === 1 ? '1 Boss Alpha vaincu' : `${count} Boss Alpha vaincus`,
    modifierBonus: (pct) => `Défi +${pct}% pièces`,
    ghostBeaten: 'Fantôme battu',
    starsWon: (count, coins) =>
      count === 1 ? `Nouvelle étoile : +${coins} pièces` : `${count} nouvelles étoiles : +${coins} pièces`,
    streakReward: (day, coins) => `Défi du jour, série de ${day} : +${coins} pièces`,
    nextGoals: 'Prochains objectifs',
    recordGoal: (missing) => `Plus que ${missing} ${missing > 1 ? 'points' : 'point'} pour votre record`,
    starGoal: (missing) =>
      `Plus que ${missing} ${missing > 1 ? 'points' : 'point'} pour une étoile`,
    relayLabel: 'Tour du Monde',
    dailyLabel: 'Défi du Jour',
    earned: (n) => `+${n} Gagnées`,
    breakdown: (track, bonus, modifiers) =>
      `(${track} piste + ${bonus} bonus${modifiers > 0 ? ` + ${modifiers} modificateurs` : ''})`,
    balance: 'Solde',
    playAgain: 'Rejouer',
    quests: 'Quêtes',
    shop: 'Boutique',
    share: 'Partager',
    profile: 'Profil',
    lobby: 'Salon des Mondes',
    hotkeyHint: 'Appuyez sur Espace ou Entrée pour rejouer',
  },
  shop: {
    title: 'BOUTIQUE DINO',
    closeAria: 'Fermer la boutique',
    hatLabel: 'Chapeau',
    trailLabel: 'Traînée',
    hatTintLabel: 'Teinte du chapeau',
    hatTintDefault: 'Origine',
    hatTintCustom: 'Couleur personnalisée',
    hatTintSelectHint: 'Équipez un chapeau débloqué pour changer sa couleur.',
    tabSkins: 'Skins',
    tabHats: 'Chapeaux',
    tabTrails: 'Traînées',
    tabBoosts: 'Améliorations & Boosts',
    equipped: 'Équipé',
    equip: 'Équiper',
    unlock: 'Débloquer',
    level: 'Niveau',
    permanentUpgrade: 'Amélioration permanente',
    upgrade: 'Améliorer',
    maxLevel: 'Niveau Max',
    stocked: 'En stock',
    autoNextRun: 'Auto-utilisé au prochain départ',
    full: 'Plein',
    buy: 'Acheter',
    magnetName: 'Aimant à Pièces',
    magnetDesc: 'Attire automatiquement les pièces proches vers votre Dino en course.',
    greedName: 'Avidité Bonus',
    greedDesc: (pct) =>
      `Augmente les pièces bonus de distance en fin de course de +25 % par niveau (+${pct} % actif).`,
    shieldName: 'Bulle Bouclier',
    shieldDesc:
      'Absorbe une collision avec un obstacle lors de votre prochaine course avec brève invulnérabilité.',
    headStartName: 'Départ Supersonique',
    headStartDesc:
      'Lance votre prochaine course avec une brève ruée invincible à haute vitesse.',
  },
  quests: {
    title: 'QUÊTES & SUCCÈS',
    closeAria: 'Fermer les quêtes',
    dailyReset: 'Réinitialisation',
    tabDaily: 'Quêtes du Jour',
    tabAchievements: 'Succès',
    claimAll: 'Tout Réclamer',
    claimed: 'Réclamé',
    claim: 'Réclamer',
    locked: 'Verrouillé',
  },
  profile: {
    title: 'PROFIL & STATS',
    closeAria: 'Fermer le profil',
    defaultName: 'Coureur Dino',
    editName: 'Renommer',
    saveName: 'Enregistrer',
    cancelEdit: 'Annuler',
    namePlaceholder: 'Votre pseudo...',
    memberSince: (date) => `Actif depuis ${date}`,
    runsSummary: (runs) => `${runs} courses`,
    tabOverview: "Vue d'ensemble",
    tabRecords: 'Records',
    tabTitles: 'Titres',
    tabSave: 'Sauvegarde',
    bestScore: 'Meilleur Score',
    totalRuns: 'Courses Jouées',
    totalScore: 'Score Cumulé',
    totalCoinsEarned: 'Pièces Gagnées',
    walletBalance: 'Solde actuel',
    obstaclesCleared: 'Obstacles Franchis',
    trackCoins: 'Pièces sur Piste',
    nearMisses: 'Frôlés Réussis',
    bestCombo: 'Meilleur Combo',
    peakSpeed: 'Vitesse Max',
    relayRuns: 'Tours du Monde',
    frenziesCleared: 'Frénésies Survécues',
    ghostsBeaten: 'Fantômes Battus',
    eventsCleared: 'Pluies d’Étoiles',
    bossesDefeated: 'Boss Alpha Vaincus',
    powerUps: 'Bonus Ramassés',
    biomesExplored: 'Biomes Explorés',
    collectionTitle: 'Progression & Collection',
    skinsLabel: 'Skins',
    hatsLabel: 'Chapeaux',
    trailsLabel: 'Traînées',
    achievementsLabel: 'Succès',
    relayTitle: 'Tour du Monde',
    relayDesc: 'Marathon continu à travers tous les biomes',
    dailyRecordTitle: 'Défi du Jour',
    dailyDesc: (dateKey, worldName) => `${dateKey} · ${worldName}`,
    runsCount: (n) => (n === 1 ? '1 course' : `${n} courses`),
    historyTitle: 'Vos 7 derniers défis du jour',
    historyStreak: (days, best) => `Série : ${days} · Meilleure : ${best}`,
    historyNone: 'Pas joué',
    bestLabel: 'Record',
    modifiedBest: (score) => `${score} avec modificateurs`,
    ghostSaved: 'Fantôme enregistré',
    noGhost: 'Aucun fantôme',
    titlesTitle: 'Titres de Coureur',
    equipTitle: 'Équiper',
    equippedTitle: 'Équipé',
    titleLocked: 'Verrouillé',
    saveTitle: 'Stockage Local du Navigateur',
    saveDescription:
      'Vos records, pièces, cosmétiques, fantômes, quêtes et statistiques sont enregistrés automatiquement dans votre navigateur (localStorage + IndexedDB), sans compte ni serveur.',
    exportBtn: 'Exporter JSON',
    importBtn: 'Importer JSON',
    importSuccess: 'Sauvegarde importée avec succès.',
    importError: 'Fichier invalide ou corrompu.',
    importPrompt: (coins, runs) =>
      `Remplacer votre progression actuelle par cette sauvegarde (${coins} pièces, ${runs} courses) ?`,
    importConfirmBtn: 'Remplacer ma progression',
    resetBtn: 'Réinitialiser le profil',
    resetPrompt: 'Effacer définitivement toutes vos données locales sur ce navigateur ?',
    resetConfirmBtn: 'Confirmer la réinitialisation',
    resetDone: 'Profil réinitialisé.',
  },
  worlds: {
    'classic-desert': {
      name: 'Désert Chrome',
      subtitle: 'Encre Originale 1994',
      trait: 'Cycle Jour / Nuit',
      hazardSummary: 'Cactus & Ptérodactyles',
    },
    'volcanic-cinder': {
      name: "Caldeira d'Obsidienne",
      subtitle: 'Basalte Ardent',
      trait: 'Braises Ascendantes',
      hazardSummary: "Pics d'Obsidienne & Drakes",
    },
    'arctic-glacier': {
      name: 'Toundra Glaciaire',
      subtitle: 'Aurore Boréale',
      trait: 'Chute de Neige',
      hazardSummary: 'Pics de Glace & Faucons',
    },
    'kyoto-dusk': {
      name: 'Crépuscule de Kyoto',
      subtitle: 'Vermillon & Sakura',
      trait: 'Pétales Flottants',
      hazardSummary: 'Bambous, Lanternes & Grues',
    },
    'lunar-orbit': {
      name: 'Cratère Lunaire',
      subtitle: 'Mer de la Tranquillité',
      trait: 'Faible Gravité',
      hazardSummary: 'Cristaux, Balises & OVNIs',
    },
    'primal-jungle': {
      name: 'Jungle Primitive',
      subtitle: 'Canopée du Crétacé',
      trait: 'Lucioles',
      hazardSummary: 'Plantes Carnivores, Totems & Libellules',
    },
    'sunken-reef': {
      name: 'Récif Englouti',
      subtitle: 'Sous les Vagues',
      trait: 'Sauts Flottants',
      hazardSummary: 'Coraux, Ruines & Méduses',
    },
  },
  skins: {
    'biome-classic': {
      name: 'Natif du Biome',
      description: "Adapte ses couleurs à chaque monde",
    },
    'jade-emerald': {
      name: 'Raptor de Jade',
      description: 'Écailles émeraude et crête menthe',
    },
    'golden-rex': {
      name: 'Rex Doré',
      description: 'Blindage or bruni et reflets ambre',
    },
    'frost-mint': {
      name: 'Menthe Glaciaire',
      description: 'Peau bleu polaire et épines neige',
    },
    'crimson-ash': {
      name: 'Écaille Pourpre',
      description: 'Écarlate vif et crête corail',
    },
    'sunset-coral': {
      name: 'Corail Couchant',
      description: 'Mandarine chaude et crête prune',
    },
    'cyber-cobalt': {
      name: 'Acier Cobalt',
      description: 'Armure bleu électrique et liseré cyan',
    },
    'midnight-plum': {
      name: 'Prune Nocturne',
      description: 'Violet crépuscule et épine lavande',
    },
    'obsidian-ghost': {
      name: 'Os Fantôme',
      description: 'Finition fossile ivoire et yeux rubis',
    },
    'prismatic-gold': {
      name: 'Obsidienne Solaire',
      description: 'Obsidienne noir de jais et plaques or fondu',
    },
    'moss-hide': {
      name: 'Peau de Mousse',
      description: 'Écorce ancienne couverte de mousse',
    },
    'lagoon-scales': {
      name: 'Écailles du Lagon',
      description: 'Turquoise du récif et crêtes de corail vif',
    },
  },
  hats: {
    none: {
      name: 'Sans Chapeau',
      description: 'Silhouette classique sans accessoire',
    },
    cap: {
      name: 'Casquette Arcade',
      description: 'Casquette à visière rouge et blanche',
    },
    bandana: {
      name: 'Bandana Ninja',
      description: 'Bandeau écarlate à rubans flottants',
    },
    tophat: {
      name: 'Haut-de-Forme',
      description: 'Cylindre noir élégant avec ruban',
    },
    strawhat: {
      name: 'Chapeau de Paille',
      description: 'Large bord tressé avec ruban rouge',
    },
    propeller: {
      name: 'Casquette Hélice',
      description: 'Hélice qui tourne en plein saut',
    },
    viking: {
      name: 'Casque Viking',
      description: 'Heaume en fer forgé et cornes ivoire',
    },
    headphones: {
      name: 'Casque Studio',
      description: 'Écouteurs rembourrés couleur sarcelle',
    },
    crown: {
      name: 'Couronne Royale',
      description: 'Couronne en or à trois pointes et rubis',
    },
    wizard: {
      name: 'Chapeau de Mage',
      description: 'Chapeau pointu indigo à bande dorée',
    },
    halo: {
      name: 'Auréole Dorée',
      description: 'Anneau lumineux flottant au-dessus',
    },
    explorer: {
      name: "Casque d'Explorateur",
      description: 'Casque couleur sable pour la jungle',
    },
    'diving-mask': {
      name: 'Masque de Plongée',
      description: 'Masque et tuba, prêts pour le récif',
    },
  },
  trails: {
    none: {
      name: 'Poussière Classique',
      description: 'Empreintes natives de chaque biome',
    },
    'ember-sparks': {
      name: 'Étincelles de Braise',
      description: 'Gerbe de braises derrière chaque foulée',
    },
    'frost-crystals': {
      name: 'Brume de Givre',
      description: 'Cristaux glacés cyan et neige',
    },
    'sakura-wind': {
      name: 'Brise Sakura',
      description: 'Pétales de cerisier tourbillonnants',
    },
    'gold-glitter': {
      name: 'Poussière de Midas',
      description: 'Traînée scintillante de poussière dorée',
    },
    'starlight-wake': {
      name: 'Sillage Stellaire',
      description: 'Poussière cosmique cyan et violette',
    },
    'firefly-glow': {
      name: 'Lueur de Lucioles',
      description: 'Lucioles dorées et vertes derrière vous',
    },
    'bubble-stream': {
      name: 'Traînée de Bulles',
      description: 'Des bulles d’air remontent derrière vous',
    },
  },
  titles: {
    rookie: {
      name: 'Coureur des Sables',
      description: 'Titre de départ disponible dès votre première course',
    },
    acrobat: {
      name: 'Funambule du Frôlé',
      description: 'Réussissez 10 frôlés d’obstacles au total',
    },
    'frenzy-survivor': {
      name: 'Dompteur de Frénésie',
      description: 'Survivez à 3 vagues de Frénésie',
    },
    'ghost-slayer': {
      name: 'Chasseur de Fantômes',
      description: 'Dépassez votre propre fantôme et battez le record',
    },
    'world-hopper': {
      name: 'Voyageur des Mondes',
      description: 'Terminez au moins une course dans chacun des biomes',
    },
    'relay-champion': {
      name: 'As du Tour du Monde',
      description: 'Atteignez 900 points en mode Tour du Monde',
    },
    'daily-challenger': {
      name: 'Habituel du Jour',
      description: 'Terminez 3 courses en mode Défi du Jour',
    },
    'apex-dino': {
      name: 'Dino Suprême',
      description: 'Atteignez 1 000 pts et débloquez 4 cosmétiques',
    },
  },
  achievements: {
    'first-run': {
      name: 'Premiers Pas',
      description: 'Terminez votre première course dans un monde',
    },
    'score-100': {
      name: 'Sprinteur Centenaire',
      description: 'Atteignez un score de 100 en une course',
    },
    'score-500': {
      name: "Survivant de l'Horizon",
      description: 'Atteignez un score de 500 en une course',
    },
    'score-1000': {
      name: 'Légende Ultime',
      description: 'Atteignez un score de 1 000 en une course',
    },
    'all-worlds': {
      name: 'Explorateur de Biomes',
      description: 'Terminez au moins une course dans tous les mondes',
    },
    'coins-50': {
      name: 'Collectionneur de Piste',
      description: 'Ramassez 50 pièces directement sur la piste',
    },
    'obstacles-150': {
      name: "Maître de l'Esquive",
      description: 'Franchissez 150 obstacles au total',
    },
    'cosmetics-3': {
      name: 'Prêt pour le Défilé',
      description: 'Débloquez 3 skins, chapeaux ou traînées',
    },
    'stars-7': {
      name: 'Chasseur d’Étoiles',
      description: 'Gagnez 7 étoiles de monde',
    },
    'stars-21': {
      name: 'Constellation Complète',
      description: 'Gagnez toutes les étoiles de tous les mondes',
    },
    'streak-3': {
      name: 'Habitué',
      description: 'Jouez le défi du jour 3 jours de suite',
    },
    'streak-7': {
      name: 'Semaine Parfaite',
      description: 'Jouez le défi du jour 7 jours de suite',
    },
    'daily-10': {
      name: 'Rendez-vous Quotidien',
      description: 'Terminez 10 défis du jour',
    },
    'boss-1': {
      name: 'Dompteur d’Alpha',
      description: 'Battez le Boss Alpha',
    },
    'frenzies-10': {
      name: 'Cœur de la Tempête',
      description: 'Survivez à 10 frénésies au total',
    },
    'near-misses-100': {
      name: 'Casse-Cou',
      description: 'Frôlez 100 obstacles au total',
    },
    'combo-10': {
      name: 'Réaction en Chaîne',
      description: 'Enchaînez un combo ×10',
    },
    'relay-900': {
      name: 'Globe-Trotteur',
      description: 'Atteignez 900 points en Tour du Monde',
    },
    'power-ups-20': {
      name: 'Perceur de Bulles',
      description: 'Ramassez 20 bonus sur la piste',
    },
  },
  questTitle: (q, worldName) => {
    switch (q.kind) {
      case 'single-score':
        return 'Haute Vélocité';
      case 'track-coins':
        return 'Ruée vers l’Or';
      case 'clear-obstacles':
        return 'Foulée Nette';
      case 'total-score':
        return 'Marathon du Jour';
      case 'worlds-today':
        return "Sauteur d'Horizons";
      case 'world-score':
        return `Tour · ${worldName ?? ''}`;
    }
  },
  questDesc: (q, worldName) => {
    switch (q.kind) {
      case 'single-score':
        return `Atteignez ${q.target} ou plus en une seule course`;
      case 'track-coins':
        return `Ramassez ${q.target} pièces sur la piste aujourd'hui`;
      case 'clear-obstacles':
        return `Franchissez ${q.target} obstacles aujourd'hui`;
      case 'total-score':
        return `Cumulez ${q.target} points au total aujourd'hui`;
      case 'worlds-today':
        return `Courez dans ${q.target} mondes différents aujourd'hui`;
      case 'world-score':
        return `Faites ${q.target}+ dans ${worldName ?? ''}`;
    }
  },
};

const EN_BUNDLE: TranslationBundle = {
  langCode: 'EN',
  switchLabel: 'EN',
  switchAria: 'Switch language (English / French)',
  appTitle: 'DINO OFFLINE',
  appSubtitle: 'No internet connection · Choose a biome and sprint across the horizon',
  lobby: {
    best: 'Best',
    bestModified: 'Best with modifiers',
    runs: 'Runs',
    shield: 'Shield',
    boost: 'Boost',
    quests: 'Quests',
    shop: 'Shop',
    profile: 'Profile',
    muteAria: 'Mute sound',
    settings: 'Settings',
    streak: (days) => `Streak: ${days} ${days === 1 ? 'day' : 'days'}`,
    streakToday: (reward) => `+${reward} coins today`,
    nextStar: 'Next star',
    allStars: 'All 3 stars won',
    unmuteAria: 'Unmute sound',
    installApp: 'Install',
    updateApp: 'Update',
    startRun: 'Start Run',
    controlsHint: 'Space / Up Jump · Down Duck · Esc Pause',
    mobileControlsHint: 'Tap to Jump · Hold Duck to Slide',
    selectBiomeAria: 'Select world biome',
    modeSolo: 'Single Biome',
    modeRelay: 'Tour du Monde',
    modeDaily: 'Daily Run',
    relayTitle: 'Tour du Monde',
    relayTrait: 'Shifts every 450 pts',
    relaySummary: 'Every biome in one escalating relay · Personal-best ghost active',
    dailyTitle: 'Daily Run',
    dailyTrait: 'Seeded daily track',
    dailySummary: (worldName, dateKey) =>
      `${worldName} (${dateKey}) · Same deterministic layout every attempt today`,
    ghostReady: 'Ghost active',
    modifiersBtn: 'Modifiers',
    modifiersBonus: (pct) => `+${pct}% Coins`,
    modifiersNone: 'Standard',
    practiceBtn: 'Practice',
  },
  practice: {
    title: 'PRACTICE',
    subtitle: 'The speed never changes and every crash starts a new run at once. No records, no coins.',
    closeAria: 'Close practice',
    world: 'World',
    speed: 'Speed',
    speeds: ['Starting', 'Steady', 'Fast', 'Extreme'],
    start: 'Start practicing',
  },
  challenge: {
    title: 'CHALLENGE RECEIVED',
    intro: (name) => (name ? `${name} challenges you on their course.` : 'You are challenged on this course.'),
    target: 'Score to beat',
    rules: 'You get exactly the same obstacles and power-ups. Try as many times as you like: you earn coins, but your records stay the same.',
    help: (shield, headStart) =>
      `Free, to keep it fair: ${[shield && 'shield', headStart && 'supersonic start'].filter(Boolean).join(' and ')}.`,
    accept: 'Take the challenge',
    later: 'Later',
    invalid: 'This challenge link is incomplete or comes from another version of the game.',
    won: (name) => (name ? `Challenge won: you beat ${name}!` : 'Challenge won!'),
    lost: (missing, name) =>
      `${missing} more ${missing > 1 ? 'points' : 'point'} to beat ${name || 'this score'}`,
    toBeat: 'To beat',
    notRanked: 'Challenge run: your records stay the same.',
  },
  modifiersModal: {
    title: 'RUN MODIFIERS',
    subtitle: 'Stack optional hardcore twists before starting to boost your coin rewards. These runs have their own records.',
    closeAria: 'Close modifiers',
    activeBonus: (pct) => (pct > 0 ? `Active multiplier: +${pct}% coins` : 'No active modifiers'),
    clearAll: 'Reset All',
    apply: 'Done',
    hardcoreNotice: 'Zero-Error Hardcore active: stocked Shields and Head Starts are preserved and disabled.',
    items: {
      'turbo-15': {
        name: 'Turbo ×1.5',
        description: 'Start immediately at 150% pace with a raised top speed cap.',
        bonus: '+35% coins',
      },
      'inverted-gravity': {
        name: 'Inverted Gravity',
        description: 'Portals make you fall to the ceiling, then back to the ground. Obstacles await on both sides.',
        bonus: '+50% coins',
      },
      'chaos-waves': {
        name: 'Chaos Waves',
        description: 'More frequent world hazards, earlier flyers, and tighter obstacle gaps.',
        bonus: '+40% coins',
      },
      'hardcore-zero-error': {
        name: 'Zero Error (Hardcore)',
        description: 'Disables Shield and Head Start protection: 1 fatal hit, faster ramp, double coins.',
        bonus: '×2 coins (+100%)',
      },
    },
  },
  hud: {
    pauseAria: 'Pause game',
    shieldTitle: 'Shield Bubble Active',
    shield: 'Shield',
    duck: 'Duck',
    jump: 'Jump',
    relayTag: 'Relay',
    practiceTag: 'Practice',
    challengeTag: 'Challenge',
    powerUps: { shield: 'Shield', 'slow-motion': 'Slow motion', 'double-coins': 'Coins ×2' },
    powerUpPopups: {
      shield: 'SHIELD!',
      'slow-motion': 'SLOW MOTION!',
      'double-coins': 'COINS ×2!',
    },
    spareShield: (coins) => `SPARE SHIELD +${coins}`,
    dailyTag: 'Daily Run',
    nearMissTag: 'Near Miss',
    nearMissPopup: 'NEAR MISS',
    overtakePopup: 'OVERTAKE!',
    ghostTag: 'BEST',
    frenzyWarning: 'Frenzy Wave Incoming!',
    frenzyActive: 'FRENZY',
    frenzyClearedPopup: 'FRENZY CLEARED +6',
    starfallWarning: 'Golden Starfall Incoming!',
    starfallActive: 'GOLDEN STARFALL',
    starfallPopup: 'STARFALL!',
    alphaBossWarning: 'Alpha Pterodactyl Incoming!',
    alphaBossPass: (pass, total) => `ALPHA BOSS ${pass}/${total}`,
    alphaBossDuck: 'DUCK!',
    alphaBossJump: 'JUMP!',
    alphaDefeatedPopup: 'BOSS CHEST +15',
    modifiersHud: (pct) => `+${pct}% Coins`,
    hardcoreTag: 'HARDCORE',
    tutorial: {
      jumpTouch: 'Tap the screen to jump',
      jumpKeys: 'Press Space to jump',
      duckTouch: 'Hold “Duck” to slide under',
      duckKeys: 'Hold the down arrow to slide under',
      go: 'Well done! The run starts now',
      skip: 'Skip',
    },
    hazards: {
      none: '',
      sandstorm: 'Sandstorm Gust',
      eruption: 'Lava Plume!',
      tailwind: 'Tailwind →',
      headwind: '← Headwind',
      'sakura-wind': 'Sakura Swirl',
      meteor: 'Lunar Meteor!',
      log: 'Rolling Log!',
      puffer: 'Puffer Fish!',
    },
    tiers: {
      1: 'Warm-Up',
      2: 'Rising Tide',
      3: 'Sky Ambush',
      4: 'Gale Force',
      5: 'Apex Sprint',
    },
  },
  pause: {
    title: 'PAUSED',
    score: 'Score',
    resume: 'Resume',
    restart: 'Restart Run',
    lobby: 'World Lobby',
  },
  settings: {
    title: 'SETTINGS',
    closeAria: 'Close settings',
    sound: 'Sound',
    music: 'Music',
    effects: 'Effects',
    vibration: 'Vibration',
    replayTutorial: 'Replay the tutorial',
    accessibility: 'Accessibility',
    highContrast: 'High-contrast obstacles',
    highContrastHint: 'Frames what to avoid and fades the scenery',
    reducedEffects: 'Fewer effects',
    reducedEffectsHint: 'No shaking, flashes or weather on screen',
  },
  stars: {
    tab: 'Stars',
    won: 'Won',
    intro: 'Three stars per world, to win in Single Biome. Each goal must be reached in a single run.',
    count: (won, total) => `${won} stars out of ${total}`,
    goal: ({ kind, target }) =>
      ({
        score: `Reach ${target} points`,
        coins: `Pick up ${target} coins`,
        'near-misses': `Graze ${target} obstacles`,
        combo: `Reach a ×${target} combo`,
        obstacles: `Clear ${target} obstacles`,
        frenzies: 'Survive a frenzy',
        starfalls: 'Get through a starfall',
        bosses: 'Defeat the Alpha Boss',
      })[kind],
  },
  share: {
    button: 'Share',
    title: 'SHARE',
    closeAria: 'Close sharing',
    points: 'points',
    imageAlt: 'Picture of your score',
    copy: 'Copy the message',
    saveImage: 'Save the picture',
    challengeTitle: 'Challenge a friend',
    challengeHint: (score) =>
      `A link to run this very course, with your ${score} points to beat. It includes your nickname if you set one.`,
    challengeButton: 'Send the challenge',
    challengeMessage: (score, where) =>
      `🦖 I challenge you on Dino Offline: ${score} points (${where}). You get the same course as me!`,
    copied: 'Copied!',
    failed: 'Could not copy',
    message: (score, where, daily) =>
      `🦖 ${score} points on Dino Offline (${where}). ${
        daily ? 'Everyone gets the same course today: can you beat it?' : 'Can you beat it?'
      }`,
  },
  gameOver: {
    title: 'GAME OVER',
    newBest: 'New World Best',
    score: 'Score',
    best: 'Best',
    cleared: 'Cleared',
    peak: 'Peak',
    nearMisses: (count, maxCombo) =>
      maxCombo > 1 ? `${count} Near Misses · ×${maxCombo} Combo` : `${count} Near Misses`,
    frenziesCleared: (count) =>
      count === 1 ? '1 Frenzy Cleared' : `${count} Frenzies Cleared`,
    eventsCleared: (count) =>
      count === 1 ? '1 Starfall Cleared' : `${count} Starfalls Cleared`,
    bossesDefeated: (count) =>
      count === 1 ? '1 Alpha Boss Defeated' : `${count} Alpha Bosses Defeated`,
    modifierBonus: (pct) => `Challenge +${pct}% coins`,
    ghostBeaten: 'Ghost Beaten',
    starsWon: (count, coins) =>
      count === 1 ? `New star: +${coins} coins` : `${count} new stars: +${coins} coins`,
    streakReward: (day, coins) => `Daily challenge, ${day}-day streak: +${coins} coins`,
    nextGoals: 'Next goals',
    recordGoal: (missing) => `Only ${missing} ${missing === 1 ? 'point' : 'points'} from your best`,
    starGoal: (missing) => `Only ${missing} ${missing === 1 ? 'point' : 'points'} from a star`,
    relayLabel: 'Tour du Monde',
    dailyLabel: 'Daily Run',
    earned: (n) => `+${n} Earned`,
    breakdown: (track, bonus, modifiers) =>
      `(${track} track + ${bonus} bonus${modifiers > 0 ? ` + ${modifiers} modifiers` : ''})`,
    balance: 'Balance',
    playAgain: 'Play Again',
    quests: 'Quests',
    shop: 'Shop',
    profile: 'Profile',
    lobby: 'World Lobby',
    share: 'Share',
    hotkeyHint: 'Press Space or Enter to play again',
  },
  shop: {
    title: 'DINO SHOP',
    closeAria: 'Close shop',
    hatLabel: 'Hat',
    trailLabel: 'Trail',
    hatTintLabel: 'Hat Color Tint',
    hatTintDefault: 'Original',
    hatTintCustom: 'Custom color',
    hatTintSelectHint: 'Equip an unlocked hat below to customize its tint.',
    tabSkins: 'Skins',
    tabHats: 'Hats',
    tabTrails: 'Trails',
    tabBoosts: 'Upgrades & Boosts',
    equipped: 'Equipped',
    equip: 'Equip',
    unlock: 'Unlock',
    level: 'Level',
    permanentUpgrade: 'Permanent Upgrade',
    upgrade: 'Upgrade',
    maxLevel: 'Max Level',
    stocked: 'Stocked',
    autoNextRun: 'Auto-used next run',
    full: 'Full',
    buy: 'Buy',
    magnetName: 'Coin Magnet',
    magnetDesc: 'Automatically pulls nearby track coins toward your Dino during runs.',
    greedName: 'Bonus Greed',
    greedDesc: (pct) =>
      `Boosts end-of-run distance bonus coins by +25% per level (+${pct}% active).`,
    shieldName: 'Shield Bubble',
    shieldDesc: 'Absorbs one obstacle collision on your next run with brief invulnerability.',
    headStartName: 'Supersonic Start',
    headStartDesc: 'Launches your next run with a brief invincible dash straight to higher pace.',
  },
  quests: {
    title: 'QUESTS & ACHIEVEMENTS',
    closeAria: 'Close quests',
    dailyReset: 'Daily Reset',
    tabDaily: 'Daily Quests',
    tabAchievements: 'Achievements',
    claimAll: 'Claim All',
    claimed: 'Claimed',
    claim: 'Claim',
    locked: 'Locked',
  },
  profile: {
    title: 'PROFILE & STATS',
    closeAria: 'Close profile',
    defaultName: 'Dino Runner',
    editName: 'Rename',
    saveName: 'Save',
    cancelEdit: 'Cancel',
    namePlaceholder: 'Your runner name...',
    memberSince: (date) => `Active since ${date}`,
    runsSummary: (runs) => `${runs} runs`,
    tabOverview: 'Overview',
    tabRecords: 'Records',
    tabTitles: 'Titles',
    tabSave: 'Save Data',
    bestScore: 'Best Score',
    totalRuns: 'Total Runs',
    totalScore: 'Cumulative Score',
    totalCoinsEarned: 'Total Coins Earned',
    walletBalance: 'Current balance',
    obstaclesCleared: 'Obstacles Cleared',
    trackCoins: 'Track Coins Picked Up',
    nearMisses: 'Near Misses',
    bestCombo: 'Best Combo',
    peakSpeed: 'Peak Speed',
    relayRuns: 'Tour du Monde Runs',
    frenziesCleared: 'Frenzies Cleared',
    ghostsBeaten: 'Ghosts Beaten',
    eventsCleared: 'Starfalls Cleared',
    bossesDefeated: 'Alpha Bosses Defeated',
    powerUps: 'Power-ups Found',
    biomesExplored: 'Biomes Explored',
    collectionTitle: 'Collection & Progress',
    skinsLabel: 'Skins',
    hatsLabel: 'Hats',
    trailsLabel: 'Trails',
    achievementsLabel: 'Achievements',
    relayTitle: 'Tour du Monde',
    relayDesc: 'Continuous marathon across every biome',
    dailyRecordTitle: 'Daily Run',
    dailyDesc: (dateKey, worldName) => `${dateKey} · ${worldName}`,
    runsCount: (n) => (n === 1 ? '1 run' : `${n} runs`),
    historyTitle: 'Your last 7 daily challenges',
    historyStreak: (days, best) => `Streak: ${days} · Best: ${best}`,
    historyNone: 'Not played',
    bestLabel: 'Best',
    modifiedBest: (score) => `${score} with modifiers`,
    ghostSaved: 'Ghost saved',
    noGhost: 'No ghost yet',
    titlesTitle: 'Runner Titles',
    equipTitle: 'Equip',
    equippedTitle: 'Equipped',
    titleLocked: 'Locked',
    saveTitle: 'Browser-Only Storage',
    saveDescription:
      'Your records, coins, cosmetics, ghost replays, quests, and career stats are stored automatically in this browser (localStorage + IndexedDB) with no account or server required.',
    exportBtn: 'Export JSON',
    importBtn: 'Import JSON',
    importSuccess: 'Save backup imported successfully.',
    importError: 'Invalid or corrupted save file.',
    importPrompt: (coins, runs) =>
      `Replace your current progress with this save (${coins} coins, ${runs} runs)?`,
    importConfirmBtn: 'Replace My Progress',
    resetBtn: 'Reset Local Data',
    resetPrompt: 'Permanently erase all local records, coins, and unlocks on this browser?',
    resetConfirmBtn: 'Confirm Reset',
    resetDone: 'Profile data reset.',
  },
  worlds: {
    'classic-desert': {
      name: 'Chrome Desert',
      subtitle: 'Original 1994 Ink',
      trait: 'Day / Night Cycle',
      hazardSummary: 'Cacti & Pterodactyls',
    },
    'volcanic-cinder': {
      name: 'Obsidian Caldera',
      subtitle: 'Smoldering Basalt',
      trait: 'Rising Embers',
      hazardSummary: 'Obsidian Spires & Fire Drakes',
    },
    'arctic-glacier': {
      name: 'Glacial Tundra',
      subtitle: 'Aurora Borealis',
      trait: 'Crisp Snowfall',
      hazardSummary: 'Glacial Spikes & Ice Falcons',
    },
    'kyoto-dusk': {
      name: 'Kyoto Twilight',
      subtitle: 'Vermilion & Sakura',
      trait: 'Drifting Petals',
      hazardSummary: 'Bamboo, Lanterns & Cranes',
    },
    'lunar-orbit': {
      name: 'Lunar Crater',
      subtitle: 'Sea of Tranquility',
      trait: 'Low-G Float',
      hazardSummary: 'Moon Crystals, Beacons & UFOs',
    },
    'primal-jungle': {
      name: 'Primal Jungle',
      subtitle: 'Cretaceous Canopy',
      trait: 'Drifting Fireflies',
      hazardSummary: 'Snapping Plants, Totems & Dragonflies',
    },
    'sunken-reef': {
      name: 'Sunken Reef',
      subtitle: 'Below the Waves',
      trait: 'Floaty Jumps',
      hazardSummary: 'Corals, Ruins & Jellyfish',
    },
  },
  skins: {
    'biome-classic': {
      name: 'Biome Native',
      description: 'Adapts colors & gear to each world',
    },
    'jade-emerald': {
      name: 'Jade Raptor',
      description: 'Deep emerald scales with mint crest',
    },
    'golden-rex': {
      name: 'Gilded Rex',
      description: 'Burnished gold plating & amber trim',
    },
    'frost-mint': {
      name: 'Glacier Mint',
      description: 'Arctic sky hide with snow-white spines',
    },
    'crimson-ash': {
      name: 'Crimson Scale',
      description: 'Scarlet hide with coral ridges',
    },
    'sunset-coral': {
      name: 'Sunset Coral',
      description: 'Warm tangerine hide with plum crest',
    },
    'cyber-cobalt': {
      name: 'Cobalt Steel',
      description: 'Electric blue armor with cyan trim',
    },
    'midnight-plum': {
      name: 'Shadow Plum',
      description: 'Deep twilight violet with lavender spine',
    },
    'obsidian-ghost': {
      name: 'Phantom Bone',
      description: 'Ivory fossil finish with rose eyes',
    },
    'prismatic-gold': {
      name: 'Solar Obsidian',
      description: 'Jet-black obsidian with molten gold plates',
    },
    'moss-hide': {
      name: 'Moss Hide',
      description: 'Ancient bark hide with blooming moss',
    },
    'lagoon-scales': {
      name: 'Lagoon Scales',
      description: 'Reef turquoise with living coral plates',
    },
  },
  hats: {
    none: {
      name: 'No Hat',
      description: 'Classic bare dino silhouette',
    },
    cap: {
      name: 'Arcade Cap',
      description: 'Crimson & white visor cap',
    },
    bandana: {
      name: 'Ninja Bandana',
      description: 'Crimson headband with trailing tails',
    },
    tophat: {
      name: 'Dapper Top Hat',
      description: 'Tall ink-black cylinder with band',
    },
    strawhat: {
      name: 'Sun Straw Hat',
      description: 'Wide woven straw brim with ribbon',
    },
    propeller: {
      name: 'Propeller Beanie',
      description: 'Spinning rotor cap in flight',
    },
    viking: {
      name: 'Viking Helm',
      description: 'Forged iron helm with ivory horns',
    },
    headphones: {
      name: 'Studio Headphones',
      description: 'Padded over-ear cans with teal cups',
    },
    crown: {
      name: 'Royal Crown',
      description: 'Three-point gold crown with ruby',
    },
    wizard: {
      name: 'Starlight Wizard',
      description: 'Tall indigo point hat with gold band',
    },
    halo: {
      name: 'Golden Halo',
      description: 'Luminous floating gold ring overhead',
    },
    explorer: {
      name: 'Explorer Helmet',
      description: 'Sand-colored helmet for deep jungles',
    },
    'diving-mask': {
      name: 'Diving Mask',
      description: 'Mask and snorkel, ready for the reef',
    },
  },
  trails: {
    none: {
      name: 'Classic Dust',
      description: 'Native biome footsteps',
    },
    'ember-sparks': {
      name: 'Ember Sparks',
      description: 'Glowing cinder sparks behind every stride',
    },
    'frost-crystals': {
      name: 'Frost Mist',
      description: 'Crisp icy cyan and snow crystals',
    },
    'sakura-wind': {
      name: 'Sakura Drift',
      description: 'Swirling cherry blossom petals',
    },
    'gold-glitter': {
      name: 'Midas Dust',
      description: 'Shimmering golden coin-dust trail',
    },
    'starlight-wake': {
      name: 'Starlight Wake',
      description: 'Cosmic cyan & violet star motes',
    },
    'firefly-glow': {
      name: 'Firefly Glow',
      description: 'Golden and lime fireflies in your wake',
    },
    'bubble-stream': {
      name: 'Bubble Stream',
      description: 'Air bubbles rising behind you',
    },
  },
  titles: {
    rookie: {
      name: 'Sand Runner',
      description: 'Starter title unlocked from your very first run',
    },
    acrobat: {
      name: 'Slipstream Acrobat',
      description: 'Perform 10 total obstacle near misses',
    },
    'frenzy-survivor': {
      name: 'Frenzy Survivor',
      description: 'Survive 3 Frenzy speed waves',
    },
    'ghost-slayer': {
      name: 'Ghost Slayer',
      description: 'Overtake your own Ghost Runner and set a new record',
    },
    'world-hopper': {
      name: 'World Voyager',
      description: 'Finish at least one run in every world',
    },
    'relay-champion': {
      name: 'Tour du Monde Ace',
      description: 'Reach a score of 900 in Tour du Monde mode',
    },
    'daily-challenger': {
      name: 'Daily Challenger',
      description: 'Complete 3 Daily Run attempts',
    },
    'apex-dino': {
      name: 'Apex Dino',
      description: 'Score 1,000+ in one run and unlock 4 cosmetics',
    },
  },
  achievements: {
    'first-run': {
      name: 'First Steps',
      description: 'Complete your first run in any world',
    },
    'score-100': {
      name: 'Century Sprinter',
      description: 'Reach a score of 100 in a single run',
    },
    'score-500': {
      name: 'Skyline Survivor',
      description: 'Reach a score of 500 in a single run',
    },
    'score-1000': {
      name: 'Apex Legend',
      description: 'Reach a score of 1,000 in a single run',
    },
    'all-worlds': {
      name: 'Biome Explorer',
      description: 'Complete at least one run in every world',
    },
    'coins-50': {
      name: 'Track Collector',
      description: 'Pick up 50 coins directly on the track',
    },
    'obstacles-150': {
      name: 'Hurdle Master',
      description: 'Clear 150 total obstacles across runs',
    },
    'cosmetics-3': {
      name: 'Dressed to Dash',
      description: 'Unlock 3 extra skins, hats, or trails',
    },
    'stars-7': {
      name: 'Stargazer',
      description: 'Win 7 world stars',
    },
    'stars-21': {
      name: 'Full Constellation',
      description: 'Win every star of every world',
    },
    'streak-3': {
      name: 'Regular Runner',
      description: 'Play the daily run 3 days in a row',
    },
    'streak-7': {
      name: 'Perfect Week',
      description: 'Play the daily run 7 days in a row',
    },
    'daily-10': {
      name: 'Daily Habit',
      description: 'Finish 10 daily runs',
    },
    'boss-1': {
      name: 'Alpha Tamer',
      description: 'Defeat the Alpha Boss',
    },
    'frenzies-10': {
      name: 'Storm Rider',
      description: 'Survive 10 frenzies across runs',
    },
    'near-misses-100': {
      name: 'Daredevil',
      description: 'Graze 100 obstacles across runs',
    },
    'combo-10': {
      name: 'Chain Reaction',
      description: 'Reach a ×10 combo',
    },
    'relay-900': {
      name: 'Globetrotter',
      description: 'Score 900 in a single Tour du Monde',
    },
    'power-ups-20': {
      name: 'Bubble Popper',
      description: 'Pick up 20 power-ups on the track',
    },
  },
  questTitle: (q, worldName) => {
    switch (q.kind) {
      case 'single-score':
        return 'High Velocity';
      case 'track-coins':
        return 'Gold Rush';
      case 'clear-obstacles':
        return 'Clean Stride';
      case 'total-score':
        return 'Daily Marathon';
      case 'worlds-today':
        return 'Horizon Hopper';
      case 'world-score':
        return `${worldName ?? ''} Tour`;
    }
  },
  questDesc: (q, worldName) => {
    switch (q.kind) {
      case 'single-score':
        return `Score ${q.target} or more in a single run`;
      case 'track-coins':
        return `Collect ${q.target} track coins today`;
      case 'clear-obstacles':
        return `Clear ${q.target} obstacles today`;
      case 'total-score':
        return `Accumulate ${q.target} total score today`;
      case 'worlds-today':
        return `Run in ${q.target} different worlds today`;
      case 'world-score':
        return `Score ${q.target}+ in ${worldName ?? ''}`;
    }
  },
};

export function getTranslations(lang: Language): TranslationBundle {
  return lang === 'fr' ? FR_BUNDLE : EN_BUNDLE;
}

export function getLocalizedWorld(world: WorldConfig, lang: Language): WorldText {
  return getTranslations(lang).worlds[world.id];
}
