import { LanguageCode } from '../types/tuning';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  regionHint: string;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', regionHint: 'US · UK · Global' },
  { code: 'zh-CN', nativeName: '简体中文', englishName: 'Simplified Chinese', regionHint: 'China · Asia-Pacific' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', regionHint: 'Japan' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', regionHint: 'LatAm · Spain' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', regionHint: 'Germany · DACH' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', regionHint: 'France · Francophone' },
];

export interface TranslationDict {
  // Navigation
  navStudio: string;
  navBaseline: string;
  navTroubleshooter: string;
  navTelemetry: string;
  navComparison: string;
  navGarage: string;
  navSettings: string;

  // Header & Toolbar
  saveCheckpoint: string;
  checkpointSaved: string;
  vehicle: string;
  discipline: string;
  modeSimple: string;
  modePro: string;
  modeRating: string;
  quickCopySheet: string;
  shareTuneCode: string;

  // Quick Copy FH6 Sheet Modal
  sheetTitle: string;
  sheetSubtitle: string;
  copyPlainText: string;
  copied: string;
  printSheet: string;
  close: string;
  lockedInCarSetup: string;
  stockPartLocked: string;

  // Tune Share Code Modal
  shareTitle: string;
  shareSubtitle: string;
  exportCodeTab: string;
  importCodeTab: string;
  copyCode: string;
  copyShareLink: string;
  linkCopied: string;
  codeCopied: string;
  pasteCodeLabel: string;
  pasteCodePlaceholder: string;
  importIntoGarage: string;
  shareSecurityNote: string;
  sharedTuneBannerTitle: string;
  sharedTuneBannerAction: string;
  dismiss: string;

  // Garage & Merge/Replace Import
  garageTitle: string;
  garageSubtitle: string;
  newCustomCar: string;
  exportGarageJson: string;
  importJson: string;
  importTuneCode: string;
  importModeTitle: string;
  importModeSubtitle: string;
  importMergeLabel: string;
  importMergeDesc: string;
  importReplaceLabel: string;
  importReplaceDesc: string;
  confirmImport: string;
  cancel: string;
  savedVehicles: string;
  activeBuildSpecs: string;

  // Live Telemetry & Dyno View
  telemetryTitle: string;
  telemetrySubtitle: string;
  statusDisconnected: string;
  statusConnecting: string;
  statusConnected: string;
  statusDemo: string;
  connectBridge: string;
  disconnect: string;
  loadDemoRun: string;
  clearSession: string;
  recordLog: string;
  recordingOn: string;
  recordingOff: string;
  autofillCar: string;
  autofillDone: string;
  autofillHint: string;
  autofillManualNote: string;
  dynoCurveTitle: string;
  dynoCurveEmpty: string;
  peakPower: string;
  peakTorque: string;
  observedRedline: string;
  observedGears: string;
  liveCornersTitle: string;
  tireTempLabel: string;
  tireSlipLabel: string;
  suspTravelLabel: string;
  timelineTitle: string;
  timelineEmpty: string;
  inefficienciesTitle: string;
  noInefficiencies: string;
  sendToTroubleshooter: string;
  setupGuideTitle: string;
  downloadBridgeBtn: string;
  setupStep1Title: string;
  setupStep1Body: string;
  setupStep2Title: string;
  setupStep2Body: string;
  setupStep3Title: string;
  setupStep3Body: string;
  setupStep4Title: string;
  setupStep4Body: string;
  bridgeSecurityTitle: string;
  bridgeSecurityBullets: string;
  waitingForPacketsBanner: string;
  pausedInMenuBanner: string;
  copyCommandBtn: string;
  xboxLoopbackTitle: string;
  xboxLoopbackBody: string;

  // Inefficiency Labels
  ineffUndersteer: string;
  ineffWheelspin: string;
  ineffBrakeLockup: string;
  ineffBottomingOut: string;
  ineffShiftTiming: string;

  // Settings View
  settingsTitle: string;
  settingsSubtitle: string;
  languageSectionTitle: string;
  languageSectionDesc: string;
  unitsSectionTitle: string;
  unitsSectionDesc: string;
  imperialLabel: string;
  imperialDesc: string;
  metricLabel: string;
  metricDesc: string;
  bridgeSectionTitle: string;
  bridgeSectionDesc: string;
  udpPortLabel: string;
  wsPortLabel: string;
  loopbackNotice: string;
  reservedPortWarning: string;
  useSafePortsBtn: string;
  backupSectionTitle: string;
  backupSectionDesc: string;
  resetDefaultsBtn: string;
  resetDefaultsConfirm: string;
  securityOverviewTitle: string;
  securityOverviewBody: string;

  // Troubleshooter handoff banner
  telemetryHandoffBanner: string;

  // v1.2: Baseline Preview, Input Device, Dyno History, Garage Review, Hover Tooltips
  previewFh6Sheet: string;
  unsavedPreviewBanner: string;
  sheetBoundsHintNote: string;
  inputDeviceSectionTitle: string;
  inputDeviceSectionDesc: string;
  inputControllerLabel: string;
  inputControllerDesc: string;
  inputWheelLabel: string;
  inputWheelDesc: string;
  saveDynoRun: string;
  dynoRunSaved: string;
  dynoHistoryTitle: string;
  dynoHistoryEmpty: string;
  dynoOverlayActive: string;
  dynoCompareAction: string;
  dynoClearOverlay: string;
  autofillReviewBannerTitle: string;
  autofillReviewGarageBtn: string;
  garageAutofillBannerTitle: string;
  garageAutofillBannerBody: string;
  garageMarkVerifiedBtn: string;
  manualFieldTag: string;
  tipSaveCheckpoint: string;
  tipQuickSheet: string;
  tipShareCode: string;
  tipViewMode: string;
  tipUnits: string;
  tipConnectBridge: string;
  tipLoadDemo: string;
  tipRecording: string;
  tipClearSession: string;
  tipAutofillCar: string;
  tipSaveDynoRun: string;
  tipSendTroubleshooter: string;
  tipPreviewBaselineSheet: string;
  tipApplyBaseline: string;
  tipNewCar: string;
  tipImportCode: string;
  tipExportGarage: string;
  tipImportGarage: string;
  tipCopySheetText: string;
  tipPrintSheet: string;

  // v1.3: Track Length, Forza Upgrade Tiers, FH6 Bounds, Auto-Backup/Undo, Node.js Disclaimer & Saved Sessions
  trackLengthLabel: string;
  upgradeTiersHeading: string;
  upgradeTiersSub: string;
  customBoundsHeading: string;
  customBoundsSub: string;
  enableExactBounds: string;
  autoBackupNote: string;
  undoLastChangeBtn: string;
  recentChangesTitle: string;
  recentChangesEmpty: string;
  dynoGearMatchedBadge: string;
  nodeDisclaimerTitle: string;
  nodeDisclaimerBody: string;
  downloadNodeBtn: string;
  saveSessionBtn: string;
  sessionSaved: string;
  savedSessionsTitle: string;
  savedSessionsEmpty: string;
  compareSessionsTitle: string;
  tuneDiffBetweenRuns: string;
  tuneIdenticalNote: string;
  tipSaveSession: string;

  // v1.4: Verified FH6 Catalog, Personal Templates, Body Style & Offline Pack Import
  browseCatalogBtn: string;
  tipBrowseCatalog: string;
  saveAsTemplateBtn: string;
  tipSaveTemplate: string;
  templateSavedLabel: string;
  bodyStyleLabel: string;
  catalogModalTitle: string;
  catalogModalSubtitle: string;
  catalogSearchPlaceholder: string;
  catalogMyTemplates: string;
  catalogImportedPacks: string;
  catalogAccuracyNote: string;
  catalogAddToGarage: string;
  catalogImportPackBtn: string;
  catalogExportTemplatesBtn: string;
}

const en: TranslationDict = {
  navStudio: 'Studio',
  navBaseline: 'Baseline',
  navTroubleshooter: 'Troubleshooter',
  navTelemetry: 'Live Dyno',
  navComparison: 'Compare',
  navGarage: 'Garage',
  navSettings: 'Settings',

  saveCheckpoint: 'Save Checkpoint',
  checkpointSaved: 'Checkpoint Saved',
  vehicle: 'Vehicle',
  discipline: 'Discipline',
  modeSimple: 'Simple',
  modePro: 'Pro',
  modeRating: 'Overall Rating',
  quickCopySheet: 'FH6 Sheet',
  shareTuneCode: 'Share Code',

  sheetTitle: 'Quick-Copy FH6 Tuning Sheet',
  sheetSubtitle: 'All 9 Forza Horizon 6 tuning tabs in exact in-game slider order.',
  copyPlainText: 'Copy Plain Text',
  copied: 'Copied',
  printSheet: 'Print / PDF',
  close: 'Close',
  lockedInCarSetup: 'Locked in Car Setup',
  stockPartLocked: 'Stock / Non-Adjustable',

  shareTitle: 'WheelMan Lab Tune Code',
  shareSubtitle: 'Zero-server, self-contained WML1 tune codes and clickable share links.',
  exportCodeTab: 'Share Active Car',
  importCodeTab: 'Import Tune Code',
  copyCode: 'Copy Tune Code',
  copyShareLink: 'Copy Share Link',
  linkCopied: 'Share Link Copied',
  codeCopied: 'Tune Code Copied',
  pasteCodeLabel: 'Paste a WML1- Tune Code or Share Link',
  pasteCodePlaceholder: 'WML1-...',
  importIntoGarage: 'Add Tune to Garage',
  shareSecurityNote:
    '100% serverless: the tune lives inside the code itself. Imported builds are validated, clamped to FH6 bounds, and added safely without overwriting existing cars.',
  sharedTuneBannerTitle: 'Shared tune link detected',
  sharedTuneBannerAction: 'Add to Garage',
  dismiss: 'Dismiss',

  garageTitle: 'Car Setup & Local Garage',
  garageSubtitle:
    'Universal FH6 profile supporting all cars, swaps, EVs, and locked parts. Auto-saved locally in your browser.',
  newCustomCar: 'New Custom Car',
  exportGarageJson: 'Export Garage (.json)',
  importJson: 'Import JSON',
  importTuneCode: 'Import Code',
  importModeTitle: 'Choose How to Import Garage File',
  importModeSubtitle: 'Select whether to add these vehicles alongside your garage or replace everything.',
  importMergeLabel: 'Merge into My Garage (Recommended)',
  importMergeDesc: 'Keeps all existing builds and adds imported cars with fresh IDs.',
  importReplaceLabel: 'Replace Entire Garage',
  importReplaceDesc: 'Replaces your current saved vehicles with this backup file.',
  confirmImport: 'Import Vehicles',
  cancel: 'Cancel',
  savedVehicles: 'Saved Vehicles',
  activeBuildSpecs: 'Active Build Specifications',

  telemetryTitle: 'Live FH6 Dyno & Telemetry',
  telemetrySubtitle:
    'Real-time Forza Horizon 6 Data Out telemetry, dyno pull curves, driving inefficiency logs, and one-click build autofill.',
  statusDisconnected: 'Disconnected',
  statusConnecting: 'Connecting...',
  statusConnected: 'Live FH6 Stream',
  statusDemo: 'Demo Session Loaded',
  connectBridge: 'Connect Local Bridge',
  disconnect: 'Disconnect',
  loadDemoRun: 'Load Demo Run',
  clearSession: 'Clear Log',
  recordLog: 'Driving Log',
  recordingOn: 'Logging ON',
  recordingOff: 'Logging OFF',
  autofillCar: 'Autofill Active Car',
  autofillDone: 'Specs Autofilled',
  autofillHint: 'Populates Class, Drivetrain, ICE/EV, Peak HP, Peak Torque, Redline, Peak Power RPM, and Gears from UDP.',
  autofillManualNote:
    'Not sent by FH6 UDP (kept manual): Car Name, Weight, Front Weight %, Tire Compound, Suspension Type, and Adjustable Part Locks.',
  dynoCurveTitle: 'Live Dyno Pull (Power & Torque vs. RPM)',
  dynoCurveEmpty: 'Connect FH6 Data Out or click Load Demo Run to capture a WOT dyno pull.',
  peakPower: 'Peak Power',
  peakTorque: 'Peak Torque',
  observedRedline: 'Redline RPM',
  observedGears: 'Gears Seen',
  liveCornersTitle: '4-Corner Tire & Suspension Telemetry',
  tireTempLabel: 'Temp',
  tireSlipLabel: 'Slip',
  suspTravelLabel: 'Travel',
  timelineTitle: 'Driving Session Timeline & Inefficiency Markers',
  timelineEmpty: 'Enable Logging ON while driving or Load Demo Run to visualize speed, slip, suspension travel, and handling bottlenecks.',
  inefficienciesTitle: 'Detected Handling Inefficiencies',
  noInefficiencies: 'No major handling inefficiencies flagged in the current session.',
  sendToTroubleshooter: 'Send Detected Issues to Troubleshooter',
  setupGuideTitle: 'Local FH6 UDP Bridge Setup (Plain-Language Guide)',
  downloadBridgeBtn: 'Download wheelman-udp-bridge.mjs',
  setupStep1Title: '1. Enable Data Out in Forza Horizon 6',
  setupStep1Body: 'Open FH6 → Settings → HUD & Gameplay → Data Out → set ON, IP Address: 127.0.0.1, Port: {port}. (Avoid ports 5200–5300.)',
  setupStep2Title: '2. Download the Zero-Dependency Bridge Script',
  setupStep2Body: 'Click Download above to save wheelman-udp-bridge.mjs. It uses only built-in Node.js modules—no npm install required.',
  setupStep3Title: '3. Start the Bridge in Windows Terminal / Command Prompt',
  setupStep3Body: 'Open your Downloads folder, click the File Explorer address bar, type cmd, press Enter, then run: node wheelman-udp-bridge.mjs (Node.js 18+). Keep it open while driving.',
  setupStep4Title: '4. Click Connect Local Bridge & Drive',
  setupStep4Body: 'Click Connect Local Bridge above, then unpause FH6 and drive on the road. Live dyno curves, tire temps, and handling bottlenecks stream automatically.',
  bridgeSecurityTitle: 'Hardened Local-Only Bridge Safeguards',
  bridgeSecurityBullets:
    'Binds strictly to 127.0.0.1 (unreachable from Wi-Fi/internet) · Verifies browser Origin allowlist · Read-only one-way telemetry stream · Zero third-party packages · Validates Forza packet length.',
  waitingForPacketsBanner:
    'Bridge connected — waiting for FH6 UDP packets on 127.0.0.1:{port}. Verify FH6 Data Out is ON (IP: 127.0.0.1, Port: {port}) and unpause to drive on the road.',
  pausedInMenuBanner:
    'FH6 detected ({bytes}B) — game is paused or in a menu. Unpause and drive on the road to stream live telemetry.',
  copyCommandBtn: 'Copy Command',
  xboxLoopbackTitle: 'Xbox App / Microsoft Store (PC) Loopback Fix',
  xboxLoopbackBody:
    'Steam players can skip this. If you run FH6 through the Xbox App or Microsoft Store, Windows blocks local 127.0.0.1 UDP packets by default. Run this built-in Windows command once in PowerShell (Run as Administrator) — no third-party download needed:',

  ineffUndersteer: 'Corner Understeer',
  ineffWheelspin: 'Exit Wheelspin / Oversteer',
  ineffBrakeLockup: 'Brake Lock-Up',
  ineffBottomingOut: 'Suspension Bottoming Out',
  ineffShiftTiming: 'Rev-Limiter / Shift Timing',

  settingsTitle: 'Settings & Security',
  settingsSubtitle: 'Configure language, measurement units, local telemetry ports, and local garage backups.',
  languageSectionTitle: 'Display Language',
  languageSectionDesc: 'Choose from the top 6 languages played across the Forza Horizon 6 community.',
  unitsSectionTitle: 'Measurement Units',
  unitsSectionDesc: 'Synced immediately with the toolbar unit toggle across all sliders, schematics, dyno charts, and sheets.',
  imperialLabel: 'Imperial (IMP)',
  imperialDesc: 'PSI · lb/in · in · lbs · MPH · HP · lb-ft · °F',
  metricLabel: 'Metric (MET)',
  metricDesc: 'BAR · N/mm · cm · kg · KM/H · kW · Nm · °C',
  bridgeSectionTitle: 'Local FH6 Telemetry Bridge Ports',
  bridgeSectionDesc: 'Strictly restricted to 127.0.0.1 / localhost loopback connections. Remote URLs are blocked by design.',
  udpPortLabel: 'FH6 Data Out UDP Port',
  wsPortLabel: 'Local WebSocket Port',
  loopbackNotice: 'Locked to loopback (127.0.0.1) — WheelMan Lab never opens outbound connections to external telemetry servers.',
  reservedPortWarning:
    'Forza reserves ports 5200–5300 internally, which can silently block Data Out telemetry. Switch to port 9995.',
  useSafePortsBtn: 'Use Safe Defaults (9995 / 9996)',
  backupSectionTitle: 'Garage Data & Backup',
  backupSectionDesc: 'All tunes are stored privately in your browser localStorage. Export a backup anytime.',
  resetDefaultsBtn: 'Reset Garage to Starter Presets',
  resetDefaultsConfirm: 'Click again to confirm full garage reset',
  securityOverviewTitle: 'Privacy & Minimal Attack Surface',
  securityOverviewBody:
    'WheelMan Lab runs 100% locally in your browser with zero user accounts, zero tracking cookies, zero remote databases, strict input validation on imported JSON/tune codes, and loopback-only local UDP telemetry.',

  telemetryHandoffBanner: 'Pre-selected from Live Telemetry session — review ranked fixes below.',

  previewFh6Sheet: 'Preview FH6 Sheet',
  unsavedPreviewBanner: 'Unsaved Baseline Preview — your saved Studio tune has not been overwritten.',
  sheetBoundsHintNote: 'Slider % hints estimate in-game slider position. Enter exact FH6 Min/Max limits in Garage to calibrate exact values.',
  inputDeviceSectionTitle: 'Driving Input Device',
  inputDeviceSectionDesc: 'Tailors Baseline driving strategy tips for gamepad steering & triggers or 900° FFB wheel & pedals.',
  inputControllerLabel: 'Controller',
  inputControllerDesc: 'Speed-sensitive steering filter & short-travel trigger modulation.',
  inputWheelLabel: 'Wheel & Pedals',
  inputWheelDesc: 'Direct 1:1 steering, FFB grip cues & progressive trail-braking.',
  saveDynoRun: 'Save Dyno Run',
  dynoRunSaved: 'Run Saved',
  dynoHistoryTitle: 'Saved Dyno Runs',
  dynoHistoryEmpty: 'Save up to 5 pulls for this car to compare power curves across upgrades.',
  dynoOverlayActive: 'Overlaying',
  dynoCompareAction: 'Overlay',
  dynoClearOverlay: 'Hide Overlay',
  autofillReviewBannerTitle: 'Specs autofilled from UDP — manual fields still need your review',
  autofillReviewGarageBtn: 'Review Manual Fields in Garage',
  garageAutofillBannerTitle: 'Autofilled from FH6 UDP — check the highlighted manual fields below',
  garageAutofillBannerBody: 'Forza Horizon 6 telemetry does not send Vehicle Name, Weight, Front Weight %, Tire Compound, Suspension Type, Adjustable Part Locks, or exact slider limits.',
  garageMarkVerifiedBtn: 'Mark Specs Verified',
  manualFieldTag: 'Manual',
  tipSaveCheckpoint: 'Saves your current tune as a quick rollback checkpoint for before/after comparison.',
  tipQuickSheet: 'Opens a copy-ready sheet of all 9 FH6 tuning tabs in exact in-game order.',
  tipShareCode: 'Creates a serverless WML1 tune code and share link, or imports one from a friend.',
  tipViewMode: 'Switch between Simple feel guidance, Pro physics telemetry, and Overall Rating.',
  tipUnits: 'Switch all sliders, dyno charts, and setup sheets between Imperial and Metric units.',
  tipConnectBridge: 'Connects to your local 127.0.0.1 Node UDP bridge to stream live FH6 telemetry.',
  tipLoadDemo: 'Loads a realistic sample dyno pull and lap so you can test tools without running FH6.',
  tipRecording: 'Toggles whether incoming live FH6 frames are logged into the dyno chart and timeline.',
  tipClearSession: 'Clears the active telemetry buffer and dyno graph (saved runs stay safe).',
  tipAutofillCar: 'Fills Class, Drivetrain, ICE/EV, HP, Torque, Redline, and Gears on your active car from UDP.',
  tipSaveDynoRun: 'Saves this dyno pull to your active car’s history (up to 5 runs) for before/after curve overlay.',
  tipSendTroubleshooter: 'Sends detected handling issues straight to Troubleshooter with symptoms pre-selected.',
  tipPreviewBaselineSheet: 'Previews this generated tune in FH6 sheet format so you can test it before overwriting Studio.',
  tipApplyBaseline: 'Applies this generated baseline directly to your active car in Tuning Studio.',
  tipNewCar: 'Creates a blank custom vehicle profile in your local garage.',
  tipImportCode: 'Imports a friend’s WML1 tune code or share link into your garage.',
  tipExportGarage: 'Downloads a full local JSON backup of all saved cars and dyno runs.',
  tipImportGarage: 'Restores or merges vehicles from a saved WheelMan Lab JSON backup.',
  tipCopySheetText: 'Copies all 9 FH6 tuning tabs and the WML1 tune code to your clipboard.',
  tipPrintSheet: 'Opens your browser print dialog to print or save this setup sheet as a PDF.',

  trackLengthLabel: 'Track Length & Gearing Bias',
  upgradeTiersHeading: 'Installed Forza Upgrade Tiers',
  upgradeTiersSub: 'Matches exact FH6 part unlock rules (e.g. Sport Transmission unlocks Final Drive only; Sport Diff excludes AWD Center Balance).',
  customBoundsHeading: 'Exact FH6 In-Game Slider Min/Max Limits',
  customBoundsSub: 'Optional calibration grouped in exact FH6 menu order. Enter your car’s in-game Min/Max to eliminate ride-height or aero clamping mismatches.',
  enableExactBounds: 'Use Exact FH6 Bounds',
  autoBackupNote: 'Applying automatically saves a Pre-Apply Backup Checkpoint so you can revert in one click.',
  undoLastChangeBtn: 'Undo Last Applied Change',
  recentChangesTitle: 'Recent Applied Changes',
  recentChangesEmpty: 'No Baseline or Troubleshooter changes recorded for this car yet.',
  dynoGearMatchedBadge: 'Dyno-Matched Gearing',
  nodeDisclaimerTitle: 'Live Dyno Requires Node.js 18+ & Local Bridge (Optional)',
  nodeDisclaimerBody: 'Browsers block raw UDP sockets for security, so Live Dyno uses a small 100% local Node.js bridge on your PC. Garage, Baseline, Studio, and Troubleshooter work offline with zero downloads.',
  downloadNodeBtn: 'Download Node.js 18+ LTS',
  saveSessionBtn: 'Save Session',
  sessionSaved: 'Session Saved',
  savedSessionsTitle: 'Saved Driving Sessions',
  savedSessionsEmpty: 'Save up to 5 driving sessions per car to overlay traces, compare handling alerts, and inspect exact tune diffs.',
  compareSessionsTitle: 'Compare Driving Sessions (A vs. B)',
  tuneDiffBetweenRuns: 'Tune Changes Between Session A & B',
  tuneIdenticalNote: 'Identical tune settings recorded between both sessions.',
  tipSaveSession: 'Saves this driving session timeline, alert counts, and active tune snapshot (up to 5 per car) for A/B comparison.',

  browseCatalogBtn: 'Browse FH6 Catalog',
  tipBrowseCatalog: 'Search 690 verified Forza Horizon 6 vehicles (D through R Class), personal templates, or imported JSON packs.',
  saveAsTemplateBtn: 'Save as Template',
  tipSaveTemplate: 'Saves this car’s current specs and exact FH6 slider limits into your personal template library.',
  templateSavedLabel: 'Saved to Templates',
  bodyStyleLabel: 'Body Style',
  catalogModalTitle: 'FH6 Car Catalog & Personal Templates',
  catalogModalSubtitle: '690 offline Forza Horizon 6 vehicles (621 fully verified FH6 specs + 69 ManteoMax entries), Stock default upgrade tiers, personal templates, and JSON packs.',
  catalogSearchPlaceholder: 'Search make, model, year, PI, tire, or type (e.g. GT86, Touge, Valkyrie, Drift)...',
  catalogMyTemplates: 'My Templates',
  catalogImportedPacks: 'Imported Packs',
  catalogAccuracyNote: '621 vehicles include FH6-verified RPM, gear count, stock tire sizes, and factory suspension specs; 69 newer entries flag estimated RPM/gears until calibrated via Live Dyno. Standard showroom cars always load with Stock upgrade tiers.',
  catalogAddToGarage: 'Add to Garage',
  catalogImportPackBtn: 'Import Catalog Pack (.json)',
  catalogExportTemplatesBtn: 'Export Templates (.json)',
};

const zhCN: TranslationDict = {
  navStudio: '调校工作室',
  navBaseline: '基准生成',
  navTroubleshooter: '操控诊断',
  navTelemetry: '实时测功机',
  navComparison: '前后对比',
  navGarage: '车库配置',
  navSettings: '设置',

  saveCheckpoint: '保存检查点',
  checkpointSaved: '已保存检查点',
  vehicle: '车辆',
  discipline: '赛事类型',
  modeSimple: '简洁',
  modePro: '专业',
  modeRating: '综合评分',
  quickCopySheet: 'FH6 速抄表',
  shareTuneCode: '分享代码',

  sheetTitle: 'FH6 快速抄录调校表',
  sheetSubtitle: '按《极限竞速：地平线 6》游戏内滑块顺序排列的全部 9 个调校页面。',
  copyPlainText: '复制纯文本',
  copied: '已复制',
  printSheet: '打印 / PDF',
  close: '关闭',
  lockedInCarSetup: '已在车辆配置中锁定',
  stockPartLocked: '原厂件 / 不可调',

  shareTitle: 'WheelMan Lab 调校分享码',
  shareSubtitle: '零服务器、自包含的 WML1 调校码与一键分享链接。',
  exportCodeTab: '分享当前车辆',
  importCodeTab: '导入调校码',
  copyCode: '复制调校码',
  copyShareLink: '复制分享链接',
  linkCopied: '分享链接已复制',
  codeCopied: '调校码已复制',
  pasteCodeLabel: '粘贴 WML1- 调校码或分享链接',
  pasteCodePlaceholder: 'WML1-...',
  importIntoGarage: '添加到我的车库',
  shareSecurityNote:
    '100% 无服务器架构：调校数据直接编码在代码内。导入前会自动校验并限制在 FH6 合法范围内，不会覆盖已有车辆。',
  sharedTuneBannerTitle: '检测到分享调校链接',
  sharedTuneBannerAction: '添加到车库',
  dismiss: '忽略',

  garageTitle: '车辆配置与本地车库',
  garageSubtitle: '支持 FH6 全车型、引擎/驱动改装、电动车与锁定零件，自动保存在本地浏览器中。',
  newCustomCar: '新建自定义车辆',
  exportGarageJson: '导出车库 (.json)',
  importJson: '导入 JSON',
  importTuneCode: '导入代码',
  importModeTitle: '选择车库导入方式',
  importModeSubtitle: '选择将导入的车辆合并到现有车库，还是完全替换当前车库。',
  importMergeLabel: '合并到现有车库（推荐）',
  importMergeDesc: '保留所有现有车辆，并为导入车辆分配全新 ID。',
  importReplaceLabel: '替换整个车库',
  importReplaceDesc: '使用此备份文件替换您当前保存的全部车辆。',
  confirmImport: '确认导入',
  cancel: '取消',
  savedVehicles: '已保存车辆',
  activeBuildSpecs: '当前改装参数',

  telemetryTitle: 'FH6 实时测功机与遥测',
  telemetrySubtitle: '实时接收《地平线 6》UDP 数据流，绘制马力扭矩曲线、驾驶低效标记并一键自动填充车辆参数。',
  statusDisconnected: '未连接',
  statusConnecting: '连接中...',
  statusConnected: 'FH6 实时连接中',
  statusDemo: '已加载演示数据',
  connectBridge: '连接本地桥接',
  disconnect: '断开连接',
  loadDemoRun: '加载演示圈速',
  clearSession: '清空记录',
  recordLog: '驾驶日志',
  recordingOn: '记录开启',
  recordingOff: '记录关闭',
  autofillCar: '自动填充当前车辆',
  autofillDone: '参数已自动填充',
  autofillHint: '从 UDP 自动填充性能等级、驱动形式、燃油/电动、峰值马力、峰值扭矩、红线转速、峰值功率转速及挡位数。',
  autofillManualNote: 'FH6 UDP 不发送（需手动填写）：车名、车重、前重比、轮胎配方、悬挂类型与可调零件锁。',
  dynoCurveTitle: '实时测功机曲线（功率 / 扭矩 vs 转速）',
  dynoCurveEmpty: '连接 FH6 数据输出或点击“加载演示圈速”以记录全油门拉马力曲线。',
  peakPower: '峰值功率',
  peakTorque: '峰值扭矩',
  observedRedline: '红线转速',
  observedGears: '检测到挡位',
  liveCornersTitle: '四轮轮胎与悬挂实时遥测',
  tireTempLabel: '胎温',
  tireSlipLabel: '滑移',
  suspTravelLabel: '行程',
  timelineTitle: '驾驶时间轴与低效点标记',
  timelineEmpty: '驾驶时开启记录或加载演示圈速，即可查看速度、滑移率、悬挂压缩与操控瓶颈。',
  inefficienciesTitle: '自动检测到的操控瓶颈',
  noInefficiencies: '当前记录未检测到明显的操控低效问题。',
  sendToTroubleshooter: '将检测到的问题发送到操控诊断',
  setupGuideTitle: '本地 FH6 UDP 桥接设置（简明指南）',
  downloadBridgeBtn: '下载 wheelman-udp-bridge.mjs',
  setupStep1Title: '1. 在《地平线 6》中开启数据输出',
  setupStep1Body: '打开 FH6 → 设置 → HUD 与游戏玩法 → 数据输出 → 设为“开”，IP 填 127.0.0.1，端口填 {port}（请避开 5200–5300）。',
  setupStep2Title: '2. 下载零依赖本地桥接脚本',
  setupStep2Body: '点击上方按钮保存 wheelman-udp-bridge.mjs。仅使用 Node.js 内置模块，无需 npm install。',
  setupStep3Title: '3. 在终端启动桥接脚本',
  setupStep3Body: '打开“下载”文件夹，在地址栏输入 cmd 回车，再运行：node wheelman-udp-bridge.mjs（需 Node.js 18+）。驾驶时保持窗口开启。',
  setupStep4Title: '4. 点击“连接本地桥接”并开始驾驶',
  setupStep4Body: '点击上方连接后取消游戏暂停并上路驾驶，系统将自动绘制测功机曲线、胎温与操控瓶颈。',
  bridgeSecurityTitle: '本地最小攻击面安全防护',
  bridgeSecurityBullets:
    '仅绑定 127.0.0.1（局域网/公网不可访问）· 校验浏览器来源白名单 · 单向只读数据流 · 零第三方依赖 · 严格校验 Forza 数据包长度。',
  waitingForPacketsBanner:
    '本地桥接已连接 — 正在等待 127.0.0.1:{port} 的 FH6 UDP 数据包。请确认游戏内数据输出已开启（IP：127.0.0.1，端口：{port}）并取消暂停上路驾驶。',
  pausedInMenuBanner:
    '已检测到 FH6 数据（{bytes}B）— 当前处于菜单或暂停状态。请取消暂停并驾驶车辆以开始实时遥测。',
  copyCommandBtn: '复制命令',
  xboxLoopbackTitle: 'Xbox 应用 / 微软商店版 (PC) 回环修复',
  xboxLoopbackBody:
    'Steam 玩家可跳过此步。若您使用 Xbox 应用或微软商店版，Windows 默认拦截本地 127.0.0.1 数据包。请以管理员身份打开 PowerShell 运行一次以下系统内置命令（无需下载任何第三方工具）：',

  ineffUndersteer: '弯中转向不足（推头）',
  ineffWheelspin: '出弯打滑 / 转向过度',
  ineffBrakeLockup: '刹车抱死',
  ineffBottomingOut: '悬挂触底',
  ineffShiftTiming: '断油 / 换挡时机偏低',

  settingsTitle: '设置与安全',
  settingsSubtitle: '配置界面语言、计量单位、本地遥测端口与车库备份。',
  languageSectionTitle: '显示语言',
  languageSectionDesc: '支持《极限竞速：地平线 6》全球最常用的 6 种语言。',
  unitsSectionTitle: '计量单位',
  unitsSectionDesc: '与顶部工具栏实时同步，自动转换所有滑块、示意图、测功机图表与速抄表。',
  imperialLabel: '英制 (IMP)',
  imperialDesc: 'PSI · lb/in · in · lbs · MPH · HP · lb-ft · °F',
  metricLabel: '公制 (MET)',
  metricDesc: 'BAR · N/mm · cm · kg · KM/H · kW · Nm · °C',
  bridgeSectionTitle: '本地 FH6 遥测桥接端口',
  bridgeSectionDesc: '严格限制为 127.0.0.1 / localhost 本机回环连接，禁止连接外部地址。',
  udpPortLabel: 'FH6 数据输出 UDP 端口',
  wsPortLabel: '本地 WebSocket 端口',
  loopbackNotice: '已锁定为本机回环 (127.0.0.1) — WheelMan Lab 绝不向外部遥测服务器发起连接。',
  reservedPortWarning:
    'Forza 内部保留 5200–5300 端口，使用该范围会导致数据输出静默冲突。建议改用 9995 端口。',
  useSafePortsBtn: '恢复安全默认端口 (9995 / 9996)',
  backupSectionTitle: '车库数据与备份',
  backupSectionDesc: '所有调校仅保存在您的浏览器本地存储中，可随时导出备份。',
  resetDefaultsBtn: '恢复默认预设车库',
  resetDefaultsConfirm: '再次点击以确认重置车库',
  securityOverviewTitle: '隐私与最小攻击面原则',
  securityOverviewBody:
    'WheelMan Lab 100% 在本地浏览器运行：无账号密码、无追踪 Cookie、无远程数据库，所有导入 JSON 与分享码均经过严格校验，UDP 遥测仅限本机回环。',

  telemetryHandoffBanner: '已根据实时遥测记录自动勾选症状 — 请查看下方推荐调整方案。',

  previewFh6Sheet: '预览 FH6 速抄表',
  unsavedPreviewBanner: '未保存的基准预览 — 您在工作室中保存的调校尚未被覆盖。',
  sheetBoundsHintNote: '滑块百分比提示估算游戏内滑块位置；在车库输入准确 FH6 上下限即可精确校准数值。',
  inputDeviceSectionTitle: '驾驶输入设备',
  inputDeviceSectionDesc: '根据手柄转向/扳机或 900° 力反馈方向盘踏板，定制基准调校的驾驶策略建议。',
  inputControllerLabel: '手柄 (Controller)',
  inputControllerDesc: '速度感应转向辅助与短行程扳机渐进控制。',
  inputWheelLabel: '方向盘与踏板',
  inputWheelDesc: '1:1 线性转向、力反馈抓地力感知与渐进循迹刹车。',
  saveDynoRun: '保存测功记录',
  dynoRunSaved: '已保存记录',
  dynoHistoryTitle: '已保存的测功记录',
  dynoHistoryEmpty: '每辆车最多保存 5 次拉马力曲线，方便改装前后叠加对比。',
  dynoOverlayActive: '对比叠加中',
  dynoCompareAction: '叠加对比',
  dynoClearOverlay: '隐藏叠加',
  autofillReviewBannerTitle: '已从 UDP 自动填充参数 — 仍需手动核对剩余项目',
  autofillReviewGarageBtn: '前往车库核对手动项',
  garageAutofillBannerTitle: '已从 FH6 UDP 自动填充 — 请核对下方高亮的手动项目',
  garageAutofillBannerBody: 'FH6 遥测不发送车名、车重、前重比、轮胎配方、悬挂类型、可调零件锁及滑块上下限。',
  garageMarkVerifiedBtn: '标记为已核对',
  manualFieldTag: '需手动',
  tipSaveCheckpoint: '将当前调校保存为检查点，方便随时对比或回退。',
  tipQuickSheet: '打开按 FH6 游戏内顺序排列的全部 9 页快速抄录表。',
  tipShareCode: '生成无服务器 WML1 调校分享码与链接，或导入好友代码。',
  tipViewMode: '在简洁操控、专业物理参数与综合评分视图之间切换。',
  tipUnits: '在英制与公制单位之间即时切换所有滑块、图表和速抄表。',
  tipConnectBridge: '连接到本机 127.0.0.1 Node UDP 桥接以接收 FH6 实时遥测。',
  tipLoadDemo: '加载逼真的示例拉马力与跑圈数据，无需启动游戏即可测试。',
  tipRecording: '切换是否将收到的实时遥测帧写入测功曲线与时间轴。',
  tipClearSession: '清空当前实时缓存与曲线（已保存的测功历史不受影响）。',
  tipAutofillCar: '用 UDP 数据自动填充当前车辆的等级、驱动、马力、扭矩、红线与挡位数。',
  tipSaveDynoRun: '将本次测功曲线保存到当前车辆历史（最多 5 条）用于叠加对比。',
  tipSendTroubleshooter: '将检测到的操控问题直接带入操控诊断并自动勾选症状。',
  tipPreviewBaselineSheet: '以 FH6 速抄表预览此基准调校，方便先在游戏中测试而不覆盖工作室调校。',
  tipApplyBaseline: '将生成的基准调校直接应用到调校工作室中的当前车辆。',
  tipNewCar: '在本地车库中新建一个自定义车辆档案。',
  tipImportCode: '将好友的 WML1 调校码或分享链接导入本地车库。',
  tipExportGarage: '下载包含所有已保存车辆与测功记录的本地 JSON 备份。',
  tipImportGarage: '从保存的 WheelMan Lab JSON 备份恢复或合并车辆。',
  tipCopySheetText: '将全部 9 页 FH6 调校数值与 WML1 代码复制到剪贴板。',
  tipPrintSheet: '打开浏览器打印对话框，打印或导出为 PDF。',

  trackLengthLabel: '赛道长度与齿比偏向',
  upgradeTiersHeading: '已安装的 Forza 改装等级',
  upgradeTiersSub: '精确匹配 FH6 零件解锁规则（例如：运动变速箱仅解锁终传比；运动差速器不含四驱中差分配）。',
  customBoundsHeading: 'FH6 游戏内滑块精确上下限',
  customBoundsSub: '按 FH6 菜单顺序分组的可选校准。输入游戏内最小/最大值即可避免车高或下压力超限。',
  enableExactBounds: '启用精确 FH6 上下限',
  autoBackupNote: '应用前会自动保存备份检查点，支持随时一键撤销回退。',
  undoLastChangeBtn: '撤销上次应用的更改',
  recentChangesTitle: '最近应用的更改记录',
  recentChangesEmpty: '此车辆尚无基准生成或操控诊断的更改记录。',
  dynoGearMatchedBadge: '测功机功率带匹配齿比',
  nodeDisclaimerTitle: '实时测功机需要 Node.js 18+ 与本地桥接（可选功能）',
  nodeDisclaimerBody: '浏览器出于安全限制无法直接接收 UDP 数据包，因此实时测功机需在电脑本地运行轻量级 Node.js 脚本。车库、基准生成、工作室与操控诊断均支持零下载离线使用。',
  downloadNodeBtn: '下载 Node.js 18+ LTS',
  saveSessionBtn: '保存驾驶记录',
  sessionSaved: '记录已保存',
  savedSessionsTitle: '已保存的驾驶记录',
  savedSessionsEmpty: '每辆车最多保存 5 次驾驶记录，用于叠加曲线、对比操控瓶颈变化与调校差异。',
  compareSessionsTitle: '驾驶记录对比（A vs. B）',
  tuneDiffBetweenRuns: '记录 A 与 B 之间的调校差异',
  tuneIdenticalNote: '两次记录使用的是完全相同的调校参数。',
  tipSaveSession: '保存本次驾驶时间轴、瓶颈计数与当前调校快照（每车最多 5 条）用于前后对比。',

  browseCatalogBtn: '浏览 FH6 车型库',
  tipBrowseCatalog: '搜索 90 款经核实原厂 FH6 车型（含 R 级）、个人模板或离线 JSON 车型包。',
  saveAsTemplateBtn: '保存为模板',
  tipSaveTemplate: '将当前车辆参数与精确 FH6 滑块上下限保存到个人模板库。',
  templateSavedLabel: '已保存到模板',
  bodyStyleLabel: '车身形态',
  catalogModalTitle: 'FH6 车型库与个人模板',
  catalogModalSubtitle: '100% 离线原厂核实数据、个人模板以及安全加固的 JSON 车型包导入。',
  catalogSearchPlaceholder: '搜索品牌、车型或年份（如 Integra、Valkyrie、787B、GT-R）...',
  catalogMyTemplates: '我的模板',
  catalogImportedPacks: '已导入车型包',
  catalogAccuracyNote: '内置车型库仅保留 100% 核实的原厂参数；改装后的游戏内滑块上下限可在车库可选校准并随个人模板保存。',
  catalogAddToGarage: '添加到车库',
  catalogImportPackBtn: '导入车型包 (.json)',
  catalogExportTemplatesBtn: '导出个人模板 (.json)',
};

const ja: TranslationDict = {
  navStudio: 'スタジオ',
  navBaseline: 'ベース作成',
  navTroubleshooter: '症状診断',
  navTelemetry: 'ライブダイノ',
  navComparison: '比較',
  navGarage: 'ガレージ',
  navSettings: '設定',

  saveCheckpoint: 'チェック保存',
  checkpointSaved: '保存しました',
  vehicle: '車両',
  discipline: '種目',
  modeSimple: 'シンプル',
  modePro: 'プロ',
  modeRating: '総合評価',
  quickCopySheet: 'FH6 シート',
  shareTuneCode: '共有コード',

  sheetTitle: 'FH6 クイックコピー設定シート',
  sheetSubtitle: 'Forza Horizon 6 の全 9 タブをゲーム内のスライダー順に表示します。',
  copyPlainText: 'テキストをコピー',
  copied: 'コピー済み',
  printSheet: '印刷 / PDF',
  close: '閉じる',
  lockedInCarSetup: '車両設定でロック中',
  stockPartLocked: '純正 / 調整不可',

  shareTitle: 'WheelMan Lab チューン共有コード',
  shareSubtitle: 'サーバー不要・自己完結型の WML1 共有コードとワンクリック共有リンク。',
  exportCodeTab: '現在の車を共有',
  importCodeTab: 'コードを読み込む',
  copyCode: 'コードをコピー',
  copyShareLink: '共有リンクをコピー',
  linkCopied: 'リンクをコピーしました',
  codeCopied: 'コードをコピーしました',
  pasteCodeLabel: 'WML1- コードまたは共有リンクを貼り付け',
  pasteCodePlaceholder: 'WML1-...',
  importIntoGarage: 'ガレージに追加',
  shareSecurityNote:
    '完全サーバーレス：チューンデータはコード内に格納されます。読み込み時に FH6 の範囲内へ安全に検証され、既存の車は上書きされません。',
  sharedTuneBannerTitle: '共有チューンリンクを検出しました',
  sharedTuneBannerAction: 'ガレージに追加',
  dismiss: '閉じる',

  garageTitle: '車両設定とローカルガレージ',
  garageSubtitle: '全車種・スワップ・EV・ロックパーツに対応。ブラウザ内に自動保存されます。',
  newCustomCar: '新規カスタム車両',
  exportGarageJson: 'ガレージ出力 (.json)',
  importJson: 'JSON 読込',
  importTuneCode: 'コード読込',
  importModeTitle: 'インポート方法を選択',
  importModeSubtitle: '現在のガレージに追加（マージ）するか、すべて置き換えるか選択してください。',
  importMergeLabel: '現在のガレージに統合（推奨）',
  importMergeDesc: '既存の車両を残したまま、新しい ID で読み込んだ車両を追加します。',
  importReplaceLabel: 'ガレージをすべて置換',
  importReplaceDesc: '現在の保存車両をこのバックアップファイルで置き換えます。',
  confirmImport: 'インポート実行',
  cancel: 'キャンセル',
  savedVehicles: '保存済み車両',
  activeBuildSpecs: '現在のビルド仕様',

  telemetryTitle: 'FH6 ライブダイノ & テレメトリ',
  telemetrySubtitle: 'Forza Horizon 6 の Data Out UDP をリアルタイム可視化。ダイノ曲線、走行ログ、自動入力に対応。',
  statusDisconnected: '未接続',
  statusConnecting: '接続中...',
  statusConnected: 'FH6 ライブ受信中',
  statusDemo: 'デモ走行を表示中',
  connectBridge: 'ローカルブリッジ接続',
  disconnect: '切断',
  loadDemoRun: 'デモ走行を読み込む',
  clearSession: 'ログ消去',
  recordLog: '走行ログ',
  recordingOn: '記録 ON',
  recordingOff: '記録 OFF',
  autofillCar: '現在の車両に自動入力',
  autofillDone: '仕様を自動入力しました',
  autofillHint: 'UDP からクラス、駆動方式、ICE/EV、最大出力、最大トルク、レッドライン、ピーク出力回転数、ギア数を自動取得します。',
  autofillManualNote: 'UDP に含まれない項目（手動）：車名、車重、前荷重%、タイヤコンパウンド、サスペンション種別、パーツロック。',
  dynoCurveTitle: 'ライブダイノ曲線（出力・トルク vs RPM）',
  dynoCurveEmpty: 'FH6 Data Out に接続するか「デモ走行を読み込む」を押して WOT ダイノ計測を表示します。',
  peakPower: '最大出力',
  peakTorque: '最大トルク',
  observedRedline: 'レッドライン',
  observedGears: '検出ギア数',
  liveCornersTitle: '4輪タイヤ & サスペンション監視',
  tireTempLabel: '温度',
  tireSlipLabel: 'スリップ',
  suspTravelLabel: 'ストローク',
  timelineTitle: '走行タイムライン & 非効率ポイント',
  timelineEmpty: '記録 ON で走行するかデモ走行を読み込むと、速度・スリップ・底付き・変速タイミングを可視化します。',
  inefficienciesTitle: '検出されたハンドリング課題',
  noInefficiencies: '現在のセッションで大きな非効率ポイントは検出されていません。',
  sendToTroubleshooter: '検出された課題を症状診断へ送る',
  setupGuideTitle: 'ローカル FH6 UDP ブリッジ導入ガイド',
  downloadBridgeBtn: 'wheelman-udp-bridge.mjs をダウンロード',
  setupStep1Title: '1. Forza Horizon 6 で Data Out を有効化',
  setupStep1Body: 'FH6 → 設定 → HUDとゲームプレイ → データ出力を「オン」、IP: 127.0.0.1、ポート: {port} に設定（5200–5300 は回避）。',
  setupStep2Title: '2. 依存ゼロのブリッジスクリプトを保存',
  setupStep2Body: '上のボタンで wheelman-udp-bridge.mjs を保存します。Node.js 標準機能のみで動作し npm install は不要です。',
  setupStep3Title: '3. ターミナルでブリッジを起動',
  setupStep3Body: 'ダウンロードフォルダのアドレスバーに cmd と入力して Enter 後、node wheelman-udp-bridge.mjs を実行（Node.js 18+）。走行中は開いたままにします。',
  setupStep4Title: '4. 「ローカルブリッジ接続」を押して走行',
  setupStep4Body: '接続後にポーズを解除して走行すると、ライブダイノ曲線やタイヤ温度・課題検出が自動で始まります。',
  bridgeSecurityTitle: '最小攻撃面ローカルセキュリティ設計',
  bridgeSecurityBullets:
    '127.0.0.1 専用バインド（外部ネットワークから到達不可）· ブラウザ Origin 検証 · 読み取り専用の一方向ストリーム · 外部パッケージゼロ · Forza パケット長検証。',
  waitingForPacketsBanner:
    'ブリッジ接続済み — 127.0.0.1:{port} で FH6 UDP パケットを待機中。ゲーム内のデータ出力がオン（IP: 127.0.0.1 / ポート: {port}）で走行中か確認してください。',
  pausedInMenuBanner:
    'FH6 を検出 ({bytes}B) — メニューまたはポーズ中です。走行を開始するとライブテレメトリが流れます。',
  copyCommandBtn: 'コマンドをコピー',
  xboxLoopbackTitle: 'Xbox アプリ / Microsoft Store 版 (PC) ループバック設定',
  xboxLoopbackBody:
    'Steam 版では不要です。Xbox アプリ / MS Store 版では Windows が 127.0.0.1 送信をブロックします。管理者権限の PowerShell で次の Windows 標準コマンドを一度だけ実行してください（外部ツール不要）：',

  ineffUndersteer: 'コーナー・アンダーステア',
  ineffWheelspin: '立ち上がりホイールスピン',
  ineffBrakeLockup: 'ブレーキロック',
  ineffBottomingOut: 'サスペンション底付き',
  ineffShiftTiming: 'レブリミット / 変速タイミング',

  settingsTitle: '設定とセキュリティ',
  settingsSubtitle: '表示言語、単位系、ローカルブリッジポート、ガレージバックアップを管理します。',
  languageSectionTitle: '表示言語',
  languageSectionDesc: 'Forza Horizon 6 コミュニティで最も利用されている 6 言語から選択できます。',
  unitsSectionTitle: '計測単位',
  unitsSectionDesc: 'ツールバーの単位切替と即時同期され、全スライダー・図解・ダイノ・シートに反映されます。',
  imperialLabel: 'ヤード・ポンド法 (IMP)',
  imperialDesc: 'PSI · lb/in · in · lbs · MPH · HP · lb-ft · °F',
  metricLabel: 'メートル法 (MET)',
  metricDesc: 'BAR · N/mm · cm · kg · KM/H · kW · Nm · °C',
  bridgeSectionTitle: 'ローカル FH6 遥測ブリッジポート',
  bridgeSectionDesc: '127.0.0.1 / localhost のループバック接続のみ許可されます。外部 URL への接続はブロックされます。',
  udpPortLabel: 'FH6 Data Out UDP ポート',
  wsPortLabel: 'ローカル WebSocket ポート',
  loopbackNotice: 'ループバック (127.0.0.1) に固定済み — 外部テレメトリサーバーへの通信は一切行いません。',
  reservedPortWarning:
    'Forza は内部で 5200–5300 番ポートを使用するため競合します。9995 番ポートへの変更を推奨します。',
  useSafePortsBtn: '安全な既定ポートを使用 (9995 / 9996)',
  backupSectionTitle: 'ガレージデータとバックアップ',
  backupSectionDesc: 'すべてのチューンはブラウザの localStorage に保存されます。いつでも JSON バックアップ可能です。',
  resetDefaultsBtn: 'スタータープリセットに初期化',
  resetDefaultsConfirm: 'もう一度クリックしてガレージ初期化を確定',
  securityOverviewTitle: 'プライバシーと最小攻撃面',
  securityOverviewBody:
    'WheelMan Lab は 100% ブラウザ内で完結します。アカウント不要・追跡 Cookie なし・外部 DB なし。JSON や共有コードは厳格に検証され、UDP 通信はローカル限定です。',

  telemetryHandoffBanner: 'ライブテレメトリの検出結果から症状を自動選択しました — 下の推奨修正を確認してください。',

  previewFh6Sheet: 'FH6 シートをプレビュー',
  unsavedPreviewBanner: '未保存のベースプレビュー — スタジオに保存済みのチューンは上書きされません。',
  sheetBoundsHintNote: 'スライダー%目安はゲーム内位置の推定です。ガレージで正確な最小/最大値を入力すると完全一致します。',
  inputDeviceSectionTitle: '操作デバイス',
  inputDeviceSectionDesc: 'コントローラーの舵角フィルターや900° FFBハンコンに合わせて運転アドバイスを最適化します。',
  inputControllerLabel: 'コントローラー',
  inputControllerDesc: '速度感応ステア補正とショートトリガー操作に最適化。',
  inputWheelLabel: 'ハンコン & ペダル',
  inputWheelDesc: '1:1ダイレクト操舵、FFBグリップ感、繊細なトレイルブレーキ。',
  saveDynoRun: 'ダイノ計測を保存',
  dynoRunSaved: '保存しました',
  dynoHistoryTitle: '保存済みダイノ履歴',
  dynoHistoryEmpty: 'この車両の計測を最大5件保存し、パーツ変更前後の出力曲線を重ねて比較できます。',
  dynoOverlayActive: '重ね合わせ中',
  dynoCompareAction: '重ねて比較',
  dynoClearOverlay: '重ね合わせ解除',
  autofillReviewBannerTitle: 'UDP から自動入力しました — 手動項目の確認が必要です',
  autofillReviewGarageBtn: 'ガレージで手動項目を確認',
  garageAutofillBannerTitle: 'FH6 UDP から自動入力済み — ハイライトされた手動項目を確認してください',
  garageAutofillBannerBody: 'FH6 UDP では車名、車重、前荷重%、タイヤ、サスペンション種別、調整ロック、スライダー範囲は送信されません。',
  garageMarkVerifiedBtn: '確認済みにする',
  manualFieldTag: '手動',
  tipSaveCheckpoint: '現在のチューンをチェックポイント保存し、いつでも比較・復元できます。',
  tipQuickSheet: 'ゲーム内と同一順の全9タブ FH6 クイックコピーシートを開きます。',
  tipShareCode: 'サーバー不要の WML1 共有コード・リンクを作成または読み込みます。',
  tipViewMode: 'シンプル・プロ物理解析・総合評価の表示モードを切り替えます。',
  tipUnits: 'すべてのスライダー・ダイノ・シートの単位を IMP と MET で切り替えます。',
  tipConnectBridge: 'ローカル 127.0.0.1 の Node UDP ブリッジに接続してライブ受信します。',
  tipLoadDemo: 'FH6 未起動でも試せるリアルなサンプル走行・ダイノを読み込みます。',
  tipRecording: '受信フレームをダイノ曲線とタイムラインに記録するか切り替えます。',
  tipClearSession: '現在の走行バッファを消去します（保存済みダイノ履歴は保持されます）。',
  tipAutofillCar: 'UDPからクラス・駆動・馬力・トルク・レッドライン・ギア数を自動入力します。',
  tipSaveDynoRun: '今回のダイノ曲線をこの車両の履歴（最大5件）に保存します。',
  tipSendTroubleshooter: '検出された課題を症状診断へ送り、該当症状を自動選択します。',
  tipPreviewBaselineSheet: 'スタジオを上書きせず、生成ベースを FH6 シート形式でテスト確認します。',
  tipApplyBaseline: '生成したベースチューンを現在の車両のスタジオへ適用します。',
  tipNewCar: 'ローカルガレージに新しいカスタム車両を作成します。',
  tipImportCode: '共有された WML1 コードまたはリンクをガレージに追加します。',
  tipExportGarage: '保存済み車両とダイノ履歴を JSON バックアップとして保存します。',
  tipImportGarage: 'JSON バックアップから車両を統合または復元します。',
  tipCopySheetText: '全9タブの数値と WML1 コードをクリップボードへコピーします。',
  tipPrintSheet: '印刷または PDF 保存ダイアログを開きます。',

  trackLengthLabel: 'コース長 & ギア比傾向',
  upgradeTiersHeading: '装着済み Forza アップグレード段階',
  upgradeTiersSub: 'FH6 の正確なロック仕様を反映（スポーツ変速機はファイナルのみ、スポーツデフは AWD センター配分なし）。',
  customBoundsHeading: 'FH6 ゲーム内スライダー最小/最大値',
  customBoundsSub: 'FH6 のメニュー順にグループ化された任意キャリブレーション。正確な最小/最大値を入力して車高やエアロのズレを防ぎます。',
  enableExactBounds: 'FH6 正確範囲を使用',
  autoBackupNote: '適用前にチェックポイントを自動バックアップし、ワンクリックで元に戻せます。',
  undoLastChangeBtn: '直前の変更を元に戻す',
  recentChangesTitle: '最近適用した変更履歴',
  recentChangesEmpty: 'この車両に記録されたベース適用・診断修正はまだありません。',
  dynoGearMatchedBadge: 'ダイノ実測ギア最適化',
  nodeDisclaimerTitle: 'ライブダイノには Node.js 18+ とローカルブリッジが必要（任意）',
  nodeDisclaimerBody: 'ブラウザはセキュリティ上 UDP を直接受信できないため、PC上で軽量なローカルブリッジを使用します。ガレージ・ベース作成・スタジオ・症状診断はダウンロード不要でオフライン動作します。',
  downloadNodeBtn: 'Node.js 18+ LTS を入手',
  saveSessionBtn: '走行セッション保存',
  sessionSaved: '保存しました',
  savedSessionsTitle: '保存済み走行セッション',
  savedSessionsEmpty: '最大5件の走行セッションを保存し、速度・スリップ推移・課題数・チューン差分を比較できます。',
  compareSessionsTitle: '走行セッション比較（A vs. B）',
  tuneDiffBetweenRuns: 'セッション A と B のチューン差分',
  tuneIdenticalNote: '両セッションとも同一のチューン設定です。',
  tipSaveSession: 'この走行タイムライン、課題件数、現在のチューンを保存（最大5件）して比較します。',

  browseCatalogBtn: 'FH6 車種カタログ',
  tipBrowseCatalog: '検証済みの純正 FH6 車両 90台（Rクラス含む）、マイテンプレート、外部 JSON パックを検索します。',
  saveAsTemplateBtn: 'テンプレート保存',
  tipSaveTemplate: '現在の車両仕様と FH6 正確スライダー範囲を個人テンプレートに保存します。',
  templateSavedLabel: 'テンプレート保存済',
  bodyStyleLabel: 'ボディ形状',
  catalogModalTitle: 'FH6 車種カタログ & マイテンプレート',
  catalogModalSubtitle: '100% オフラインの検証済み純正データベース、マイテンプレート、安全な JSON パック読込。',
  catalogSearchPlaceholder: 'メーカー・車種・年式を検索（例: Integra, Valkyrie, 787B, GT-R）...',
  catalogMyTemplates: 'マイテンプレート',
  catalogImportedPacks: '読込済みパック',
  catalogAccuracyNote: '内蔵カタログは検証済みの純正スペックのみ収録しています。改造後の正確なスライダー上下限はガレージで設定しテンプレート保存できます。',
  catalogAddToGarage: 'ガレージに追加',
  catalogImportPackBtn: 'カタログパック読込 (.json)',
  catalogExportTemplatesBtn: 'テンプレート出力 (.json)',
};

const es: TranslationDict = {
  navStudio: 'Estudio',
  navBaseline: 'Base',
  navTroubleshooter: 'Diagnóstico',
  navTelemetry: 'Dyno Vivo',
  navComparison: 'Comparar',
  navGarage: 'Garaje',
  navSettings: 'Ajustes',

  saveCheckpoint: 'Guardar Punto',
  checkpointSaved: 'Punto Guardado',
  vehicle: 'Vehículo',
  discipline: 'Disciplina',
  modeSimple: 'Simple',
  modePro: 'Pro',
  modeRating: 'Nota Global',
  quickCopySheet: 'Hoja FH6',
  shareTuneCode: 'Código',

  sheetTitle: 'Hoja Rápida de Reglajes FH6',
  sheetSubtitle: 'Las 9 pestañas de Forza Horizon 6 en el orden exacto de los deslizadores del juego.',
  copyPlainText: 'Copiar Texto',
  copied: 'Copiado',
  printSheet: 'Imprimir / PDF',
  close: 'Cerrar',
  lockedInCarSetup: 'Bloqueado en Garaje',
  stockPartLocked: 'De serie / No ajustable',

  shareTitle: 'Código de Reglaje WheelMan Lab',
  shareSubtitle: 'Códigos WML1 sin servidor y enlaces compartibles en un clic.',
  exportCodeTab: 'Compartir Auto Activo',
  importCodeTab: 'Importar Código',
  copyCode: 'Copiar Código',
  copyShareLink: 'Copiar Enlace',
  linkCopied: 'Enlace Copiado',
  codeCopied: 'Código Copiado',
  pasteCodeLabel: 'Pega un código WML1- o enlace compartido',
  pasteCodePlaceholder: 'WML1-...',
  importIntoGarage: 'Añadir al Garaje',
  shareSecurityNote:
    '100% sin servidor: el reglaje viaja dentro del código. Se valida y limita a rangos de FH6 sin sobrescribir tus autos actuales.',
  sharedTuneBannerTitle: 'Enlace de reglaje compartido detectado',
  sharedTuneBannerAction: 'Añadir al Garaje',
  dismiss: 'Descartar',

  garageTitle: 'Configuración y Garaje Local',
  garageSubtitle: 'Perfil universal FH6 compatible con swaps, EVs y piezas bloqueadas. Guardado local automático.',
  newCustomCar: 'Nuevo Auto',
  exportGarageJson: 'Exportar Garaje (.json)',
  importJson: 'Importar JSON',
  importTuneCode: 'Importar Código',
  importModeTitle: 'Elige Cómo Importar el Archivo',
  importModeSubtitle: 'Decide si quieres combinar estos vehículos con tu garaje o reemplazarlo por completo.',
  importMergeLabel: 'Combinar con Mi Garaje (Recomendado)',
  importMergeDesc: 'Conserva tus autos actuales y añade los importados con IDs nuevos.',
  importReplaceLabel: 'Reemplazar Todo el Garaje',
  importReplaceDesc: 'Sustituye tus vehículos actuales por los de esta copia de seguridad.',
  confirmImport: 'Importar Vehículos',
  cancel: 'Cancelar',
  savedVehicles: 'Vehículos Guardados',
  activeBuildSpecs: 'Especificaciones Activas',

  telemetryTitle: 'Dyno y Telemetría en Vivo FH6',
  telemetrySubtitle: 'Datos UDP de Forza Horizon 6 en tiempo real, curvas de dyno, registro de ineficiencias y autocompletado.',
  statusDisconnected: 'Desconectado',
  statusConnecting: 'Conectando...',
  statusConnected: 'FH6 en Vivo',
  statusDemo: 'Sesión Demo Cargada',
  connectBridge: 'Conectar Puente Local',
  disconnect: 'Desconectar',
  loadDemoRun: 'Cargar Sesión Demo',
  clearSession: 'Limpiar Registro',
  recordLog: 'Registro de Conducción',
  recordingOn: 'Grabando ON',
  recordingOff: 'Grabando OFF',
  autofillCar: 'Autocompletar Auto Activo',
  autofillDone: 'Datos Completados',
  autofillHint: 'Completa Clase, Tracción, ICE/EV, Potencia, Par, Línea Roja, RPM Pico y Marchas desde UDP.',
  autofillManualNote: 'No enviado por FH6 UDP (manual): Nombre, Peso, % Peso Delantero, Compuesto, Suspensión y Piezas Bloqueadas.',
  dynoCurveTitle: 'Curva Dyno en Vivo (Potencia y Par vs RPM)',
  dynoCurveEmpty: 'Conecta FH6 Data Out o pulsa Cargar Sesión Demo para ver la curva de dyno a fondo.',
  peakPower: 'Potencia Pico',
  peakTorque: 'Par Pico',
  observedRedline: 'Línea Roja',
  observedGears: 'Marchas',
  liveCornersTitle: 'Telemetría 4 Ruedas y Suspensión',
  tireTempLabel: 'Temp',
  tireSlipLabel: 'Desliz.',
  suspTravelLabel: 'Recorrido',
  timelineTitle: 'Línea de Tiempo e Ineficiencias Detectadas',
  timelineEmpty: 'Activa Grabando ON al conducir o carga la Sesión Demo para visualizar velocidad, agarre y topes.',
  inefficienciesTitle: 'Ineficiencias de Manejo Detectadas',
  noInefficiencies: 'No se detectaron ineficiencias importantes en esta sesión.',
  sendToTroubleshooter: 'Enviar Problemas al Diagnóstico',
  setupGuideTitle: 'Guía Rápida del Puente Local FH6 UDP',
  downloadBridgeBtn: 'Descargar wheelman-udp-bridge.mjs',
  setupStep1Title: '1. Activa Salida de Datos en Forza Horizon 6',
  setupStep1Body: 'Ve a FH6 → Ajustes → HUD y Jugabilidad → Salida de datos → SÍ, IP: 127.0.0.1, Puerto: {port} (evita 5200–5300).',
  setupStep2Title: '2. Descarga el Script sin Dependencias',
  setupStep2Body: 'Pulsa Descargar para guardar wheelman-udp-bridge.mjs. Usa solo módulos nativos de Node.js (sin npm install).',
  setupStep3Title: '3. Ejecuta el Puente en la Terminal',
  setupStep3Body: 'Abre Descargas, escribe cmd en la barra de direcciones del Explorador, pulsa Enter y ejecuta: node wheelman-udp-bridge.mjs (Node.js 18+). Déjala abierta al conducir.',
  setupStep4Title: '4. Pulsa Conectar Puente Local y Conduce',
  setupStep4Body: 'Pulsa Conectar arriba, quita la pausa en FH6 y conduce. Verás al instante curvas dyno, temperaturas y fallos de agarre.',
  bridgeSecurityTitle: 'Protecciones Locales de Seguridad',
  bridgeSecurityBullets:
    'Enlace exclusivo a 127.0.0.1 (inaccesible desde Wi-Fi/internet) · Verifica origen del navegador · Flujo solo lectura · Cero paquetes externos · Valida tamaño de paquete Forza.',
  waitingForPacketsBanner:
    'Puente conectado — esperando paquetes UDP de FH6 en 127.0.0.1:{port}. Comprueba que Data Out esté en SÍ (IP: 127.0.0.1, Puerto: {port}) y conduce sin pausa.',
  pausedInMenuBanner:
    'FH6 detectado ({bytes}B) — el juego está en pausa o en menú. Reanuda y conduce para ver telemetría en vivo.',
  copyCommandBtn: 'Copiar Comando',
  xboxLoopbackTitle: 'Solución Loopback para App Xbox / Microsoft Store (PC)',
  xboxLoopbackBody:
    'Los jugadores de Steam pueden omitir esto. En la versión Xbox App / MS Store, Windows bloquea paquetes a 127.0.0.1 por defecto. Ejecuta una vez este comando nativo en PowerShell (como Administrador), sin descargar nada externo:',

  ineffUndersteer: 'Subviraje en Curva',
  ineffWheelspin: 'Patinaje / Sobreviraje al Salir',
  ineffBrakeLockup: 'Bloqueo de Frenos',
  ineffBottomingOut: 'Tope de Suspensión',
  ineffShiftTiming: 'Corte / Cambio Tardío',

  settingsTitle: 'Ajustes y Seguridad',
  settingsSubtitle: 'Configura idioma, unidades de medida, puertos locales de telemetría y copias de seguridad.',
  languageSectionTitle: 'Idioma de la Interfaz',
  languageSectionDesc: 'Elige entre los 6 idiomas principales de la comunidad de Forza Horizon 6.',
  unitsSectionTitle: 'Unidades de Medida',
  unitsSectionDesc: 'Sincronizado al instante con la barra superior en todos los deslizadores, esquemas y hojas.',
  imperialLabel: 'Imperial (IMP)',
  imperialDesc: 'PSI · lb/in · in · lbs · MPH · HP · lb-ft · °F',
  metricLabel: 'Métrico (MET)',
  metricDesc: 'BAR · N/mm · cm · kg · KM/H · kW · Nm · °C',
  bridgeSectionTitle: 'Puertos Locales del Puente FH6',
  bridgeSectionDesc: 'Restringido estrictamente a 127.0.0.1 / localhost. Las direcciones remotas están bloqueadas.',
  udpPortLabel: 'Puerto UDP Data Out FH6',
  wsPortLabel: 'Puerto WebSocket Local',
  loopbackNotice: 'Bloqueado en loopback (127.0.0.1) — WheelMan Lab nunca abre conexiones hacia servidores externos.',
  reservedPortWarning:
    'Forza reserva los puertos 5200–5300 internamente, lo que puede bloquear Data Out. Usa el puerto 9995.',
  useSafePortsBtn: 'Usar Puertos Seguros (9995 / 9996)',
  backupSectionTitle: 'Datos del Garaje y Copias',
  backupSectionDesc: 'Tus reglajes se guardan en privado en localStorage. Exporta copias cuando quieras.',
  resetDefaultsBtn: 'Restaurar Garaje Inicial',
  resetDefaultsConfirm: 'Haz clic de nuevo para confirmar el reinicio',
  securityOverviewTitle: 'Privacidad y Superficie Mínima',
  securityOverviewBody:
    'WheelMan Lab funciona 100% en tu navegador sin cuentas, sin cookies de rastreo ni bases de datos remotas, con validación estricta en importaciones y telemetría solo local.',

  telemetryHandoffBanner: 'Síntomas preseleccionados desde Telemetría en Vivo — revisa las soluciones recomendadas.',

  previewFh6Sheet: 'Vista Previa Hoja FH6',
  unsavedPreviewBanner: 'Vista previa sin guardar — tu reglaje guardado en Estudio no se ha sobrescrito.',
  sheetBoundsHintNote: 'Los % estiman la posición del deslizador. Introduce límites Mín/Máx exactos en Garaje para calibrar valores exactos.',
  inputDeviceSectionTitle: 'Dispositivo de Conducción',
  inputDeviceSectionDesc: 'Adapta los consejos de conducción base a mando (gatillos cortos) o volante FFB 900° y pedales.',
  inputControllerLabel: 'Mando',
  inputControllerDesc: 'Filtro de dirección sensible a velocidad y modulación progresiva en gatillos.',
  inputWheelLabel: 'Volante y Pedales',
  inputWheelDesc: 'Dirección 1:1 directa, feedback de agarre FFB y trail-braking progresivo.',
  saveDynoRun: 'Guardar Prueba Dyno',
  dynoRunSaved: 'Prueba Guardada',
  dynoHistoryTitle: 'Historial Dyno Guardado',
  dynoHistoryEmpty: 'Guarda hasta 5 lanzadas de este auto para superponer curvas entre mejoras.',
  dynoOverlayActive: 'Superpuesta',
  dynoCompareAction: 'Superponer',
  dynoClearOverlay: 'Ocultar Curva',
  autofillReviewBannerTitle: 'Datos completados desde UDP — revisa los campos manuales',
  autofillReviewGarageBtn: 'Revisar Campos Manuales en Garaje',
  garageAutofillBannerTitle: 'Autocompletado desde FH6 UDP — verifica los campos manuales resaltados',
  garageAutofillBannerBody: 'La telemetría FH6 no envía Nombre, Peso, % Peso Delantero, Compuesto, Suspensión, Piezas Bloqueadas ni límites exactos.',
  garageMarkVerifiedBtn: 'Marcar como Verificado',
  manualFieldTag: 'Manual',
  tipSaveCheckpoint: 'Guarda tu reglaje actual como punto de control para comparar o revertir.',
  tipQuickSheet: 'Abre la hoja lista para copiar con las 9 pestañas de FH6 en orden exacto.',
  tipShareCode: 'Crea un código WML1 sin servidor y enlace compartible, o importa uno.',
  tipViewMode: 'Cambia entre guía Simple, telemetría física Pro y Nota Global.',
  tipUnits: 'Cambia todos los deslizadores, gráficos y hojas entre Imperial y Métrico.',
  tipConnectBridge: 'Conecta con tu puente local Node UDP en 127.0.0.1 para recibir FH6 en vivo.',
  tipLoadDemo: 'Carga una sesión dyno de ejemplo para probar las herramientas sin abrir FH6.',
  tipRecording: 'Activa o pausa el registro de paquetes en vivo en la curva dyno y línea de tiempo.',
  tipClearSession: 'Limpia el búfer actual del dyno (las pruebas guardadas permanecen intactas).',
  tipAutofillCar: 'Rellena Clase, Tracción, ICE/EV, Potencia, Par, Línea Roja y Marchas desde UDP.',
  tipSaveDynoRun: 'Guarda esta lanzada en el historial del auto (máx. 5) para superponer curvas.',
  tipSendTroubleshooter: 'Envía los fallos detectados directamente al Diagnóstico preseleccionados.',
  tipPreviewBaselineSheet: 'Muestra esta base en formato Hoja FH6 para probarla sin sobrescribir Estudio.',
  tipApplyBaseline: 'Aplica este reglaje base directamente a tu auto activo en Estudio.',
  tipNewCar: 'Crea un nuevo perfil personalizado en tu garaje local.',
  tipImportCode: 'Importa un código WML1 o enlace compartido a tu garaje.',
  tipExportGarage: 'Descarga una copia JSON local con todos tus autos e historial dyno.',
  tipImportGarage: 'Restaura o combina vehículos desde un archivo JSON guardado.',
  tipCopySheetText: 'Copia las 9 pestañas de FH6 y el código WML1 al portapapeles.',
  tipPrintSheet: 'Abre el diálogo de impresión para imprimir o guardar en PDF.',

  trackLengthLabel: 'Longitud de Circuito y Desarrollo',
  upgradeTiersHeading: 'Niveles de Mejora Forza Instalados',
  upgradeTiersSub: 'Refleja las reglas exactas de FH6 (Transmisión Deportiva solo desbloquea Relación Final; Dif. Deportivo excluye Balance Central AWD).',
  customBoundsHeading: 'Límites Exactos Mín/Máx de FH6',
  customBoundsSub: 'Calibración opcional agrupada en el orden exacto de FH6 para evitar diferencias en altura o carga aerodinámica.',
  enableExactBounds: 'Usar Límites Exactos FH6',
  autoBackupNote: 'Al aplicar se guarda automáticamente un respaldo previo para deshacer en un clic.',
  undoLastChangeBtn: 'Deshacer Último Cambio',
  recentChangesTitle: 'Cambios Aplicados Recientes',
  recentChangesEmpty: 'Aún no hay cambios registrados de Base o Diagnóstico en este auto.',
  dynoGearMatchedBadge: 'Marchas Ajustadas al Dyno',
  nodeDisclaimerTitle: 'Dyno Vivo Requiere Node.js 18+ y Puente Local (Opcional)',
  nodeDisclaimerBody: 'Los navegadores bloquean UDP por seguridad, por lo que Dyno Vivo usa un pequeño script local de Node.js en tu PC. Garaje, Base, Estudio y Diagnóstico funcionan sin conexión y sin descargas.',
  downloadNodeBtn: 'Descargar Node.js 18+ LTS',
  saveSessionBtn: 'Guardar Sesión',
  sessionSaved: 'Sesión Guardada',
  savedSessionsTitle: 'Sesiones de Conducción Guardadas',
  savedSessionsEmpty: 'Guarda hasta 5 sesiones por auto para superponer trazas, comparar alertas y ver cambios exactos de reglaje.',
  compareSessionsTitle: 'Comparar Sesiones (A vs. B)',
  tuneDiffBetweenRuns: 'Cambios de Reglaje entre Sesión A y B',
  tuneIdenticalNote: 'Reglajes idénticos registrados en ambas sesiones.',
  tipSaveSession: 'Guarda esta línea de tiempo, alertas y copia del reglaje activo (hasta 5 por auto) para comparar A/B.',

  browseCatalogBtn: 'Explorar Catálogo FH6',
  tipBrowseCatalog: 'Busca entre 90 autos verificados de serie de FH6 (incluida Clase R), tus plantillas o paquetes JSON.',
  saveAsTemplateBtn: 'Guardar Plantilla',
  tipSaveTemplate: 'Guarda las especificaciones y límites exactos de FH6 de este auto en tu biblioteca personal.',
  templateSavedLabel: 'Plantilla Guardada',
  bodyStyleLabel: 'Carrocería',
  catalogModalTitle: 'Catálogo FH6 y Plantillas Personales',
  catalogModalSubtitle: 'Perfiles verificados 100% sin conexión, plantillas personales e importación segura de paquetes JSON.',
  catalogSearchPlaceholder: 'Buscar marca, modelo o año (ej. Integra, Valkyrie, 787B, GT-R)...',
  catalogMyTemplates: 'Mis Plantillas',
  catalogImportedPacks: 'Paquetes Importados',
  catalogAccuracyNote: 'El catálogo integrado solo guarda especificaciones de serie verificadas; los límites Mín/Máx tras mejoras son calibración opcional guardada en Mis Plantillas.',
  catalogAddToGarage: 'Añadir al Garaje',
  catalogImportPackBtn: 'Importar Paquete (.json)',
  catalogExportTemplatesBtn: 'Exportar Plantillas (.json)',
};

const de: TranslationDict = {
  navStudio: 'Studio',
  navBaseline: 'Basis',
  navTroubleshooter: 'Diagnose',
  navTelemetry: 'Live-Dyno',
  navComparison: 'Vergleich',
  navGarage: 'Garage',
  navSettings: 'Optionen',

  saveCheckpoint: 'Stand sichern',
  checkpointSaved: 'Gesichert',
  vehicle: 'Fahrzeug',
  discipline: 'Disziplin',
  modeSimple: 'Einfach',
  modePro: 'Pro',
  modeRating: 'Gesamtwert',
  quickCopySheet: 'FH6-Blatt',
  shareTuneCode: 'Teilen',

  sheetTitle: 'FH6-Schnellübersicht (Alle 9 Tabs)',
  sheetSubtitle: 'Alle Forza Horizon 6 Tuning-Werte in exakter Spiel-Reihenfolge.',
  copyPlainText: 'Als Text kopieren',
  copied: 'Kopiert',
  printSheet: 'Drucken / PDF',
  close: 'Schließen',
  lockedInCarSetup: 'Im Setup gesperrt',
  stockPartLocked: 'Serie / Nicht einstellbar',

  shareTitle: 'WheelMan Lab Tuning-Code',
  shareSubtitle: 'Serverlose WML1-Codes und teilbare Direktlinks mit einem Klick.',
  exportCodeTab: 'Aktives Auto teilen',
  importCodeTab: 'Code importieren',
  copyCode: 'Code kopieren',
  copyShareLink: 'Link kopieren',
  linkCopied: 'Link kopiert',
  codeCopied: 'Code kopiert',
  pasteCodeLabel: 'WML1-Code oder Share-Link einfügen',
  pasteCodePlaceholder: 'WML1-...',
  importIntoGarage: 'Zur Garage hinzufügen',
  shareSecurityNote:
    '100 % serverlos: Das Setup steckt direkt im Code. Importe werden strikt geprüft, begrenzt und überschreiben keine vorhandenen Autos.',
  sharedTuneBannerTitle: 'Geteilter Tuning-Link erkannt',
  sharedTuneBannerAction: 'Zur Garage hinzufügen',
  dismiss: 'Verwerfen',

  garageTitle: 'Fahrzeug-Setup & Lokale Garage',
  garageSubtitle: 'Universelles FH6-Profil für alle Autos, Swaps, EVs und gesperrte Teile. Lokal im Browser gespeichert.',
  newCustomCar: 'Neues Fahrzeug',
  exportGarageJson: 'Garage exportieren (.json)',
  importJson: 'JSON importieren',
  importTuneCode: 'Code laden',
  importModeTitle: 'Importmodus wählen',
  importModeSubtitle: 'Wähle, ob Fahrzeuge ergänzt oder die bestehende Garage ersetzt werden soll.',
  importMergeLabel: 'Mit Garage zusammenführen (Empfohlen)',
  importMergeDesc: 'Behält bestehende Fahrzeuge und vergibt neue IDs für importierte Setups.',
  importReplaceLabel: 'Gesamte Garage ersetzen',
  importReplaceDesc: 'Ersetzt alle aktuell gespeicherten Fahrzeuge durch diese Datei.',
  confirmImport: 'Import starten',
  cancel: 'Abbrechen',
  savedVehicles: 'Gespeicherte Fahrzeuge',
  activeBuildSpecs: 'Aktive Fahrzeugdaten',

  telemetryTitle: 'Live FH6 Dyno & Telemetrie',
  telemetrySubtitle: 'Echtzeit-FH6-UDP-Daten, Leistungsdiagramm, Ineffizienz-Log und automatische Fahrzeugdaten-Übernahme.',
  statusDisconnected: 'Getrennt',
  statusConnecting: 'Verbinde...',
  statusConnected: 'FH6 Live-Stream',
  statusDemo: 'Demo-Lauf geladen',
  connectBridge: 'Lokale Bridge verbinden',
  disconnect: 'Trennen',
  loadDemoRun: 'Demo-Lauf laden',
  clearSession: 'Log leeren',
  recordLog: 'Fahr-Log',
  recordingOn: 'Aufnahme EIN',
  recordingOff: 'Aufnahme AUS',
  autofillCar: 'Aktives Auto ausfüllen',
  autofillDone: 'Daten übernommen',
  autofillHint: 'Übernimmt Klasse, Antrieb, ICE/EV, Spitzenleistung, Drehmoment, Drehzahlgrenze, Peak-RPM und Gänge aus UDP.',
  autofillManualNote: 'Nicht im FH6-UDP (manuell): Name, Gewicht, Gewichtsverteilung %, Reifenmischung, Fahrwerkstyp, gesperrte Teile.',
  dynoCurveTitle: 'Live-Leistungsprüfstand (Leistung & Drehmoment)',
  dynoCurveEmpty: 'FH6 Data Out verbinden oder Demo-Lauf laden, um eine Vollgas-Dyno-Kurve aufzuzeichnen.',
  peakPower: 'Max. Leistung',
  peakTorque: 'Max. Drehmoment',
  observedRedline: 'Begrenzer',
  observedGears: 'Gänge erkannt',
  liveCornersTitle: '4-Rad Reifen- & Fahrwerkstelemetrie',
  tireTempLabel: 'Temp',
  tireSlipLabel: 'Schlupf',
  suspTravelLabel: 'Federweg',
  timelineTitle: 'Fahrtverlauf & Ineffizienz-Marker',
  timelineEmpty: 'Aktiviere Aufnahme EIN beim Fahren oder lade den Demo-Lauf für Speed-, Schlupf- und Federweg-Analyse.',
  inefficienciesTitle: 'Erkannte Fahrwerks-Engpässe',
  noInefficiencies: 'Keine größeren Ineffizienzen in der aktuellen Sitzung erkannt.',
  sendToTroubleshooter: 'Erkannte Probleme an Diagnose senden',
  setupGuideTitle: 'Lokale FH6 UDP-Bridge Einrichtung',
  downloadBridgeBtn: 'wheelman-udp-bridge.mjs herunterladen',
  setupStep1Title: '1. Data Out in Forza Horizon 6 aktivieren',
  setupStep1Body: 'FH6 → Einstellungen → HUD & Gameplay → Datenausgabe → EIN, IP: 127.0.0.1, Port: {port} (5200–5300 vermeiden).',
  setupStep2Title: '2. Abhängigkeitsfreies Skript speichern',
  setupStep2Body: 'Oben klicken, um wheelman-udp-bridge.mjs zu speichern. Nutzt nur Node.js-Bordmittel (kein npm install).',
  setupStep3Title: '3. Lokale Bridge im Terminal starten',
  setupStep3Body: 'Downloads-Ordner öffnen, in der Adressleiste cmd eingeben + Enter, dann: node wheelman-udp-bridge.mjs (Node.js 18+). Fenster offen lassen.',
  setupStep4Title: '4. „Lokale Bridge verbinden“ klicken & fahren',
  setupStep4Body: 'Oben verbinden, Pause in FH6 beenden und losfahren. Dyno-Kurve, Reifentemperaturen und Fehlerquellen erscheinen live.',
  bridgeSecurityTitle: 'Gehärtete Lokal-Sicherheitsmaßnahmen',
  bridgeSecurityBullets:
    'Bindet strikt an 127.0.0.1 (nicht über WLAN/Internet erreichbar) · Prüft Browser-Origin · Nur-Lese-Datenstrom · Keine Drittpakete · Prüft Forza-Paketgröße.',
  waitingForPacketsBanner:
    'Bridge verbunden — warte auf FH6-UDP-Pakete an 127.0.0.1:{port}. Prüfe, ob Data Out auf EIN steht (IP: 127.0.0.1, Port: {port}) und du aktiv fährst.',
  pausedInMenuBanner:
    'FH6 erkannt ({bytes}B) — Spiel pausiert oder im Menü. Pause beenden und fahren für Live-Telemetrie.',
  copyCommandBtn: 'Befehl kopieren',
  xboxLoopbackTitle: 'Xbox App / Microsoft Store (PC) Loopback-Fix',
  xboxLoopbackBody:
    'Steam-Spieler können dies überspringen. Bei der Xbox-App/MS-Store-Version blockiert Windows standardmäßig 127.0.0.1-Pakete. Führe diesen Windows-Befehl einmalig in PowerShell (als Administrator) aus — ohne Zusatztools:',

  ineffUndersteer: 'Kurven-Untersteuern',
  ineffWheelspin: 'Durchdrehen / Übersteuern am Ausgang',
  ineffBrakeLockup: 'Bremsblockieren',
  ineffBottomingOut: 'Durchschlagen der Federung',
  ineffShiftTiming: 'Drehzahlbegrenzer / Schaltpunkt',

  settingsTitle: 'Einstellungen & Sicherheit',
  settingsSubtitle: 'Sprache, Einheiten, lokale Bridge-Ports und Garagen-Backups verwalten.',
  languageSectionTitle: 'Anzeigesprache',
  languageSectionDesc: 'Wähle aus den 6 wichtigsten Sprachen der Forza Horizon 6 Community.',
  unitsSectionTitle: 'Maßeinheiten',
  unitsSectionDesc: 'Wird sofort mit der Werkzeugleiste synchronisiert (alle Regler, Diagramme und Blätter).',
  imperialLabel: 'Imperial (IMP)',
  imperialDesc: 'PSI · lb/in · in · lbs · MPH · HP · lb-ft · °F',
  metricLabel: 'Metrisch (MET)',
  metricDesc: 'BAR · N/mm · cm · kg · KM/H · kW · Nm · °C',
  bridgeSectionTitle: 'Lokale FH6 Telemetrie-Ports',
  bridgeSectionDesc: 'Strikt auf 127.0.0.1 / localhost beschränkt. Externe URLs werden blockiert.',
  udpPortLabel: 'FH6 Data Out UDP-Port',
  wsPortLabel: 'Lokaler WebSocket-Port',
  loopbackNotice: 'Auf Loopback (127.0.0.1) gesperrt — WheelMan Lab verbindet sich niemals mit externen Telemetrie-Servern.',
  reservedPortWarning:
    'Forza reserviert intern die Ports 5200–5300, was Data Out blockieren kann. Nutze stattdessen Port 9995.',
  useSafePortsBtn: 'Sichere Standards nutzen (9995 / 9996)',
  backupSectionTitle: 'Garagendaten & Backup',
  backupSectionDesc: 'Alle Setups bleiben privat im lokalen Browser-Speicher.',
  resetDefaultsBtn: 'Auf Start-Presets zurücksetzen',
  resetDefaultsConfirm: 'Erneut klicken zum Bestätigen',
  securityOverviewTitle: 'Datenschutz & Minimale Angriffsfläche',
  securityOverviewBody:
    'WheelMan Lab läuft 100 % lokal im Browser ohne Konten, Tracking-Cookies oder externe Datenbanken, mit strikter Importprüfung und rein lokaler UDP-Telemetrie.',

  telemetryHandoffBanner: 'Aus der Live-Telemetrie übernommen — prüfe die priorisierten Lösungen unten.',

  previewFh6Sheet: 'FH6-Blatt Vorschau',
  unsavedPreviewBanner: 'Ungespeicherte Basis-Vorschau — dein gespeichertes Studio-Setup bleibt unverändert.',
  sheetBoundsHintNote: 'Regler-% schätzen die Spielposition. Gib exakte FH6 Min/Max-Grenzen in der Garage ein für genaue Werte.',
  inputDeviceSectionTitle: 'Eingabegerät',
  inputDeviceSectionDesc: 'Passt die Fahrstrategie der Basis-Setups an Controller-Filter oder 900°-FFB-Lenkrad & Pedale an.',
  inputControllerLabel: 'Controller',
  inputControllerDesc: 'Geschwindigkeitsabhängige Lenkhilfe & feine Trigger-Dosierung.',
  inputWheelLabel: 'Lenkrad & Pedale',
  inputWheelDesc: 'Direkte 1:1-Lenkung, FFB-Grip-Feedback & progressives Trail-Braking.',
  saveDynoRun: 'Dyno-Lauf sichern',
  dynoRunSaved: 'Lauf gesichert',
  dynoHistoryTitle: 'Gespeicherte Dyno-Läufe',
  dynoHistoryEmpty: 'Speichere bis zu 5 Läufe dieses Fahrzeugs zum direkten Kurven-Vergleich.',
  dynoOverlayActive: 'Überlagert',
  dynoCompareAction: 'Vergleichen',
  dynoClearOverlay: 'Overlay aus',
  autofillReviewBannerTitle: 'Per UDP ausgefüllt — manuelle Felder bitte noch prüfen',
  autofillReviewGarageBtn: 'Manuelle Felder in Garage prüfen',
  garageAutofillBannerTitle: 'Aus FH6-UDP ausgefüllt — prüfe die markierten manuellen Felder',
  garageAutofillBannerBody: 'FH6-Telemetrie sendet weder Fahrzeugname, Gewicht, Gewichtsverteilung %, Reifen, Fahrwerkstyp noch gesperrte Teile oder Slider-Grenzen.',
  garageMarkVerifiedBtn: 'Als geprüft markieren',
  manualFieldTag: 'Manuell',
  tipSaveCheckpoint: 'Speichert dein aktuelles Setup als Kontrollpunkt für Vorher/Nachher-Vergleiche.',
  tipQuickSheet: 'Öffnet alle 9 FH6-Tuning-Tabs in exakter Spiel-Reihenfolge zum Abschreiben.',
  tipShareCode: 'Erstellt einen serverlosen WML1-Code & Share-Link oder importiert einen.',
  tipViewMode: 'Wechselt zwischen Einfach, Pro-Physikdaten und Gesamtbewertung.',
  tipUnits: 'Schaltet alle Regler, Dyno-Graphen und Blätter zwischen Imperial und Metrisch um.',
  tipConnectBridge: 'Verbindet mit deiner lokalen 127.0.0.1 Node-UDP-Bridge für Live-Telemetrie.',
  tipLoadDemo: 'Lädt eine realistische Beispiel-Messung zum Testen ohne laufendes FH6.',
  tipRecording: 'Schaltet die Aufzeichnung eingehender Live-Daten in Dyno & Zeitachse um.',
  tipClearSession: 'Leert den aktiven Live-Puffer (gespeicherte Dyno-Läufe bleiben erhalten).',
  tipAutofillCar: 'Übernimmt Klasse, Antrieb, ICE/EV, PS, Drehmoment, Begrenzer und Gänge aus UDP.',
  tipSaveDynoRun: 'Speichert diesen Dyno-Lauf in der Fahrzeughistorie (max. 5) für Overlays.',
  tipSendTroubleshooter: 'Sendet erkannte Fahrwerksprobleme vorausgewählt an die Diagnose.',
  tipPreviewBaselineSheet: 'Zeigt die berechnete Basis als FH6-Blatt ohne dein Studio-Setup zu überschreiben.',
  tipApplyBaseline: 'Übernimmt die berechnete Basis direkt für das aktive Fahrzeug im Studio.',
  tipNewCar: 'Erstellt ein neues individuelles Fahrzeugprofil in deiner lokalen Garage.',
  tipImportCode: 'Importiert einen WML1-Tuning-Code oder Share-Link in deine Garage.',
  tipExportGarage: 'Lädt ein lokales JSON-Backup aller Fahrzeuge und Dyno-Läufe herunter.',
  tipImportGarage: 'Stellt Fahrzeuge aus einem WheelMan Lab JSON-Backup wieder her.',
  tipCopySheetText: 'Kopiert alle 9 FH6-Tabs samt WML1-Code in die Zwischenablage.',
  tipPrintSheet: 'Öffnet den Druckdialog zum Drucken oder Speichern als PDF.',

  trackLengthLabel: 'Streckenlänge & Übersetzung',
  upgradeTiersHeading: 'Installierte Forza-Upgrade-Stufen',
  upgradeTiersSub: 'Bildet exakte FH6-Freischaltungen ab (Sport-Getriebe nur Achsübersetzung; Sport-Diff ohne AWD-Mittenverteilung).',
  customBoundsHeading: 'Exakte FH6 Slider Min/Max-Grenzen',
  customBoundsSub: 'Optionale Kalibrierung in exakter FH6-Menüreihenfolge, um Fahrzeughöhen- oder Abtriebs-Abweichungen auszuschließen.',
  enableExactBounds: 'Exakte FH6-Grenzen nutzen',
  autoBackupNote: 'Vor dem Übernehmen wird automatisch ein Backup-Kontrollpunkt für 1-Klick-Rückgängig gesichert.',
  undoLastChangeBtn: 'Letzte Änderung rückgängig',
  recentChangesTitle: 'Zuletzt übernommene Änderungen',
  recentChangesEmpty: 'Noch keine Basis- oder Diagnose-Änderungen für dieses Fahrzeug gespeichert.',
  dynoGearMatchedBadge: 'Dyno-angepasste Gänge',
  nodeDisclaimerTitle: 'Live-Dyno benötigt Node.js 18+ & lokale Bridge (Optional)',
  nodeDisclaimerBody: 'Browser blockieren rohe UDP-Sockets aus Sicherheitsgründen; daher nutzt Live-Dyno ein kleines lokales Node.js-Skript auf deinem PC. Garage, Basis, Studio und Diagnose funktionieren offline ohne Downloads.',
  downloadNodeBtn: 'Node.js 18+ LTS herunterladen',
  saveSessionBtn: 'Sitzung sichern',
  sessionSaved: 'Gesichert',
  savedSessionsTitle: 'Gespeicherte Fahrsitzungen',
  savedSessionsEmpty: 'Speichere bis zu 5 Sitzungen pro Auto für Kurven-Overlays, Fehler-Deltas und exakte Setup-Diffs.',
  compareSessionsTitle: 'Fahrsitzungen vergleichen (A vs. B)',
  tuneDiffBetweenRuns: 'Setup-Änderungen zwischen Sitzung A & B',
  tuneIdenticalNote: 'Beide Sitzungen verwendeten identische Setup-Werte.',
  tipSaveSession: 'Speichert Zeitachse, Fehleranzahl und aktives Setup (max. 5 pro Auto) für den A/B-Vergleich.',

  browseCatalogBtn: 'FH6-Katalog durchsuchen',
  tipBrowseCatalog: 'Durchsuche 90 verifizierte Serien-FH6-Fahrzeuge (inkl. R-Klasse), eigene Vorlagen oder JSON-Pakete.',
  saveAsTemplateBtn: 'Als Vorlage sichern',
  tipSaveTemplate: 'Speichert Fahrzeugdaten und exakte FH6-Reglergrenzen in deiner persönlichen Vorlagen-Bibliothek.',
  templateSavedLabel: 'Vorlage gesichert',
  bodyStyleLabel: 'Karosserie',
  catalogModalTitle: 'FH6-Fahrzeugkatalog & Eigene Vorlagen',
  catalogModalSubtitle: '100 % offline verifizierte Serienprofile, eigene Vorlagen und gehärteter JSON-Paketimport.',
  catalogSearchPlaceholder: 'Marke, Modell oder Baujahr suchen (z. B. Integra, Valkyrie, 787B, GT-R)...',
  catalogMyTemplates: 'Meine Vorlagen',
  catalogImportedPacks: 'Importierte Pakete',
  catalogAccuracyNote: 'Der integrierte Katalog enthält nur verifizierte Seriendaten; getunte Min/Max-Reglergrenzen bleiben optionale Kalibrierung (gespeichert in Meine Vorlagen).',
  catalogAddToGarage: 'Zur Garage hinzufügen',
  catalogImportPackBtn: 'Katalog-Paket importieren (.json)',
  catalogExportTemplatesBtn: 'Vorlagen exportieren (.json)',
};

const fr: TranslationDict = {
  navStudio: 'Studio',
  navBaseline: 'Base',
  navTroubleshooter: 'Diagnostic',
  navTelemetry: 'Dyno Live',
  navComparison: 'Comparer',
  navGarage: 'Garage',
  navSettings: 'Options',

  saveCheckpoint: 'Sauver Point',
  checkpointSaved: 'Point Sauvé',
  vehicle: 'Véhicule',
  discipline: 'Discipline',
  modeSimple: 'Simple',
  modePro: 'Pro',
  modeRating: 'Note Globale',
  quickCopySheet: 'Fiche FH6',
  shareTuneCode: 'Partager',

  sheetTitle: 'Fiche Rapide de Réglages FH6',
  sheetSubtitle: 'Les 9 onglets de Forza Horizon 6 dans l’ordre exact des curseurs du jeu.',
  copyPlainText: 'Copier en Texte',
  copied: 'Copié',
  printSheet: 'Imprimer / PDF',
  close: 'Fermer',
  lockedInCarSetup: 'Verrouillé dans le Garage',
  stockPartLocked: 'Origine / Non réglable',

  shareTitle: 'Code de Réglage WheelMan Lab',
  shareSubtitle: 'Codes WML1 autonomes sans serveur et liens de partage en un clic.',
  exportCodeTab: 'Partager la Voiture',
  importCodeTab: 'Importer un Code',
  copyCode: 'Copier le Code',
  copyShareLink: 'Copier le Lien',
  linkCopied: 'Lien Copié',
  codeCopied: 'Code Copié',
  pasteCodeLabel: 'Collez un code WML1- ou un lien partagé',
  pasteCodePlaceholder: 'WML1-...',
  importIntoGarage: 'Ajouter au Garage',
  shareSecurityNote:
    '100 % sans serveur : le réglage est contenu dans le code. Les imports sont validés et bornés FH6 sans écraser vos véhicules.',
  sharedTuneBannerTitle: 'Lien de réglage partagé détecté',
  sharedTuneBannerAction: 'Ajouter au Garage',
  dismiss: 'Ignorer',

  garageTitle: 'Configuration & Garage Local',
  garageSubtitle: 'Profil universel FH6 pour toutes voitures, swaps, EV et pièces verrouillées. Sauvegarde locale auto.',
  newCustomCar: 'Nouvelle Voiture',
  exportGarageJson: 'Exporter Garage (.json)',
  importJson: 'Importer JSON',
  importTuneCode: 'Importer Code',
  importModeTitle: 'Choisir le Mode d’Import',
  importModeSubtitle: 'Ajoutez ces véhicules à votre garage existant ou remplacez tout le garage.',
  importMergeLabel: 'Fusionner avec Mon Garage (Recommandé)',
  importMergeDesc: 'Conserve vos véhicules existants et ajoute les imports avec de nouveaux IDs.',
  importReplaceLabel: 'Remplacer Tout le Garage',
  importReplaceDesc: 'Remplace vos véhicules enregistrés actuels par ce fichier de sauvegarde.',
  confirmImport: 'Importer les Véhicules',
  cancel: 'Annuler',
  savedVehicles: 'Véhicules Enregistrés',
  activeBuildSpecs: 'Spécifications Actives',

  telemetryTitle: 'Dyno & Télémétrie Live FH6',
  telemetrySubtitle: 'Télémétrie UDP Forza Horizon 6 en temps réel, courbes dyno, journal d’inefficacités et remplissage auto.',
  statusDisconnected: 'Déconnecté',
  statusConnecting: 'Connexion...',
  statusConnected: 'Flux FH6 Actif',
  statusDemo: 'Session Démo Chargée',
  connectBridge: 'Connecter le Pont Local',
  disconnect: 'Déconnecter',
  loadDemoRun: 'Charger Démo',
  clearSession: 'Effacer Journal',
  recordLog: 'Journal de Conduite',
  recordingOn: 'Enregistrement ON',
  recordingOff: 'Enregistrement OFF',
  autofillCar: 'Remplir Voiture Active',
  autofillDone: 'Specs Remplies',
  autofillHint: 'Remplit Classe, Transmission, ICE/EV, Puissance Max, Couple Max, Zone Rouge, Régime Pic et Rapports depuis UDP.',
  autofillManualNote: 'Absent du flux FH6 UDP (manuel) : Nom, Poids, % Avant, Pneus, Suspension et Verrous de Pièces.',
  dynoCurveTitle: 'Banc Dyno Live (Puissance & Couple vs Tr/min)',
  dynoCurveEmpty: 'Connectez FH6 Data Out ou cliquez sur Charger Démo pour tracer une courbe pleine charge.',
  peakPower: 'Puissance Pic',
  peakTorque: 'Couple Pic',
  observedRedline: 'Zone Rouge',
  observedGears: 'Rapports Vus',
  liveCornersTitle: 'Télémétrie 4 Roues & Suspension',
  tireTempLabel: 'Temp',
  tireSlipLabel: 'Glisse',
  suspTravelLabel: 'Débatt.',
  timelineTitle: 'Chronologie & Marqueurs d’Inefficacité',
  timelineEmpty: 'Activez Enregistrement ON en roulant ou chargez la Démo pour analyser vitesse, glisse et butées.',
  inefficienciesTitle: 'Inefficacités Détectées',
  noInefficiencies: 'Aucune inefficacité majeure détectée sur cette session.',
  sendToTroubleshooter: 'Envoyer au Diagnostic',
  setupGuideTitle: 'Guide Rapide du Pont Local FH6 UDP',
  downloadBridgeBtn: 'Télécharger wheelman-udp-bridge.mjs',
  setupStep1Title: '1. Activez Data Out dans Forza Horizon 6',
  setupStep1Body: 'FH6 → Paramètres → ATH et Jouabilité → Sortie de données → OUI, IP : 127.0.0.1, Port : {port} (évitez 5200–5300).',
  setupStep2Title: '2. Téléchargez le Script Sans Dépendance',
  setupStep2Body: 'Cliquez ci-dessus pour enregistrer wheelman-udp-bridge.mjs. Modules natifs Node.js uniquement (zéro npm install).',
  setupStep3Title: '3. Lancez le Pont Local dans le Terminal',
  setupStep3Body: 'Ouvrez Téléchargements, tapez cmd dans la barre d’adresse + Entrée, puis lancez : node wheelman-udp-bridge.mjs (Node.js 18+). Gardez la fenêtre ouverte.',
  setupStep4Title: '4. Cliquez sur Connecter le Pont Local et Roulez',
  setupStep4Body: 'Connectez-vous ci-dessus, quittez la pause dans FH6 et roulez. Dyno, températures et pertes d’adhérence s’affichent en direct.',
  bridgeSecurityTitle: 'Protections Locales Renforcées',
  bridgeSecurityBullets:
    'Écoute strictement sur 127.0.0.1 (inaccessible depuis Wi-Fi/internet) · Vérifie l’origine du navigateur · Flux lecture seule · Zéro dépendance externe · Validation stricte des paquets Forza.',
  waitingForPacketsBanner:
    'Pont connecté — en attente des paquets UDP FH6 sur 127.0.0.1:{port}. Vérifiez que Data Out est sur OUI (IP : 127.0.0.1, Port : {port}) et roulez hors pause.',
  pausedInMenuBanner:
    'FH6 détecté ({bytes}B) — jeu en pause ou dans un menu. Reprenez la route pour diffuser la télémétrie en direct.',
  copyCommandBtn: 'Copier la Commande',
  xboxLoopbackTitle: 'Correctif Loopback Xbox App / Microsoft Store (PC)',
  xboxLoopbackBody:
    'Inutile sur Steam. Sur Xbox App / Microsoft Store, Windows bloque 127.0.0.1 par défaut. Exécutez une fois cette commande Windows native dans PowerShell (Administrateur), sans téléchargement externe :',

  ineffUndersteer: 'Sous-Virage en Courbe',
  ineffWheelspin: 'Patinage / Survire en Sortie',
  ineffBrakeLockup: 'Blocage des Freins',
  ineffBottomingOut: 'Talonnement Suspension',
  ineffShiftTiming: 'Rupteur / Passage de Rapport',

  settingsTitle: 'Paramètres & Sécurité',
  settingsSubtitle: 'Configurez la langue, les unités, les ports locaux de télémétrie et les sauvegardes.',
  languageSectionTitle: 'Langue d’Affichage',
  languageSectionDesc: 'Choisissez parmi les 6 langues principales de la communauté Forza Horizon 6.',
  unitsSectionTitle: 'Unités de Mesure',
  unitsSectionDesc: 'Synchronisé instantanément avec la barre d’outils sur tous les curseurs, schémas et fiches.',
  imperialLabel: 'Impérial (IMP)',
  imperialDesc: 'PSI · lb/in · in · lbs · MPH · HP · lb-ft · °F',
  metricLabel: 'Métrique (MET)',
  metricDesc: 'BAR · N/mm · cm · kg · KM/H · kW · Nm · °C',
  bridgeSectionTitle: 'Ports du Pont Local FH6',
  bridgeSectionDesc: 'Strictement limité aux connexions locales 127.0.0.1 / localhost. Les adresses distantes sont bloquées.',
  udpPortLabel: 'Port UDP Data Out FH6',
  wsPortLabel: 'Port WebSocket Local',
  loopbackNotice: 'Verrouillé sur loopback (127.0.0.1) — WheelMan Lab n’ouvre jamais de connexion vers un serveur externe.',
  reservedPortWarning:
    'Forza réserve les ports 5200–5300 en interne, ce qui peut bloquer Data Out. Utilisez plutôt le port 9995.',
  useSafePortsBtn: 'Ports Sûrs par Défaut (9995 / 9996)',
  backupSectionTitle: 'Données du Garage & Sauvegarde',
  backupSectionDesc: 'Tous vos réglages restent privés dans le localStorage de votre navigateur.',
  resetDefaultsBtn: 'Réinitialiser aux Préréglages',
  resetDefaultsConfirm: 'Cliquez à nouveau pour confirmer',
  securityOverviewTitle: 'Confidentialité & Surface Minimale',
  securityOverviewBody:
    'WheelMan Lab tourne 100 % localement sans compte, sans cookie de suivi ni base distante, avec validation stricte des imports et télémétrie UDP strictement locale.',

  telemetryHandoffBanner: 'Symptômes pré-sélectionnés depuis la Télémétrie Live — consultez les correctifs classés ci-dessous.',

  previewFh6Sheet: 'Aperçu Fiche FH6',
  unsavedPreviewBanner: 'Aperçu non enregistré — votre réglage sauvegardé dans le Studio n’a pas été écrasé.',
  sheetBoundsHintNote: 'Les % estiment la position du curseur. Renseignez les bornes Min/Max exactes dans le Garage pour calibrer au plus juste.',
  inputDeviceSectionTitle: 'Périphérique de Conduite',
  inputDeviceSectionDesc: 'Adapte les conseils de conduite de base à la manette ou au volant FFB 900° avec pédalier.',
  inputControllerLabel: 'Manette',
  inputControllerDesc: 'Filtre de direction sensible à la vitesse et dosage fin aux gâchettes.',
  inputWheelLabel: 'Volant & Pédalier',
  inputWheelDesc: 'Direction 1:1 directe, retour de force FFB et freinage dégressif.',
  saveDynoRun: 'Sauver Passage Dyno',
  dynoRunSaved: 'Passage Sauvé',
  dynoHistoryTitle: 'Passages Dyno Enregistrés',
  dynoHistoryEmpty: 'Sauvegardez jusqu’à 5 passages pour comparer vos courbes avant/après modifications.',
  dynoOverlayActive: 'Superposé',
  dynoCompareAction: 'Comparer',
  dynoClearOverlay: 'Masquer',
  autofillReviewBannerTitle: 'Données remplies depuis UDP — vérifiez les champs manuels',
  autofillReviewGarageBtn: 'Vérifier les Champs dans le Garage',
  garageAutofillBannerTitle: 'Rempli depuis FH6 UDP — vérifiez les champs manuels surlignés',
  garageAutofillBannerBody: 'La télémétrie FH6 n’envoie pas Nom, Poids, % Avant, Pneus, Suspension, Pièces Verrouillées ni bornes exactes.',
  garageMarkVerifiedBtn: 'Marquer comme Vérifié',
  manualFieldTag: 'Manuel',
  tipSaveCheckpoint: 'Sauvegarde votre réglage actuel comme point de repère pour comparer ou annuler.',
  tipQuickSheet: 'Ouvre une fiche prête à copier des 9 onglets FH6 dans l’ordre exact du jeu.',
  tipShareCode: 'Génère un code WML1 sans serveur et un lien de partage, ou importe un code.',
  tipViewMode: 'Alterne entre guidage Simple, physique Pro et Note Globale.',
  tipUnits: 'Bascule tous les curseurs, courbes dyno et fiches entre Impérial et Métrique.',
  tipConnectBridge: 'Se connecte au pont local Node UDP 127.0.0.1 pour recevoir FH6 en direct.',
  tipLoadDemo: 'Charge un passage dyno d’exemple pour tester sans lancer FH6.',
  tipRecording: 'Active ou suspend l’enregistrement en direct dans le dyno et la chronologie.',
  tipClearSession: 'Efface le tampon de session actif (les passages sauvegardés sont conservés).',
  tipAutofillCar: 'Remplit Classe, Transmission, ICE/EV, Puissance, Couple, Zone Rouge et Rapports via UDP.',
  tipSaveDynoRun: 'Enregistre ce passage dans l’historique de la voiture (max. 5) pour superposition.',
  tipSendTroubleshooter: 'Envoie les défauts détectés directement au Diagnostic avec symptômes pré-cochés.',
  tipPreviewBaselineSheet: 'Affiche cette base en Fiche FH6 pour la tester sans écraser votre réglage Studio.',
  tipApplyBaseline: 'Applique directement ce réglage de base à votre voiture active dans le Studio.',
  tipNewCar: 'Crée un nouveau profil personnalisé dans votre garage local.',
  tipImportCode: 'Importe un code WML1 ou lien partagé dans votre garage.',
  tipExportGarage: 'Télécharge une sauvegarde JSON locale de toutes vos voitures et passages dyno.',
  tipImportGarage: 'Restaure ou fusionne des véhicules depuis une sauvegarde JSON WheelMan Lab.',
  tipCopySheetText: 'Copie les 9 onglets FH6 et le code WML1 dans le presse-papiers.',
  tipPrintSheet: 'Ouvre la boîte d’impression pour imprimer ou enregistrer la fiche en PDF.',

  trackLengthLabel: 'Longueur de Circuit & Étagement',
  upgradeTiersHeading: 'Niveaux de Pièces Forza Installés',
  upgradeTiersSub: 'Respecte les verrous exacts de FH6 (Boîte Sport = Rapport Final seul ; Diff. Sport = sans Balance Centrale AWD).',
  customBoundsHeading: 'Bornes Min/Max Exactes dans FH6',
  customBoundsSub: 'Calibration optionnelle groupée dans l’ordre exact des menus FH6 pour éviter les écarts de hauteur de caisse ou d’appui.',
  enableExactBounds: 'Utiliser les Bornes Exactes FH6',
  autoBackupNote: 'Un point de sauvegarde préalable est enregistré automatiquement pour annuler en un clic.',
  undoLastChangeBtn: 'Annuler la Dernière Application',
  recentChangesTitle: 'Dernières Modifications Appliquées',
  recentChangesEmpty: 'Aucune modification Base ou Diagnostic enregistrée pour cette voiture.',
  dynoGearMatchedBadge: 'Rapports Calés au Dyno',
  nodeDisclaimerTitle: 'Dyno Live nécessite Node.js 18+ & Pont Local (Optionnel)',
  nodeDisclaimerBody: 'Les navigateurs bloquent l’UDP par sécurité ; Dyno Live utilise donc un petit script Node.js 100 % local sur votre PC. Garage, Base, Studio et Diagnostic fonctionnent hors ligne sans téléchargement.',
  downloadNodeBtn: 'Télécharger Node.js 18+ LTS',
  saveSessionBtn: 'Sauver Session',
  sessionSaved: 'Session Sauvée',
  savedSessionsTitle: 'Sessions de Conduite Sauvegardées',
  savedSessionsEmpty: 'Sauvegardez jusqu’à 5 sessions par voiture pour superposer les courbes, comparer les alertes et voir les écarts de réglages.',
  compareSessionsTitle: 'Comparer les Sessions (A vs B)',
  tuneDiffBetweenRuns: 'Changements de Réglage entre Session A et B',
  tuneIdenticalNote: 'Réglages identiques enregistrés entre les deux sessions.',
  tipSaveSession: 'Enregistre cette chronologie, les alertes et le réglage actif (max. 5 par voiture) pour comparaison A/B.',

  browseCatalogBtn: 'Catalogue FH6',
  tipBrowseCatalog: 'Parcourez 90 véhicules FH6 d’origine vérifiés (Classe R incluse), vos modèles ou packs JSON.',
  saveAsTemplateBtn: 'Sauver Modèle',
  tipSaveTemplate: 'Enregistre les specs et bornes exactes FH6 de cette voiture dans vos modèles personnels.',
  templateSavedLabel: 'Modèle Enregistré',
  bodyStyleLabel: 'Carrosserie',
  catalogModalTitle: 'Catalogue FH6 & Modèles Personnels',
  catalogModalSubtitle: 'Profils d’origine vérifiés 100 % hors ligne, modèles personnels et import sécurisé de packs JSON.',
  catalogSearchPlaceholder: 'Rechercher marque, modèle ou année (ex. Integra, Valkyrie, 787B, GT-R)...',
  catalogMyTemplates: 'Mes Modèles',
  catalogImportedPacks: 'Packs Importés',
  catalogAccuracyNote: 'Le catalogue intégré stocke uniquement des specs d’origine vérifiées ; les bornes Min/Max après améliorations restent optionnelles (sauvées dans Mes Modèles).',
  catalogAddToGarage: 'Ajouter au Garage',
  catalogImportPackBtn: 'Importer Pack Catalogue (.json)',
  catalogExportTemplatesBtn: 'Exporter Modèles (.json)',
};

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  en,
  'zh-CN': zhCN,
  ja,
  es,
  de,
  fr,
};

export function getDict(lang: LanguageCode): TranslationDict {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}
