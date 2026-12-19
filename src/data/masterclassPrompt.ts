export interface PromptSection {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  body: string;
}

export const MASTERCLASS_PROMPT_TITLE =
  'ONEIRIA: SERPENT OF THE FRACTURE — Masterclass Specification Prompt';

export const PROMPT_SECTIONS: PromptSection[] = [
  {
    id: 'vision',
    index: '01',
    title: 'Core Creative Vision & First-Person Serpentine Embodiment',
    subtitle: 'Camera kinematics, articulated body presence, and visceral scale',
    body: `Act as a Principal Technical Director, Graphics Programmer, and Surrealist World Designer. Architect and build a full-screen, browser-native 3D First-Person Snake game titled "ONEIRIA: SERPENT OF THE FRACTURE" using Three.js / WebGL2 (or WebGPU).

The player inhabits the ocular perspective of a colossal, iridescent biomechanical serpent gliding at eye-level (1.65m above the ground plane) across impossible, dream-logic realms. Reject stiff, robotic arcade camera motion:
- Implement frame-rate independent exponential damping (THREE.MathUtils.damp) for yaw steering, pitch bobbing, and dynamic banking roll into tight turns (up to ±16° lateral roll).
- Layer a subtle sinusoidal lateral slither sway (proportional to forward velocity) onto the camera rig so movement feels unmistakably serpentine.
- Render the serpent's articulated spinal segments (3–12-part procedural geometries with hexagonal iridescent scales, dorsal crest fins, and bioluminescent lateral nodes) trailing smoothly along a historical path-spline behind the head—visible in peripheral vision during sharp hairpin turns and reflected in the mirror floor below.
- Trigger subtle FOV widening (+12° smooth curve) during Sprint Boosts and brief radial recoil on Essence consumption.`,
  },
  {
    id: 'ecosystems',
    index: '02',
    title: 'Infinite Procedural Level & Living Ecosystem Architecture',
    subtitle: 'Deterministic seeding, autonomous flora/fauna, and dimensional portals',
    body: `Build an infinite, deterministically seeded level generator (seed derived from Level Index N) that synthesizes an endless sequence of distinct, living dream ecosystems—never repeating the same composition twice:
- Cycle and mutate across four surreal architectural-ecological archetypes:
  1. Bioluminescent Mycelial Cathedral: Towering translucent glass-capped fungal spires, drifting luminous spore motes, and gliding manta-like sky creatures over an obsidian mirror basin.
  2. Inverted Chronos Clockwork Oasis: Impossible Escher-like basalt arches, counter-rotating brass astrolabe rings suspended mid-air, and hovering prism sentinels above liquid mercury.
  3. Sunken Astral Kelp Abyss: Undulating translucent sea-ribbons swaying in dream currents, autonomous bioluminescent jellyfish flocks, and caustic light shafts over pearl-glass depths.
  4. Crystalline Vapor Observatory: Refractive quartz monolith clusters, levitating aurora ribbons, and orbital crystal shards across polished basalt-gold planes.
- Living Ecology Rule: Nothing is static set-dressing. Flora must breathe and sway via vertex/transform oscillators; autonomous sky-fauna must cruise along smooth sinusoidal orbital paths overhead; Essence Orbs (food) must spin inside multi-ringed refractive shells and subtly drift or evade in deeper levels.
- Progression Loop: Consuming the biome's Essence quota awakens a multi-ringed Dimensional Fracture Portal. Slithering through its vortex seamlessly disposes the current world's GPU assets and materializes Level N+1.`,
  },
  {
    id: 'physics',
    index: '03',
    title: 'Illogical Dream-Physics Engine (60-Second Mutation Cycle)',
    subtitle: 'Real-time gravitational, temporal, and spatial rule randomization',
    body: `Every 60.0 seconds, without interrupting gameplay, the dream destabilizes and randomizes the active laws of physics. Display a persistent 60-second countdown dial in the top-center HUD with an audible harmonic shift and subtle chromatic pulse on transition:
- Lunar Buoyancy: Gravity drops to 38%, leap impulse amplifies, allowing sweeping aerial glides over monolith clusters.
- Chronos Overdrive: Base slither velocity surges to 1.55x with razor-sharp yaw response and widened peripheral FOV.
- Zenith Inversion: Vertical gravity inverts or suspends—the horizon tilts 180°/18° and the serpent can coil-glide upward into the sky canopy.
- Attractor Singularity: Essence Orbs experience an inverse-square magnetic pull, curving mid-air toward the serpent's jaws within 18m.
- Oneiric Drift: A surreal lateral dream-current applies continuous cross-momentum, demanding counter-steering and drift-banking.
- Viscous Time-Dilation: Ecosystem hazards, sky-fauna, and orb drift slow to 0.35x temporal speed while the serpent retains full reflex authority.`,
  },
  {
    id: 'rendering',
    index: '04',
    title: 'Photorealistic Surreal Visual Pipeline & Ray-Traced Reflections',
    subtitle: 'PBR materials, planar reflections, volumetric shafts, and post-processing',
    body: `Achieve cinema-grade surreal photorealism in real time without external texture or model URLs (100% procedural):
- Lighting & Tone Mapping: Configure WebGLRenderer with ACESFilmicToneMapping, SRGBColorSpace, PCFSoftShadowMap, and an always-present procedural RoomEnvironment via PMREMGenerator for authentic metallic and dielectric specular highlights.
- Ray-Traced-Style Reflections: Embed a real-time planar Reflector mirror beneath a semi-transparent, procedurally normal-mapped liquid-glass floor layer—producing crisp, live reflections of glowing flora, flying fauna, portals, and the serpent itself.
- Surreal Volumetric Lighting & Fog: Pair warm directional key lights and cool HemisphereLight fills with horizon-matched exponential fog (THREE.FogExp2). Construct volumetric god-ray light cones using custom Fresnel-attenuated additive GLSL shaders that pierce down through the mist, accompanied by GPU-friendly drifting dust/spore particles.
- Physical Materials & Post-Processing: Use MeshPhysicalMaterial with clearcoat, iridescence, roughness variation, and transmission on crystals and fungi. Route GPU rendering through EffectComposer with UnrealBloomPass and a custom Chromatic Aberration / Anomaly Pulse ShaderPass. Implement automatic Software-WebGL detection to scale pass cost gracefully without altering scene geometry or gameplay.`,
  },
  {
    id: 'controls',
    index: '05',
    title: 'Free Fire-Style Mobile Battle Royale HUD & Full-Screen Controls',
    subtitle: 'Always-visible tactile thumb controls, circular radar, and dual-input parity',
    body: `Lock the viewport to true full-screen (100vw × 100vh, zero scrollbars) with a fullscreen toggle and keep battle-royale-inspired tactile controls visibly anchored over the 3D scene—inspired by Free Fire:
- Bottom-Left Virtual Analog Joystick: A high-contrast 360° circular steering pad with dynamic thumb-nub displacement that works with touch/pointer drag AND visually mirrors keyboard WASD/Arrow steering.
- Bottom-Right Curved Action Arc: Sculpted circular tactical buttons arranged ergonomically for thumb reach:
  • Primary Large Trigger — BOOST: Hold for high-speed lunge with stamina ring drain/recharge.
  • Upper-Left Trigger — LEAP: Vertical coil jump to vault obstacles or snag floating orbs.
  • Upper-Right Trigger — PHASE: 2.5s ghost-phase invulnerability allowing passage through solid monoliths and your own tail (with radial cooldown sweep).
  • Lower-Left Trigger — COIL: Precision tight-turn brake for threading narrow gaps.
- Top-Left Telemetry: Compact dark frosted panel displaying Biome Name, Level #, Score, Serpent Length, and Portal Essence progress.
- Top-Center Anomaly Dial: 60.0s countdown timer, active Physics Mutator title, and 3-second pre-shift warning state.
- Top-Right Tactical Mini-Radar: Heading-aligned circular minimap plotting nearby Essence Orbs, Hazard Monoliths, Serpent Tail, and the Dimensional Portal, flanked by Fullscreen, Audio, Prompt, and Pause triggers.
- Performance Rule: Never use CSS backdrop-filter blur over the active WebGL canvas; use crisp dark rgba translucent surfaces with hairline borders.`,
  },
  {
    id: 'audio',
    index: '06',
    title: 'Procedural Web Audio Soundscape & Verification Loop',
    subtitle: 'Zero-dependency synthesis and responsive game-loop engineering',
    body: `Synthesize all audio dynamically via the Web Audio API (zero external .mp3/.wav files):
- Layer a generative harmonic drone whose root frequency and filter cutoff shift per biome archetype.
- Trigger crystalline harmonic arpeggios upon Essence capture (pitch rising with combo/length), sub-bass resonant sweeps when the 60-second Physics Anomaly mutates, whoosh noise envelopes during Boost/Phase, and a shimmering chord swell upon crossing a Dimensional Portal.
- Pre-allocate all THREE.Vector3, Matrix4, and Quaternion scratch objects outside the per-frame tick to guarantee zero garbage-collection stutters, and dispose every geometry, material, and texture cleanly between infinite level transitions.`,
  },
];

export const FULL_MASTERCLASS_PROMPT = `${MASTERCLASS_PROMPT_TITLE}

${PROMPT_SECTIONS.map(
  (s) => `======================================================================
${s.index}. ${s.title.toUpperCase()}
(${s.subtitle})
======================================================================
${s.body}`
).join('\n\n')}

======================================================================
DELIVERABLE CHECKLIST
======================================================================
- Full-screen 3D First-Person Snake playable immediately on desktop & touch devices.
- Infinite deterministically seeded living ecosystems with animated flora, autonomous sky-fauna, and dimensional portals.
- Live 60-second randomized Physics Anomaly engine with 6 distinct mutators and visual/audio feedback.
- Photorealistic surrealism: ACES Filmic PBR, PMREM RoomEnvironment, real-time planar floor reflections, volumetric light shafts, exponential fog, and bloom/chromatic post-processing.
- Always-visible Free Fire-style HUD: Bottom-left virtual joystick, bottom-right curved action cluster (Boost, Leap, Phase, Coil), top-center 60s Physics timer, and top-right live circular tactical radar.`;
