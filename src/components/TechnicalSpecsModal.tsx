import React, { useState } from 'react';
import { StructureConfig } from '../types/config';
import { X, Download, Copy, Check, FileText, Layers, ShieldCheck, Package } from 'lucide-react';

interface TechnicalSpecsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: StructureConfig;
  snapshotUrl?: string;
}

export const TechnicalSpecsModal: React.FC<TechnicalSpecsModalProps> = ({
  isOpen,
  onClose,
  config,
  snapshotUrl,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const isLedArena = config.centerMode === 'led_wall_arena';
  const unitCount = config.containerCount ?? 2;
  const stairsCount = config.stairSides === 'two_sides' ? 2 : 1;
  const effectiveContainerW = unitCount * 2.438;
  const barQty =
    config.barCounterPlacement === 'front_and_back'
      ? 2
      : config.barCounterPlacement === 'front_only'
      ? 1
      : 4;

  const footprintArea = config.totalWidth * config.totalWidth;
  const ledFootprintArea = (config.ledWallWidth || 2.5) * (config.ledWallWidth || 2.5);
  const containerArea = effectiveContainerW * config.containerLength;
  const terraceArea = containerArea;
  const towerR = config.towerDiameter / 2;

  // Capacity estimate
  const terraceCapacity = isLedArena ? 0 : Math.floor(terraceArea / 0.85);
  const groundCapacity = Math.floor((footprintArea - (isLedArena ? ledFootprintArea + 12 : containerArea)) / 1.1);
  const totalCapacity = terraceCapacity + groundCapacity;

  // Weight estimates
  const containersTareWeight = unitCount * 2200 + unitCount * 1750;
  const sideRailingMeters = stairsCount === 2 ? 4.57 * 2 : 4.57 + 5.80;
  const railingsTotalMeters = Math.round(unitCount * 2.08 * 2 + sideRailingMeters);
  const ironRailingsWeight = Math.round(railingsTotalMeters * 22);
  const sideStairsWeight = stairsCount * 780;
  const aluminumTowersWeight = Math.round(4 * 2 * Math.PI * towerR * config.totalHeight * 12);
  const connectingTubesWeight = 4 * 110;
  const ledCanopyWeight =
    isLedArena && config.ledCanopyStyle !== 'none'
      ? 4 * 95 + (config.ledCanopyStyle === 'triangular_faceted' ? 280 : 160)
      : 0;
  const ledTowerWeight = 1850; // Steel truss + 4-sided 2.5x5m LED cabinets
  const gamingRigsWeight = config.showGamingZones ? 2 * 65 + 2 * 45 : 0; // 2 Playseat + 2 Basi Pulsantiera Bizz
  const barFridgesWeight =
    isLedArena && config.showBarCounters && config.showBarFridges ? barQty * 2 * 95 : 0;
  const barCountersWeight = config.showBarCounters
    ? barQty * Math.round(config.barCounterLength * 65) + barFridgesWeight
    : 0;

  const totalWeightTons = (
    ((isLedArena
      ? ledTowerWeight + gamingRigsWeight + ledCanopyWeight
      : containersTareWeight + ironRailingsWeight + sideStairsWeight) +
      aluminumTowersWeight +
      connectingTubesWeight +
      barCountersWeight) /
    1000
  ).toFixed(2);

  const bomItems = [
    ...(isLedArena
      ? [
          {
            code: 'LED-WALL-4S',
            item: `Torre LED Wall Centrale 4 Lati (${config.ledWallWidth.toFixed(2)} x ${config.ledWallWidth.toFixed(2)} m · H ${config.ledWallHeight.toFixed(2)} m)`,
            material: `Telaio Truss Acciaio S355 + 4 Schermi LED Passo P2.6 ad Alta Luminosità (Modalità: ${config.ledProjectionMode})`,
            qty: 1,
            unit: 'torre 4 lati',
          },
          {
            code: 'TUBE-CONN-04',
            item: 'Tubi Strutturali di Collegamento (Spigoli Torre LED -> Testa Lattine)',
            material: 'Tubo Acciaio Strutturale S355 Ø128mm con Flange ai Nodi Superiori',
            qty: 4,
            unit: 'tubi',
          },
          ...(config.ledCanopyStyle !== 'none'
            ? [
                {
                  code: 'BEAM-PERIM-04',
                  item: 'Barre Perimetrali Superiori tra le 4 Torri a Lattina (con Strip LED)',
                  material: 'Tubo Acciaio Strutturale S355 Ø128mm + Flange Imbullonate ai Collari',
                  qty: 4,
                  unit: 'barre',
                },
                {
                  code: 'ROOF-TRI-04',
                  item: `Coperture Triangolari su Tetto (${config.ledCanopyStyle === 'triangular_sail' ? 'Vele Triangolari Pure' : 'Triangoli Completi 4 Lati'})`,
                  material:
                    config.ledCanopyMaterial === 'mirror_membrane'
                      ? 'Telo Specchiato Architettonico (Mirror Chrome Tensile Membrane) + Costole in Acciaio'
                      : `Membrana / Pannelli Triangolari Tensionati (${config.ledCanopyMaterial}) + Costole Acciaio`,
                  qty: 4,
                  unit: 'coperture',
                },
              ]
            : []),
          ...(config.showGamingZones
            ? [
                {
                  code: 'SIM-PLAY-02',
                  item: 'Postazioni Simulatore Playseat Racing (Lato Est) con Pedana LED',
                  material: 'Telaio Tubolare Acciaio + Sedile Bucket + Volante Direct-Drive + Cavo Segnale verso LED Wall',
                  qty: 2,
                  unit: 'simulatori',
                },
                {
                  code: 'BIZ-POD-02',
                  item: 'Basi per Pulsantiera Bizz a Parallelepipedo (50×50cm · H 1.00m · Lato Ovest)',
                  material: 'Colonna in Acciaio/Laminato Nero (0.50×0.50×1.00m) + 5 Bottoni Bizz Colorati LED + Collegamento Live LED Wall',
                  qty: 2,
                  unit: 'basi bizz',
                },
              ]
            : []),
        ]
      : [
          {
            code: 'CTNR-BASE-20',
            item: `Container Base (${config.containerLength.toFixed(3)}x2.438m H${config.containerHeight.toFixed(3)}m) affiancati con colonne portanti`,
            material:
              config.containerColor === 'mirror_chrome'
                ? 'Acciaio Inox Specchio + Copertura e Testate in Lamiera Grecata'
                : `Acciaio Strutturale (${config.containerColor}) · Tetto e Testate in Lamiera Grecata`,
            qty: unitCount,
            unit: 'container',
          },
          {
            code: 'TERR-MOD-20',
            item: `Moduli Terrazza Coperta Sovrapposti (${config.containerLength.toFixed(3)}x2.438m H${config.terraceHeight.toFixed(3)}m) - Struttura Invariata`,
            material: `Telaio Container con 4 Colonne per Modulo + Tetto Lamiera Grecata + Linee LED Rosse Perimetrali (${config.terraceRoofLedEnabled ? 'ATTIVE' : 'SPENTE'})`,
            qty: unitCount,
            unit: 'terrazze',
          },
          {
            code: 'TUBE-CONN-04',
            item: 'Tubi Strutturali di Collegamento (Spigoli Tetto Terrazza -> Testa Lattine)',
            material: 'Tubo Acciaio Strutturale S355 Ø136mm con Flange Saldate ai Nodi Superiori',
            qty: 4,
            unit: 'tubi',
          },
          {
            code: 'RL-IRON-01',
            item: `Parapetti Terrazza in Ferro a Bacchette Verticali H 1.10m (${unitCount * 2} testate da 2.08m, lati esterni con ${stairsCount === 1 ? '1 varco scala' : '2 varchi scala'})`,
            material: 'Ferro Pieno Calandrato + Bacchette Verticali Zincate',
            qty: railingsTotalMeters,
            unit: 'ml',
          },
          {
            code: stairsCount === 1 ? 'ST-SIDE-01' : 'ST-SIDE-02',
            item: `${stairsCount === 1 ? 'Scala Monolitica su 1 Lato' : 'Scale Monolitiche ai 2 Lati'} (Torretta 1.2x1.2m H 2.591m + Rampa 4.5m, 15 Alzate / 15 Pedate)`,
            material: 'Corpo Unico in Lamiera Mandorlata Zincata + Cosciali e Parapetti H 1.10m (Totale 5.7m)',
            qty: stairsCount,
            unit: stairsCount === 1 ? 'rampa' : 'rampe',
          },
        ]),
    {
      code: 'TW-CAN-01',
      item: `Torre Strutturale a Lattina H${config.totalHeight}m (Ø ${config.towerDiameter}m)`,
      material:
        config.canFinish === 'red_bull'
          ? 'Alluminio Serigrafato Alta Risoluzione PBR (Pattern 4 Quadranti Diagonali Blu Metallizzato & Argento Spazzolato)'
          : `Lega Alluminio Al-6061-T6 (${config.canFinish})`,
      qty: 4,
      unit: 'torri',
    },
    ...(config.roofType !== 'none'
      ? [
          {
            code: 'RF-COV-01',
            item: `Copertura Superiore (${config.roofType.replace('_', ' ').toUpperCase()})`,
            material:
              config.roofType === 'bioclimatic_pergola'
                ? 'Profili Estrusi Alluminio Motorizzati'
                : 'Membrana Architettonica PVDF',
            qty: 1,
            unit: 'sistema',
          },
        ]
      : []),
    ...(config.showBarCounters
      ? [
          {
            code: `BAR-CTR-${Math.round(config.barCounterLength).toString().padStart(2, '0')}`,
            item: `Station Bar su ${barQty} ${barQty === 1 ? 'Lato' : 'Lati'} (${config.barCounterLength.toFixed(1)} x ${config.barCounterDepth.toFixed(2)} m, Altezza ${config.barCounterHeight.toFixed(2)} m - ${Math.round(config.barCounterLength)} moduli/lato)`,
            material:
              config.barCounterFinish === 'brushed_steel'
                ? 'Tutto Metallo: Struttura + Frontale Acciaio Inox AISI 304 Satinato, Top Acciaio Lucido, Poggiapiedi Inox + LED'
                : `Acciaio Verniciato + Top Satinato + Poggiapiedi Inox + LED (${config.barCounterFinish})`,
            qty: barQty,
            unit: 'station',
          },
          ...(isLedArena && config.showBarFridges
            ? [
                {
                  code: `FRG-BLK-${String(barQty * 2).padStart(2, '0')}`,
                  item: `Frigo Vetrine Nere Illuminati nella Parte Bassa della Torre (2 / lato bar · 0.86×0.60×H2.18m)`,
                  material: 'Scocca Nero Opaco + Porta Vetro Temperato Fumé + Ripiani Cromati + LED Interni Freddi',
                  qty: barQty * 2,
                  unit: 'frigo vetrine',
                },
              ]
            : []),
          ...(config.showBarStools
            ? [
                {
                  code: 'STL-BAR-01',
                  item: 'Sgabelli Alti da Bar con Poggiapiedi H78cm',
                  material: 'Acciaio Verniciato a Polvere + Seduta Imbottita',
                  qty: barQty * 6,
                  unit: 'sgabelli',
                },
              ]
            : []),
        ]
      : []),
  ];

  const handleCopySpecs = () => {
    const centerBlock = isLedArena
      ? `Torre LED Wall Centrale 4 Lati: ${config.ledWallWidth.toFixed(2)} x ${config.ledWallWidth.toFixed(2)} m · Altezza ${config.ledWallHeight.toFixed(2)} m (Proiezione: ${config.ledProjectionMode})
Zone Gaming: Lato Est 2 Simulatori Playseat Racing · Lato Ovest 2 Basi per Pulsantiera Bizz (50×50cm · H 1.00m) con bottoni colorati collegate in live sul LED Wall
Collegamento Strutturale: 4 Tubi tra gli spigoli della Torre LED e la testa delle 4 lattine${
          config.ledCanopyStyle !== 'none'
            ? `\nCoperture Tetto 4 Lati: ${config.ledCanopyStyle === 'triangular_sail' ? '4 Vele Triangolari' : '4 Coperture Triangolari Complete'} tra le barre e la Torre LED (Finitura: ${config.ledCanopyMaterial})`
            : ''
        }${
          config.showBarCounters && config.showBarFridges
            ? `\nRetrobanco Bar Integrato: Parte bassa con ${barQty * 2} Frigo Vetrine Nere incassati all'interno (2 per lato) · Parte alta con LED Wall dimezzato`
            : ''
        }`
      : `${unitCount} Container Base + ${unitCount} Terrazze Coperte: ${config.containerLength.toFixed(3)} x ${effectiveContainerW.toFixed(3)} m (H modulo ${config.containerHeight.toFixed(3)} m, Totale ${(config.containerHeight + config.terraceHeight).toFixed(3)} m)
Finitura Container: ${config.containerColor}
Tetto Terrazza: Lamiera Grecata con Linee LED Rosse Perimetrali (${config.terraceRoofLedEnabled ? 'Attive' : 'Spente'})
Collegamento Strutturale: 4 Tubi tra gli spigoli del tetto terrazza e il centro delle lattine (Copertura esterna: ${config.roofType === 'none' ? 'Rimossa' : config.roofType})
Parapetti Terrazza: In Ferro a Bacchette Verticali H 1.10m (${railingsTotalMeters} ml totali)
Accessi: ${stairsCount} ${stairsCount === 1 ? 'Scala Monolitica su 1 Lato' : 'Scale Monolitiche ai 2 Lati'} da 5.7m (Torretta 1.2x1.2m + 15 Alzate / 15 Pedate su 4.5m)`;

    const text = `
STRUKTURA 3D - RELAZIONE TECNICA PADIGLIONE ${isLedArena ? '& TORRE LED WALL 4 LATI' : `& ${unitCount} CONTAINER + TERRAZZA`}
------------------------------------------------------------
Impronta Totale Esterna: ${config.totalWidth.toFixed(2)} x ${config.totalWidth.toFixed(2)} m (${footprintArea.toFixed(1)} m²)
Altezza Torri Lattina: ${config.totalHeight.toFixed(2)} m (4 Torri angolari, Diametro: ${config.towerDiameter.toFixed(2)} m)
${config.showBarCounters ? `Station Bar: ${barQty} Station (${config.barCounterLength.toFixed(2)} x ${config.barCounterDepth.toFixed(2)} m, Altezza ${config.barCounterHeight.toFixed(2)} m)\n` : ''}${centerBlock}
Capienza Stimata: ~${totalCapacity} pax (area evento)
Peso Strutturale Stimato: ~${totalWeightTons} tonnellate
Normative di Riferimento: Eurocodice 3 (EN 1993) / NTC 2018
------------------------------------------------------------
Generato con Configuratore 3D Struttura Architettonica
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadJSON = () => {
    const payload = {
      project: 'Configuratore 3D Struttura Architettonica con 3 Container',
      version: '2.0.0',
      timestamp: new Date().toISOString(),
      dimensions: {
        pavilionFootprintWidthMeters: config.totalWidth,
        canTowersHeightMeters: config.totalHeight,
        canTowersDiameterMeters: config.towerDiameter,
        barCounters: {
          show: config.showBarCounters,
          lengthMeters: config.barCounterLength,
          depthMeters: config.barCounterDepth,
          heightMeters: config.barCounterHeight,
          placement: config.barCounterPlacement,
          finish: config.barCounterFinish,
          showStools: config.showBarStools,
        },
        containersTotalWidthMeters: effectiveContainerW,
        containersTotalLengthMeters: config.containerLength,
        containersHeightMeters: config.containerHeight,
        containerFootprintAreaM2: containerArea,
        rooftopTerraceAreaM2: terraceArea,
      },
      specifications: {
        containerUnitsCount: unitCount,
        containerColor: config.containerColor,
        railingType: 'iron_industrial (Parapetti in ferro)',
        stairsLocation: config.stairSides,
        stairsCount,
        deckMaterial: config.deckMaterial,
        canFinish: config.canFinish,
        canBrandText: config.canBrandText,
        roofType: config.roofType,
        louverAngleDegrees: config.louverAngle,
        staging: config.staging,
      },
      engineeringEstimates: {
        terraceOccupancyPersons: terraceCapacity,
        totalOccupancyPersons: totalCapacity,
        totalWeightMetricTons: parseFloat(totalWeightTons),
        ironRailingsLinearMeters: railingsTotalMeters,
      },
      billOfMaterials: bomItems,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `struttura_3d_${unitCount}container_padiglione_${config.totalWidth.toFixed(1)}x${config.totalWidth.toFixed(1)}m.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSnapshot = () => {
    if (!snapshotUrl) return;
    const a = document.createElement('a');
    a.href = snapshotUrl;
    a.download = `render_struttura_${unitCount}container.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-sky-500/10 text-sky-400 rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Scheda Tecnica & Distinta Base (BOM)
              </h2>
              <p className="text-xs text-slate-400">
                {isLedArena
                  ? `Padiglione ${config.totalWidth.toFixed(1)}x${config.totalWidth.toFixed(1)}m · Torre LED Wall 4 Lati (${config.ledWallWidth.toFixed(2)}x${config.ledWallHeight.toFixed(2)}m) · ${barQty} Bar · 2 Playseat · 2 Pulsantiere Bizz`
                  : `Padiglione ${config.totalWidth.toFixed(1)}x${config.totalWidth.toFixed(1)}m (Lattine H${config.totalHeight.toFixed(0)}m) · ${unitCount} Container Base + ${unitCount} Terrazze (6.06x${effectiveContainerW.toFixed(2)}m)`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Snapshot Preview */}
          {snapshotUrl && (
            <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={snapshotUrl}
                  alt="Snapshot 3D"
                  className="w-20 h-14 object-cover rounded-lg border border-slate-700"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    {isLedArena
                      ? 'Rendering 3D Torre LED Wall 4 Lati + 2 Playseat & 2 Pulsantiere Bizz'
                      : `Rendering 3D ${unitCount} Container + ${unitCount} Terrazze & ${stairsCount === 1 ? '1 Scala' : '2 Scale'}`}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {isLedArena
                      ? 'Torre centrale 2.50x5.00m proiettata live, 2 Station Bar, 2 Playseat Est e 2 Basi Pulsantiera Bizz Ovest (50×50cm H1m)'
                      : 'Colonne modulari preservate, LED rossi perimetrali e tubi alla testa delle lattine'}
                  </div>
                </div>
              </div>
              <button
                onClick={handleDownloadSnapshot}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Scarica PNG
              </button>
            </div>
          )}

          {/* Key Metric Indicators */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {isLedArena ? (
              <>
                <div className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-xl">
                  <div className="text-[11px] text-slate-400">Torre LED Wall 4 Lati</div>
                  <div className="font-mono text-lg font-bold text-sky-400 mt-0.5">
                    {config.ledWallWidth.toFixed(2)}×{config.ledWallHeight.toFixed(2)}m
                  </div>
                  <div className="text-[10px] text-slate-500">4 Schermi P2.6 + Tubi in Testa</div>
                </div>

                <div className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-xl">
                  <div className="text-[11px] text-slate-400">Station Bar</div>
                  <div className="font-mono text-lg font-bold text-amber-400 mt-0.5">
                    {barQty} × {config.barCounterLength.toFixed(0)}m
                  </div>
                  <div className="text-[10px] text-slate-500">Lati Nord &amp; Sud (Acciaio Inox)</div>
                </div>

                <div className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-xl">
                  <div className="text-[11px] text-slate-400">Zone Gaming Live</div>
                  <div className="font-mono text-lg font-bold text-emerald-400 mt-0.5">
                    2 + 2
                  </div>
                  <div className="text-[10px] text-slate-500">2 Playseat (Est) + 2 Pulsantiere Bizz (Ovest)</div>
                </div>

                <div className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-xl">
                  <div className="text-[11px] text-slate-400">Peso Complessivo</div>
                  <div className="font-mono text-lg font-bold text-purple-400 mt-0.5">
                    ~{totalWeightTons} t
                  </div>
                  <div className="text-[10px] text-slate-500">Torre LED + Torri + Bar + Gaming</div>
                </div>
              </>
            ) : (
              <>
                <div className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-xl">
                  <div className="text-[11px] text-slate-400">{unitCount} Container + Terrazze</div>
                  <div className="font-mono text-lg font-bold text-sky-400 mt-0.5">
                    {containerArea.toFixed(1)} m²
                  </div>
                  <div className="text-[10px] text-slate-500">
                    6.058 x {effectiveContainerW.toFixed(3)} m ({unitCount}x2.44m)
                  </div>
                </div>

                <div className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-xl">
                  <div className="text-[11px] text-slate-400">Tetto Terrazza &amp; LED</div>
                  <div className="font-mono text-lg font-bold text-rose-400 mt-0.5">
                    +{(config.containerHeight + config.terraceHeight).toFixed(2)} m
                  </div>
                  <div className="text-[10px] text-slate-500">Lamiera grecata + LED rossi</div>
                </div>

                <div className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-xl">
                  <div className="text-[11px] text-slate-400">
                    {stairsCount === 1 ? 'Scala su 1 Lato' : 'Scale ai 2 Lati'}
                  </div>
                  <div className="font-mono text-lg font-bold text-amber-400 mt-0.5">
                    {stairsCount} × 15 Alzate
                  </div>
                  <div className="text-[10px] text-slate-500">Torre 1.2x1.2m + 4.5m (5.7m)</div>
                </div>

                <div className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-xl">
                  <div className="text-[11px] text-slate-400">Peso Complessivo</div>
                  <div className="font-mono text-lg font-bold text-purple-400 mt-0.5">
                    ~{totalWeightTons} t
                  </div>
                  <div className="text-[10px] text-slate-500">{unitCount * 2} Moduli + Scale + Tubi + Torri</div>
                </div>
              </>
            )}
          </div>

          {/* Architectural Layout Detail Box */}
          <div className="p-3.5 bg-slate-950/60 border border-sky-500/30 rounded-xl flex items-start gap-3">
            <Package className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <div className="font-semibold text-white">
                {isLedArena
                  ? `Configurazione Torre LED Wall 4 Lati (${config.ledWallWidth.toFixed(2)}x${config.ledWallWidth.toFixed(2)}m H ${config.ledWallHeight.toFixed(2)}m) + 2 Bar + Gaming`
                  : `Configurazione ${unitCount} Container Base + ${unitCount} Terrazze Coperte Affiancate`}
              </div>
              <p className="text-slate-300 leading-relaxed">
                {isLedArena ? (
                  <>
                    Al centro del padiglione ({config.totalWidth.toFixed(1)}×{config.totalWidth.toFixed(1)}m) è posizionata la <strong>Torre LED Wall</strong> da {config.ledWallWidth.toFixed(2)}×{config.ledWallWidth.toFixed(2)}m alta {config.ledWallHeight.toFixed(2)}m collegata alle 4 lattine tramite 4 tubi strutturali. Sui 2 lati dei banchi bar (Nord/Sud) il LED Wall è tagliato a metà nella <strong>parte alta</strong> mentre la <strong>parte bassa ospita all&apos;interno 2 frigo vetrine nere per lato</strong>; i lati Est/Ovest ospitano <strong>2 simulatori Playseat Racing</strong> e <strong>2 basi per pulsantiera bizz (50×50cm · H 1.00m)</strong>.
                  </>
                ) : (
                  <>
                    {unitCount === 2 ? 'Due' : 'Tre'} moduli base da 6.058 x 2.438 m affiancati (totale {effectiveContainerW.toFixed(3)} m) con {unitCount === 2 ? 'due' : 'tre'} moduli terrazza sovrapposti la cui struttura originale resta invariata mantenendo tutte le colonne portanti perimetrali e intermedie.
                    Il tetto in lamiera grecata integra <strong>linee LED rosse perimetrali</strong>, parapetti in ferro (H 1.10m), <strong>{stairsCount === 1 ? 'una sola scala monolitica laterale' : 'due scale monolitiche ai lati'}</strong> e <strong>4 tubi strutturali</strong> collegati alla testa delle 4 lattine.
                  </>
                )}
              </p>
            </div>
          </div>

          {/* BOM Table */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm font-semibold text-white">Distinta Base Componenti Principali (BOM)</h3>
            </div>
            <div className="border border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Codice</th>
                    <th className="py-2.5 px-3">Componente Architettonico</th>
                    <th className="py-2.5 px-3">Specifica Materiale</th>
                    <th className="py-2.5 px-3 text-right">Q.tà</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
                  {bomItems.map((item) => (
                    <tr key={item.code} className="hover:bg-slate-800/30">
                      <td className="py-2 px-3 text-sky-400 font-semibold">{item.code}</td>
                      <td className="py-2 px-3 font-sans text-slate-200">{item.item}</td>
                      <td className="py-2 px-3 text-slate-400">{item.material}</td>
                      <td className="py-2 px-3 text-right font-semibold">
                        {item.qty} <span className="text-[10px] text-slate-500 font-normal">{item.unit}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Compliance & Engineering Notes */}
          <div className="p-4 bg-slate-950/40 border border-slate-800/80 rounded-xl text-xs space-y-1.5 text-slate-400">
            <div className="flex items-center gap-1.5 font-semibold text-slate-200">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              Conformità Statica e Dettagli Costruttivi
            </div>
            <p>
              I tetti dei container sono opportunamente rinforzati con travi HEB secondarie per sostenere un sovraccarico accidentale calpestabile di 4.0 kN/m² (folla per eventi).
              I parapetti in ferro sono ancorati ai montanti d'angolo e ai longheroni perimetrali dei container per resistere a una spinta orizzontale di 1.5 kN/m a quota 1.10m.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <div className="text-xs text-slate-400">
            Dati aggiornati in tempo reale in base alla configurazione 3D.
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopySpecs}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiato!' : 'Copia Testo'}</span>
            </button>
            <button
              onClick={handleDownloadJSON}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Esporta JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
