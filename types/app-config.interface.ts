
export interface GameConfig {
  cardCounts: {
    core: number;
    prime: number;
    entourage: number;
    game: number;
  };

  /** Default is a standard html/css button */
  endTurnButtonVariant: 'default' | 'png' | string;

  /** Whether card names sit on an arch (CardFace.tsx) instead of a straight line. */
  isCardNameCurved: boolean;
  
  numerics: {
    actionPointsPerTurn: number;
    actionPointsTotal: number;
    cardsPerDeck: number;
    cardsPerHand: number;
    cardsPerStartingHand: number;
    cardsPerTurn: number;
    maxNumberOfDecks: number;
    numberOfPlayers: number;
  };

  /** When enabled, shows a "Attack Hero" button when available */
  showAttackHeroButton?: boolean;
}

export interface Page {
  /**
   * A short description of the page; used in the `meta` description.
   */
  description?: string;

  /**
   * Optional headline text; renders as the page's `h1` element.
   */
  headline?: string;

  /**
   * Name of the page; e.g. `'News'` or `'Store'`
   */
  name: string;

  /**
   * The routing path of the page; e.g. `/collection`
   */
  route: string;

  /**
   * Optional title text; renders as the page's `meta` title.
   */
  title?: string;

  /**
   * Optional icon name; renders if the link is used in the site's footer.
   */
  icon?: string;

  /**
   * Boolean to indicate if the item should render in the site footer.
   */
  showInFooter?: boolean;

  /**
   * Boolean to indicate if the item should render in the site nav.
   */
  showInNav?: boolean;
}

export type PageId = string;
export type Pages = Record<PageId, Page>;
export type Version = string;

export interface SiteConfig {
  shortName: string;
  longName: string;
  pages: Pages;
  footerButtons: Pages;
  version: Version;
  disableRightClick: boolean;
}

export interface AppConfig {
  gameConfig: GameConfig;
  siteConfig: SiteConfig;
}
