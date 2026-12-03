import { produce } from 'immer';
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  Action,
  ActionResult,
  applyAction,
  Card,
  chooseGreedyAction,
  chooseRandomAction,
  createSeededRng,
  DEFAULT_TURN_SECONDS,
  effectiveCost,
  GameEvent,
  GameState,
  getCardDef,
  getHero,
  isComboOn,
  legalActions,
  MinionInstance,
  PlayerId,
  Rng,
  skillCard,
  skillFor,
  TargetRef,
  turnSeconds,
  WeaponInstance,
} from '../../engine';
import cx from '../../utils/cx';
import { CardDetailOverlay } from '../card-detail/CardDetailOverlay';
import { loadDecks } from '../deck-builder/deck-storage';
import { HandTray } from './HandTray';
import { isPortraitForced } from './use-is-phone';
import {
  DEFAULT_PROFILE,
  foeTheme,
  loadProfile,
  PlayerProfile,
  themeOf,
} from '../player-profile/profile';
import { Button, Panel, Select } from '../ui';
import { playUiSound } from '../ui-theme/ui-sfx';

import { isAccessible, setAccessible, titleIf } from './accessibility';
import { AimArrow } from './AimArrow';
import { gapIndex } from './board-position';
import { BOOST_PREVIEW_DELAY_MS, boostedMinions } from './boost-preview';
import {
  artUrl,
  PLACEHOLDER_ART,
  tokenSkillIcons,
  withSpellDamageText,
} from './card-face-model';
import { CardFace } from './CardFace';
import { ChooseModal, ChooseOption } from './ChooseModal';
import { playBoardConfig } from './config';
import { loadDelayDamage, saveDelayDamage } from './damage-delay';
import { applyDebugSetup } from './debug-setup';
import {
  DeckChoice,
  deckOptions,
  loadChoices,
  saveChoices,
} from './deck-choice';
import { deckRowVars, parseDeckTune } from './deck-row-tune';
import { deckRows } from './deck-rows';
import { DeckRowView } from './DeckRowView';
import {
  describeEvents,
  MYSTERY_HINT,
  mysteryCategory,
} from './describe-events';
import { DragGhost, startDragGhost } from './drag-ghost';
import { fireEndConfetti } from './end-celebration';
import { EnergyBar } from './EnergyBar';
import { fxScaleFor } from './fx-scale';
import {
  fanDrop,
  fanRotation,
  fanX,
  handBase,
  handSink as computeHandSink,
  handZoom,
} from './hand-fan';
import {
  HeroChoice,
  heroOptions,
  loadHeroChoices,
  saveHeroChoices,
} from './hero-choice';
import {
  cardSkillArt,
  heroImage,
  skillCardArt,
  skillIconSrc,
} from './hero-images';
import { getSwing } from './hero-swing-tune';
import { HeroBar } from './HeroBar';
import { HeroSkills } from './HeroSkills';
import { HeroFigure, HeroRing } from './HeroVariants';
import { LabProps } from './lab-props';
import { useLogCardTrigger } from './log-card-trigger';
import type { LogLine } from './log-line';
import { renderLogBlock } from './log/renderLogBlock';
import { buffedMinionIds, minionOvalHeight } from './minion-model';
import { MinionFace } from './MinionFace';
import type { FlashTone } from './motion';
import {
  aimVector,
  area,
  BIG_HIT_DAMAGE,
  flashHit,
  fxMs,
  getImpactMs,
  IMPACT_MS,
  lunge,
  lungeBy,
  nudge,
  reducedMotion,
  setFxScale,
  setImpactMs,
  setPixiFx,
  shoot,
  spot,
  swingImpactMs,
} from './motion';
import { nukeHero } from './nuke-hero';
import type { OnlineGame } from './online/types';
import type { PixiFx } from './pixi-fx';
import { PlayMenu } from './play-menu';
import { parseRingTune } from './ring-tune';
import { sampleLog } from './sample-log';
import { byId } from './setup';
import {
  cancelCardHover,
  isMuted,
  playCardHover,
  playSounds,
  preloadSounds,
  setMuted,
  soundsFor,
  startHoldSound,
  stopHoldSound,
} from './sounds';
import {
  EVENT_FX,
  spellFxFor,
  spellFxForKey,
  spellFxTotalMs,
  spellKeyFor,
} from './spell-fx';
import { fxChain, tuneForSpell } from './spell-fx-tune';
import { spotScaleFor, spotSides } from './spot-anchor';
import { targetLinePath } from './target-line';
import { MinionTip } from './tooltips/MinionTip';
import { TurnControls } from './turn-controls';
import { formatClock, isTimerOn, secondsLeft, setTimerOn } from './turn-timer';
import type { Ghost, Mode, PlayAction, Selection } from './types';
import { activeCard } from './utils/active-card';
import { aimSource } from './utils/aim-source';
import { blankDragImage } from './utils/blank-image-drag';
import { centerOf } from './utils/center-of';
import { groupLog } from './utils/group-log';
import { isSameTarget } from './utils/is-same-target';
import { isSpellHitAction } from './utils/is-spell-hit-action';
import { logHeroName } from './utils/log-hero-name';
import { namedDeck } from './utils/named-deck';
import { newGame } from './utils/new-game';
import { otherPlayer } from './utils/other-player';
import { plain } from './utils/plain';
import { playerLabel } from './utils/player-label';
import { previewFor } from './utils/preview-for';
import { setBodyDraggingClass } from './utils/set-body-dragging-class';
import { spellFxOn } from './utils/spell-effects-on';
import { targetKey } from './utils/target-key';
import { targetOf } from './utils/target-of';
import { withGhosts } from './utils/with-ghosts';
import { useKeepTipsInViewport } from './viewport-nudge';

import minionStyles from '../minion/minion.module.scss';
import styles from './play-board.module.scss';

/**
 * The opaque card that follows the pointer during a hand drag
 */
let activeGhost: DragGhost | null = null;

/**
 * Un-hides the dragged hand card once the ghost has flown back to it (at once
 * when there is no ghost), so the real card and the ghost are never both
 * visible.
 */
const clearDraggedHandWhenLanded = (set: (value: null) => void) => {
  return activeGhost ? activeGhost.whenDone(() => set(null)) : set(null);
};

/**
 * The main game board: the two heroes, their hands and boards, the log and the
 * deck tracker. The game state is kept here, and passed down to the other
 * components that render it. The game state is updated by the engine, and the
 * effects, sounds and log lines are played here.
 *
 * The board is a single page app, so it does not reload when you start a new
 * game. The game state is kept in memory, and the board is re-rendered when it
 * changes. The board is also a single page app, so it does not reload when you
 * start a new game. The game state is kept in memory, and the board is
 * re-rendered when it changes.
 */
export const PlayBoard = ({
  lab,
  online,
}: {
  lab?: LabProps;
  online?: OnlineGame;
}) => {
  /**
   * The current game state, or null if the game has not started yet. The
   * state is updated by the engine, and the effects, sounds and log lines
   * are played here.
   */
  const [state, setState] = useState<GameState | null>(null);

  /** One entry per action, oldest first. */
  const [log, setLog] = useState<LogLine[][]>([]);

  /**
   * Each player's deck list at the start, for the deck tracker on the right.
   */
  const [startDecks, setStartDecks] = useState<Record<PlayerId, string[]>>({
    '0': [],
    '1': [],
  });

  const [deckNames, setDeckNames] = useState<Record<PlayerId, string>>({
    '0': '',
    '1': '',
  });

  const [selection, setSelection] = useState<Selection | null>(null);

  /** The card whose big view is open (right-click on a minion) */
  const [inspect, setInspect] = useState<Card | null>(null);
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<Mode>(online ? 'online' : 'ai');
  const [smartAi, setSmartAi] = useState(true);
  const modeRef = useRef<Mode>(online ? 'online' : 'ai');
  const viewerRef = useRef<PlayerId>('0');
  modeRef.current = mode;
  const [menuOpen, setMenuOpen] = useState(false);

  /**
   * On a narrow window the log and the deck list are hidden and open as
   * popups from buttons beside Menu (see `.panelButtons` in the stylesheet).
   */
  const [sidePanel, setSidePanel] = useState<'log' | 'deck' | null>(null);

  /**
   * Online: why the game ended, when it was not by play (a dropped
   * opponent).
   */
  const [endNote, setEndNote] = useState('');

  /**
   * The player's name and colour theme, edited on the /profile page (this
   * browser only for now; see player-profile/profile.ts).
   */
  const [profile, setProfileState] = useState<PlayerProfile>(DEFAULT_PROFILE);
  useEffect(() => setProfileState(loadProfile()), []);

  /**
   * Each side's foe color
   */
  const foeColor =
    online && themeOf(online.opponent.color).id !== themeOf(profile.theme).id
      ? themeOf(online.opponent.color).color
      : foeTheme(profile.theme).color;

  /**
   * Each side's colour: yours is your theme; the other seat is red (blue if you
   * chose red).
   */
  const sideColors = {
    '0': themeOf(profile.theme).color,
    '1': foeColor,
  } as Record<'0' | '1', string>;

  const logBlocks = log.flatMap(groupLog);
  const firstTurnBlock = logBlocks.findIndex((block) => {
    return block[0].kind === 'turn';
  });

  /**
   * The "New game" deck picker: null when closed, else the choices being
   * edited.
   */
  const [picker, setPicker] = useState<Record<PlayerId, DeckChoice> | null>(
    null,
  );
  const [heroPicker, setHeroPicker] = useState<Record<PlayerId, HeroChoice>>({
    '0': 'random',
    '1': 'random',
  });

  /** The spell just cast, shown briefly in the middle of the board. */
  const [castFx, setCastFx] = useState<{
    card: Card;
    owner: PlayerId;
    n: number;
    art?: string;
  } | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  useEffect(() => setSoundOn(!isMuted()), []);

  /** Damage waits for a spell's whole effect (on by default; saved). */
  const [delayDamage, setDelayDamage] = useState(true);
  useEffect(() => setDelayDamage(loadDelayDamage()), []);

  /**
   * Loads the Pixi effects layer (its own chunk, so the page does not wait
   * for it); until it is ready, or if it cannot start (no WebGL), the DOM
   * effects play. ?fx=off skips it and every spell effect.
   */
  useEffect(() => {
    if (!spellFxOn()) return;
    let isCurrent = true;
    let fx: PixiFx | null = null;
    import('./pixi-fx')
      .then(({ createPixiFx }) => {
        if (!isCurrent) return;
        try {
          fx = createPixiFx();
          setPixiFx(fx);
        } catch {
          setPixiFx(null);
        }
      })
      .catch(() => setPixiFx(null));
    return () => {
      isCurrent = false;
      setPixiFx(null);
      fx?.destroy();
    };
  }, []);

  /** Accessibility mode (one menu option for now): hover titles, a visible
   * focus outline and explicit "Play" buttons after selecting a card. Off by
   * default; saved. More settings will be split out of it later.
   */
  const [a11y, setA11y] = useState(false);
  const logCardTrigger = useLogCardTrigger();
  useEffect(() => setA11y(isAccessible()), []);

  /**
   * Each hero is drawn as the Vol 14 figure card
   * (components/play-board/HeroVariants.tsx); ?herofig=0 brings back the old
   * bar.
   */
  const [figUi, setFigUi] = useState(true);

  useEffect(() => {
    return setFigUi(
      new URLSearchParams(window.location.search).get('herofig') !== '0',
    );
  }, []);

  /**
   * The hero is drawn as the thin ring with orbiting sockets (its look:
   * RING_DEFAULTS, over the `r_<field>` params the hero lab writes);
   * ?herotype=figure brings back the figure card.
   */
  const [heroType, setHeroType] = useState<'figure' | 'ring'>('ring');
  const [ringTune, setRingTune] = useState(() => parseRingTune(''));

  /**
   * The deck panel's rows (the `-DECK` strip behind each name): DECK_DEFAULTS
   * over the `d_<field>` params the deck lab writes.
   */
  const [deckTune, setDeckTune] = useState(() => parseDeckTune(''));
  useEffect(() => {
    setHeroType(
      new URLSearchParams(window.location.search).get('herotype') === 'figure'
        ? 'figure'
        : 'ring',
    );
    setRingTune(parseRingTune(window.location.search));
    setDeckTune(parseDeckTune(window.location.search));
  }, []);

  /**
   * Turn timer: 60 s per turn (15 s with Cronus on a board), on by default;
   * running out ends the turn. Local stand-in for a server clock.
   */
  const [timerOn, setTimerOnState] = useState(true);
  useEffect(() => setTimerOnState(isTimerOn()), []);
  const [gameKey, setGameKey] = useState(0);
  const turnStartedAt = useRef(Date.now());

  /** Online: the server's time left when the turn changed hands. */
  const turnClockMs = useRef<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const rngRef = useRef<Rng | null>(null);

  /**
   * The log shows the newest line at the bottom and stays pinned there unless
   * you scroll up to read older events.
   */
  const logRef = useRef<HTMLDivElement | null>(null);
  const logPinned = useRef(true);

  // Targeting line: where the pointer is, which character it is over, and the
  // DOM nodes to draw between.
  /**
   * The AI's pending targeted action: shown as an arrow first (a card from hand
   * starts at the hero, so it stays hidden).
   */
  /**
   * Minions that just died stay on the board as ghosts while their death plays,
   * then the row closes up.
   */
  const [ghosts, setGhosts] = useState<Ghost[]>([]);

  /**
   * A weapon that broke on its last use stays on the hero bar until the swing
   * that broke it is over (state drops it at once).
   */
  const [heldWeapons, setHeldWeapons] = useState<
    Partial<Record<PlayerId, WeaponInstance>>
  >({});

  const holdBrokenWeapon = (
    owner: PlayerId,
    weapon: WeaponInstance,
    delayMs = 0,
  ): void => {
    if (reducedMotion()) return;
    const broken = { ...weapon, durability: 0 };
    setHeldWeapons((old) => ({ ...old, [owner]: broken }));
    setTimeout(
      () => {
        return setHeldWeapons((old) => {
          const next = { ...old };
          delete next[owner];
          return next;
        });
      },
      delayMs + getSwing('hero').totalMs,
    );
  };

  // A minion played from your hand: its card flies from the hand to the slot,
  // and the minion's landing waits for it.
  /**
   * When a freshly played minion has finished landing, so a Stampede attack
   * waits before it lunges.
   */
  const landedAt = useRef(new Map<number, number>());
  const [foeAim, setFoeAim] = useState<{
    action: Action;
    from: string;
    /** Absent for a card with no target: it is only shown picked in the hand */
    to?: TargetRef;
    /** How long it is shown before the action happens (default AI_AIM_MS) */
    holdMs?: number;
  } | null>(null);

  const [hover, setHover] = useState<TargetRef | null>(null);
  const nodes = useRef(new Map<string, HTMLElement>());

  const track = (key: string) => {
    return (el: HTMLElement | null) => {
      if (el) nodes.current.set(key, el);
      else nodes.current.delete(key);
    };
  };

  const label = (player: PlayerId) => {
    return online && player === '1'
      ? `${online.opponent.name}${online.opponent.isBot ? ' (bot)' : ''}`
      : playerLabel(player, mode, profile.name);
  };

  const start = useCallback(() => {
    const ghost = newGame(
      modeRef.current === 'ai',
      lab ? playBoardConfig.LAB_SEED : undefined,
    );
    rngRef.current = ghost.rng;
    setState(ghost.state);
    setStartDecks(ghost.decks);
    setDeckNames(ghost.deckNames);

    const [action, second] =
      ghost.first === '0' ? ['Player 1', 'Player 2'] : ['Player 2', 'Player 1'];

    setLog([
      [
        {
          kind: 'info',
          text: `New game. **${action}** goes first; **${second}** starts with an extra card (__The Orb__).`,
        },
        {
          kind: 'info',
          text: `**Player 1** plays ${ghost.deckNames['0']}${logHeroName(ghost.state, '0')}; **Player 2** plays ${ghost.deckNames['1']}${logHeroName(ghost.state, '1')}.`,
        },
      ],
    ]);

    setSelection(null);
    setMessage('');
    setFoeAim(null);
    setGameKey((key) => key + 1);
  }, []);

  /**
   * While something is selected: follow the pointer (for the targeting line),
   * and let Escape or a
   * right-click cancel the selection.
   */
  const hasSelection = selection !== null;
  useEffect(() => {
    if (!hasSelection) return;

    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelection(null);
    };

    const rightClick = (event: MouseEvent) => {
      event.preventDefault(); // no browser context menu while cancelling
      setSelection(null);
    };

    window.addEventListener('keydown', key);
    window.addEventListener('contextmenu', rightClick);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('contextmenu', rightClick);
    };
  }, [hasSelection]);

  useEffect(() => {
    const el = logRef.current;
    if (el && logPinned.current) el.scrollTop = el.scrollHeight;
  }, [log]);

  useEffect(() => {
    if (!menuOpen) return;
    const key = (event: KeyboardEvent) => {
      return event.key === 'Escape' && setMenuOpen(false);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [menuOpen]);

  useKeepTipsInViewport();
  useEffect(preloadSounds, []);

  // Start on the client only: the deck shuffle uses the clock, which would not
  // match server rendering.
  useEffect(() => {
    if (!online) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  // `body.dragging` hides the hover popups during a drag. A dropped card that
  // gets played unmounts its own button, so its
  // dragend never reaches React; clear the class on any drop/dragend, on the
  // first mouse move after a drag (browsers send
  // none during a native drag), and whenever the game state changes, so the
  // tooltips can never stay hidden.
  useEffect(() => {
    const off = () => setBodyDraggingClass(false);
    window.addEventListener('mousemove', off);
    window.addEventListener('drop', off, true);
    window.addEventListener('dragend', off, true);
    return () => {
      window.removeEventListener('mousemove', off);
      window.removeEventListener('drop', off, true);
      window.removeEventListener('dragend', off, true);
    };
  }, []);

  useEffect(() => {
    setBodyDraggingClass(false);
    // the card under the pointer may be a different one now
    underHand.current = null;
    stopStepping();
    hoverRef.current = null;
    setHoverHand(null);
  }, [state]);

  /**
   * Plays out one action that has happened (`result` is the new state and
   * what happened): the pictures, sounds, effects and log line. Locally it
   * follows `applyAction`; online it follows a move from the server.
   */
  const commit = useCallback(
    (action: Action, result: ActionResult) => {
      if (!state) return;
      setMessage('');
      setSelection(null);
      // keep no button "focused" after an action
      (document.activeElement as HTMLElement | null)?.blur?.();

      /**
       * The card a PlayCard action played. Online, the opponent's hand is
       * hidden from us, so the server's CardPlayed event names it instead (it
       * is blank for a face-down Mystery, which stays unseen).
       */
      const playedEvent = result.events.find(
        (event) => event.type === 'CardPlayed',
      );
      const playedCardId =
        action.type === 'PlayCard'
          ? (playedEvent?.type === 'CardPlayed' && playedEvent.cardId) ||
            state.players[state.activePlayer].hand[action.handIndex]?.cardId
          : undefined;

      if (action.type === 'PlayCard') {
        const played = byId.get(playedCardId ?? '');
        // Every card played gets the cast popup (minions and weapons too); a
        // Mystery goes face down, so it never does (that would show the card).
        if (played && !getCardDef(played)?.mystery) {
          setCastFx({ card: played, owner: state.activePlayer, n: Date.now() });
        }
      }

      if (action.type === 'HeroSkill') {
        /** Every hero skill gets the cast popup, like a spell. */
        const heroId = state.players[state.activePlayer].hero?.id;
        const skill = skillFor(
          state.players[state.activePlayer].hero,
          action.skill,
        );

        if (heroId && skill)
          setCastFx({
            card: skillCard(heroId, skill),
            owner: state.activePlayer,
            n: Date.now(),
            art: skill.artCardId
              ? cardSkillArt(skill.artCardId)
              : skillCardArt(heroId, skill.index),
          });
      }

      const summoned = result.events.find(
        (event) => event.type === 'MinionPlayed',
      );
      if (summoned && summoned.type === 'MinionPlayed') {
        landedAt.current.set(summoned.instanceId, Date.now() + 520);
      }

      /** Which show a spell or skill puts on (the default is the orb). */
      const castingPlayer = state.players[state.activePlayer];
      const fxKind = spellFxFor(action, castingPlayer.hero?.id, playedCardId);
      const spellKey = spellKeyFor(
        action,
        castingPlayer.hero?.id,
        playedCardId,
      );
      const fxTune = tuneForSpell(spellKey);

      /**
       * Every minion that is summoned or played gets the summon effect, centred
       * on it once it is on the board (its node exists after the next render,
       * and a played minion first flies in from the hand).
       */
      if (spellFxOn()) {
        // A skill or card that starts from the summon look uses its own tweaks.
        const summonKey =
          spellKey && fxChain(spellKey).includes(playBoardConfig.SUMMON_FX_KEY)
            ? spellKey
            : playBoardConfig.SUMMON_FX_KEY;

        // Each in its own callback: a delayed closure over a loop variable
        // would see the last minion (this build shares those variables).
        result.events.forEach((event) => {
          if (event.type !== 'MinionSummoned' && event.type !== 'MinionPlayed')
            return;
          const { instanceId } = event;
          const wait =
            event.type === 'MinionPlayed'
              ? playBoardConfig.SUMMON_LANDED_MS
              : playBoardConfig.SUMMON_RENDER_MS;
          setTimeout(() => {
            const node = nodes.current.get(`m${instanceId}`);
            if (node) spot(node, tuneForSpell(summonKey), true);
          }, wait);
        });
      }

      // Attacks are thrown at the target; a big hit jolts the table when it
      // lands.
      if (action.type === 'Attack' || action.type === 'WeaponAttack') {
        const from = nodes.current.get(
          action.type === 'Attack'
            ? `m${action.attackerId}`
            : `h${state.activePlayer}`,
        );
        const to = action.target && nodes.current.get(targetKey(action.target));

        // A hero swings heavier than a minion lunges, so its hit lands later.
        const kind = action.type === 'WeaponAttack' ? 'hero' : 'minion';
        setImpactMs(swingImpactMs(kind));
        const owner = state.activePlayer;
        const weaponBefore = state.players[owner].weapon;
        if (
          kind === 'hero' &&
          weaponBefore &&
          !result.state.players[owner].weapon
        ) {
          holdBrokenWeapon(owner, weaponBefore);
        }

        /**
         * A minion that attacks (Stampede) before it has landed would lunge
         * unseen: wait for it to land.
         */
        const wait =
          action.type === 'Attack'
            ? Math.max(
                0,
                (landedAt.current.get(action.attackerId) ?? 0) - Date.now(),
              )
            : 0;

        /**
         * An attacker that dies in the exchange is replaced by a death ghost on
         * the next render, so the lunge goes to the ghost
         * (which is already visible, so it does not wait for the landing).
         */
        const attackerDies =
          action.type === 'Attack' &&
          result.events.some((event) => {
            return (
              event.type === 'MinionDied' &&
              event.instanceId === action.attackerId
            );
          });

        if (from && to) {
          // read now: the target may be dead and gone when the lunge starts
          const vec = aimVector(from, to);
          if (attackerDies && action.type === 'Attack') {
            const id = action.attackerId;
            setTimeout(() => {
              const ghost = nodes.current.get(`g${id}`);
              if (ghost) lungeBy(ghost, vec, kind);
            }, 30);
          } else if (wait > 0) setTimeout(() => lungeBy(from, vec, kind), wait);
          else lungeBy(from, vec, kind);
        }
      } else {
        // Anything else that hurts (a spell) uses the default timing, not the
        // hero swing's from the last attack.
        /**
         * Damage lands at the first impact, or with the setting on (the
         * default) when the whole effect has played out, volley included: the
         * numbers, the hurt shake, the table jolt and the health shown all
         * follow this one time.
         */
        const volleyPlays = Math.max(1, Math.round(fxTune.volleyCount));
        const hits = result.events.filter((event) => {
          return event.type === 'MinionDamaged' || event.type === 'HeroDamaged';
        }).length;

        const isAimedKind = fxKind === 'travel' || fxKind === 'strike';
        const shots = (isAimedKind ? Math.max(1, hits) : 1) * volleyPlays;

        setImpactMs(
          !spellFxOn()
            ? IMPACT_MS
            : loadDelayDamage()
              ? spellFxTotalMs(fxKind, fxTune, shots)
              : fxMs(fxKind, fxTune),
        );
      }

      // A big hit from anything (an attack or a spell) jolts the table when
      // it lands.
      const dealt = result.events.reduce((count, event) => {
        return (
          count +
          (event.type === 'MinionDamaged' || event.type === 'HeroDamaged'
            ? event.amount
            : 0)
        );
      }, 0);

      if (dealt >= BIG_HIT_DAMAGE && tableRef.current) {
        nudge(tableRef.current, dealt);
      }

      // A spell's target flashes where it was hit (on unless ?fx=off). A
      // minion that dies gets its death ghost instead.
      const isSpellHit =
        action.type !== 'Attack' && action.type !== 'WeaponAttack';

      /**
       * A spot effect (a nova) plays once, centred on the spell's target or
       * on the caster's hero, whether or not anything was damaged (an armor
       * skill damages nothing).
       */
      if (
        isSpellHitAction(action) &&
        spellFxOn() &&
        fxKind === 'spot' &&
        spellKey
      ) {
        const spotSideList = spotSides(fxTune.spotAnchor, state.activePlayer);
        const spotKeys =
          spotSideList.length > 0
            ? spotSideList.flatMap((side) => {
                return state.players[side].board.map((minion) => {
                  return `m${minion.instanceId}`;
                });
              })
            : [
                'target' in action && action.target
                  ? targetKey(action.target)
                  : `h${state.activePlayer}`,
              ];
        const plays = Math.max(1, Math.round(fxTune.volleyCount));

        spotKeys.forEach((spotKey, index) => {
          const spotNode = nodes.current.get(spotKey);
          if (!spotNode) return;
          // The tune's pixel numbers are for the lab's minion; a minion of
          // another size (a smaller layout) gets them scaled to match.
          const scale = spotScaleFor(
            spotKey.startsWith('m'),
            spotNode.offsetWidth,
          );
          for (let play = 0; play < plays; play++) {
            const delay =
              index * fxTune.spotStagger + play * fxTune.volleyDelay;
            spot(spotNode, fxTune, false, delay, scale);
          }
        });
      }

      /**
       * An area effect (a global spell) plays once over the minions on the side
       * it covers, whether or not anything is damaged.
       */
      if (
        isSpellHitAction(action) &&
        spellFxOn() &&
        fxKind === 'area' &&
        spellKey
      ) {
        const foe = state.activePlayer === '0' ? '1' : '0';
        const sides =
          fxTune.areaRegion === 'mine'
            ? [state.activePlayer]
            : fxTune.areaRegion === 'both'
              ? ['0', '1']
              : [foe];

        const covered = sides.flatMap((side) => {
          return state.players[side as PlayerId].board.map((minion) => {
            return nodes.current.get(`m${minion.instanceId}`);
          });
        });

        const els = covered.filter((el): el is HTMLElement => !!el);
        if (els.length > 0) {
          const plays = Math.max(1, Math.round(fxTune.volleyCount));
          for (let play = 0; play < plays; play++) {
            area(els, fxTune, play * fxTune.volleyDelay);
          }
          if (fxTune.areaShake > 0 && tableRef.current) {
            nudge(tableRef.current, fxTune.areaShake);
          }
        }
      }

      /**
       * A spell's orb flies from the caster's hero to each
       * target, and the hit (flash, numbers, jolt, death) waits for it.
       */
      let shot = false;
      if (isSpellHit && spellFxOn()) {
        const deadIds = new Set(
          result.events.flatMap((event) => {
            return event.type === 'MinionDied' ? [event.instanceId] : [];
          }),
        );

        /**
         * A spell flies from its card's slot in the viewer's hand; the other
         * seat's cards, whose hand is face-down backs with no slot, fly from
         * the hero. A hero skill is handled below.
         */
        const isViewersCard =
          action.type === 'PlayCard' &&
          state.activePlayer === viewerRef.current;

        const cardNode =
          action.type === 'PlayCard' && isViewersCard
            ? nodes.current.get(`c${action.handIndex}`)
            : undefined;

        // A hero skill starts at its own socket on the hero (any skill number,
        // so skills 2 and the ultimate need nothing more), else at the hero.
        const skillNode =
          action.type === 'HeroSkill'
            ? nodes.current.get(`s${state.activePlayer}-${action.skill}`)
            : undefined;

        const caster =
          cardNode ?? skillNode ?? nodes.current.get(`h${state.activePlayer}`);

        /**
         * Damage comes from the action's own source (the hand slot, the skill
         * socket or the hero) until a trigger fires; the damage after that
         * comes from the minion whose trigger it is (Jotunn at the end of the
         * turn), with that card's own look.
         */
        let sourceNode = caster;
        let shotIndex = 0;
        let sourceKind = fxKind;
        let sourceTune = fxTune;
        for (const dragEvent of result.events) {
          if (dragEvent.type === 'TriggerFired') {
            const own =
              dragEvent.instanceId === undefined
                ? undefined
                : nodes.current.get(`m${dragEvent.instanceId}`);
            sourceNode = own ?? nodes.current.get(`h${dragEvent.player}`);
            sourceKind = spellFxForKey(dragEvent.cardId);
            sourceTune = tuneForSpell(dragEvent.cardId);
            continue;
          }

          const key =
            dragEvent.type === 'MinionDamaged'
              ? `m${dragEvent.instanceId}`
              : dragEvent.type === 'HeroDamaged'
                ? `h${dragEvent.player}`
                : null;

          const node = key && nodes.current.get(key);
          if (!node) continue;
          const isTravel = sourceKind === 'travel' || sourceKind === 'strike';
          const isDead =
            dragEvent.type === 'MinionDamaged' &&
            deadIds.has(dragEvent.instanceId);

          // The volley: each hit plays `volleyCount` times, and every
          // animation (across targets too) starts `volleyDelay` after the last.
          const plays = Math.max(1, Math.round(sourceTune.volleyCount));
          for (let play = 0; play < plays; play++) {
            const wait = shotIndex * sourceTune.volleyDelay;
            shotIndex += 1;
            if (isTravel && sourceNode && sourceNode !== node) {
              shoot(sourceNode, node, sourceKind, sourceTune, wait);
              shot = true;
            }
            if (!isDead) flashHit(node, 'hit', sourceTune, wait);
          }
        }
      }

      // Heals flash green and buffs gold (also off with ?fx=off).
      if (isSpellHit && spellFxOn()) {
        /**
         * A heal, buff or death can have an effect of its own (a spot on what
         * it happened to), once its look is baked (it has an entry in
         * `EVENT_FX`); it lands with the hit.
         */
        const eventSpot = (key: string, event: string) => {
          if (!(event in EVENT_FX)) return;
          const node = nodes.current.get(key);
          if (node) spot(node, tuneForSpell(event), false, getImpactMs());
        };

        const flashKey = (key: string, tone: FlashTone) => {
          const node = nodes.current.get(key);
          if (node) flashHit(node, tone, fxTune);
        };

        for (const dragEvent of result.events) {
          if (dragEvent.type !== 'Healed' || dragEvent.amount <= 0) continue;
          flashKey(targetKey(dragEvent.target), 'heal');
          eventSpot(targetKey(dragEvent.target), 'heal');
        }

        for (const player of ['0', '1'] as const) {
          const buffed = buffedMinionIds(
            state.players[player].board,
            result.state.players[player].board,
          );
          for (const id of buffed) {
            flashKey(`m${id}`, 'buff');
            eventSpot(`m${id}`, 'buff');
          }
        }
      }

      const died = result.events.filter(
        (event): event is Extract<GameEvent, { type: 'MinionDied' }> => {
          return event.type === 'MinionDied';
        },
      );

      // A death can have an effect of its own where the minion stood (once its
      // look is baked into `EVENT_FX`), landing with the killing blow.
      if (spellFxOn() && 'death' in EVENT_FX) {
        died.forEach((event) => {
          const node = nodes.current.get(`m${event.instanceId}`);
          if (node) spot(node, tuneForSpell('death'), false, getImpactMs());
        });
      }

      if (died.length > 0 && !reducedMotion()) {
        const fresh: Ghost[] = [];
        for (const event of died) {
          const index = state.players[event.player].board.findIndex(
            (minion) => minion.instanceId === event.instanceId,
          );
          if (index >= 0)
            fresh.push({
              key: event.instanceId,
              owner: event.player,
              index,
              m: state.players[event.player].board[index],
              delay:
                action.type === 'Attack' ||
                action.type === 'WeaponAttack' ||
                shot
                  ? getImpactMs()
                  : 0,
            });
        }
        setGhosts((old) => [...old, ...fresh]);
        setTimeout(
          () => setGhosts((old) => old.filter((game) => !fresh.includes(game))),
          playBoardConfig.DEATH_MS + getImpactMs() + 50,
        );
      }

      setState(result.state);
      /** Sounds wait for the picture's impact: the strike of an attack. */
      const isAttack =
        action.type === 'Attack' || action.type === 'WeaponAttack';

      playSounds(
        soundsFor(result.events),
        reducedMotion() ? 0 : isAttack ? getImpactMs() / 1000 : 0,
      );

      setLog((old) => {
        return [
          ...old,
          describeEvents(
            result.events,
            byId,
            state,
            result.state,
            modeRef.current !== 'hotseat' ? '0' : null,
          ),
        ].slice(-100);
      });
    },
    [state],
  );

  const dispatch = useCallback(
    (action: Action) => {
      if (!state) return;

      if (online) {
        online.send(action);
        return;
      }

      if (!rngRef.current) return;
      const result = applyAction(state, action, {
        rng: rngRef.current,
        catalog: byId,
      });

      if ('error' in result) {
        // An action that arrives after the game ended (the AI's queued move
        // when you concede on its turn) is dropped without a message.
        if (result.error !== 'GAME_OVER')
          setMessage(`Not allowed: ${result.error}`);
        return;
      }

      commit(action, result);
    },
    [state, commit, online],
  );

  /**
   * Online: the first state arrives with the game, then each move from the
   * server is played out in order. One per render, because `commit` reads the
   * state before the move.
   */
  const playedUpdates = useRef(0);
  /** The update whose "opponent is about to" preview has already been shown. */
  const announcedUpdate = useRef(-1);
  useEffect(() => {
    if (!online) return;
    if (!state) {
      rngRef.current = createSeededRng(1);
      turnClockMs.current = online.initial.msLeft;
      setState(online.initial.state);
      setStartDecks({ '0': online.myDeck, '1': [] });
      setDeckNames({ '0': '', '1': '' });
      setGameKey((key) => key + 1);
      return;
    }

    // While the opponent's move is being previewed, it waits.
    if (foeAim) return;
    const next = online.updates[playedUpdates.current];
    if (!next) return;

    /**
     * The opponent's move arrives already done, so show it first the way the
     * AI's is: its picked card in the hand, and an aiming arrow when it has a
     * target. Your own moves, and a turn ending, are not previewed.
     */
    const isFoeMove =
      state.activePlayer !== '0' && next.action.type !== 'EndTurn';

    // Behind the server (more moves waiting), skip the preview to catch up.
    const isBehind = online.updates.length - playedUpdates.current > 1;
    const isPreviewable =
      next.action.type === 'PlayCard' ||
      next.action.type === 'Attack' ||
      next.action.type === 'WeaponAttack' ||
      next.action.type === 'HeroSkill';
    if (
      isFoeMove &&
      isPreviewable &&
      !isBehind &&
      announcedUpdate.current !== playedUpdates.current
    ) {
      const preview = previewFor(next.action);
      if (preview) {
        setFoeAim(preview);
        return;
      }
    }

    playedUpdates.current += 1;
    const { state: after, msLeft } = next.view;
    if (next.note === 'opponent-left') {
      setEndNote(
        'Your opponent disconnected, so the game was conceded for them.',
      );
    }

    const isNewTurn =
      after.turn !== state.turn || after.activePlayer !== state.activePlayer;

    // The server's clock is the one that counts.
    if (isNewTurn) turnClockMs.current = msLeft;
    try {
      commit(next.action, { state: after, events: next.events });
    } catch (error) {
      // A picture or sound that fails must never leave this window on an old
      // state: the server's state is the truth, so take it as it is.
      console.error('Could not play out a move; resyncing', error);
      setState(after);
    }
  }, [online, online?.updates, state, commit, foeAim]);

  const onlineError = online?.error;
  useEffect(() => {
    if (onlineError) setMessage(`Not allowed: ${onlineError}`);
  }, [onlineError]);

  /**
   * The viewer is who sits at the bottom: always Player 1 against the AI, the
   * active player in hot-seat.
   */
  const viewer: PlayerId = !state
    ? '0'
    : mode === 'hotseat'
      ? state.activePlayer
      : '0';
  viewerRef.current = viewer;

  /**
   * The end-of-game confetti, once when a game ends (or when the lab's end
   * screen preview turns on). In hot-seat both seats are at the screen, so it
   * counts as a win.
   */
  const gameEnded = state?.status === 'over' || !!lab?.endPreview;

  /**
   * Who the end screen says won (the lab's preview picks a side: you, or the
   * opponent).
   */
  const endWinner = lab?.endPreview
    ? lab.endPreview === 'win'
      ? viewer
      : otherPlayer(viewer)
    : state?.winner;

  useEffect(() => {
    if (!gameEnded) return;
    const winner = state?.winner;
    void fireEndConfetti(
      lab?.endPreview
        ? lab.endPreview === 'win'
        : mode === 'hotseat' || winner === viewerRef.current,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameEnded]);

  const aiToMove =
    !lab &&
    !!state &&
    mode === 'ai' &&
    state.status === 'playing' &&
    state.activePlayer === playBoardConfig.AI_PLAYER;

  /**
   * Lab mode: keep the boards and energy in step with the props without
   * touching the hands, decks or heroes.
   */
  const labKey = lab
    ? JSON.stringify([lab.boards, lab.energy, lab.active])
    : '';

  const logSample = lab?.logSample;
  useEffect(() => {
    if (logSample) setLog(sampleLog(logSample));
  }, [logSample]);

  useEffect(() => {
    if (!lab) return;
    setState((old) => {
      if (!old) return old;
      const cleared = produce(old, (game) => {
        (['0', '1'] as PlayerId[]).forEach((player) => {
          game.players[player].board = [];
        });
        if (lab.active) game.activePlayer = lab.active;
      });
      return applyDebugSetup(
        cleared,
        {
          boards: lab.boards,
          weapons: { '0': undefined, '1': undefined },
          energy: lab.energy,
        },
        byId,
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labKey, gameKey]);

  /**
   * The clock restarts whenever a turn begins (or a new game). It is shown on
   * every turn, the bot's too, but only a human's turn can run out.
   */
  const isClockShown =
    !lab && (!!online || timerOn) && !!state && state.status === 'playing';
  const timerApplies = isClockShown && !aiToMove;

  useEffect(() => {
    const msLeft = turnClockMs.current;
    turnClockMs.current = null;
    const limitMs = (state ? turnSeconds(state, byId) : 0) * 1000;
    turnStartedAt.current =
      msLeft === null ? Date.now() : Date.now() - (limitMs - msLeft);
    setNow(Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.turn, state?.activePlayer, gameKey]);

  useEffect(() => {
    if (!isClockShown) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [isClockShown]);

  const turnLimit = state ? turnSeconds(state, byId) : DEFAULT_TURN_SECONDS;
  const clockLeft = secondsLeft(turnStartedAt.current, now, turnLimit);
  const timedOut = timerApplies && clockLeft <= 0;

  /**
   * The timer bar drains every frame from the exact time left (the clock text
   * above counts whole seconds, which made the bar step once a second).
   */
  const timerFillRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!isClockShown) return;
    let frame = 0;
    const draw = () => {
      const left = Math.max(
        0,
        turnLimit - (Date.now() - turnStartedAt.current) / 1000,
      );
      if (timerFillRef.current)
        timerFillRef.current.style.width = `${Math.min(100, (left / turnLimit) * 100)}%`;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [isClockShown, turnLimit, gameKey, state?.turn, state?.activePlayer]);

  useEffect(() => {
    // Online, the server ends the turn when time is up.
    if (timedOut && !online) dispatch({ type: 'EndTurn' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timedOut]);

  // The AI takes one action per tick, so you can follow what it does. A
  // targeted action first shows an aiming arrow.
  useEffect(() => {
    if (!aiToMove || !state || !rngRef.current || foeAim) return;
    const rng = rngRef.current;
    const timer = setTimeout(() => {
      const action = (smartAi ? chooseGreedyAction : chooseRandomAction)(
        state,
        byId,
        rng,
      );
      const to = targetOf(action);
      if (!to) return dispatch(action);
      setFoeAim({
        action,
        from: aimSource(action, playBoardConfig.AI_PLAYER),
        to,
      });
    }, playBoardConfig.AI_DELAY_MS);
    return () => clearTimeout(timer);
  }, [aiToMove, state, dispatch, foeAim, smartAi]);

  /**
   * The release timer below must not restart when `dispatch` or `online`
   * change identity (`online` is a new object on every update from the
   * server), or a stream of moves keeps pushing the release back and the board
   * freezes until the stream stops. So it reads them through refs.
   */
  const dispatchRef = useRef(dispatch);
  dispatchRef.current = dispatch;
  const isOnline = !!online;
  useEffect(() => {
    if (!foeAim) return;
    const timer = setTimeout(() => {
      // Online, the move is already decided: showing it is all there is to do.
      if (isOnline) announcedUpdate.current = playedUpdates.current;
      else dispatchRef.current(foeAim.action);
      setFoeAim(null);
    }, foeAim.holdMs ?? playBoardConfig.AI_AIM_MS);
    return () => clearTimeout(timer);
  }, [foeAim, isOnline]);

  /**
   * With nothing selected, Escape opens the menu (with a selection it cancels
   * it, handled above).
   */
  const selectionRef = useRef<Selection | null>(null);
  selectionRef.current = selection;
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        !selectionRef.current &&
        !menuOpenRef.current
      )
        setMenuOpen(true);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const castRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!castFx) return;

    /**
     * The animation length can be changed in the board lab, so read it from the
     * element (1.6 s by default).
     */
    const secs = castRef.current
      ? parseFloat(getComputedStyle(castRef.current).animationDuration)
      : NaN;
    const timer = setTimeout(
      () => setCastFx(null),
      (Number.isNaN(secs) ? 1.6 : secs) * 1000,
    );
    return () => clearTimeout(timer);
  }, [castFx]);

  /**
   * Lab only: keep replaying the cast popup with the first spell in the pool,
   * so it can be tuned without playing one.
   */
  const castPreview = lab?.castPreview;
  useEffect(() => {
    if (castPreview === undefined) return;
    const sample = Array.from(byId.values()).find(
      (card) => card.type === 'spell',
    );
    if (!sample) return;
    const play = () => {
      return setCastFx({ card: sample, owner: castPreview, n: Date.now() });
    };
    play();
    const loop = setInterval(play, 3000);
    return () => clearInterval(loop);
  }, [castPreview, byId]);

  /** Keep the hand on one row: past what fits, the cards shrink together. */
  const handRef = useRef<HTMLDivElement | null>(null);
  const [handWidth, setHandWidth] = useState(0);

  /**
   * How far the cards sink below the row so only their tops show; shrinks on
   * short windows so they never vanish offscreen.
   */
  const [handSink, setHandSink] = useState(100);

  /**
   * The cast-a-spell area is the board above the player bar: `bottomRef` is
   * that bar's section, `tableRef` the board.
   */
  const tableRef = useRef<HTMLDivElement | null>(null);

  /**
   * The board's width, so a full row of seven minions fits (their size follows
   * it).
   */
  const [boardWidth, setBoardWidth] = useState(0);

  useEffect(() => {
    setFxScale(fxScaleFor(boardWidth));
  }, [boardWidth]);
  const bottomRef = useRef<HTMLElement | null>(null);
  const [areaHeight, setAreaHeight] = useState(0);
  const [areaHot, setAreaHot] = useState(false);

  /**
   * True when a pointer at this height is over the cast area, i.e. on the board
   * and above the player bar.
   */
  const aboveBar = (clientY: number) => {
    const bar = bottomRef.current;
    return !!bar && clientY < bar.getBoundingClientRect().top;
  };

  useEffect(() => {
    const el = handRef.current;
    if (!el) return;
    const measure = () => {
      setHandWidth(el.clientWidth);
      const zoom = handZoom(
        el.clientWidth,
        el.querySelectorAll('[class*="play-board_handSlot__"]').length,
        playBoardConfig.HAND_CARD_WIDTH,
        handBase(tableRef.current?.clientWidth ?? 0),
      );
      setHandSink(
        computeHandSink(
          window.innerHeight,
          el.getBoundingClientRect().bottom,
          zoom,
          playBoardConfig.HAND_PEEK,
        ),
      );
      if (tableRef.current) setBoardWidth(tableRef.current.clientWidth);
      if (tableRef.current && bottomRef.current) {
        setAreaHeight(
          Math.max(
            0,
            Math.round(
              bottomRef.current.getBoundingClientRect().top -
                tableRef.current.getBoundingClientRect().top,
            ),
          ),
        );
      }
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(document.documentElement);
    if (tableRef.current) ro.observe(tableRef.current);
    measure();
    return () => ro.disconnect();
  }, [state]);

  /** Space ends the turn (when you can), unless a choice dialog is open. */
  const [hoverGap, setHoverGap] = useState<number | null>(null);

  /**
   * A "choose one" card being dragged (it is not selected until dropped,
   * because selecting opens its dialog).
   */
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  /**
   * The hand card being dragged: hidden in the hand so only the drag image
   * shows.
   */
  const [draggedHand, setDraggedHand] = useState<number | null>(null);

  /**
   * The connected sidebar's divider (the board lab's "Connected sidebar"
   * arrangement): the log's share of the column's height, 0.12 to 0.88; null =
   * the layout's own.
   */
  const [sideDrag, setSideDrag] = useState<number | null>(null);
  const sideDragRef = useRef<number | null>(null);
  const logPanel = useRef<HTMLElement | null>(null);
  const deckPanel = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const saved = parseFloat(
      window.localStorage.getItem(playBoardConfig.SIDE_SPLIT_KEY) ?? '',
    );
    if (!Number.isNaN(saved))
      setSideDrag(Math.min(0.88, Math.max(0.12, saved)));
  }, []);

  const setSide = (fn: number | null) => {
    sideDragRef.current = fn;
    setSideDrag(fn);
  };

  const dragDivider = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const el = event.currentTarget;
    el.setPointerCapture(event.pointerId);
    /**
     * The column runs from the top of the log to the bottom of the deck (its
     * height can be set in the board lab), whatever the window is.
     */
    const top = logPanel.current?.getBoundingClientRect().top ?? 16;
    const bottom =
      deckPanel.current?.getBoundingClientRect().bottom ??
      window.innerHeight - 16;
    const move = (ev: PointerEvent) => {
      const fraction = (ev.clientY - top) / Math.max(1, bottom - top);
      return setSide(Math.min(0.88, Math.max(0.12, fraction)));
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      if (sideDragRef.current !== null)
        window.localStorage.setItem(
          playBoardConfig.SIDE_SPLIT_KEY,
          String(sideDragRef.current),
        );
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };

  const resetDivider = () => {
    setSide(null);
    window.localStorage.removeItem(playBoardConfig.SIDE_SPLIT_KEY);
  };

  /**
   * The card whose hover slot the pointer is on (it lifts); let go a moment
   * after the pointer leaves.
   */
  const [hoverHand, setHoverHand] = useState<number | null>(null);
  const hoverRelease = useRef<ReturnType<typeof setTimeout> | null>(null);

  /**
   * Hover pacing: `underHand` is the slot the pointer is on, `hoverRef` mirrors
   * `hoverHand` for the timer, `stepTimer` is the pending next step and
   * `lastHoverAt` when the hover last changed.
   */
  const underHand = useRef<number | null>(null);
  const hoverRef = useRef<number | null>(null);
  const stepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHoverAt = useRef(0);

  const stopStepping = () => {
    if (stepTimer.current) clearTimeout(stepTimer.current);
    stepTimer.current = null;
  };

  const applyHover = (index: number | null) => {
    if (hoverRef.current === index) return;
    hoverRef.current = index;
    lastHoverAt.current = Date.now();
    setHoverHand(index);
    if (index !== null && !selectionRef.current) playCardHover();
  };

  /**
   * The pointer is on the slot of card `target`. With a pace set
   * (the lab's `lhsd`, ms), the hover changes at most once per that long,
   * one card at a time, and keeps catching up toward the pointer: a fast
   * sweep or a far jump fans across the cards instead of snapping. A hover that
   * has been still for that long moves at once, so a slow sweep is never held
   * back. 0 (the default) follows the pointer straight away.
   */
  const hoverTo = (target: number) => {
    if (hoverRelease.current) clearTimeout(hoverRelease.current);
    const isDragging = document.body.classList.contains('dragging');

    // A selection ends the hover: the hovered slot reaches up over the board
    // on a short window, and would eat the click meant for a minion.
    if (over || isDragging || selectionRef.current) return;

    underHand.current = target;
    const from = hoverRef.current;
    const el = handRef.current;
    const ms = el
      ? parseFloat(getComputedStyle(el).getPropertyValue('--h-step-ms'))
      : NaN;

    if (from === null || Number.isNaN(ms) || ms <= 0) {
      stopStepping();
      applyHover(target);
      return;
    }

    const step = () => {
      stepTimer.current = null;
      const hovered = hoverRef.current;
      const underHandEl = underHand.current;
      if (hovered === null || underHandEl === null || hovered === underHandEl)
        return;
      applyHover(hovered + Math.sign(underHandEl - hovered));
      if (hoverRef.current !== underHandEl)
        stepTimer.current = setTimeout(step, ms);
    };

    if (target === from) return stopStepping();
    // A step is already on its way; it will see the new target.
    if (stepTimer.current) return;
    const wait = ms - (Date.now() - lastHoverAt.current);
    if (wait <= 0) step();
    else stepTimer.current = setTimeout(step, wait);
  };

  useEffect(() => stopStepping, []);

  // Selecting something lets the hovered hand slot go (see `hoverTo`).
  useEffect(() => {
    if (!selection) return;
    if (hoverRelease.current) clearTimeout(hoverRelease.current);
    underHand.current = null;
    stopStepping();
    applyHover(null);
  }, [selection]);

  /**
   * A card dragged to aim at a target stays in the hand (selected, with the
   * arrow); it must not take a click's enlargement.
   */
  const [heldHand, setHeldHand] = useState<number | null>(null);

  // A dragged card that gets played unmounts its own button (when it was the
  // last one in the hand), so its dragend never
  // reaches React and `draggedHand` would stay set: the next card drawn into
  // that slot came up invisible (playtest 2026-11-12).
  // Clear it on any window drop/dragend (the drop event still fires) and
  // whenever the game state changes. `dragIndex` is only
  // cleared on a state change, never on drop, because the drop handlers still
  // need it.
  useEffect(() => {
    const clear = () => {
      clearDraggedHandWhenLanded(setDraggedHand);
      setHeldHand(null);
    };
    window.addEventListener('drop', clear, true);
    window.addEventListener('dragend', clear, true);
    return () => {
      window.removeEventListener('drop', clear, true);
      window.removeEventListener('dragend', clear, true);
    };
  }, []);

  useEffect(() => {
    setDraggedHand(null);
    setHeldHand(null);
    setDragIndex(null);
  }, [state]);

  /**
   * Where a choose-one card was dropped; picking its option in the dialog then
   * plays it there.
   */
  const [pendingDrop, setPendingDrop] = useState<{
    boardIndex?: number;
    target?: TargetRef;
  } | null>(null);

  useEffect(() => {
    if (!selection) setPendingDrop(null);
  }, [selection]);
  const modalOpenRef = useRef(false);
  const menuOpenRef = useRef(false);
  menuOpenRef.current = menuOpen;

  /**
   * The menu's own sounds (they come from the interface theme and are silent in
   * a theme without any).
   */
  const menuWasOpen = useRef(false);
  useEffect(() => {
    if (menuOpen !== menuWasOpen.current)
      playUiSound(menuOpen ? 'open' : 'close');
    menuWasOpen.current = menuOpen;
  }, [menuOpen]);

  /**
   * Set each render to `onNukeHero` while "Attack hero" is available (null
   * otherwise): Shift+Space runs it.
   */
  const nukeRef = useRef<(() => void) | null>(null);
  const canEndTurn = !!state && state.status === 'playing' && !aiToMove;
  useEffect(() => {
    if (!canEndTurn) return;
    const down = (event: KeyboardEvent) => {
      if (
        event.key !== ' ' ||
        event.repeat ||
        modalOpenRef.current ||
        menuOpenRef.current
      ) {
        return;
      }

      event.preventDefault(); // no page scroll, and no click on a focused button
      // Shift+Space is "Attack hero": it does nothing when that is unavailable,
      // so it can never end the turn by accident.
      if (event.shiftKey) nukeRef.current?.();
      else dispatch({ type: 'EndTurn' });
    };

    const up = (event: KeyboardEvent) => {
      if (event.key === ' ') event.preventDefault();
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [canEndTurn, dispatch]);

  /**
   * A soft shimmer plays while a card is held: clicked (selected) or being
   * dragged.
   */
  const cardHeld =
    selection?.kind === 'hand' ||
    dragIndex !== null ||
    draggedHand !== null ||
    heldHand !== null;
  useEffect(() => {
    if (cardHeld) startHoldSound();
    else stopHoldSound();
  }, [cardHeld]);
  useEffect(() => stopHoldSound, []);

  /**
   * `legalActions` is empty when it is not that player's turn, which also locks
   * the board during the AI's turn.
   */
  const actions = useMemo(
    () => (state ? legalActions(state, viewer, byId) : []),
    [state, viewer],
  );

  /**
   * After resting on a hand card for a moment, pulse the minions on the board
   * that playing it would improve.
   */
  const [previewHand, setPreviewHand] = useState<number | null>(null);
  useEffect(() => {
    setPreviewHand(null);
    if (hoverHand === null) return;
    const target = setTimeout(
      () => setPreviewHand(hoverHand),
      BOOST_PREVIEW_DELAY_MS,
    );
    return () => clearTimeout(target);
  }, [hoverHand]);

  /**
   * A clicked (selected) or dragged hand card keeps the preview on, with no
   * delay.
   */
  const previewIndex =
    selection?.kind === 'hand' ? selection.index : (dragIndex ?? previewHand);

  const boostIds = useMemo(() => {
    return state && previewIndex !== null
      ? boostedMinions(state, viewer, previewIndex, byId)
      : [];
  }, [state, viewer, previewIndex]);

  if (!state || !rngRef.current) {
    return <main className={styles.page}>Loading...</main>;
  }

  const me = viewer;
  const foe = otherPlayer(me);
  const over = state.status === 'over';
  const myTurn = state.activePlayer === me;

  /** Links out of the game ask first while a game is still going. */
  const leaveGame = (event: { preventDefault: () => void }) => {
    if (!over && !window.confirm('Leave this game? It is not saved.'))
      event.preventDefault();
  };

  /** What the current selection can aim at. */
  const optionsFor = (sel: Selection | null): Action[] => {
    if (!sel) return [];
    if (sel.kind === 'hand') {
      const plays = actions.filter((action): action is PlayAction => {
        return action.type === 'PlayCard' && action.handIndex === sel.index;
      });

      // A "choose one" card shows nothing to aim at until an option is picked.
      if (plays.some((action) => action.choice !== undefined)) {
        return plays.filter((action) => action.choice === sel.choice);
      }

      return plays;
    }

    if (sel.kind === 'minion') {
      return actions.filter(
        (action) => action.type === 'Attack' && action.attackerId === sel.id,
      );
    }

    if (sel.kind === 'skill') {
      return actions.filter(
        (action) => action.type === 'HeroSkill' && action.skill === sel.index,
      );
    }

    return actions.filter((action) => action.type === 'WeaponAttack');
  };

  const options = optionsFor(selection);
  const aimable = options
    .map(targetOf)
    .filter((target): target is TargetRef => !!target);

  /**
   * A dragged choose-one card has no selection yet, so its legal targets and
   * zones come straight from its plays.
   */
  const dragPlays =
    dragIndex === null
      ? []
      : actions.filter((action): action is PlayAction => {
          return action.type === 'PlayCard' && action.handIndex === dragIndex;
        });

  const isAimable = (target: TargetRef) => {
    return (
      aimable.some((other) => isSameTarget(other, target)) ||
      dragPlays.some((action) => {
        const at = targetOf(action);
        return !!at && isSameTarget(at, target);
      })
    );
  };

  const clickTarget = (target: TargetRef) => {
    if (!isAimable(target)) return false;

    /**
     * For a minion with an On Play effect, prefer the rightmost board position.
     */
    const matching = options.filter((action) => {
      const at = targetOf(action);
      return at && isSameTarget(at, target);
    });

    const best = matching.reduce((action, second) => {
      return action.type === 'PlayCard' &&
        second.type === 'PlayCard' &&
        (second.boardIndex ?? 0) > (action.boardIndex ?? 0)
        ? second
        : action;
    });

    dispatch(best);
    return true;
  };

  /**
   * Minions the action under the pointer would kill (a skull is drawn on each):
   * the action is tried on a copy of the game, so
   * attacks (including the attacker dying to the counter-hit), Bubble, spells
   * and skills are all judged by the real rules. The
   * opponent's face-down Mystery is left out of the copy, so this never reveals
   * what it does.
   */
  const doomed = new Set<number>();
  if (hover && !over) {
    const act = options.find((action) => {
      const at = targetOf(action);
      return !!at && isSameTarget(at, hover);
    });

    if (act) {
      const seen: GameState = state.players[foe].mystery
        ? {
            ...state,
            players: {
              ...state.players,
              [foe]: { ...state.players[foe], mystery: null },
            },
          }
        : state;

      const result = applyAction(seen, act, {
        rng: createSeededRng(1),
        catalog: byId,
      });

      if (!('error' in result)) {
        const here = new Set(
          [...seen.players['0'].board, ...seen.players['1'].board].map(
            (minion) => minion.instanceId,
          ),
        );

        result.events.forEach((event) => {
          return (
            event.type === 'MinionDied' &&
            here.has(event.instanceId) &&
            doomed.add(event.instanceId)
          );
        });
      }
    }
  }

  /**
   * Spell damage from the viewer's board, shown on the spells in their hand.
   */
  const mySpellDamage = state.players[viewer].board.reduce((sum, minion) => {
    return (
      sum +
      (minion.silenced
        ? 0
        : (getCardDef(byId.get(minion.cardId)!)?.spellDamage ?? 0))
    );
  }, 0);

  /**
   * "Attack hero" button: with no enemy minions in the way, every ready minion
   * and the hero's weapon hit the enemy hero.
   */
  const heroHits = actions.filter((action) => {
    return (
      (action.type === 'Attack' || action.type === 'WeaponAttack') &&
      action.target.kind === 'hero' &&
      action.target.player === foe
    );
  });

  /**
   * "Attack hero" is only available when it can be done: the foe has no
   * minions, it is your turn, and at least one of your minions or your hero's
   * weapon can hit the foe's hero.
   */
  const canNukeHero =
    !over &&
    myTurn &&
    state.players[foe].board.length === 0 &&
    heroHits.length > 0;

  // Nuke hero is only available when it can be done, so the button can be
  // disabled when it is not.
  nukeRef.current = canNukeHero ? () => onNukeHero() : null;

  /**
   * "Attack hero" button: every ready minion and the hero's weapon hit the
   * foe's hero, then the turn ends. The server owns the game online, so it is
   * sent the actions and the end-of-turn, and this window's state is updated
   * only after the server's answers arrive. Offline, the actions are applied
   * here and the turn ends.
   */
  const onNukeHero = () => {
    if (!canNukeHero || !rngRef.current) return;
    const result = nukeHero(state, me, rngRef.current, byId);
    if (result.steps.length === 0) return;

    /**
     * Online, the server owns the game: work out the swings here, but send
     * them (and the end of the turn) as real actions and let its answers play
     * out. Applying them to this window's state alone left the server waiting
     * for a turn this window believed was over.
     */
    if (online) {
      setSelection(null);
      (document.activeElement as HTMLElement | null)?.blur?.();
      result.steps.forEach((step) => online.send(step.action));
      if (result.state.status === 'playing') online.send({ type: 'EndTurn' });
      return;
    }

    let cur = result.state;
    const lines = result.steps.map((step) => {
      const seat = modeRef.current !== 'hotseat' ? '0' : null;

      return describeEvents(step.events, byId, step.before, cur, seat);
    });

    const heard = result.steps.flatMap((step) => step.events);
    if (cur.status === 'playing') {
      const result = applyAction(
        cur,
        { type: 'EndTurn' },
        { rng: rngRef.current, catalog: byId },
      );

      if (!('error' in result)) {
        lines.push(
          describeEvents(
            result.events,
            byId,
            cur,
            result.state,
            modeRef.current !== 'hotseat' ? '0' : null,
          ),
        );

        heard.push(...result.events);
        cur = result.state;
      }
    }

    setSelection(null);
    (document.activeElement as HTMLElement | null)?.blur?.();

    // "Attack hero" swings every attacker in turn: each is thrown at the hero,
    // one after another, then the turn passes.
    if (!reducedMotion()) {
      const swings = heard.filter((event) => {
        return (
          event.type === 'MinionAttacked' || event.type === 'WeaponAttacked'
        );
      });

      const weaponBefore = state.players[me].weapon;
      const weaponSwing = swings.findIndex(
        (event) => event.type === 'WeaponAttacked',
      );

      if (weaponBefore && weaponSwing >= 0 && !cur.players[me].weapon) {
        holdBrokenWeapon(
          me,
          weaponBefore,
          weaponSwing * playBoardConfig.NUKE_STAGGER_MS,
        );
      }

      swings.forEach((event, index) => {
        setTimeout(() => {
          const from = nodes.current.get(
            event.type === 'MinionAttacked' ? `m${event.attackerId}` : `h${me}`,
          );
          const to = nodes.current.get(
            targetKey((event as { target: TargetRef }).target),
          );
          if (from && to)
            lunge(
              from,
              to,
              event.type === 'WeaponAttacked' ? 'hero' : 'minion',
            );
        }, index * playBoardConfig.NUKE_STAGGER_MS);
      });
    }

    setState(cur);
    playSounds(soundsFor(heard));
    setLog((old) => [...old, ...lines].slice(-100));
  };

  const canAttack = (minion: MinionInstance) => {
    return actions.some((action) => {
      return (
        action.type === 'Attack' && action.attackerId === minion.instanceId
      );
    });
  };

  const heroCanSwing = actions.some((action) => action.type === 'WeaponAttack');

  const clickMinion = (owner: PlayerId, targetMinion: MinionInstance) => {
    if (over) return;
    if (clickTarget({ kind: 'minion', instanceId: targetMinion.instanceId }))
      return;
    if (owner === me && canAttack(targetMinion)) {
      setSelection(
        selection?.kind === 'minion' && selection.id === targetMinion.instanceId
          ? null
          : { kind: 'minion', id: targetMinion.instanceId },
      );
    }
  };

  /**
   * Click a skill button: an untargeted skill is used at once; a targeted one
   * is selected and then aimed.
   */
  const pickSkill = (index: number) => {
    if (over) return;

    const uses = actions.filter(
      (action): action is Extract<Action, { type: 'HeroSkill' }> => {
        return action.type === 'HeroSkill' && action.skill === index;
      },
    );

    if (uses.length === 0) return;
    if (
      uses.every((action) => !action.target) &&
      uses[0].choice === undefined
    ) {
      dispatch(uses[0]);
    } else if (uses[0].choice !== undefined) {
      setSelection(
        selection?.kind === 'skill' && selection.index === index
          ? null
          : { kind: 'skill', index },
      ); // opens the options dialog
    } else {
      setSelection(
        selection?.kind === 'skill' && selection.index === index
          ? null
          : { kind: 'skill', index },
      );
    }
  };

  const clickHero = (owner: PlayerId) => {
    if (over) return;
    if (clickTarget({ kind: 'hero', player: owner })) return;
    if (owner === me && heroCanSwing) {
      setSelection(selection?.kind === 'hero' ? null : { kind: 'hero' });
    }
  };

  const selectedCard =
    selection?.kind === 'hand'
      ? byId.get(state.players[me].hand[selection.index]?.cardId ?? '')
      : undefined;

  const untargetedPlays =
    selection?.kind === 'hand'
      ? options.filter((action) => !targetOf(action))
      : [];

  /**
   * "Choose one" cards: one button per option. An option that needs no target
   * plays right away.
   */
  const choiceOptions: number[] =
    selection?.kind === 'hand' && selection.choice === undefined
      ? Array.from(
          new Set(
            actions.flatMap((action) => {
              return action.type === 'PlayCard' &&
                action.handIndex === selection.index &&
                action.choice !== undefined
                ? [action.choice]
                : [];
            }),
          ),
        )
      : [];

  const choiceLabel = (choice: number): string => {
    const card = selectedCard;
    const def = card && getCardDef(card);
    const raw = def?.choices?.[choice]?.label ?? `Option ${choice + 1}`;

    /**
     * A spell's damage option shows what it will really deal with your Spell
     * Damage (the in-hand text already does).
     */
    const base =
      card?.type === 'spell'
        ? plain(withSpellDamageText(raw, mySpellDamage))
        : raw;

    /** Surveying Drone: show which card each option keeps. */
    const top =
      card?.id === 'CORE_055'
        ? byId.get(state.players[me].deck[choice]?.cardId ?? '')
        : undefined;

    return top ? `${base}: ${top.name}` : base;
  };

  const pickChoice = (choice: number) => {
    if (selection?.kind !== 'hand') return;

    const plays = actions.filter((action): action is PlayAction => {
      return (
        action.type === 'PlayCard' &&
        action.handIndex === selection.index &&
        action.choice === choice
      );
    });

    if (pendingDrop) {
      const ctx = pendingDrop;
      setPendingDrop(null);
      const match = plays.find((action) => {
        const at = targetOf(action);
        if (ctx.target) return !!at && isSameTarget(at, ctx.target);
        return (
          !at &&
          (ctx.boardIndex === undefined
            ? action.boardIndex === undefined
            : action.boardIndex !== undefined)
        );
      });

      if (match) {
        dispatch(
          ctx.boardIndex !== undefined
            ? { ...match, boardIndex: ctx.boardIndex }
            : match,
        );

        return;
      }
      // The option does not fit where it was dropped: fall through to the click
      // flow.
    }

    if (plays.length > 0 && plays.every((action) => !action.target))
      dispatch(plays[0]);
    else setSelection({ ...selection, choice });
  };

  /**
   * Drop zones: what a click would play right now (shown as a glow that
   * brightens on hover).
   */
  const placedPlays = untargetedPlays.filter(
    (action) => action.type === 'PlayCard' && action.boardIndex !== undefined,
  );

  const dragPlaced = dragPlays.some(
    (action) => action.boardIndex !== undefined && !action.target,
  );

  const dragLoose = dragPlays.some(
    (action) => action.boardIndex === undefined && !action.target,
  );

  // lab only: show an overlay without picking a card
  const overlayPreview = lab?.overlayPreview;

  const boardZone =
    (placedPlays.length > 0 ||
      dragPlaced ||
      overlayPreview?.startsWith('minion')) &&
    !over;

  /**
   * A dragged choose-one card is a global play until it is dropped: anywhere on
   * the board opens its dialog (a targeted option
   * is then aimed with the arrow), as well as straight onto a target. Unless
   * its options are placed on the board (a gap).
   */
  const dragChoice = dragIndex !== null;
  const areaZone =
    ((untargetedPlays.length > 0 && placedPlays.length === 0) ||
      ((dragLoose || dragChoice) && !dragPlaced) ||
      overlayPreview?.startsWith('spell')) &&
    !over &&
    !isPortraitForced();

  const dropChoiceCard = (ctx: { boardIndex?: number; target?: TargetRef }) => {
    if (dragIndex === null) return;
    setPendingDrop(ctx);
    setSelection({ kind: 'hand', index: dragIndex });
    setDragIndex(null);
  };

  /**
   * The gap under the pointer, ignoring the spacer that marks it (so it does
   * not move its own target).
   */
  const gapAt = (row: Element, clickX: number) => {
    return gapIndex(
      Array.from(row.children)
        .filter((el) => !el.hasAttribute('data-gap'))
        .map((el) => {
          const result = el.getBoundingClientRect();
          return result.left + result.width / 2;
        }),
      clickX,
    );
  };

  const myBoard = state.players[me].board;
  const gapMarker =
    boardZone &&
    (hoverGap ?? (overlayPreview?.startsWith('minion') ? 1 : null)) !== null &&
    myBoard.length > 0
      ? Math.min(hoverGap ?? 1, myBoard.length)
      : null;

  /**
   * Click-to-play: with a minion selected, click your board where you want it
   * to land (between two minions, or at either end); with a spell or other
   * card that needs no aim, click anywhere in the play area.
   */
  const playFromArea = (
    event: React.MouseEvent,
    zone: 'board' | 'table',
    dropped = false,
  ) => {
    // A click on a button (a minion, End turn...) means something else; a card
    // dropped over a minion still lands in the gap.
    if (
      over ||
      selection?.kind !== 'hand' ||
      (!dropped && (event.target as HTMLElement).closest('button'))
    ) {
      return;
    }

    // the cast area ends at the player bar
    if (zone === 'table' && !aboveBar(event.clientY)) return;
    if (zone === 'board') event.stopPropagation();

    const plain = untargetedPlays.filter(
      (action): action is PlayAction => action.type === 'PlayCard',
    );

    const placed = plain.filter((action) => action.boardIndex !== undefined);
    if (placed.length > 0) {
      if (zone !== 'board') return;

      /**
       * Land in the gap nearest the click: between two minions, or at either
       * end.
       */
      const boardIndex = gapAt(event.currentTarget, event.clientX);
      const pick = placed[0];
      if (pick.type === 'PlayCard') dispatch({ ...pick, boardIndex });
    } else if (plain.length > 0) {
      dispatch(plain[0]);
    }
  };

  /**
   * Surveying Drone: a dialog showing the cards you can keep, with their stats.
   * A skill used by picking one of a list (the Cleric's Resurrect): one button
   * per option, from the engine's own list.
   */
  const skillPick =
    selection?.kind === 'skill'
      ? skillFor(state.players[me].hero, selection.index)
      : undefined;

  const skillOptions =
    skillPick?.options && selection?.kind === 'skill'
      ? skillPick.options(state, me, byId)
      : [];

  const skillModal = skillOptions.length > 0 && selection?.kind === 'skill';
  const pickSkillOption = (choice: number) => {
    if (selection?.kind !== 'skill') return;
    const use = actions.find((action) => {
      return (
        action.type === 'HeroSkill' &&
        action.skill === selection.index &&
        action.choice === choice
      );
    });

    if (use) dispatch(use);
  };

  const droneModal =
    selectedCard?.id === 'CORE_055' && choiceOptions.length > 0;

  /**
   * Every "choose one" card asks in a dialog first, however small the options
   * are.
   */
  const choiceModal = choiceOptions.length > 0 && !droneModal;
  modalOpenRef.current = droneModal || choiceModal || skillModal;

  /**
   * The pick dialog (ChooseModal): its title, and one real card per option (a
   * blank NONE-rarity card when an option has none).
   */
  const topOfDeck = (card: number) => {
    return byId.get(state.players[me].deck[card]?.cardId ?? '');
  };

  // the lab's sample: a "choose one" card
  const previewCard = byId.get('CORE_051');
  let chooseTitle = '';
  let chooseOptions: ChooseOption[] = [];
  let pickChooseOption: (index: number) => void = () => undefined;

  if (droneModal) {
    chooseTitle = `${selectedCard?.name}: pick a card to keep on top`;
    chooseOptions = choiceOptions.map((choice) => {
      return {
        card: topOfDeck(choice),
        label: 'Empty',
        caption: choiceLabel(choice).split(':')[0],
      };
    });
    pickChooseOption = (index) => pickChoice(choiceOptions[index]);
  } else if (choiceModal) {
    chooseTitle = `${selectedCard?.name}: choose one`;
    // Options print as their own entourage card where one exists (CORE_051a,
    // CORE_128b...).
    chooseOptions = choiceOptions.map((choice) => {
      return {
        card: activeCard(byId.get(`${selectedCard?.id}${'abcdef'[choice]}`)),
        label: choiceLabel(choice),
        caption: choiceLabel(choice),
      };
    });
    pickChooseOption = (index) => pickChoice(choiceOptions[index]);
  } else if (skillModal) {
    chooseTitle = `${skillPick?.name}: choose a minion to bring back`;
    chooseOptions = skillOptions.map((option) => {
      return {
        card: option.cardId ? activeCard(byId.get(option.cardId)) : undefined,
        label: option.label,
        caption: `${option.keyword === 'BUBBLE' ? 'with Bubble' : 'with Guard'}${option.from && option.from !== me ? ' · from the enemy' : ''}`,
      };
    });
    pickChooseOption = pickSkillOption;
  } else if (lab?.choosePreview) {
    chooseTitle = `${previewCard?.name ?? 'Sample'}: choose one`;
    chooseOptions = ['a', 'b'].map((key, choice) => {
      return {
        card: activeCard(byId.get(`${previewCard?.id}${key}`)),
        label: `Option ${choice + 1}`,
        caption: `Option ${choice + 1}`,
      };
    });
  }

  /**
   * Drag and drop (the main way to play a card; clicking still works). Dragging
   * selects the card, so the same drop zones, targets and arrow show as for a
   * click; dropping plays it exactly as a click would.
   */
  const dropOnTarget = (dropTarget: TargetRef) => {
    return {
      onDragOver: (dragEvent: React.DragEvent) => {
        if (!isAimable(dropTarget)) return;
        dragEvent.preventDefault();
        // same target: no re-render per dragover event
        setHover((hovered) => {
          return hovered && targetKey(hovered) === targetKey(dropTarget)
            ? hovered
            : dropTarget;
        });
      },
      onDragLeave: () => setHover(null),
      onDrop: (event: React.DragEvent) => {
        if (!isAimable(dropTarget)) return;
        event.preventDefault();
        // The play area behind it must not treat this drop as its own.
        event.stopPropagation();
        if (dragIndex !== null) dropChoiceCard({ target: dropTarget });
        else clickTarget(dropTarget);
        setHover(null);
      },
    };
  };

  /**
   * Drag an attacker (your minion or hero) onto an enemy: it is selected for
   * the drag, exactly like a click.
   */
  const dragFrom = (sel: Selection) => {
    return {
      draggable: true,
      onDragStart: (event: React.DragEvent) => {
        event.dataTransfer.setData('text/plain', 'attack');
        event.dataTransfer.effectAllowed = 'move';
        setBodyDraggingClass(true);
        if (blankDragImage)
          event.dataTransfer.setDragImage(blankDragImage, 0, 0);
        setTimeout(() => setSelection(sel), 0);
      },
      onDragEnd: () => {
        setBodyDraggingClass(false);
        setSelection(null);
        setHover(null);
      },
    };
  };

  /**
   * The oval height of every board minion, set on both rows (the CSS reads
   * --m-h).
   */
  const minionRowStyle = {
    ['--m-h' as string]: `${minionOvalHeight(boardWidth)}px`,
  } as React.CSSProperties;

  const renderMinion = (owner: PlayerId, targetMinion: MinionInstance) => {
    const card = byId.get(targetMinion.cardId);
    const selected =
      selection?.kind === 'minion' && selection.id === targetMinion.instanceId;
    const aim = isAimable({
      kind: 'minion',
      instanceId: targetMinion.instanceId,
    });
    const sick =
      targetMinion.playedOnTurn === state.turn &&
      !targetMinion.keywords.rush &&
      owner === me;

    return (
      <MinionTip
        key={targetMinion.instanceId}
        card={card}
        m={targetMinion}
        nodeRef={track(`m${targetMinion.instanceId}`)}
        // No tooltips while an attack or skill is being aimed.
        quiet={!!selection && selection.kind !== 'hand'}
        onMouseEnter={() => {
          setHover({ kind: 'minion', instanceId: targetMinion.instanceId });
        }}
        onMouseLeave={() => setHover(null)}
        // Right-click shows the card in the collection's big view (while
        // something is selected, right-click cancels it instead).
        onContextMenu={(event: React.MouseEvent) => {
          if (hasSelection || !card) return;
          event.preventDefault();
          setInspect(card);
        }}
        {...dropOnTarget({
          kind: 'minion',
          instanceId: targetMinion.instanceId,
        })}
        {...(!over && owner === me && canAttack(targetMinion)
          ? dragFrom({ kind: 'minion', id: targetMinion.instanceId })
          : {})}
        className={cx(
          minionStyles.slot,
          owner === me && canAttack(targetMinion) ? minionStyles.ready : '',
          selected ? minionStyles.selected : '',
          owner === me && boostIds.includes(targetMinion.instanceId)
            ? minionStyles.boostPreview
            : '',
          aim ? minionStyles.aim : '',
          aim &&
            hover?.kind === 'minion' &&
            hover.instanceId === targetMinion.instanceId
            ? minionStyles.aimHover
            : '',
        )}
        onClick={() => clickMinion(owner, targetMinion)}
      >
        <MinionFace
          card={card}
          m={targetMinion}
          turn={state.turn}
          sick={sick}
          doomed={doomed.has(targetMinion.instanceId)}
        />
      </MinionTip>
    );
  };

  const renderGhost = (game: Ghost) => {
    return (
      <div
        key={`dead${game.key}`}
        data-gap
        aria-hidden="true"
        className={cx(minionStyles.slot, minionStyles.dying)}
        ref={track(`g${game.key}`)}
        style={{ animationDelay: `${game.delay}ms` }}
      >
        <MinionFace
          card={byId.get(game.m.cardId)}
          m={game.m}
          turn={state.turn}
          sick={false}
        />
      </div>
    );
  };

  const renderHero = (owner: PlayerId, isMe: boolean) => {
    const ownerState = state.players[owner];
    const shownWeapon = ownerState.weapon ?? heldWeapons[owner];
    const weapon = shownWeapon && byId.get(shownWeapon.cardId);
    const aim = isAimable({ kind: 'hero', player: owner });
    const isAi = mode === 'ai' && owner === playBoardConfig.AI_PLAYER;
    const hero = ownerState.hero && getHero(ownerState.hero.id);
    const liveSkills = hero
      ? hero.skills.map((side) => skillFor(ownerState.hero, side.index) ?? side)
      : [];

    const skillRow = hero && ownerState.hero && (
      <HeroSkills
        heroName={hero.name}
        selected={selection?.kind === 'skill' && isMe ? selection.index : null}
        interactive={isMe && !over && myTurn}
        nodeRef={(index) => track(`s${owner}-${index}`)}
        onPick={pickSkill}
        skills={liveSkills.map((side) => {
          return {
            index: side.index,
            icon: skillIconSrc(hero.id, side),
            name: side.name,
            cost: side.cost,
            text: side.text,
            usable:
              isMe &&
              actions.some((action) => {
                return (
                  action.type === 'HeroSkill' && action.skill === side.index
                );
              }),
            cooldownLeft: ownerState.hero!.cooldowns[side.index] ?? 0,
            spent: !!ownerState.hero!.spent[side.index],
            targeted: !!side.target,
          };
        })}
      />
    );

    if (figUi && hero && ownerState.hero) {
      const HeroView = heroType === 'ring' ? HeroRing : HeroFigure;
      return (
        <div
          className={cx(
            styles.figSlot,
            heroType === 'ring' ? styles.figSlotRing : '',
            isMe ? styles.figMe : styles.figFoe,
          )}
        >
          <HeroView
            tune={ringTune}
            mystery={
              ownerState.mystery
                ? owner === viewer
                  ? {
                      cardId: ownerState.mystery.cardId,
                      name: `${byId.get(ownerState.mystery.cardId)?.name} (${mysteryCategory(ownerState.mystery.cardId, byId)})`,
                      tip: plain(byId.get(ownerState.mystery.cardId)?.text),
                    }
                  : {
                      name: `Mystery (${mysteryCategory(ownerState.mystery.cardId, byId)})`,
                      tip: MYSTERY_HINT[
                        getCardDef(byId.get(ownerState.mystery.cardId)!)
                          ?.mystery?.category ?? 'attack'
                      ],
                    }
                : undefined
            }
            heroId={hero.id}
            name={hero.name}
            health={ownerState.health}
            armor={ownerState.armor}
            weapon={
              weapon && shownWeapon
                ? {
                    name: weapon.name,
                    fallbacks: tokenSkillIcons(weapon.id),
                    image:
                      (/^(CORE|PRIME|GAME)_/.test(weapon.id)
                        ? artUrl(weapon.id)
                        : undefined) ?? PLACEHOLDER_ART,
                    attack: shownWeapon.attack,
                    durability: shownWeapon.durability,
                    temporary: shownWeapon.temporary,
                  }
                : undefined
            }
            team={owner === '0' ? 'green' : 'red'}
            active={owner === state.activePlayer && !over}
            rootRef={track(`h${owner}`)}
            skillRef={(index) => track(`s${owner}-${index}`)}
            onSkill={pickSkill}
            aim={aim}
            aimHover={hover?.kind === 'hero' && hover.player === owner}
            selected={selection?.kind === 'hero' && isMe}
            canAct={isMe && heroCanSwing}
            skills={liveSkills.map((side) => {
              const cooldownLeft = ownerState.hero!.cooldowns[side.index] ?? 0;
              const spent = !!ownerState.hero!.spent[side.index];
              return {
                name: side.name,
                cost: side.cost,
                text: side.text,
                usable:
                  isMe &&
                  !over &&
                  myTurn &&
                  actions.some((action) => {
                    return (
                      action.type === 'HeroSkill' && action.skill === side.index
                    );
                  }),
                cooldownLeft,
                spent,
                selected:
                  selection?.kind === 'skill' &&
                  isMe &&
                  selection.index === side.index,
                targeted: !!side.target,
                artCardId: side.artCardId,
              };
            })}
            dom={{
              onMouseEnter: () => setHover({ kind: 'hero', player: owner }),
              onMouseLeave: () => setHover(null),
              ...dropOnTarget({ kind: 'hero', player: owner }),
              ...(!over && isMe && heroCanSwing
                ? dragFrom({ kind: 'hero' })
                : {}),
              onClick: () => clickHero(owner),
            }}
          />
        </div>
      );
    }

    const bar = (
      <HeroBar
        name={label(owner)}
        emblem={isAi ? 'AI' : owner === '0' ? '1' : '2'}
        portrait={hero ? heroImage(hero.id, 'avatar') : undefined}
        team={owner === '0' ? 'green' : 'red'}
        accent={sideColors[owner]}
        turnTag={
          owner === state.activePlayer
            ? isAi
              ? 'thinking...'
              : 'your turn'
            : ''
        }
        active={owner === state.activePlayer && !over}
        health={ownerState.health}
        armor={ownerState.armor}
        energy={ownerState.energy}
        overcharge={ownerState.overcharge}
        mystery={
          ownerState.mystery
            ? owner === viewer
              ? `${byId.get(ownerState.mystery.cardId)?.name} (${mysteryCategory(ownerState.mystery.cardId, byId)})`
              : `Mystery (${mysteryCategory(ownerState.mystery.cardId, byId)})`
            : undefined
        }
        mysteryTip={
          ownerState.mystery
            ? owner === viewer
              ? plain(byId.get(ownerState.mystery.cardId)?.text)
              : MYSTERY_HINT[
                  getCardDef(byId.get(ownerState.mystery.cardId)!)?.mystery
                    ?.category ?? 'attack'
                ]
            : undefined
        }
        mysteryTipBelow={owner !== viewer}
        deck={ownerState.deck.length}
        hand={ownerState.hand.length}
        weapon={
          weapon && shownWeapon
            ? {
                name: weapon.name ?? 'Weapon',
                attack: shownWeapon.attack,
                durability: shownWeapon.durability,
              }
            : null
        }
        showTitles={a11y}
        weaponDisabled={
          ownerState.heroDisabledOnTurn !== undefined &&
          ownerState.heroDisabledOnTurn >= state.turn
        }
        avatarRef={track(`h${owner}`)}
        aim={aim}
        aimHover={hover?.kind === 'hero' && hover.player === owner}
        selected={selection?.kind === 'hero' && isMe}
        canAct={isMe && heroCanSwing}
        onMouseEnter={() => setHover({ kind: 'hero', player: owner })}
        onMouseLeave={() => setHover(null)}
        {...dropOnTarget({ kind: 'hero', player: owner })}
        {...(!over && isMe && heroCanSwing ? dragFrom({ kind: 'hero' }) : {})}
        onClick={() => clickHero(owner)}
      />
    );

    return (
      <>
        {owner === viewer ? skillRow : null}
        {bar}
        {owner === viewer ? null : skillRow}
      </>
    );
  };

  const handCount = state.players[me].hand.length;

  /**
   * The card being dragged or selected: the energy bar blinks the orbs it would
   * spend.
   */
  const pendingIndex = selection?.kind === 'hand' ? selection.index : dragIndex;
  const pendingCard =
    pendingIndex === null
      ? undefined
      : byId.get(state.players[me].hand[pendingIndex]?.cardId ?? '');

  const pendingCost =
    pendingIndex === null || !pendingCard || over || !myTurn
      ? undefined
      : effectiveCost(
          state,
          viewer,
          pendingCard,
          byId,
          getCardDef,
          state.players[me].hand[pendingIndex]?.costDelta ?? 0,
        );

  const baseNow = handBase(boardWidth);
  const zoomNow = handZoom(
    handWidth,
    handCount,
    playBoardConfig.HAND_CARD_WIDTH,
    baseNow,
  );

  const renderHandCard = (
    card: Card | undefined,
    index: number,
    instanceId: number,
  ) => {
    const playable = actions.some(
      (action) => action.type === 'PlayCard' && action.handIndex === index,
    );

    const selected = selection?.kind === 'hand' && selection.index === index;

    /**
     * "Choose one" cards are dragged without selecting (selecting opens the
     * dialog); the drop opens it, then the pick plays it there.
     */
    const isChoice = actions.some((action) => {
      return (
        action.type === 'PlayCard' &&
        action.handIndex === index &&
        action.choice !== undefined
      );
    });

    const draggable = !over && playable;
    const fanVars = {
      ['--fan-rot' as string]: `${fanRotation(index, handCount)}deg`,
      ['--fan-drop' as string]: `${fanDrop(index, handCount)}px`,
      ['--fan-x' as string]: `${fanX(index, handCount, playBoardConfig.HAND_CARD_WIDTH)}px`,
      ['--fan-i' as string]: index - (handCount - 1) / 2,
      ['--fan-t' as string]:
        Math.abs(index - (handCount - 1) / 2) /
        Math.max((handCount - 1) / 2, 0.5),
    };

    const title = titleIf(
      a11y,
      playable ? card?.text : `Can't play now. ${card?.text ?? ''}`,
    );

    const toggleSelect = () => {
      return (
        !over &&
        playable &&
        setSelection(selected ? null : { kind: 'hand', index })
      );
    };

    /**
     * A quick double-click plays a minion at the far right of your board, or
     * casts a spell or item that needs no aim. (The two clicks before it select
     * and deselect the card, so a card that needs aiming, or a choose-one card,
     * is left selected for the normal flow.)
     */
    const doubleClick = () => {
      if (over || !playable) return;
      const plays = actions.filter((other): other is PlayAction => {
        return other.type === 'PlayCard' && other.handIndex === index;
      });

      const placed = plays.filter((other) => {
        return (
          card?.type === 'minion' &&
          other.boardIndex !== undefined &&
          !other.target &&
          other.choice === undefined
        );
      });

      if (placed.length > 0) {
        dispatch(
          placed.reduce((other, offsetY) => {
            return (offsetY.boardIndex ?? 0) > (other.boardIndex ?? 0)
              ? offsetY
              : other;
          }),
        );

        return;
      }

      // A spell or item that needs no aim (a global one) is cast at once.
      const isCastable =
        card?.type === 'spell' ||
        card?.type === 'item' ||
        card?.type === 'weapon';
      const global = plays.filter((other) => {
        return (
          isCastable &&
          other.boardIndex === undefined &&
          !other.target &&
          other.choice === undefined
        );
      });

      if (global.length === 1) {
        dispatch(global[0]);
        return;
      }

      setSelection({ kind: 'hand', index });
    };

    const dragStart = (event: React.DragEvent) => {
      // Firefox needs data to start a drag.
      event.dataTransfer.setData('text/plain', String(index));
      event.dataTransfer.effectAllowed = 'move';
      setBodyDraggingClass(true);
      underHand.current = null;
      stopStepping();
      hoverRef.current = null;
      setHoverHand(null);

      /**
       * A card that aims at a target gets the arrow instead of a ghost (the
       * ghost would cover the target); one that is
       * dropped on the board or play area has no arrow, so its ghost stays as
       * the only drag feedback.
       * (A choose-one card has no arrow while it is dragged, since it is not
       * selected, so it gets the ghost like any other card.)
       */
      const aimsAtTarget =
        !!blankDragImage &&
        !isChoice &&
        actions.some((action) => {
          return (
            action.type === 'PlayCard' &&
            action.handIndex === index &&
            action.target
          );
        });

      if (aimsAtTarget) {
        event.dataTransfer.setDragImage(blankDragImage!, 0, 0);
      } else {
        // The browser's own drag image is always semi-transparent, so hide it
        // and draw an opaque ghost that follows the pointer.
        if (blankDragImage)
          event.dataTransfer.setDragImage(blankDragImage, 0, 0);
        activeGhost?.stop();
        // The ghost copies the card, not the hover slot that was grabbed.
        activeGhost = startDragGhost(
          (nodes.current.get(`c${index}`) as HTMLElement | undefined) ??
            (event.currentTarget as HTMLElement),
          playBoardConfig.HAND_CARD_WIDTH,
          playBoardConfig.HAND_CARD_WIDTH * 1.4,
          event.clientX,
          event.clientY,
        );
      }

      // Select after the drag has begun: re-rendering the dragged card inside
      // dragstart can cancel it.
      // The card is hidden in the hand only when a ghost replaces it; one that
      // aims with the arrow stays put, selected,
      // so it does not vanish while the arrow is active (playtest 2026-11-12).
      setTimeout(() => {
        if (!aimsAtTarget) setDraggedHand(index);
        else setHeldHand(index);
        if (isChoice) setDragIndex(index);
        else setSelection({ kind: 'hand', index });
      }, 0);
    };

    const dragEnd = () => {
      setBodyDraggingClass(false);
      activeGhost?.stop();
      clearDraggedHandWhenLanded(setDraggedHand);
      activeGhost = null;

      // a dropped choose-one card has just opened its dialog: keep that
      if (!isChoice) setSelection(null);

      setDragIndex(null);
      setHeldHand(null);
      setHover(null);
      setHoverGap(null);
    };

    /**
     * The hover slot: the pointer is tested against a slot (a column that never
     * moves or grows), not the card, so a lifted, enlarged card
     * cannot block the cards beside it. The card takes the hover look from
     * `hoverHand`; it lets go a moment after the pointer leaves, so
     * crossing a gap between slots does not flicker.
     */
    const enterSlot = () => hoverTo(index);
    const leaveSlot = () => {
      if (hoverRelease.current) clearTimeout(hoverRelease.current);
      hoverRelease.current = setTimeout(() => {
        underHand.current = null;
        stopStepping();
        applyHover(null);
        cancelCardHover();
      }, playBoardConfig.HOVER_RELEASE_MS);
    };

    const cardEl = (
      <button
        key={instanceId}
        ref={track(`c${index}`)}
        style={fanVars}
        title={title}
        className={cx(
          styles.handSlot,
          lab?.handHover === index + 1 || hoverHand === index
            ? styles.slotHover
            : '',
          playable ? styles.slotReady : styles.slotDim,
          selected
            ? heldHand === index || aimable.length > 0
              ? styles.slotHeld
              : styles.slotSelected
            : '',
          draggedHand === index ? styles.slotDragged : '',
        )}
        onClick={toggleSelect}
      >
        {card && (
          <CardFace
            card={card}
            width={playBoardConfig.HAND_CARD_WIDTH}
            isFlowOn={
              playable &&
              (isComboOn(state.players[viewer]) || !!lab?.flowPreview) &&
              !!getCardDef(card)?.combo
            }
            spellDamage={mySpellDamage}
            cost={effectiveCost(
              state,
              viewer,
              card,
              byId,
              getCardDef,
              state.players[viewer].hand[index]?.costDelta ?? 0,
            )}
          />
        )}
      </button>
    );

    const hitEl = (
      <div
        key={instanceId}
        style={fanVars}
        title={title}
        className={cx(
          styles.handHit,
          hoverHand === index ? styles.handHitHot : '',
          index === 0 ? styles.handHitFirst : '',
          index === handCount - 1 ? styles.handHitLast : '',
        )}
        onMouseEnter={enterSlot}
        onMouseLeave={leaveSlot}
        onClick={toggleSelect}
        // Right-click shows the card in the collection's big view, playable
        // or not (while something is selected, right-click cancels it
        // instead).
        onContextMenu={(event: React.MouseEvent) => {
          if (hasSelection || !card) return;
          event.preventDefault();
          setInspect(card);
        }}
        onDoubleClick={doubleClick}
        draggable={draggable}
        onDragStart={dragStart}
        onDragEnd={dragEnd}
      />
    );

    return { cardEl, hitEl, play: doubleClick };
  };

  /**
   * The targeting line: from the selected card, minion or hero to the pointer
   * (green over a legal target, else grey).
   */
  const sourceKey =
    selection?.kind === 'hand'
      ? `c${selection.index}`
      : selection?.kind === 'minion'
        ? `m${selection.id}`
        : selection?.kind === 'skill'
          ? `s${me}-${selection.index}`
          : selection
            ? `h${me}`
            : null;

  const sourceEl = sourceKey ? nodes.current.get(sourceKey) : undefined;

  /**
   * The arrow always follows the pointer; a legal target under it is shown by
   * highlighting that target.
   */
  const overTarget =
    hover && isAimable(hover) ? nodes.current.get(targetKey(hover)) : undefined;
  const lineFrom = sourceEl && aimable.length > 0 ? centerOf(sourceEl) : null;

  const foeFromEl = foeAim ? nodes.current.get(foeAim.from) : undefined;
  const foeToEl = foeAim?.to
    ? nodes.current.get(targetKey(foeAim.to))
    : undefined;

  const foeFrom = foeFromEl ? centerOf(foeFromEl) : null;
  const foeTo = foeToEl ? centerOf(foeToEl) : null;

  return (
    <main
      className={cx(styles.page, a11y ? styles.a11y : '')}
      style={
        sideDrag !== null
          ? ({ ['--side-drag' as string]: sideDrag } as React.CSSProperties)
          : undefined
      }
    >
      {hasSelection && lineFrom && (
        <AimArrow from={lineFrom} hit={!!overTarget} />
      )}

      {foeFrom && foeTo && (
        <svg className={styles.targetLine} aria-hidden="true">
          <defs>
            <marker
              id="foe-arrowhead"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="4"
              orient="auto"
            >
              <path d="M0,0 L8,4 L0,8 z" fill="#ff6b6b" />
            </marker>
          </defs>
          <path
            d={targetLinePath(
              foeFrom,
              foeTo,
              playBoardConfig.TARGET_LINE_STYLE,
            )}
            fill="none"
            stroke="#ff6b6b"
            strokeWidth={4}
            strokeLinecap="round"
            markerEnd="url(#foe-arrowhead)"
          />
        </svg>
      )}

      {castFx && (
        <div
          ref={castRef}
          key={castFx.n}
          className={cx(
            styles.castFx,
            castFx.owner === me ? styles.castMine : styles.castFoe,
          )}
        >
          <div
            className={styles.castSize}
            style={{ ['--hand-base' as string]: baseNow }}
          >
            <CardFace card={castFx.card} width={190} art={castFx.art} />
          </div>
        </div>
      )}

      {(over || lab?.endPreview) && !menuOpen && (
        <div
          className={cx(
            styles.gameOver,
            endWinner !== 'draw' &&
              endWinner !== me &&
              mode !== 'hotseat' &&
              styles.gameOverLoss,
          )}
        >
          <strong className={styles.banner}>
            {endWinner === 'draw'
              ? 'Draw!'
              : `${label(endWinner as PlayerId)} wins!`}
          </strong>
          {endNote && <small>{endNote}</small>}
          <button
            type="button"
            className={styles.endGameButton}
            onClick={online ? online.leave : start}
          >
            {online ? 'Back to lobby' : 'New game'}
          </button>
        </div>
      )}

      <div className={styles.topButtons}>
        <div className={styles.panelButtons}>
          <Button
            aria-pressed={sidePanel === 'log'}
            onClick={() => setSidePanel(sidePanel === 'log' ? null : 'log')}
          >
            Log
          </Button>
          <Button
            aria-pressed={sidePanel === 'deck'}
            onClick={() => setSidePanel(sidePanel === 'deck' ? null : 'deck')}
          >
            Deck
          </Button>
        </div>
        <Button className={styles.menuButton} onClick={() => setMenuOpen(true)}>
          Menu
        </Button>
      </div>
      {inspect && (
        <CardDetailOverlay
          card={inspect}
          byId={byId}
          onClose={() => setInspect(null)}
        />
      )}

      {menuOpen && (
        <PlayMenu
          isA11yOn={a11y}
          isDamageDelayed={delayDamage}
          isOver={over}
          isSmartAi={smartAi}
          isSoundOn={soundOn}
          isTimerOn={timerOn}
          mode={mode}
          online={online}
          onA11yChange={(isOn) => {
            setAccessible(isOn);
            setA11y(isOn);
          }}
          onClose={() => setMenuOpen(false)}
          onConcede={() => {
            setMenuOpen(false);
            dispatch({ type: 'Concede', player: viewer });
          }}
          onDamageDelayChange={(isOn) => {
            saveDelayDamage(isOn);
            setDelayDamage(isOn);
          }}
          onLeaveClick={leaveGame}
          onModeChange={(nextMode) => {
            if (mode === nextMode) return;
            setMode(nextMode);
            setMenuOpen(false);
            setTimeout(start, 0);
          }}
          onNewGame={() => {
            setMenuOpen(false);
            setPicker(loadChoices());
            setHeroPicker(loadHeroChoices());
          }}
          onSmartAiChange={setSmartAi}
          onSoundChange={(isOn) => {
            setMuted(!isOn);
            setSoundOn(isOn);
          }}
          onTimerChange={(isOn) => {
            setTimerOn(isOn);
            setTimerOnState(isOn);
          }}
          profile={profile}
          sideColor={sideColors['0']}
          turnLimit={turnLimit}
        />
      )}

      {picker && (
        <div
          className={styles.modalBackdrop}
          data-ui-sfx
          onClick={() => setPicker(null)}
        >
          <Panel
            className={styles.modal}
            onClick={(event) => event.stopPropagation()}
          >
            <h3>New game: choose decks</h3>
            {(['0', '1'] as PlayerId[]).map((player) => {
              const savedDecks =
                mode === 'ai' && player === playBoardConfig.AI_PLAYER
                  ? []
                  : loadDecks(byId);
              const options = deckOptions(savedDecks);
              /** The hero a picked saved deck brings with it, if it has one. */
              const deckHero = (value: string) => {
                const saved = savedDecks.find((deck) => {
                  return `saved:${deck.id}` === value;
                });

                return saved?.hero;
              };
              const picked =
                options.find((option) => option.value === picker[player]) ??
                options[0];
              return (
                <label key={player} className={styles.deckPick}>
                  <span>{label(player)}</span>
                  <Select
                    value={picked.value}
                    aria-label={`${label(player)} deck`}
                    onChange={(event) => {
                      setPicker({ ...picker, [player]: event.target.value });
                    }}
                  >
                    {options.map((entry) => {
                      return (
                        <option key={entry.value} value={entry.value}>
                          {entry.label}
                        </option>
                      );
                    })}
                  </Select>
                  <small>{picked.plan ?? ' '}</small>
                  <Select
                    aria-label={`${label(player)} hero`}
                    disabled={!!deckHero(picked.value)}
                    title={
                      deckHero(picked.value)
                        ? 'This deck chooses its own hero (set in the deck builder)'
                        : undefined
                    }
                    value={deckHero(picked.value) ?? heroPicker[player]}
                    onChange={(event) => {
                      return setHeroPicker({
                        ...heroPicker,
                        [player]: event.target.value,
                      });
                    }}
                  >
                    {heroOptions().map((entry) => {
                      return (
                        <option key={entry.value} value={entry.value}>
                          Hero: {entry.label}
                        </option>
                      );
                    })}
                  </Select>
                  <small>
                    {heroOptions().find((option) => {
                      return (
                        option.value ===
                        (deckHero(picked.value) ?? heroPicker[player])
                      );
                    })?.plan ?? ' '}
                  </small>
                </label>
              );
            })}
            <div className={styles.deckPickButtons}>
              <Button onClick={() => setPicker(null)}>Cancel</Button>
              <Button
                variant="primary"
                autoFocus
                onClick={() => {
                  saveChoices(picker);
                  saveHeroChoices(heroPicker);
                  setPicker(null);
                  start();
                }}
              >
                Start
              </Button>
            </div>
            <a href="/deckbuilder">Build your own deck</a>
          </Panel>
        </div>
      )}

      {(droneModal || choiceModal || skillModal || lab?.choosePreview) && (
        <ChooseModal
          title={chooseTitle}
          options={chooseOptions}
          onPick={pickChooseOption}
          onCancel={() => (lab?.choosePreview ? undefined : setSelection(null))}
        />
      )}
      <div
        ref={tableRef}
        className={styles.table}
        onClick={(event) => playFromArea(event, 'table')}
        onMouseMove={(event) => areaZone && setAreaHot(aboveBar(event.clientY))}
        onMouseLeave={() => setAreaHot(false)}
        // Capture: a target under the pointer may stop the event.
        onDragOverCapture={(event) => {
          return areaZone && setAreaHot(aboveBar(event.clientY));
        }}
        onDragOver={(event) => {
          return areaZone && aboveBar(event.clientY) && event.preventDefault();
        }}
        onDrop={(event) => {
          if (!areaZone || event.defaultPrevented || !aboveBar(event.clientY))
            return;
          event.preventDefault();
          if (dragIndex !== null) dropChoiceCard({});
          else playFromArea(event, 'table', true);
        }}
      >
        <EnergyBar
          current={state.players[me].energy.current}
          total={state.players[me].energy.total}
          cost={
            lab?.blinkPreview
              ? lab.blinkPreview === 'red'
                ? 99
                : Math.min(3, state.players[me].energy.current)
              : pendingCost
          }
        />
        {areaZone && (
          <div
            className={cx(
              styles.castArea,
              areaHot || overlayPreview === 'spell-hot'
                ? styles.castAreaHot
                : '',
            )}
            style={{ height: areaHeight }}
          />
        )}
        <section className={cx(styles.side, styles.top)}>
          <div className={styles.backs}>
            {state.players[foe].hand.map((_, index, all) => {
              return (
                <div
                  key={index}
                  style={{
                    ['--back-rot' as string]: `${-fanRotation(index, all.length)}deg`,
                    ['--back-rise' as string]: fanDrop(index, all.length) * 0.4,
                  }}
                  className={cx(
                    styles.cardBack,
                    foeAim?.action.type === 'PlayCard' &&
                      foeAim.action.handIndex === index
                      ? styles.backPicked
                      : '',
                  )}
                />
              );
            })}
          </div>
          {renderHero(foe, false)}
        </section>

        <div
          className={cx(
            styles.center,
            isPortraitForced() && styles.centerPortrait,
          )}
        >
          <div className={styles.row} style={minionRowStyle}>
            {withGhosts(
              state.players[foe].board.map((minion) => {
                return renderMinion(foe, minion);
              }),
              ghosts,
              foe,
              renderGhost,
            )}
          </div>
          <div className={styles.middle}>
            {!over && (lab || isClockShown) && (
              <div
                className={cx(
                  styles.timerBar,
                  (lab ? (lab.timerPct ?? 70) <= 17 : clockLeft <= 10)
                    ? styles.timerLow
                    : '',
                )}
                aria-hidden="true"
              >
                <i
                  ref={timerFillRef}
                  className={styles.timerFill}
                  style={lab ? { width: `${lab.timerPct ?? 70}%` } : undefined}
                />
              </div>
            )}

            {over ? (
              <>
                <strong className={styles.banner}>
                  {state.winner === 'draw'
                    ? 'Draw!'
                    : `${label(state.winner as PlayerId)} wins!`}
                </strong>
                {endNote && <small>{endNote}</small>}
              </>
            ) : (
              <small className={styles.text}>
                Turn {state.turn}: {label(state.activePlayer)}
                {isClockShown && (
                  <b
                    className={cx(
                      styles.clock,
                      clockLeft <= 10 ? styles.clockLow : '',
                    )}
                  >
                    {' '}
                    {formatClock(clockLeft)}
                  </b>
                )}
                {choiceOptions.length > 0 ? ' - choose one option' : ''}
                {boardZone
                  ? ' - drag it (or click) onto your board; it lands in the gap you pick, between minions or at either end'
                  : ''}
                {areaZone
                  ? ' - drag it (or click) onto the play area to cast it'
                  : ''}
                {aimable.length > 0
                  ? ' - drop it on a target, or click one (Esc, right-click or clicking the selection again cancels)'
                  : ''}
              </small>
            )}

            {message && <span className={styles.error}>{message}</span>}

            <TurnControls
              a11y={a11y}
              canNukeHero={canNukeHero}
              endTurnDisabled={over || !myTurn}
              myTurn={myTurn}
              onAttackHeroClick={onNukeHero}
              onEndTurnClick={() => dispatch({ type: 'EndTurn' })}
            />
          </div>

          <section className={styles.side}>
            <div
              className={cx(
                styles.row,
                boardZone ? styles.zone : '',
                overlayPreview === 'minion-hot' ? styles.zoneHot : '',
              )}
              style={minionRowStyle}
              onClick={(event) => playFromArea(event, 'board')}
              onMouseMove={(event) => {
                return (
                  boardZone &&
                  setHoverGap(gapAt(event.currentTarget, event.clientX))
                );
              }}
              onMouseLeave={() => setHoverGap(null)}
              onDragOver={(event) => {
                if (!boardZone) return;
                event.preventDefault();
                setHoverGap(gapAt(event.currentTarget, event.clientX));
              }}
              onDragLeave={(event) => {
                if (
                  !event.currentTarget.contains(
                    event.relatedTarget as Node | null,
                  )
                )
                  setHoverGap(null);
              }}
              onDrop={(event) => {
                if (!boardZone) return;
                event.preventDefault();
                if (dragIndex !== null) {
                  event.stopPropagation();
                  dropChoiceCard({
                    boardIndex: gapAt(event.currentTarget, event.clientX),
                  });
                } else playFromArea(event, 'board', true);
                setHoverGap(null);
              }}
            >
              {withGhosts(
                myBoard.map((minion, index) => {
                  return (
                    <Fragment key={minion.instanceId}>
                      {gapMarker === index && (
                        <div data-gap className={styles.gapSpacer} />
                      )}
                      {renderMinion(me, minion)}
                    </Fragment>
                  );
                }),
                ghosts,
                me,
                renderGhost,
              )}
              {gapMarker === myBoard.length && (
                <div data-gap className={styles.gapSpacer} />
              )}
            </div>
          </section>
        </div>

        <section ref={bottomRef} className={cx(styles.side, styles.bottom)}>
          {renderHero(me, true)}
          {isPortraitForced() ? (
            <HandTray
              cards={state.players[me].hand.flatMap((c, i) => {
                const card = byId.get(c.cardId);
                if (!card) return [];

                return [
                  {
                    card,
                    cost: effectiveCost(
                      state,
                      viewer,
                      card,
                      byId,
                      getCardDef,
                      c.costDelta ?? 0,
                    ),
                    isPlayable: actions.some(
                      (a) => a.type === 'PlayCard' && a.handIndex === i,
                    ),
                  },
                ];
              })}
              isOver={over}
              spellDamage={mySpellDamage}
              onPlay={(index) => {
                // A minion is selected so you pick its spot on the board.
                const handCard = byId.get(state.players[me].hand[index].cardId);

                if (handCard?.type === 'minion') {
                  setSelection({ kind: 'hand', index });

                  return;
                }

                const { play } = renderHandCard(
                  byId.get(state.players[me].hand[index].cardId),
                  index,
                  state.players[me].hand[index].instanceId,
                );

                play();
              }}
            />
          ) : (
            <div
              className={cx(styles.row, styles.hand)}
              ref={handRef}
              data-count={handCount}
              style={{
                ['--hand-base' as string]: baseNow,
                ['--hand-zoom' as string]: zoomNow,
                ['--hand-sink' as string]: `${handSink}px`,
              }}
            >
              {(() => {
                const rendered = state.players[me].hand.map((c, i) =>
                  renderHandCard(byId.get(c.cardId), i, c.instanceId),
                );
                return (
                  <>
                    {rendered.map((r) => r.cardEl)}
                    <div className={styles.handHits}>
                      {rendered.map((r) => r.hitEl)}
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {a11y && (
            <div className={styles.controls}>
              {untargetedPlays.map((action, index) => {
                return (
                  <button
                    key={index}
                    type="button"
                    className={styles.primary}
                    onClick={() => dispatch(action)}
                  >
                    Play {selectedCard?.name}
                    {action.type === 'PlayCard' &&
                    action.boardIndex !== undefined &&
                    state.players[me].board.length > 0
                      ? action.boardIndex === 0
                        ? ' (far left)'
                        : ' (far right)'
                      : ''}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <aside
        className={cx(
          styles.deckView,
          sidePanel === 'deck' && styles.popupOpen,
        )}
        ref={deckPanel}
      >
        <h2>
          {namedDeck(deckNames[me]) ?? 'Deck'}{' '}
          <small>{state.players[me].deck.length} left</small>
        </h2>
        <div
          className={styles.deckRows}
          style={deckRowVars(deckTune) as React.CSSProperties}
        >
          {deckRows(
            startDecks[me],
            state.players[me].deck.map((card) => card.cardId),
            byId,
          ).map((result) => {
            return (
              <DeckRowView
                key={result.id}
                row={result}
                card={byId.get(result.id)}
                hoverDelayMs={deckTune.hoverDelay}
              />
            );
          })}
        </div>
      </aside>

      <div
        className={styles.sideDivider}
        role="separator"
        aria-orientation="horizontal"
        title="Drag to give the log or the deck more room; double-click to reset"
        onPointerDown={dragDivider}
        onDoubleClick={resetDivider}
      >
        <i />
      </div>

      <aside
        className={cx(
          styles.log,
          sidePanel === 'log' && styles.popupOpen,
          isPortraitForced() && styles.logPortrait,
        )}
        ref={logPanel}
      >
        <header className={styles.logHeader}>
          <h2>Log</h2>
          {isPortraitForced() && (
            <button
              aria-label="Close log"
              className={styles.logClose}
              type="button"
              onClick={() => setSidePanel(null)}
            >
              ×
            </button>
          )}
        </header>
        <div
          className={styles.logLines}
          ref={logRef}
          onScroll={(event) => {
            const el = event.currentTarget;
            logPinned.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 24;
          }}
        >
          {logBlocks.map((block, index) => {
            return (
              <Fragment key={index}>
                {renderLogBlock(
                  block,
                  {
                    colors: sideColors,
                    myName: profile.name,
                    onInspect: setInspect,
                    trigger: logCardTrigger,
                  },
                  index === firstTurnBlock,
                )}
              </Fragment>
            );
          })}
        </div>
      </aside>
    </main>
  );
};
