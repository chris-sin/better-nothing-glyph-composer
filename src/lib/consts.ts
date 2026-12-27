export const kTimeStepMilis = 16.666;
/** Glyph rows per second. */
export const FPS = 60;
export const kMaxBrightness = 4095;

/** Brightness settings are shown as percentages but stored as 0–4095. */
export const toPercent = (brightness: number) => Math.round((brightness / kMaxBrightness) * 100);
export const fromPercent = (percent: number) => Math.round((percent / 100) * kMaxBrightness);

// Keep in sync with package.json.
export const kMajorVersion = 1;
const kMinorVersion = 4;
const kPatchVersion = 2;
export const kAppVersion = `${kMajorVersion}.${kMinorVersion}.${kPatchVersion}`;

export const kAppName = 'Better Nothing Glyph Composer (ツ)';
