import type { SpellFxTune } from './spell-fx-tune';

/**
 * The tune fields that are pixels (or a size or speed in pixels) on a screen
 * where the table is 1000 px wide, which is what the spells lab is tuned at.
 * Spot fields are not here: they follow the target minion's width instead
 * (`scaleSpotTune`), which already follows the table.
 */
const SCALED_FX_FIELDS = [
  'areaDropScale',
  'areaDropSpeed',
  'areaPad',
  'areaWaveWidth',
  'areaWidth',
  'burstScale',
  'burstSpeed',
  'finishFlash',
  'finishRing',
  'finishRingWidth',
  'spriteDepth',
  'spriteScatter',
  'spriteSize',
  'strikeBranchReach',
  'strikeGlowScale',
  'strikeJitter',
  'strikeSway',
  'travelCoreScale',
  'travelHaloScale',
  'travelStreamerLength',
  'travelStreamerSpread',
  'travelStreamerWave',
  'travelStreamerWidth',
  'travelTrailDrift',
  'travelTrailScale',
  'travelTrailSpread',
] as const;

/** The table width the lab's pixel numbers are tuned for. */
export const FX_REFERENCE_TABLE_WIDTH = 1000;

/** How much to scale the effects for a table this wide (px). */
export const fxScaleFor = (tableWidth: number): number => {
  if (tableWidth <= 0) return 1;

  return tableWidth / FX_REFERENCE_TABLE_WIDTH;
};

/** A copy of the tune with its pixel numbers scaled (or the tune itself at 1). */
export const scaleFxTune = (tune: SpellFxTune, scale: number): SpellFxTune => {
  if (scale === 1) return tune;
  const scaled = { ...tune };

  SCALED_FX_FIELDS.forEach((field) => {
    scaled[field] = tune[field] * scale;
  });

  return scaled;
};
