import { opponentOf } from '../rules/lookup';
import type { MinionInstance, TargetRef } from '../state/types';
import type { Selector } from './types';

/** The target the player picked when casting. */
export const chosenTarget = (): Selector => (ctx) =>
  ctx.target ? [ctx.target] : [];

/** Every minion on both boards. */
export const allMinions = (): Selector => (ctx) =>
  (['0', '1'] as const).flatMap((p) =>
    ctx.g.players[p].board.map((m): TargetRef => ({
      kind: 'minion',
      instanceId: m.instanceId,
    })),
  );

/**
 * The minion this effect belongs to (an On Play effect's own minion, or a
 * trigger's owner minion).
 */
export const self = (): Selector => (ctx) =>
  ctx.self !== undefined ? [{ kind: 'minion', instanceId: ctx.self }] : [];

/**
 * Who the triggering event was aimed at (an attack's victim, a heal's
 * recipient).
 */
export const eventTarget = (): Selector => (ctx) => {
  const e = ctx.event;
  return e && (e.type === 'MinionAttacked' || e.type === 'Healed')
    ? [e.target]
    : [];
};

export const enemyHero = (): Selector => (ctx) => [
  { kind: 'hero', player: opponentOf(ctx.caster) },
];

export const allEnemyMinions = (): Selector => (ctx) =>
  ctx.g.players[opponentOf(ctx.caster)].board.map((m) => ({
    kind: 'minion',
    instanceId: m.instanceId,
  }));

/**
 * Up to `count` distinct enemies (minions and the hero), chosen at random. If
 * there are fewer
 * enemies than `count`, all of them. Picks are made up front, so damage lands
 * at the same time.
 */
export const randomEnemies =
  (count: number): Selector =>
  (ctx) => {
    const candidates = [...enemyHero()(ctx), ...allEnemyMinions()(ctx)].filter(
      (t) =>
        t.kind === 'hero' ||
        !ctx.g.players[opponentOf(ctx.caster)].board.find(
          (m) => m.instanceId === t.instanceId,
        )?.keywords.hidden,
    );
    return ctx.rng.shuffle(candidates).slice(0, count);
  };

const minionRef = (m: { instanceId: number }): TargetRef => ({
  kind: 'minion',
  instanceId: m.instanceId,
});

/** The caster's own hero. */
export const ownHero = (): Selector => (ctx) => [
  { kind: 'hero', player: ctx.caster },
];

/** All of the caster's minions (an On Play effect's own minion included). */
export const friendlyMinions = (): Selector => (ctx) =>
  ctx.g.players[ctx.caster].board.map(minionRef);

/** The caster's minions except the one this effect belongs to. */
export const otherFriendlyMinions = (): Selector => (ctx) =>
  ctx.g.players[ctx.caster].board
    .filter((m) => m.instanceId !== ctx.self)
    .map(minionRef);

/** The caster's hero and all their minions. */
export const allFriendlies = (): Selector => (ctx) => [
  ...ownHero()(ctx),
  ...friendlyMinions()(ctx),
];

/**
 * The enemy hero and all enemy minions (hidden ones too: area effects still hit
 * them, RULES Q19).
 */
export const allEnemies = (): Selector => (ctx) => [
  ...enemyHero()(ctx),
  ...allEnemyMinions()(ctx),
];

/** Every enemy character except the one the player chose. */
export const otherEnemies = (): Selector => (ctx) =>
  allEnemies()(ctx).filter(
    (t) =>
      !(
        ctx.target &&
        (t.kind === 'hero'
          ? ctx.target.kind === 'hero' && ctx.target.player === t.player
          : ctx.target.kind === 'minion' &&
            ctx.target.instanceId === t.instanceId)
      ),
  );

/** Both heroes and every minion. */
export const everyone = (): Selector => (ctx) => [
  { kind: 'hero', player: '0' },
  { kind: 'hero', player: '1' },
  ...allMinions()(ctx),
];

/** Everyone except the minion this effect belongs to. */
export const everyoneElse = (): Selector => (ctx) =>
  everyone()(ctx).filter(
    (t) => !(t.kind === 'minion' && t.instanceId === ctx.self),
  );

/** Up to `count` distinct visible enemy minions, at random (never the hero). */
export const randomEnemyMinions =
  (count: number): Selector =>
  (ctx) =>
    ctx.rng
      .shuffle(
        allEnemyMinions()(ctx).filter(
          (t) => t.kind === 'minion' && !isHidden(ctx, t.instanceId),
        ),
      )
      .slice(0, count);

const isHidden = (ctx: Parameters<Selector>[0], id: number): boolean =>
  !!ctx.g.players[opponentOf(ctx.caster)].board.find((m) => m.instanceId === id)
    ?.keywords.hidden;

const PERCENT = 100;

/**
 * Up to `count` distinct minions on either board, at random, never the minion
 * this effect belongs to and never an enemy minion that is hidden.
 *
 * With `enemyBiasPercent` set, each pick first chooses a side (that percent
 * chance of the enemy's), then a minion on it; an empty side hands the pick to
 * the other one. Left out, every eligible minion is equally likely.
 */
export const randomOtherMinions =
  (count: number, enemyBiasPercent?: number): Selector =>
  (ctx) => {
    const isOther = (target: TargetRef): boolean => {
      if (target.kind !== 'minion') return false;
      return (
        target.instanceId !== ctx.self && !isHidden(ctx, target.instanceId)
      );
    };
    const candidates = allMinions()(ctx).filter(isOther);
    const isOwn = (target: TargetRef): boolean =>
      target.kind === 'minion' &&
      ctx.g.players[ctx.caster].board.some(
        (minion) => minion.instanceId === target.instanceId,
      );
    if (enemyBiasPercent === undefined) {
      return ctx.rng.shuffle(candidates).slice(0, count);
    }

    const own = candidates.filter(isOwn);
    const theirs = candidates.filter((target) => !isOwn(target));
    const picked: TargetRef[] = [];

    while (picked.length < count && own.length + theirs.length > 0) {
      const wantsEnemy = ctx.rng.int(PERCENT) < enemyBiasPercent;
      const isSideEmpty = (wantsEnemy ? theirs : own).length === 0;
      const pool = wantsEnemy !== isSideEmpty ? theirs : own;
      picked.push(...pool.splice(ctx.rng.int(pool.length), 1));
    }

    return picked;
  };

/**
 * Up to `count` distinct minions of the caster's, at random. `where` narrows
 * who can be picked (the minion this effect belongs to is allowed).
 */
export const randomFriendlyMinions =
  (
    count: number,
    where: (m: MinionInstance) => boolean = () => true,
  ): Selector =>
  (ctx) =>
    ctx.rng
      .shuffle(
        ctx.g.players[ctx.caster].board.filter((m) =>
          where(m as MinionInstance),
        ),
      )
      .slice(0, count)
      .map(minionRef);

/**
 * The minions standing next to the one this effect belongs to, on its own side.
 */
export const adjacentToSelf = (): Selector => (ctx) => {
  const board = ctx.g.players[ctx.caster].board;
  const i = board.findIndex((m) => m.instanceId === ctx.self);
  return i < 0
    ? []
    : board.filter((_, j) => Math.abs(j - i) === 1).map(minionRef);
};

/** The minion that is attacking, while a Mystery reacts to its attack. */
export const attackerMinion = (): Selector => (ctx) =>
  ctx.attack?.attackerId !== undefined
    ? [{ kind: 'minion', instanceId: ctx.attack.attackerId }]
    : [];

/**
 * The minion an event is about (a played minion, a damaged one), while a
 * Mystery or trigger reacts to it.
 */
export const eventMinion = (): Selector => (ctx) => {
  const e = ctx.event;
  return e &&
    (e.type === 'MinionPlayed' ||
      e.type === 'MinionDamaged' ||
      e.type === 'MinionSummoned')
    ? [{ kind: 'minion', instanceId: e.instanceId }]
    : [];
};

/** The minions standing next to the chosen target, on the target's own side. */
export const neighboursOfTarget = (): Selector => (ctx) => {
  if (ctx.target?.kind !== 'minion') return [];
  const id = ctx.target.instanceId;
  for (const p of ['0', '1'] as const) {
    const board = ctx.g.players[p].board;
    const i = board.findIndex((m) => m.instanceId === id);
    if (i >= 0)
      return board.filter((_, j) => Math.abs(j - i) === 1).map(minionRef);
  }
  return [];
};

/** The caster's minions whose card has this race. */
export const friendlyOfRace =
  (race: string): Selector =>
  (ctx) =>
    ctx.g.players[ctx.caster].board
      .filter((m) => ctx.catalog.get(m.cardId)?.race === race)
      .map(minionRef);

/**
 * The minion most recently summoned for the caster (use right after a summon).
 */
export const lastSummoned = (): Selector => (ctx) => {
  for (let i = ctx.events.length - 1; i >= 0; i--) {
    const e = ctx.events[i];
    if (e.type === 'MinionSummoned' && e.player === ctx.caster)
      return [{ kind: 'minion', instanceId: e.instanceId }];
  }
  return [];
};

/**
 * The caster's most damaged minion (the most missing Health; none if nothing is
 * damaged).
 */
export const mostDamagedFriendly = (): Selector => (ctx) => {
  const hurt = ctx.g.players[ctx.caster].board.filter(
    (m) => m.health < m.maxHealth,
  );
  if (hurt.length === 0) return [];
  const worst = hurt.reduce((a, b) =>
    b.maxHealth - b.health > a.maxHealth - a.health ? b : a,
  );
  return [minionRef(worst)];
};

/** Up to `count` distinct visible enemy minions that pass `test`, at random. */
export const randomEnemyMinionsWhere =
  (count: number, test: (m: MinionInstance) => boolean): Selector =>
  (ctx) =>
    ctx.rng
      .shuffle(
        ctx.g.players[opponentOf(ctx.caster)].board.filter(
          (m) => !m.keywords.hidden && test(m as MinionInstance),
        ),
      )
      .slice(0, count)
      .map(minionRef);
