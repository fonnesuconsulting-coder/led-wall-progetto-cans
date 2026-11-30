/**
 * Configuration types for the 3D Architectural Structure (Can Pavilion, Shipping Containers & Bar Counters)
 */

export type CanFinish = 'red_bull' | 'brushed_aluminum' | 'carbon_black' | 'crimson_beverage' | 'champagne_gold' | 'titanium_white';

export type DeckMaterial = 'teak_wood' | 'polished_concrete' | 'smoked_glass' | 'dark_composite';

export type RailingType = 'iron_industrial' | 'frameless_glass' | 'tension_cables' | 'black_louvers';

export type ContainerColor = 'mirror_chrome' | 'anthracite' | 'corten_rust' | 'navy_blue' | 'olive_green' | 'pure_white';

export type BarCounterPlacement = 'front_and_back' | 'front_only' | 'four_sides';

export type BarCounterFinish = 'industrial_black' | 'brushed_steel' | 'backlit_wood' | 'translucent_led';

export type RoofType = 'none' | 'bioclimatic_pergola' | 'tensile_sail' | 'open_sky';

export type EnvironmentMode = 'day' | 'sunset' | 'night';

export type TerraceStaging = 'lounge_bar' | 'cocktail_minimal' | 'empty_showroom';

export type ContainerCount = 2 | 3;

export type StairSidesMode = 'one_side_east' | 'one_side_west' | 'two_sides';

export type CenterStructureMode = 'led_wall_arena' | 'containers';

export type LedProjectionMode = 'split_gaming' | 'playseat_live' | 'arcade_live' | 'brand_visualizer';

export type LedCanopyStyle = 'triangular_faceted' | 'triangular_sail' | 'none';

export type LedCanopyMaterial = 'mirror_membrane' | 'smoked_polycarbonate' | 'white_membrane' | 'anthracite_metal';

export type CameraPreset =
  | 'perspective'
  | 'top'
  | 'front'
  | 'side'
  | 'terrace'
  | 'tower_detail'
  | 'containers_view'
  | 'bar_view'
  | 'led_wall_view'
  | 'playseat_view'
  | 'arcade_view';

export interface StructureConfig {
  // Center Architecture Mode
  centerMode: CenterStructureMode; // 'led_wall_arena' (2.5x2.5x5m LED Wall + Playseat/Arcade) or 'containers'
  ledWallWidth: number; // 2.50 m
  ledWallHeight: number; // 5.00 m
  ledProjectionMode: LedProjectionMode;
  ledCanopyStyle: LedCanopyStyle;
  ledCanopyMaterial: LedCanopyMaterial;
  showGamingZones: boolean; // East: 2 Playseat Racing Simulators, West: 2 Upright Arcade Cabinets

  // Dimensions (in meters)
  totalWidth: number; // 10.0 m outer pavilion footprint
  totalHeight: number; // 5.0 m can towers height
  towerDiameter: number; // 1.6 m

  // Bar Counters between Can Towers (2 sides front & back in LED Arena mode)
  showBarCounters: boolean;
  barCounterLength: number; // 6.0 m (6 modules of 1m)
  barCounterDepth: number; // 0.80 m
  barCounterHeight: number; // 1.10 m
  barCounterPlacement: BarCounterPlacement;
  barCounterFinish: BarCounterFinish;
  showBarStools: boolean;
  showBarFridges: boolean;

  // Modular Base Containers + Covered Terrace Modules side-by-side (when centerMode === 'containers')
  showContainers: boolean;
  containerCount: ContainerCount; // 2 (reduced) or 3 (full)
  stairSides: StairSidesMode; // 'one_side_east' | 'one_side_west' | 'two_sides'
  containerWidth: number; // 4.876 m (2 x 2.438 m) or 7.314 m (3 x 2.438 m)
  containerLength: number; // 6.058 m
  containerHeight: number; // 2.591 m
  containerColor: ContainerColor;
  containerDoorsOpen: boolean;
  containerSideWindows: boolean;

  // Covered Rooftop Terrace Modules on Containers (H 2.591 m)
  terraceHeight: number; // 2.591 m (matches container roof level)
  deckMaterial: DeckMaterial;
  railingType: RailingType;
  staging: TerraceStaging;
  underglowLedColor: string; // Hex color e.g. '#00e5ff'
  underglowEnabled: boolean;
  terraceRoofLedEnabled: boolean; // Red LED lines around terrace roof perimeter
  terraceRoofLedColor: string; // Default '#ff1428'

  // Can Tower specifics
  canFinish: CanFinish;
  canBrandText: string;
  showPullTab: boolean;
  showSpiralStairs: boolean;

  // Roof / Pergola over structure ('none' removes outer pavilion roof)
  roofType: RoofType;
  louverAngle: number; // 0 (closed) to 90 (vertical open)

  // Environment & View
  environmentMode: EnvironmentMode;
  explodedProgress: number; // 0 to 1
  showDimensions: boolean;
  showGrid: boolean;
  autoRotate: boolean;

  // Lighting & Atmospheric Controls
  ambientLightIntensity: number; // 0.1 to 3.0 (diffuse hemisphere light)
  sunLightIntensity: number; // 0.0 to 5.0 (key direct sunlight)
  towerSpotlightIntensity: number; // 0.0 to 8.0 (slider for LED spotlights on towers)
  towerSpotlightColor: string; // Hex color for LED spotlights on towers
  towerSpotlightEnabled: boolean; // Toggle for LED spotlights
  towerSpotlightAngle: number; // Beam spread angle in degrees (20° to 70°)
  barUnderglowIntensity: number; // 0.0 to 3.0 (under-counter LED along bars)
  barUnderglowColor: string; // Hex color for bar LED underglow
}

export const DEFAULT_CONFIG: StructureConfig = {
  centerMode: 'led_wall_arena',
  ledWallWidth: 2.5,
  ledWallHeight: 5.0,
  ledProjectionMode: 'split_gaming',
  ledCanopyStyle: 'triangular_faceted',
  ledCanopyMaterial: 'mirror_membrane',
  showGamingZones: true,

  totalWidth: 10.0, // 10.0 x 10.0m pavilion with 4-sided 2.5x5m LED Wall Tower at center
  totalHeight: 5.0, // Can towers 5m
  towerDiameter: 1.6,

  // 2 Bar Counter sides (North & South, 6.0m x 0.8m x 1.1m) + 2 Gaming sides (East Playseat, West Arcade)
  showBarCounters: true,
  barCounterLength: 6.0,
  barCounterDepth: 0.8,
  barCounterHeight: 1.1,
  barCounterPlacement: 'front_and_back',
  barCounterFinish: 'brushed_steel',
  showBarStools: false,
  showBarFridges: true,

  // Container settings preserved for Saved Projects switching
  showContainers: false,
  containerCount: 2,
  stairSides: 'one_side_east',
  containerWidth: 4.876,
  containerLength: 6.058,
  containerHeight: 2.591,
  containerColor: 'anthracite',
  containerDoorsOpen: true,
  containerSideWindows: true,

  // Covered Rooftop terrace on container
  terraceHeight: 2.591,
  deckMaterial: 'dark_composite',
  railingType: 'iron_industrial',
  staging: 'lounge_bar',
  underglowLedColor: '#00e5ff',
  underglowEnabled: true,
  terraceRoofLedEnabled: true,
  terraceRoofLedColor: '#ff1428',

  canFinish: 'red_bull',
  canBrandText: '',
  showPullTab: true,
  showSpiralStairs: false,

  roofType: 'none',
  louverAngle: 35,

  environmentMode: 'day',
  explodedProgress: 0,
  showDimensions: true,
  showGrid: true,
  autoRotate: false,

  // Default Lighting Parameters
  ambientLightIntensity: 1.0,
  sunLightIntensity: 2.4,
  towerSpotlightIntensity: 3.5,
  towerSpotlightColor: '#38bdf8',
  towerSpotlightEnabled: true,
  towerSpotlightAngle: 45,
  barUnderglowIntensity: 1.8,
  barUnderglowColor: '#f59e0b',
};
