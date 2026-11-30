import { fxScaleFor, scaleFxTune } from '../fx-scale';
import { SPELL_FX_DEFAULTS } from '../spell-fx-tune';

describe('fx scale', () => {
  it('is 1 at the lab table width and when the width is unknown', () => {
    expect(fxScaleFor(1000)).toBe(1);
    expect(fxScaleFor(0)).toBe(1);
    expect(fxScaleFor(1400)).toBe(1.4);
  });

  it('scales pixel fields only, and returns the tune itself at 1', () => {
    const scaled = scaleFxTune(SPELL_FX_DEFAULTS, 2);

    expect(scaled.areaPad).toBe(SPELL_FX_DEFAULTS.areaPad * 2);
    expect(scaled.areaMs).toBe(SPELL_FX_DEFAULTS.areaMs);
    expect(scaled.spotRadius).toBe(SPELL_FX_DEFAULTS.spotRadius);
    expect(scaleFxTune(SPELL_FX_DEFAULTS, 1)).toBe(SPELL_FX_DEFAULTS);
  });
});
