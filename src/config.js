/** Figma design canvas (logical layout) */
export const DESIGN = { width: 150, height: 250 };

/** Design px → game px (derived from bg_environment export) */
export const SCALE = 976 / DESIGN.width;

export const GAME_WIDTH = 976;
export const GAME_HEIGHT = 1626;

/** Multiply Figma/design coordinates to game pixels */
export const px = (value) => value * SCALE;

/** All assets exported at native game resolution — no extra scaling needed */
export const spriteScale = (_key) => 1;

export const PRIZE_TYPES = [
  { key: 'sym_money', label: 'Money Bag', points: 100 },
  { key: 'sym_diamond', label: 'Diamond', points: 500 },
  { key: 'sym_chest', label: 'Treasure Chest', points: 300 },
  { key: 'sym_canon', label: 'Cannon', points: 150 },
  { key: 'sym_crabs', label: 'Pirate Crab', points: 200 },
  { key: 'sym_gift', label: 'Gift Box', points: 120 },
  { key: 'sym_piggy', label: 'Piggy Bank', points: 180 },
];

/** Positions in Figma design pixels (150×250 frame) */
export const LAYOUT = {
  /** Machine frame */
  machineBox: { x: 5, y: 18 },

  /** Logo centered on red forehead panel */
  logo: { x: 75, y: 62, scale: 0.879 },

  /** Interior glass — oversized & tucked behind the frame so no edge gaps */
  interior: { x: 10, y: 76, width: 132, height: 104 },

  /**
   * Claw mask region. Top edge sits inside the solid red banner (frame depth >
   * claw depth) so the cable's cut line stays hidden behind the banner instead
   * of showing in the glass.
   */
  glassClip: { x: 24, y: 74, width: 104, height: 112 },

  /** Control panel + buttons (panel left edge aligns with the pink panel) */
  controlPanel: { x: 58, y: 180 },

  buttons: {
    left: { x: 69, y: 194 },
    right: { x: 93, y: 194 },
    grab: { x: 120, y: 198 },
  },

  buttonHit: {
    left: { w: 13, h: 16 },
    right: { w: 13, h: 16 },
    grab: { w: 32, h: 25 },
  },

  /**
   * Prize grid — 3 columns × 3 rows. Items sit on shelves; the bottom-left
   * cell (row 2, col 0) is replaced by the DROP HERE chute.
   *
   * `rows` are the prize BASELINE y (where the bottom of the sprite rests on
   * the shelf top). Sprites use originY=1 so they "land" on these baselines.
   */
  grid: {
    columns: [40, 75, 110],
    rows: [117, 147, 178],
    shelves: [118, 148],
    /** Visual prize height (design px) — uniform across all symbols */
    prizeHeight: 21,
  },

  /** DROP HERE cell (row, col) and its visual box */
  dropZoneCell: { row: 2, col: 0 },
  dropZone: { x: 22, y: 146, width: 36, height: 42 },

  claw: {
    /**
     * Claw sprite top y at idle (origin 0.5, 0). Negative is fine — anything
     * above glassClip.y is hidden by the cable mask. Pulled high enough that
     * the claw arms hover just above row 0 at rest, while the skull stays
     * visible right under the banner. Don't go below ~-6 or the skull starts
     * getting cut by the mask.
     */
    railY: -5,
    minX: 30,
    maxX: 120,
    /**
     * Lowest reachable claw Y. Capped at glassClip.y so the sprite's top edge
     * (the cable rod end) never drops below the mask boundary — otherwise the
     * cable's broken end becomes visible inside the play area.
     */
    maxY: 74,
    /**
     * Distance from claw sprite top to the bottom of the fingers (design px).
     * Updated for the longer cable asset (~15 design px taller than before).
     */
    tipOffset: 91,
    /**
     * Vertical region of the claw sprite (design px from sprite top) that
     * counts as the grabbing zone (head + closed fingers). Used to detect
     * which prize a release captures.
     */
    grabTopOffset: 65,
    grabBottomOffset: 107,
  },

  hud: {
    score: { x: 142, y: 6 },
    status: { x: 75, y: 246 },
  },
};

export const CLAW = {
  moveSpeed: px(55),
  /** Drop speed while GRAB is held (design px / sec) */
  dropSpeed: px(40),
  retractSpeed: px(50),
  /**
   * Probability the claw actually grips the prize when fingers close.
   * Kept under 1 so the player doesn't always succeed, but high enough that
   * a well-aimed release usually pays off.
   */
  baseGrabChance: 0.95,
  /**
   * Probability the prize slips out during retract/delivery, even after a
   * successful initial grip — adds a small tension moment on the way up.
   */
  slipChance: 0.02,
};
