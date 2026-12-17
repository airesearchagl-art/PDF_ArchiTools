/**
 * The Processor's orchestration layer.
 *
 * One facts step, one planner, one budget and one ownership token for every
 * operation — including the two hardened lanes, which keep their own
 * implementations and only gain the preflight. H11 adopted this shape for a
 * plain reason: the five legacy operations had five different ideas about what
 * "it worked" meant, and each one had to be fixed separately because nothing
 * was shared.
 */
export * from './contracts';
export * from './source-facts';
export * from './planner';
export * from './ownership';
export * from './metadata';
export * from './batch';
export {
    MAX_RASTER_PIXELS,
    MAX_OUTPUT_BYTES,
    MEMORY_PRESETS,
    DEFAULT_MEMORY_BUDGET,
    PAKO,
    PAKO_STATE_BYTES,
    deflateUpperBound,
    deflateWorkingBytes,
    pageCost,
    fileCost,
    preservingFileCost,
    PRESERVING_SLACK_BYTES,
    EMBEDDED_FONT_ALLOWANCE_BYTES,
    batchCost,
    checkCeilings,
    checkActualOutput,
    defaultCeilings,
    ceilingsFromSearch,
    worstCaseEntryOverhead,
    entryNameBytes,
    needsUnicodePath,
    unicodePathExtraBytes,
    zipEntryOverhead,
    ZIP_LOCAL_HEADER_BYTES,
    ZIP_CENTRAL_RECORD_BYTES,
    ZIP_END_OF_DIRECTORY_BYTES,
    MANIFEST_NAME,
    MAX_ENTRY_NAME_BYTES,
    pagePixels,
    COMPONENTS,
} from './budget';
export type { Ceilings, ColourSpace, StreamFilter, PageCost, BatchEntry, MemoryPreset } from './budget';
export {
    drawFullPageImage,
    probeCanvasAllocation,
    releaseCanvas,
    rgbaToGray,
    rgbaToRgb,
    samplesFromCanvas,
} from './raster-xobject';
export { marginInPlace } from './margin-transform';
export { OVERLAY_LAYER_NAME, inspectOptionalContent } from './optional-content';
export type { OptionalContentFacts } from './optional-content';
export {
    MAX_FORM_CHECKS, MAX_FORM_DEPTH, MAX_PAGE_CONTENT_SCAN_BYTES, checkPageMarkedContent, checkPagesMarkedContent,
} from './marked-content';
export type {
    MarkedContentCheck, MarkedContentOptions, PageMarkedContentCheck, SkippedPage,
} from './marked-content';
export type { MarginOptions } from './margin-transform';
export {
    runFlatten,
    runLayer,
    runLayerWithReport,
    runOptimizeLossless,
    runMargin,
    runBoth,
    runBothWithReport,
    readbackMetadata,
    pageCountOf,
    rotationsOf,
} from './runners';
export type { FlattenSettings, LayerResult, LayerSettings } from './runners';
export {
    runOptimizeV2,
    preflightOptimize,
    readTrailerSize,
    sourceFromFile,
    MAX_TRAILER_SIZE,
} from './optimize-stage1';
export type {
    OptimizeSource, OptimizeResult, OptimizeSummary, OptimizeImageReport, OptimizeOptions, OptimizeHooks,
} from './optimize-stage1';
export {
    OPTIMIZE_USABLE_NUMERATOR,
    OPTIMIZE_USABLE_DENOMINATOR,
    PER_OBJECT_BYTES,
    PAKO2,
    PAKO2_DEFLATE_STATE_BYTES,
    PAKO2_INFLATE_STATE_BYTES,
    PUBLISH_THRESHOLD_PERCENT,
    ROW_BLOCK_ROWS,
    OptimizeLedger,
    admitPreParse,
    imageWorkBytes,
    meetsPublicationThreshold,
    parsedFixedBytes,
    preParseNeed,
    usableBytes,
} from './optimize-budget';
export {
    censusImages,
    compressRows,
    decodeAsciiHex,
    decodeExactSamples,
    deviceGrayIsExact,
    inflateExact,
} from './image-optimize';
export type { ImageEntry, ImageDecision, EncodedChunks, WorkControl } from './image-optimize';
export { ChunkedDocumentWriter, planDocumentWrite, writeDocument } from './chunked-writer';
export type { StreamReplacement, WriterState, WriteControl, WritePlan } from './chunked-writer';
