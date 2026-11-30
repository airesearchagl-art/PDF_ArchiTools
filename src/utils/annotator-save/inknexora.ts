import { PDFHexString } from 'pdf-lib';
import { parseColour } from './colour';
import { prepareSaveJob } from './job';
import { segmentWidth } from './measure-model';
import { assessSource } from './source-assessment';
import { AnnotatorSaveError } from './types';
import { pageMapper } from './writer';
import type { SaveOptions } from './index';

export const INKNEXORA_PENS = [
    { name: 'InkNexora 赤 · 図形', value: '#FA3237' },
    { name: 'InkNexora 青 · 文字', value: '#2D46FF' },
    { name: 'InkNexora オレンジ · 寸法', value: '#BD5800' },
    { name: 'InkNexora 青緑 · 対象範囲', value: '#007D6D' },
    { name: 'InkNexora 紫 · 判定印', value: '#803DAB' },
];

export async function saveInkNexoraPdf({ sourceBytes, pages }: SaveOptions): Promise<Uint8Array> {
    const verdict = await assessSource(sourceBytes);
    if (!verdict.supported || !verdict.doc) throw new AnnotatorSaveError(verdict.problems);
    const doc = verdict.doc;
    const job = prepareSaveJob(pages, doc.getPageCount());
    if (job.annotationCount === 0) throw new Error('InkNexoraに渡すペン加筆がありません。');
    const ctx = doc.context;

    for (const [index, page] of doc.getPages().entries()) {
        const layers = job.layersForPage(index + 1);
        if (!layers.length) continue;
        const map = pageMapper(page);
        for (const { objects } of layers) for (const obj of objects) {
            if (obj.type !== 'stroke' || obj.isEraser) {
                throw new Error(`${index + 1}ページ目に、ペン線以外の文字・計測・消しゴム操作があります。通常の保存を使うか、対象のレイヤーを非表示にしてください。`);
            }
            const rgb = parseColour(obj.color);
            const color = [rgb.r, rgb.g, rgb.b];
            const points = obj.points.map(map.toPdf);
            const widths = points.slice(1).map((_, i) => segmentWidth(obj, i));
            const pad = widths.reduce((max, width) => Math.max(max, width), 0) / 2 + 1;
            const box = points.reduce(([x0, y0, x1, y1], { x, y }) =>
                [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)],
            [Infinity, Infinity, -Infinity, -Infinity]);
            const rect = [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad];
            const n = (value: number) => value.toFixed(4);
            const segments = widths.map((width, i) =>
                `${n(width)} w ${n(points[i].x)} ${n(points[i].y)} m ${n(points[i + 1].x)} ${n(points[i + 1].y)} l S`);
            const appearance = ctx.register(ctx.flateStream(
                `q /InkOpacity gs ${color.map(n).join(' ')} RG 1 J ${segments.join('\n')} Q`,
                {
                    Type: 'XObject', Subtype: 'Form', BBox: rect,
                    Resources: { ExtGState: { InkOpacity: { CA: obj.opacity, AIS: false } } },
                },
            ));
            page.node.addAnnot(ctx.register(ctx.obj({
                Type: 'Annot', Subtype: 'Ink', P: page.ref, Rect: rect, F: 4,
                C: color, CA: obj.opacity, BS: { W: obj.lineWidth, S: 'S' },
                InkList: [points.flatMap(({ x, y }) => [x, y])],
                NM: PDFHexString.fromText(`architools-${index + 1}-${obj.id}`),
                AP: { N: appearance },
            })));
        }
    }
    return doc.save({ useObjectStreams: false });
}
