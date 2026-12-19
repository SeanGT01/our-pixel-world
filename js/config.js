/**
 * ============================================================================
 *  CONFIG.JS — Tunable Game Physics, World Layout & State Constants
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

window.PixelWorld.STATES = Object.freeze({
  IDLE: "IDLE",
  WALKING: "WALKING",
  JUMPING: "JUMPING",
  INTERACTING: "INTERACTING",
  CARRIED: "CARRIED",
  CARRYING: "CARRYING",
  SITTING: "SITTING",
  SWINGING: "SWINGING",
  EATING: "EATING",
  MEDICINE: "MEDICINE",
});

window.PixelWorld.CONFIG = Object.freeze({
  // ---- World Dimensions ----
  WORLD_WIDTH: 4684,          // Total scrollable horizontal distance (world px)
  WORLD_PADDING_LEFT: 70,     // Left wall boundary
  WORLD_PADDING_RIGHT: 70,    // Right wall boundary
  GROUND_HEIGHT: 108,         // Height of the pixel grass/path ground strip

  // ---- Character Sizes (rendered in world pixels, preserving 280x640 aspect) ----
  CHAR_DRAW_WIDTH: 66,
  CHAR_DRAW_HEIGHT: 150,
  BOY_HITBOX_WIDTH: 46,
  BOY_HITBOX_HEIGHT: 132,
  GIRL_HITBOX_WIDTH: 44,
  GIRL_HITBOX_HEIGHT: 124,

  // ---- Starting Positions ----
  BOY_START_X: 330,
  GIRL_START_X: 190,

  // ---- Movement & Jump Physics ----
  GRAVITY: 1580,              // Downward acceleration (px/s^2)
  MOVE_SPEED: 255,            // Max horizontal walk speed (px/s)
  ACCELERATION: 1800,         // Horizontal acceleration (px/s^2)
  FRICTION: 1550,             // Ground deceleration when no key is pressed (px/s^2)
  AIR_CONTROL: 0.78,          // Acceleration multiplier while airborne
  JUMP_FORCE: 675,            // Initial upward velocity on jump (px/s) — clears boy's head smoothly

  // ---- Piggyback Carry Tuning ----
  CARRY_SPEED_MULTIPLIER: 0.78, // Boy walks slightly slower while carrying her
  CARRY_STOMP_MARGIN_X: 28,     // Generous horizontal forgiveness for landing on his back
  CARRY_OFFSET_X: -24,          // Girl's X offset behind boy's back (multiplied by facing)
  CARRY_OFFSET_Y: -44,          // Girl's Y offset above boy's ground position so her face peeks over his shoulders
  CARRY_COOLDOWN: 0.55,         // Seconds after dismounting before re-mounting can trigger
  DISMOUNT_HOP_VX: 145,         // Horizontal hop speed when getting down
  DISMOUNT_HOP_VY: 330,         // Upward hop velocity when getting down

  // ---- Proximity & Interaction Tuning ----
  COUPLE_PROXIMITY_RANGE: 126,  // Distance to show Hug / Kiss prompt
  BOY_FACE_RANGE: 320,          // Distance within which idle partner turns to face player
  SECTION_INTERACT_RANGE: 118,  // Distance to open a world section landmark
  INTERACTION_DURATION: 3.0,    // Seconds for Hug / Kiss animations

  // ---- Park Bench Tuning ----
  BENCH_X: 560,                 // World X coordinate of the front-facing couple bench
  BENCH_INTERACT_RANGE: 96,     // Distance to sit on the bench
  BENCH_SEAT_OFFSET: 24,        // Distance left/right from bench center for Sean & Iza
  BENCH_CHAT_INTERVAL: 3.3,     // Seconds between couple pop-up bubbles when both are sitting

  // ---- CHRA Exam Stork Delivery & Countdown Bulletin (Dedicated Open Meadow Clearing!) ----
  CHRA_TRIGGER_X: 715,          // Triggers stork delivery cutscene once Iza walks well past the bench
  CHRA_BOX_X: 822,              // Care package sits naturally right beside the Countdown Bulletin Board
  CHRA_BOX_INTERACT_RANGE: 58,  // Distance to open the CHRA care package
  CHRA_BULLETIN_X: 892,         // Wooden CHRA Countdown Bulletin Board beside the box
  CHRA_BULLETIN_INTERACT_RANGE: 58, // Distance to pull a pep-talk sticky note from the board

  // ---- Takoyaki Stall Tuning ----
  TAKOYAKI_X: 1554,             // Cozy Japanese takoyaki stall between Quotes & Photo Gallery
  TAKOYAKI_INTERACT_RANGE: 112, // Distance to order or eat takoyaki
  TAKOYAKI_COOK_DURATION: 4.6,  // Seconds the chubby chef cooks fresh takoyaki
  TAKOYAKI_EAT_DURATION: 4.4,   // Seconds for the eating takoyaki sprite animation
  MEDICINE_DURATION: 3.4,       // Seconds for Sean taking Cetirizine & getting cured

  // ---- Extra World Attractions ----
  MILESTONE_X: 105,             // Live "Days Together" milestone signpost near start
  TREAT_STAND_X: 2114,          // Cozy wooden Pet Treat Cart for Cloud, Chope & Panda
  ARCADE_X: 2304,               // Retro Arcade Cabinet (Tulip & Takoyaki Catch)
  MEMORY_ARCADE_X: 2459,        // Pastel Card-Parlor Arcade Cabinet (Couple Memory Match!)
  LANTERN_PIER_X: 3064,         // Tangled-style floating sky lantern release stand
  SWING_X: 3824,                // Romantic Fairy-Light Couple Swing under twinkling lights
  SWING_INTERACT_RANGE: 104,    // Distance to hop onto the Fairy-Light Swing

  // ---- Temporary Inactivity Shutdown Gate (set enabled to true to show again anytime) ----
  SHUTDOWN_GATE_ENABLED: false,
  SHUTDOWN_GATE_KEY: "6594",

  // ---- Camera & Loop ----
  CAMERA_LERP: 6.5,             // Smooth horizontal camera follow speed
  CAMERA_LOOKAHEAD: 45,         // Slight look-ahead in facing direction
  MAX_DT: 0.05,                 // Clamp delta time to avoid physics tunneling on lag spikes
});
