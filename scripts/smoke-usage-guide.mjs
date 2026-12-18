/**
 * Gate for the 使い方 (usage guide) page against the PRODUCTION build.
 *
 * Two things can rot here. The navigation: the guide is a set of collapsible
 * tools now, and "all six visible at a glance, one open at a time, reachable
 * by keyboard and by link" is behaviour, not decoration. And the content: a
 * tool that shipped but was never written up, or a claim that outlived the code
 * it described. Both are checked, and the content is checked inside the panel
 * it belongs to rather than against one blob of page text.
 *
 * Run:  npm run build && node scripts/smoke-usage-guide.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import puppeteer from 'puppeteer';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 5182;
const ORIGIN = `http://localhost:${PORT}`;

const TOOLS = ['annotator', 'comparator', 'processor', 'split-merge', 'textifier', 'drawing-set'];
// 図面管理 is written up in text only; it has no screenshot yet, so the
// screenshot checks cover the five tools that do.
const SCREENSHOT_TOOLS = TOOLS.filter((t) => t !== 'drawing-set');

if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) {
    console.error('No dist/ found. Run: npm run build');
    process.exit(1);
}

const checks = [];
const check = (name, ok, detail = '') => {
    checks.push({ name, ok, detail });
    console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`);
};

const server = await preview({ root: ROOT, preview: { port: PORT, strictPort: true }, logLevel: 'warn' });
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
const page = await browser.newPage();
page.setDefaultTimeout(30_000);

const pageErrors = [];
const failedRequests = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
page.on('response', (r) => {
    if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`);
});

const openGuide = async () => {
    await page.evaluate(() => {
        const b = [...document.querySelectorAll('nav button')].find((x) => (x.textContent || '').trim() === '使い方');
        if (b) b.click();
    });
    await page.waitForFunction(() => document.querySelectorAll('.usage-header').length === 6);
};

const headerState = () => page.evaluate(() => [...document.querySelectorAll('.usage-header')].map((h) => ({
    tool: h.dataset.usageTool,
    expanded: h.getAttribute('aria-expanded'),
    controls: h.getAttribute('aria-controls'),
    controlsExists: Boolean(document.getElementById(h.getAttribute('aria-controls'))),
    text: (h.textContent || '').replace(/\s+/g, ' ').trim(),
    bottom: Math.round(h.getBoundingClientRect().bottom),
})));

const clickTool = async (tool) => {
    await page.evaluate((t) => document.querySelector(`[data-usage-tool="${t}"]`).click(), tool);
    await new Promise((r) => setTimeout(r, 120));
};

/** Text of an open panel, or '' when it is closed. */
const panelText = (tool) => page.evaluate((t) => {
    const panel = document.getElementById(`usage-panel-${t}`);
    return panel && !panel.hidden ? (panel.innerText || '') : '';
}, tool);

let exitCode = 1;
try {
    await page.setViewport({ width: 1280, height: 900 });
    await page.goto(ORIGIN, { waitUntil: 'networkidle0' });
    await openGuide();
    check('使い方 page opens', true);

    // ---- the six tools, at a glance ---------------------------------------
    console.log('\n=== accordion ===');
    const initial = await headerState();
    console.log(`  headers  : ${JSON.stringify(initial.map((h) => h.tool))}`);
    console.log(`  last bottom ${initial[initial.length - 1].bottom}px of 900px viewport`);
    check('there are six tool headers', initial.length === 6, String(initial.length));
    check('they are in the order the top navigation uses',
        initial.map((h) => h.tool).join(',') === TOOLS.join(','), initial.map((h) => h.tool).join(','));
    for (const [i, label] of ['1. PDF加筆', '2. PDF比較', '3. PDF加工', '4. PDF抽出・統合', '5. PDFテキスト化', '6. 図面管理'].entries()) {
        check(`header ${i + 1} reads ${label}`, initial[i].text.includes(label), initial[i].text.slice(0, 40));
    }
    check('every header carries a one-line summary',
        initial.every((h) => /追加|確認|加工|結合|変換/.test(h.text)),
        JSON.stringify(initial.map((h) => h.text.slice(-24))));
    check('nothing is open to begin with',
        initial.every((h) => h.expanded === 'false'), JSON.stringify(initial.map((h) => h.expanded)));
    check('all six headers are visible without scrolling at 1280x900',
        initial.every((h) => h.bottom <= 900),
        `last bottom ${initial[initial.length - 1].bottom}`);
    check('a closed guide does not scroll the page',
        (await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1)) === true);

    // A distinctive line from deep inside the processor panel: it must not be
    // reachable while every section is closed.
    const closedText = await page.evaluate(() => document.body.innerText);
    check('closed sections do not expose their detail',
        !closedText.includes('墨消し') && !closedText.includes('===== Page 1 ====='),
        'processor and textifier detail absent');

    // ---- one at a time ------------------------------------------------------
    await clickTool('processor');
    let state = await headerState();
    check('clicking a header opens that tool',
        state.find((h) => h.tool === 'processor').expanded === 'true',
        JSON.stringify(state.map((h) => h.expanded)));
    check('opening one closes the others',
        state.filter((h) => h.expanded === 'true').length === 1,
        JSON.stringify(state.map((h) => h.expanded)));

    await clickTool('comparator');
    state = await headerState();
    check('opening another closes the first',
        state.find((h) => h.tool === 'processor').expanded === 'false'
        && state.find((h) => h.tool === 'comparator').expanded === 'true',
        JSON.stringify(state.map((h) => `${h.tool}:${h.expanded}`)));

    await clickTool('comparator');
    state = await headerState();
    check('clicking the open header closes it',
        state.every((h) => h.expanded === 'false'), JSON.stringify(state.map((h) => h.expanded)));

    // ---- accessibility -------------------------------------------------------
    console.log('\n=== accessibility ===');
    check('each header is a real button',
        (await page.evaluate(() => [...document.querySelectorAll('.usage-header')]
            .every((h) => h.tagName === 'BUTTON'))) === true);
    check('aria-controls points at a panel that exists',
        state.every((h) => h.controls === `usage-panel-${h.tool}` && h.controlsExists),
        JSON.stringify(state.map((h) => h.controls)));

    // Keyboard, through the real focus path rather than a synthetic click.
    await page.evaluate(() => document.querySelector('[data-usage-tool="annotator"]').focus());
    await page.keyboard.press('Enter');
    await new Promise((r) => setTimeout(r, 120));
    check('Enter opens the focused header',
        (await page.evaluate(() => document.querySelector('[data-usage-tool="annotator"]').getAttribute('aria-expanded'))) === 'true');
    await page.keyboard.press('Space');
    await new Promise((r) => setTimeout(r, 120));
    check('Space closes it again',
        (await page.evaluate(() => document.querySelector('[data-usage-tool="annotator"]').getAttribute('aria-expanded'))) === 'false');
    check('the focused header shows a focus ring',
        (await page.evaluate(() => {
            const el = document.querySelector('[data-usage-tool="annotator"]');
            el.focus();
            const s = getComputedStyle(el, ':focus-visible');
            return s.outlineStyle !== 'none' || s.outlineWidth !== '0px';
        })) === true);
    check('the chevron shows state as a shape, not only a colour',
        (await page.evaluate(() => Boolean(document.querySelector('.usage-header-chevron')))) === true);

    // ---- deep links -----------------------------------------------------------
    console.log('\n=== deep links ===');
    for (const tool of ['processor', 'textifier', 'annotator']) {
        await page.goto(`${ORIGIN}#${tool}`, { waitUntil: 'networkidle0' });
        await openGuide();
        const opened = await page.evaluate((t) =>
            document.querySelector(`[data-usage-tool="${t}"]`)?.getAttribute('aria-expanded'), tool);
        check(`#${tool} opens that tool`, opened === 'true', String(opened));
    }

    await page.goto(ORIGIN, { waitUntil: 'networkidle0' });
    await openGuide();
    await page.evaluate(() => document.querySelector('a[href="#release-history"]').click());
    await new Promise((r) => setTimeout(r, 400));
    const history = await page.evaluate(() => {
        const el = document.getElementById('release-history');
        return { exists: Boolean(el), hash: window.location.hash, top: el ? Math.round(el.getBoundingClientRect().top) : null };
    });
    console.log(`  release-history: ${JSON.stringify(history)}`);
    check('the 更新履歴 link still reaches the history',
        history.exists && history.hash === '#release-history', JSON.stringify(history));

    // ---- version badges come from the shared config ---------------------------
    console.log('\n=== versions ===');
    const versions = await page.evaluate(() => {
        const out = {};
        for (const h of document.querySelectorAll('.usage-header')) {
            const m = /v(\d+\.\d+\.\d+)/.exec(h.textContent || '');
            if (m) out[h.dataset.usageTool] = m[1];
        }
        return out;
    });
    console.log(`  ${JSON.stringify(versions)}`);
    check('PDF加工 shows v1.5.2', versions.processor === '1.5.2', JSON.stringify(versions));
    check('PDFテキスト化 shows v1.7.0', versions.textifier === '1.7.0', JSON.stringify(versions));
    check('図面管理 shows v0.3.0', versions['drawing-set'] === '0.3.0', JSON.stringify(versions));
    check('every tool header shows a version', TOOLS.every((t) => versions[t]), JSON.stringify(versions));

    // ---- content, read from the panel it belongs to ---------------------------
    console.log('\n=== content ===');
    const text = {};
    for (const tool of TOOLS) {
        await page.goto(ORIGIN, { waitUntil: 'networkidle0' });
        await openGuide();
        await clickTool(tool);
        await new Promise((r) => setTimeout(r, 200));
        text[tool] = await panelText(tool);
        check(`${tool}: its panel has content when open`, text[tool].length > 200, `${text[tool].length} chars`);
    }

    // PDF加筆 -- described by what the toolbar actually has.
    const a = text.annotator;
    check('annotator: the four erasers and two range selections are described',
        a.includes('ピクセル') && a.includes('線ごと') && a.includes('矩形') && a.includes('投げ縄'),
        'eraser modes');
    check('annotator: measurement and calibration are described',
        a.includes('距離') && a.includes('折れ線') && a.includes('面積') && a.includes('縮尺校正')
        && a.includes('プリセット'), 'measure + calibrate');
    check('annotator: no generic shape-drawing tool is claimed',
        !/図形ツール/.test(a) && a.includes('図形を描くツールはありません'),
        'shape tooling');
    // The save contract changed in v1.2.0, so this asserts the new one rather
    // than being relaxed to accommodate it. The old wording is asserted absent:
    // a guide that still promises page images would be describing a product
    // that no longer exists.
    check('annotator: saving is described as preserving the source, not as page images',
        a.includes('元のPDFに注釈を書き加えたもの')
        && !a.includes('各ページを画像として書き出したもの'),
        'save format');
    check('annotator: the font substitution is stated, not implied',
        a.includes('互換フォント') && a.includes('検索できる文字'),
        'searchable text in a substituted face');
    check('annotator: the glyph fallback and its cost are stated',
        a.includes('画像として保存') && a.includes('検索の対象外'));
    check('annotator: only visible layers are saved, and it says so',
        a.includes('表示中のレイヤーだけ') && a.includes('非表示のレイヤーは出力されません'));
    check('annotator: the raster limit is a number the user can act on',
        a.includes('800万ピクセル') && a.includes('保存を中断'));
    check('annotator: the documents it will not save are listed',
        a.includes('電子署名') && a.includes('パスワード保護') && a.includes('破損')
        && a.includes('XFA'),
        'including XFA, which would otherwise be silently stripped');
    check('annotator: the original file is not overwritten, and it says so',
        a.includes('_annotated.pdf'));
    // The distinction that matters most if anyone relies on it.
    check('annotator: erasing is not presented as redaction',
        a.includes('墨消しではありません') || a.includes('黒塗り'));
    check('annotator: layers are described only as far as they go',
        a.includes('追加・表示切替・削除'), 'layer scope');

    // PDF比較 -- the DPI list was wrong for a long time.
    const c = text.comparator;
    check('comparator: four PDFs and their colours',
        c.includes('最大4つ') && c.includes('Blue (Base)') && c.includes('Red')
        && c.includes('Green') && c.includes('Yellow'), 'slots');
    check('comparator: the real export DPI list',
        c.includes('72') && c.includes('150') && c.includes('300') && c.includes('450'), 'dpi list');
    check('comparator: the old 1200 DPI claim is gone', !c.includes('1200'), 'no 1200');
    check('comparator: match colour and opacity',
        c.includes('一致している部分の色') && c.includes('透明度'), 'match controls');
    check('comparator: the change report', c.includes('変更箇所抽出レポート'));
    check('comparator: the tolerance matches the screen and SPATIAL_TOLERANCE_POLICY (0–0.15 mm, 0.05 mm steps, default 0)',
        c.includes('許容値（同じ位置とみなす距離）：0〜0.15 mm（0.05 mm刻み、既定値0）'), 'tolerance');
    check('comparator: the tolerance warns that changes can be missed, as the screen does',
        c.includes('小さな文字・寸法・記号・形状の変更も検出されにくくなる場合があります'), 'disclosure');
    check('comparator: the old pixel threshold is gone',
        !c.includes('Diff Threshold') && !c.includes('0〜5px') && !c.includes('わずかなずれを変更として扱わない'), 'no px');
    check('comparator: the card heading uses the screen\'s name 許容値, not 差分しきい値',
        c.includes('ページ移動・ズーム・許容値') && !c.includes('差分しきい値'), 'heading');
    {
        const badgeSource = fs.readFileSync(path.join(ROOT, 'src', 'components', 'usageScreenshotBadges.ts'), 'utf8');
        check('comparator: the screenshot badge for the view controls says 許容値 too',
            badgeSource.includes("targets: ['comparator-view'], desc: 'ページ移動・ズーム・許容値'")
            && !badgeSource.includes('差分しきい値'), 'badge');
    }
    check('comparator: export scope options',
        c.includes('すべて') && c.includes('現在のページ') && c.includes('範囲指定'), 'scope');
    check('comparator: per-file visibility', c.includes('表示・非表示'));

    // PDF加工 -- unchanged in substance, and the warning must survive.
    const p = text.processor;
    check('processor: all seven functions',
        ['半透明レイヤ追加', 'モノクロ化', '両方実行', '余白生成', '図面サイズ統一', '図枠一括更新', '最適化']
            .every((f) => p.includes(f)), 'seven');
    check('processor: 両方実行 states the order', p.includes('モノクロ化のあとに半透明レイヤ'));
    check('processor: the overlay is a layer a PDF viewer can switch, and off is the drawing before it',
        p.includes('PDF ArchiTools 半透明オーバーレイ') && p.includes('対応PDFビューアのレイヤー一覧で表示・非表示を切り替えられます')
        && p.includes('重ねる前の図面が表示されます'), 'overlay layer');
    check('processor: the overlay is drawn on the page, not added as an annotation',
        p.includes('注釈ではなくページ本体の描画') && p.includes('注釈として選択される対象にはなりません'), 'not an annotation');
    check('processor: 両方実行 does not promise the source back when the layer is off',
        p.includes('モノクロ化した後の内容で、元の色や構造には戻りません'), 'both: no restore claim');
    check('processor: single file vs ZIP', p.includes('複数ならZIP'));
    check('processor: 図面サイズ統一 target sheets and preservation',
        p.includes('A0 / A1 / A2 / A3 / A4') && p.includes('最初のページに合わせる')
        && p.includes('ベクター') && p.includes('検索できる文字情報'), 'S1');
    check('processor: 図面サイズ統一 fail-close is stated',
        p.includes('安全のため処理を中止'), 'S1 fail-close');
    check('processor: 図枠一括更新 workflow',
        p.includes('ドラッグ') && p.includes('最大3か所') && p.includes('全ページ')
        && p.includes('プレビューで位置と文字を確認'), 'S2');
    check('processor: the redaction warning is intact',
        p.includes('墨消し') && p.includes('元の文字はPDFの内部に残る')
        && p.includes('機密情報を消す目的では使用しないでください'), 'S2 warning');

    // PDF抽出・統合 -- the tabs are exclusive, and there are two screenshots.
    const s = text['split-merge'];
    check('split-merge: the tabs are described as a switch',
        s.includes('タブで切り替え'), 'tab switching');
    check('split-merge: it says the two are never shown together',
        s.includes('同時に表示されることはありません'), 'not simultaneous');
    check('split-merge: it does not describe a side-by-side layout',
        !/左側[\s\S]{0,40}右側/.test(s) && !s.includes('左右'), 'no side-by-side');
    // Re-open it: the content loop above left the last tool showing.
    await page.goto(ORIGIN, { waitUntil: 'networkidle0' });
    await openGuide();
    await clickTool('split-merge');
    const shots = await page.evaluate(() => [...document.querySelectorAll('#usage-panel-split-merge [data-usage-screenshot]')]
        .map((el) => el.dataset.usageScreenshot));
    console.log(`  split-merge screenshots: ${JSON.stringify(shots)}`);
    check('split-merge: both the Extract and the Merge screenshot are shown',
        shots.includes('split_extract') && shots.includes('split_merge'), JSON.stringify(shots));
    check('split-merge: extract selection and export order',
        s.includes('クリックすると選択') && s.includes('元のページ順に並びます'), 'extract');
    check('split-merge: merge ordering and removal',
        s.includes('順番を入れ替え') && s.includes('リストの順番どおり'), 'merge');
    check('split-merge: some PDFs with unregistered layers are now accepted and those layers stay unregistered',
        s.includes('レイヤー一覧に登録されていないレイヤーを含む一部のPDF') && s.includes('登録されないまま出力に残ります'), 'some PDFs');
    check('split-merge: left-out layer display settings are counted on screen, and kept layers keep their settings',
        s.includes('出力するページで使わないレイヤーの分は除いて書き出します') && s.includes('その件数を画面でお知らせします')
        && s.includes('初期表示と切り替えの設定は、元のPDFから引き継ぎます'), 'count');
    check('split-merge: the guide makes no blanket promise about how the drawing looks',
        !s.includes('見え方は変わりません'), 'no blanket guarantee');
    check('split-merge: the layer list in a viewer can have fewer items',
        s.includes('レイヤー一覧の項目が元のPDFより少なくなる場合があります'), 'fewer items');
    check('split-merge: unreadable layer settings still stop with a reason',
        s.includes('レイヤー設定を安全に読み取れないPDFは、これまでどおり理由を表示して中止します'), 'still stops');

    // PDFテキスト化 -- three outputs, and the limits of the newest one.
    const t = text.textifier;
    check('textifier: all three outputs',
        t.includes('PDF (Searchable)') && t.includes('Text (.txt)') && t.includes('Word (.docx)'), 'outputs');
    check('textifier: OCR preprocessing and its default',
        t.includes('OCR前処理') && t.includes('傾き補正') && t.includes('ノイズ除去')
        && t.includes('初期状態はオフ'), 'preprocessing');
    check('textifier: preprocessing touches only the OCR image',
        t.includes('文字認識用の画像だけ') && t.includes('元のPDFの見た目'), 'scope');
    check('textifier: the page-too-large notice is documented',
        t.includes('前処理を行わずに文字認識'), 'page-too-large');
    // Excel now exists, and what it does and does not do both have to be on
    // the page. The old assertion said only that it was unsupported; saying
    // nothing at all about its limits would pass that check just as well.
    check('textifier: the Excel workflow is described as select, confirm, export',
        t.includes('範囲') && t.includes('確定') && t.includes('ドラッグ'), 'excel workflow');
    check('textifier: Excel is stated to be native-only',
        t.includes('文字情報を持つPDF'), 'native only');
    check('textifier: the guide says the meaning is not judged automatically',
        t.includes('内容の意味は自動判定していません'), 'meaning not judged');
    check('textifier: string-first, blanks kept and merges not restored are all stated',
        t.includes('テキストとして書き出します')
        && t.includes('空白セルは空白のまま')
        && t.includes('結合セルは復元しません'), 'excel value rules');
    check('textifier: scanned table extraction is still marked unsupported',
        t.includes('画像PDF（スキャン）の表抽出は未対応'), 'scanned unsupported');
    check('textifier: the guide does not claim whole-PDF automatic table extraction',
        t.includes('自動で探す機能ではありません'), 'no auto-discovery claim');
    check('textifier: the Word limits are stated',
        t.includes('PDFの見た目をWordへ再現する機能ではありません')
        && t.includes('表の構造は復元しません')
        && t.includes('画像・図形・線はWordへ移しません')
        && t.includes('フォント・文字サイズ・太字などの体裁は再現しません'), 'word limits');
    check('textifier: the TXT page separator', t.includes('===== Page 1 ====='));
    check('textifier: nothing claims Word keeps the layout',
        !t.includes('レイアウトを保持') && !t.includes('レイアウトを再現します'), 'no layout claim');

    // 図面管理 -- only what it does now, and plainly what it does not do yet.
    const d = text['drawing-set'];
    check('drawing-set: says what it is for',
        d.includes('図面一式のPDFをまとめて読み込み') && d.includes('読み取り専用のプレビュー')
        && d.includes('表題欄（図面番号・図面名称・版・日付）を読み取り、原図と見比べながら1ページずつ確定'), 'purpose');
    check('drawing-set: one file at a time, with per-file results, and accepted files survive a refusal',
        d.includes('1ファイルずつ順に読み込みます') && d.includes('すでに読み込んだファイルはそのまま残ります'), 'intake');
    check('drawing-set: SHA-256 is content identification, not a signature',
        d.includes('SHA-256') && d.includes('署名や改ざん防止の証明ではありません'), 'sha');
    check('drawing-set: text yes/no is not OCR',
        d.includes('この判定には文字認識（OCR）を使いません'), 'no ocr');
    // M7-P2-B2: the title block is read and confirmed now; checking and save/resume are still not available.
    check('drawing-set: the title block -- a profile dragged by the person, assigned explicitly, read in the browser (OCR from this site)',
        d.includes('ご自身でドラッグして指定') && d.includes('表題欄を自動では探しません') && d.includes('明示的に割り当てます')
        && d.includes('推測して割り当てることはありません') && d.includes('同じサイトにあるOCRで読み取ります') && d.includes('途中で中止できます'), 'title block');
    check('drawing-set: confirmed one page at a time against the original drawing and how each value was got; no bulk confirmation; no profile, no confirmation',
        d.includes('原図') && d.includes('取得方法（PDFの文字／OCR／読み取れず）') && d.includes('1ページずつ確定します') && d.includes('まとめて確定する機能はありません')
        && d.includes('プロファイルを割り当てていないページは確定できません') && d.includes('修正した項目は記録されます'), 'confirmation');
    check('drawing-set: a cancel can wait for OCR to end; an OCR end that cannot be confirmed stops reading, a PDF close that cannot be confirmed stops confirming too, and both ask for a reload',
        d.includes('中止した後も、文字認識（OCR）の終了を待つ') && d.includes('「中止しています…」')
        && d.includes('文字認識（OCR）を安全に終了できたことを確かめられない場合は、表題欄の読み取りができなくなります')
        && d.includes('開いたPDFを安全に閉じられたことを確かめられない場合も、読み取りや確定ができなくなります')
        && d.includes('どちらの場合も、ページの再読み込みを案内します') && d.includes('再読み込みの後でファイルを追加し直してください'), 'cancel and reload');
    check('drawing-set: the explanation stays out of implementation names and review IDs',
        !/Worker|worker|Tesseract|tesseract|BroadcastChannel|PDF\.js|lease|Lock|B2-D\d|RF-?\d|IR-\d|HG-|RV-?\d|M7|P2/.test(d), 'no internals');
    check('drawing-set: neither a reading nor a confirmation is stated as vouching for the drawing',
        d.includes('図面の内容を保証するものではありません') && !/確認済み|正しい値|承認|検証済み/.test(d), 'no overclaim on confirmation');
    // M7-P3-QA-CORE-01: the checks it has now are stated, and save/resume and the final report are still not available.
    check('drawing-set: the checks it has (duplicates, unconfirmed values, the typed register) are stated; save/resume and the final report are still not available',
        d.includes('図面番号の重複・表題欄の未確定項目・手入力で宣言した図面一覧との照合')
        && d.includes('図面一式のチェックは、図面番号の重複・表題欄の未確定項目・手入力の図面一覧との照合に対応しています')
        && d.includes('最終レポート（Final QA Report）には、まだ対応していません')
        && d.includes('作業内容の保存・再開には、まだ対応していません')
        && !d.includes('図面一式のチェック（番号の重複や抜けなど）には、まだ対応していません')
        && !d.includes('表題欄（図面番号・図面名・版・日付）の読み取りには、まだ対応していません'), 'not yet');
    check('drawing-set: profiles, readings and confirmations are not saved either', d.includes('プロファイル・読み取り値・確定した値も保存されず'), 'not saved');
    check('drawing-set: the bounds are stated as current, not permanent',
        d.includes('256 MiB') && d.includes('5000ページ') && d.includes('今後変わることがあります'), 'bounds');
    check('drawing-set: processing stays in the browser, and file names may be confidential',
        d.includes('ブラウザ内で実行されます') && d.includes('送信することはありません') && d.includes('機密情報であることがある'), 'privacy');
    check('drawing-set: no claim of saving, editing, OCR or QA it does not have',
        !/保存できます|再開できます|編集できます|注釈を追加|OCRを行います|自動でチェック/.test(d), 'no overclaim');

    // ---- privacy copy stays within what the code proves ----------------------
    console.log('\n=== privacy copy ===');
    const intro = await page.evaluate(() => document.body.innerText);
    check('the privacy note is the measured one',
        intro.includes('ブラウザ内で処理されます')
        && intro.includes('外部のAI・OCRサービスへ送信することはありません'), 'privacy');
    check('it does not claim zero network access anywhere in the app',
        !intro.includes('外部通信が完全に0') && !intro.includes('ネットワークアクセスが一切'), 'no overclaim');

    // ---- release history -----------------------------------------------------
    console.log('\n=== release history ===');
    const historyText = await page.evaluate(() => document.querySelector('#release-history')?.innerText ?? '');
    check('更新履歴 section exists', historyText.length > 0);
    // Read the dates rather than chaining `indexOf` on version strings. Two
    // tools can reach the same version number -- PDF加工 1.3.1 and PDFテキスト化
    // 1.3.1 both exist -- and then a bare string search finds whichever comes
    // first, so the old chain asserted an ordering it could not actually see.
    // The contract the section states about itself is "newest first", and that
    // is what this checks.
    const historyDates = [...historyText.matchAll(/(\d{4})\/(\d{2})\/(\d{2})/g)]
        .map((m) => `${m[1]}${m[2]}${m[3]}`);
    check('the history is in date order, newest first',
        historyDates.length >= 4
        && historyDates.every((d, i) => i === 0 || historyDates[i - 1] >= d),
        `${historyDates.length} entries, ${historyDates[0]} first`);
    const releaseCards = await page.evaluate(() => [...document.querySelectorAll('#release-history h4')]
        .map((h) => ({
            head: (h.innerText || '').replace(/\s+/g, ' ').trim(),
            items: [...(h.parentElement?.querySelectorAll('li') ?? [])].map((li) => (li.innerText || '').trim()),
        })));
    const releaseHeads = releaseCards.map((card) => card.head);
    const cardOf = (head) => releaseCards.find((c) => c.head === head) ?? { head: '', items: [] };
    const entryOf = (tool, version) => releaseHeads.filter((h) => h.includes(tool) && h.endsWith(`v${version}`));
    const versionsSource = fs.readFileSync(path.join(ROOT, 'src', 'config', 'versions.ts'), 'utf8');
    const declaredOf = (key) => new RegExp(`${key}:\\s*\\{\\s*version:\\s*'([^']+)',\\s*lastUpdate:\\s*'([^']+)'`).exec(versionsSource);
    const banners = await page.evaluate(() => [...document.querySelectorAll('p')]
        .map((p) => (p.textContent || '').replace(/\s+/g, ' ').trim())
        .filter((s) => s.includes('最近の更新')));
    const banner = banners[0] ?? '';
    check('there is one 最近の更新 banner', banners.length === 1, `${banners.length}`);
    // The newest date (2026/12/18) has only PDF加工 1.5.2, and it is in 最近の更新.
    // PDF抽出・統合 2.0.15 (2026/12/17) is now one date back: right after it in the history, no longer in the banner.
    const newestEntries = [
        { tool: 'PDF加工', version: '1.5.2', key: 'tools', date: '2026/12/18', inBanner: true, heading: '半透明レイヤ追加で、確かめられないページだけ元のまま残して続行', phrase: 'そのページだけレイヤーを追加せずに元のまま残し', header: 'processor' },
        { tool: 'PDF抽出・統合', version: '2.0.15', key: 'splitMerge', date: '2026/12/17', inBanner: false, heading: 'レイヤーを含む一部のPDFで抽出・統合の対応を改善', phrase: 'レイヤー一覧に登録されていないレイヤーを含む一部のPDF', header: 'split-merge' },
    ];
    for (const [offset, newest] of newestEntries.entries()) {
        const heads = entryOf(newest.tool, newest.version);
        const declared = declaredOf(newest.key);
        check(`${newest.tool}: header, current version and latest history agree (${newest.date})`,
            heads.length === 1 && releaseHeads[offset] === heads[0] && heads[0].startsWith(newest.date)
            && versions[newest.header] === newest.version && declared?.[1] === newest.version && declared?.[2] === newest.date, heads[0]);
        const inBanner = banner.includes(`${newest.tool}：${newest.heading}（v${newest.version}）`);
        check(newest.inBanner
            ? `${newest.tool}: its change is described in both the banner and its release entry`
            : `${newest.tool}: its release entry keeps its change, and the banner no longer lists it`,
            (newest.inBanner ? inBanner : !inBanner && !banner.includes(newest.heading))
            && cardOf(heads[0]).items.some((item) => item.includes(newest.phrase)), banner);
    }
    // 2026/11/13 is now further back: still in the history in the same order, not in the banner.
    const previous = [
        { tool: 'PDF抽出・統合', version: '2.0.14', key: null, heading: 'ページを選んでもサムネイルが消えないように修正', phrase: 'すべてのサムネイルが「…」に戻り', header: null },
        { tool: '図面管理', version: '0.3.0', key: 'drawingSet', heading: '図面一式のチェックと判断記録を追加', phrase: '図面番号の重複、表題欄の未確定項目', header: 'drawing-set' },
        { tool: 'PDF加工', version: '1.5.1', key: null, heading: '高さの低いウィンドウでも「実行開始」まで操作可能に', phrase: '高さの低いウィンドウでも「実行開始」', header: null },
        { tool: 'PDF比較', version: '1.2.1', key: 'comparator', heading: '回転設定がそろった図面を本来の向きで表示', phrase: '回転設定だけの違いは差分として数えません', header: 'comparator' },
    ];
    for (const [offset, entry] of previous.entries()) {
        const heads = entryOf(entry.tool, entry.version);
        const declared = entry.key ? declaredOf(entry.key) : null;
        check(`${entry.tool} v${entry.version}: the 2026/11/13 entry sits right after the 2026/12 entries`,
            heads.length === 1 && releaseHeads[offset + newestEntries.length] === heads[0] && heads[0].startsWith('2026/11/13')
            && (entry.key === null
                || (versions[entry.header] === entry.version && declared?.[1] === entry.version && declared?.[2] === '2026/11/13')),
            heads[0]);
        check(`${entry.tool} v${entry.version}: its entry keeps its change, and the banner no longer lists it`,
            cardOf(heads[0]).items.some((item) => item.includes(entry.phrase))
            && !banner.includes(entry.heading) && !banner.includes(`（v${entry.version}）`), banner);
    }
    // 1.5.2: what used to stop, which pages are left as they were, where they are named, 両方実行, and what still stops.
    const p152 = cardOf(entryOf('PDF加工', '1.5.2')[0]).items.join('\n');
    check('the PDF加工 1.5.2 entry: one page it cannot check no longer stops the file, that page is left as it was and named, 両方実行 too, and the rest still stops',
        p152.includes('これまではPDF全体を加工せずに中止していました') && p152.includes('そのページだけレイヤーを追加せずに元のまま残し')
        && p152.includes('ほかのページには追加します') && p152.includes('結果の欄にページ番号で表示します') && p152.includes('「理由を見る」')
        && p152.includes('「両方実行」でも同じです') && p152.includes('モノクロ化はすべてのページに行い')
        && p152.includes('どのページも確かめられない場合') && p152.includes('これまでどおり理由を表示して中止します'), 'skip');
    check('the PDF加工 1.5.2 entry stays out of PDF internals and review IDs',
        p152.length > 0 && !/OCG|OCProperties|BDC|BMC|EMC|XObject|インライン画像|\/DP|pdf\.js|PDF\.js|RF-?\w|LS-\d/.test(p152), 'no internals');
    check('the PDF加工 guide says a page it cannot check is left as it was and named',
        p.includes('レイヤーを追加せず元のまま残し、結果の欄にページ番号を表示します'), 'guide');
    // 2.0.15: what now opens, what is left out and told, what a viewer's layer list shows, and what still stops.
    const sm2015 = cardOf(entryOf('PDF抽出・統合', '2.0.15')[0]).items.join('\n');
    check('the PDF抽出・統合 2.0.15 entry: some PDFs now open, the left-out settings are counted on screen, the layer list can shrink, unsafe input still stops',
        sm2015.includes('含む一部のPDF') && sm2015.includes('抽出・統合できるようになりました') && sm2015.includes('登録されないまま出力に残ります')
        && sm2015.includes('出力するページで使わないレイヤーの分は除いて書き出します') && sm2015.includes('その件数を画面でお知らせします')
        && sm2015.includes('初期表示と切り替えの設定は、元のPDFから引き継ぎます')
        && sm2015.includes('レイヤー一覧の項目が元のPDFより少なくなる場合があります')
        && sm2015.includes('これまでどおり理由を表示して中止します'), 'layers');
    check('the PDF抽出・統合 2.0.15 entry stays out of PDF internals and review IDs',
        sm2015.length > 0 && !/OCG|OCProperties|\/AS|\/D\b|OC-U|OC-C|pdf\.js|PDF\.js|Watermark|BLK-|RF-?\d/.test(sm2015), 'no internals');
    check('the PDF抽出・統合 2.0.15 entry and banner make no blanket promise about how the drawing looks',
        !sm2015.includes('見え方は変わりません') && !banner.includes('見え方'), 'no blanket guarantee');
    const processor150 = entryOf('PDF加工', '1.5.0');
    check('the earlier PDF加工 1.5.0 entry is dated 2026/10/31',
        processor150.length === 1 && processor150[0].startsWith('2026/10/31') && releaseHeads[6] === processor150[0], releaseHeads[6]);
    const processor140 = entryOf('PDF加工', '1.4.0');
    check('the earlier PDF加工 1.4.0 entry is dated 2026/10/03',
        processor140.length === 1 && processor140[0].startsWith('2026/10/03') && releaseHeads[9] === processor140[0], releaseHeads[9]);
    const drawingSet020 = entryOf('図面管理', '0.2.0');
    check('the earlier 図面管理 0.2.0 entry is dated 2026/10/20',
        drawingSet020.length === 1 && drawingSet020[0].startsWith('2026/10/20') && releaseHeads[7] === drawingSet020[0], releaseHeads[7]);
    const drawingSet010 = entryOf('図面管理', '0.1.0');
    check('the earlier 図面管理 0.1.0 entry is dated 2026/10/10',
        drawingSet010.length === 1 && drawingSet010[0].startsWith('2026/10/10') && releaseHeads[8] === drawingSet010[0], releaseHeads[8]);
    // 2.0.14 says what was wrong in words a person saw, and that cancelling is unchanged.
    const sm2014 = cardOf(entryOf('PDF抽出・統合', '2.0.14')[0]).items.join('\n');
    check('the PDF抽出・統合 2.0.14 entry: the thumbnails, the tab trip, and that a selection change still cancels an export',
        sm2014.includes('「抽出」でページを選ぶと') && sm2014.includes('「統合」のタブに切り替えてから「抽出」に戻ったとき')
        && sm2014.includes('実行中の書き出しはこれまでどおり中止します') && sm2014.includes('書き出したPDFの内容は変わりません'), 'thumbnails');
    check('the earlier PDF抽出・統合 2.0.13 entry is kept as it shipped',
        entryOf('PDF抽出・統合', '2.0.13').length === 1 && entryOf('PDF抽出・統合', '2.0.13')[0].startsWith('2026/09/27'),
        entryOf('PDF抽出・統合', '2.0.13').join(','));
    check('versions.ts gives the app 1.3.0', /export const APP_VERSION = '1\.3\.0';/.test(versionsSource), 'APP_VERSION');
    // 1.5.0: the layer, what it is not, what 両方実行 shows with it off, and when it stops.
    const p150 = cardOf(processor150[0]).items.join('\n');
    check('the PDF加工 1.5.0 entry: the overlay is its own layer, switched in a viewer\'s layer list, and off is the drawing before it',
        p150.includes('独立したPDFレイヤー「PDF ArchiTools 半透明オーバーレイ」')
        && p150.includes('レイヤー一覧で、表示・非表示を切り替えられます（初期状態は表示）')
        && p150.includes('非表示にすると、重ねる前の図面が表示されます'), 'layer');
    check('the PDF加工 1.5.0 entry: the overlay is drawn on the page, not added as an annotation',
        p150.includes('注釈ではなく、ページ本体の描画として加えます')
        && p150.includes('注釈として選択される対象にはなりません')
        && p150.includes('注釈は、これまでどおりレイヤーより上に表示されます'), 'not an annotation');
    check('the PDF加工 1.5.0 entry: 両方実行 with the layer off shows the monochrome result, not the colours back',
        p150.includes('「両方実行」') && p150.includes('モノクロ化した後の内容') && p150.includes('元の色には戻りません'), 'both');
    check('the PDF加工 1.5.0 entry: existing layers stay, and a PDF it cannot read safely is not processed',
        p150.includes('もともとあるレイヤーはそのまま残し')
        && p150.includes('そのPDFは加工せずに理由を表示して中止します')
        && p150.includes('以前より時間がかかることがあります'), 'keep / stop / time');
    check('the PDF加工 1.5.0 entry claims no viewer, no compatibility and no internals',
        p150.length > 0 && !/Drawboard|確認済み|互換|公開済み|OCG|OCProperties|BDC|BMC|EMC|XObject|pdf\.js|PDF\.js|pako|CropBox|RF-?\d|IR\d/.test(p150), 'no claims');
    // 1.4.0 is history: it keeps saying what it said when it shipped.
    const p140 = cardOf(processor140[0]).items;
    check('the PDF加工 1.4.0 entry is kept as it shipped (5 items, first and last unchanged)',
        p140.length === 5 && p140[0].startsWith('「最適化」が、PDFに埋め込まれた画像を無損失で圧縮し直すようになりました。')
        && p140[4] === '約250 MiBのPDFを最適化するには、処理メモリ上限を1 GiB以上にしてください。足りない場合は、処理を始める前に理由を表示して中止します。', `${p140.length} items`);
    // 0.2.0: what is new, what the person compares, how a cancel ends, and what is still missing.
    const ds020 = cardOf(drawingSet020[0]).items.join('\n');
    check('the 図面管理 0.2.0 entry: the title block is read from a dragged, explicitly assigned profile',
        ds020.includes('表題欄の読み取りと確定に対応しました') && ds020.includes('ご自身でドラッグして指定')
        && ds020.includes('推測して割り当てたりはしません') && ds020.includes('ブラウザ内の文字認識（OCR）で読み取ります'), 'reading');
    check('the 図面管理 0.2.0 entry: compared with the original drawing and how each value was got, one page at a time',
        ds020.includes('原図') && ds020.includes('取得方法（PDFの文字／OCR／読み取れず）')
        && ds020.includes('1ページずつ確定します') && ds020.includes('まとめて確定する機能はありません'), 'confirmation');
    check('the 図面管理 0.2.0 entry: a cancel can wait for OCR to end, and an end that cannot be confirmed needs a reload',
        ds020.includes('中止した後も、文字認識（OCR）の終了を待つ')
        && ds020.includes('文字認識（OCR）を安全に終了できたことを確かめられない場合は、表題欄の読み取りができなくなります')
        && ds020.includes('開いたPDFを安全に閉じられたことを確かめられない場合も、読み取りや確定ができなくなります')
        && ds020.includes('どちらの場合も、ページを再読み込みしてください'), 'cancel');
    check('the 図面管理 0.2.0 entry: checking and save/resume are still not available, and nothing leaves the browser or is kept',
        ds020.includes('図面一式のチェック（番号の重複や抜けなど）と、作業内容の保存・再開には、まだ対応していません')
        && ds020.includes('ブラウザ内で行い') && ds020.includes('送信しません') && ds020.includes('保存されず'), 'not yet');
    check('the 図面管理 0.2.0 entry stays out of implementation names and review IDs',
        ds020.length > 0 && !/Worker|worker|Tesseract|tesseract|BroadcastChannel|PDF\.js|lease|Lock|B2-D\d|RF-?\d|IR-\d|HG-|RV-?\d|M7|P2/.test(ds020), 'no internals');
    // 0.1.0 is history: it keeps saying what it said when it shipped.
    const ds010 = cardOf(drawingSet010[0]).items;
    check('the 図面管理 0.1.0 entry is kept as it shipped (6 items, first and last unchanged)',
        ds010.length === 6 && ds010[0].startsWith('新しいツール「図面管理」を追加しました。')
        && ds010[5] === '表題欄の読み取り、図面一式のチェック、作業内容の保存・再開には、まだ対応していません。', `${ds010.length} items`);
    check('the 図面管理 0.1.0 entry says what is not available yet',
        historyText.includes('表題欄の読み取り、図面一式のチェック、作業内容の保存・再開には、まだ対応していません'));
    check('the banner lists only releases from the newest date',
        !banner.includes('PDFテキスト化') && !banner.includes('v1.5.0') && !banner.includes('v0.2.0'), banner);
    check('the banner stays out of implementation detail',
        !/Hybrid|Policy R|RF-?\d|pako|\/Size|Worker|IR-\d|HG-|M7|P2/.test(banner), banner);
    check('the PDF加工 1.4.0 entry says lossless, one file at a time, the original under 1%, and 1 GiB for ~250 MiB',
        historyText.includes('1.4.0') && historyText.includes('無損失') && historyText.includes('1ファイルずつ')
        && historyText.includes('1%以上小さくならなかった場合は、元のファイルをそのまま返します')
        && historyText.includes('1 GiB以上'));
    check('the Comparator 1.2.0 entry says the resolution is never lowered and nothing partial is written',
        historyText.includes('PDF比較') && historyText.includes('1.2.0')
        && historyText.includes('自動で下げたり減らしたりすることはありません')
        && historyText.includes('ファイルは作成されません'));
    const textifier150 = releaseHeads.filter((h) => h.includes('PDFテキスト化') && h.includes('1.5.0'));
    check('the Word entry is still there below them',
        textifier150.length === 1 && cardOf(textifier150[0]).items.join('\n').includes('Word'), JSON.stringify(textifier150));
    check('the earlier entries survive below it',
        historyText.includes('傾き') && historyText.includes('プレビュー')
        && historyText.includes('図枠一括更新') && historyText.includes('図面サイズ統一'),
        'older entries');
    check('both same-day PDF加工 entries render',
        (historyText.match(/2026\/09\/04/g) ?? []).length === 2,
        `${(historyText.match(/2026\/09\/04/g) ?? []).length} entries dated 2026/09/04`);
    check('release history stays out of implementation detail',
        !/CropBox|MediaBox|CTM|RF\d|#\d+|[0-9a-f]{7,}/.test(historyText));

    // ---- screenshots really load ---------------------------------------------
    console.log('\n=== screenshots ===');
    const images = [];
    for (const tool of SCREENSHOT_TOOLS) {
        await page.goto(ORIGIN, { waitUntil: 'networkidle0' });
        await openGuide();
        await clickTool(tool);
        await page.waitForFunction((t) => {
            const imgs = [...document.querySelectorAll(`#usage-panel-${t} img`)];
            return imgs.length > 0 && imgs.every((i) => i.complete);
        }, { timeout: 30_000 }, tool);
        const shot = await page.evaluate((t) => [...document.querySelectorAll(`#usage-panel-${t} img`)].map((img) => ({
            src: img.getAttribute('src'), w: img.naturalWidth, h: img.naturalHeight, lazy: img.getAttribute('loading'),
        })), tool);
        images.push(...shot);
        for (const img of shot) console.log(`  ${tool.padEnd(14)} ${img.src} ${img.w}x${img.h} loading=${img.lazy}`);
    }
    check('every screenshot the guide shows actually loads',
        images.length === 7 && images.every((i) => i.w > 0 && i.h > 0),
        `${images.filter((i) => i.w > 0).length}/${images.length}`);
    check('the Excel workflow has a screenshot of its own',
        images.some((i) => i.src.includes('textifier_excel.png')),
        images.map((i) => i.src.split('/').pop()).join(' '));
    check('screenshots are lazily loaded', images.every((i) => i.lazy === 'lazy'));

    // ---- layout ----------------------------------------------------------------
    console.log('\n=== layout ===');
    const measureWidth = async (width, openTool) => {
        await page.setViewport({ width, height: 900 });
        await page.goto(ORIGIN, { waitUntil: 'networkidle0' });
        await openGuide();
        if (openTool) { await clickTool(openTool); await new Promise((r) => setTimeout(r, 300)); }
        return page.evaluate((w) => {
            const wide = [];
            for (const el of document.querySelectorAll('*')) {
                const r = el.getBoundingClientRect();
                if (r.right > w + 1 || r.width > w + 1) {
                    wide.push({ tag: el.tagName, cls: el.className?.toString?.().slice(0, 24), inNav: Boolean(el.closest('nav')) || el.tagName === 'NAV' });
                }
            }
            const guide = document.querySelector('.usage-accordion')?.parentElement ?? null;
            return {
                guideScrollW: guide?.scrollWidth ?? -1,
                guideClientW: guide?.clientWidth ?? -1,
                wideOutsideNav: wide.filter((e) => !e.inNav).map((e) => `${e.tag}.${e.cls}`),
            };
        }, width);
    };
    // Measured on the guide itself. The app's top <nav> already overflows below
    // roughly 470px on every page; that is app chrome, not this page, and
    // redesigning it is not what this change is for -- so it is excluded here
    // and the guide is held to the stricter bar on its own.
    for (const [width, openTool] of [[1280, null], [1280, 'textifier'], [390, null], [390, 'processor']]) {
        const r = await measureWidth(width, openTool);
        const label = `${width}px${openTool ? ` with ${openTool} open` : ''}`;
        console.log(`  ${label}: guide ${r.guideScrollW}/${r.guideClientW} wide=${JSON.stringify(r.wideOutsideNav.slice(0, 3))}`);
        check(`the guide does not overflow horizontally at ${label}`,
            r.guideScrollW > 0 && r.guideScrollW <= r.guideClientW + 1,
            `${r.guideScrollW} vs ${r.guideClientW}`);
        check(`nothing outside the app nav overflows at ${label}`,
            r.wideOutsideNav.length === 0, JSON.stringify(r.wideOutsideNav.slice(0, 3)));
    }

    check('no uncaught page errors', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
    check('no failed requests', failedRequests.length === 0, failedRequests.slice(0, 3).join(' | '));

    const failed = checks.filter((c) => !c.ok);
    console.log(`\n  ${checks.length - failed.length}/${checks.length} checks passed`);
    exitCode = failed.length === 0 ? 0 : 1;
} catch (error) {
    console.error('\nSMOKE DRIVER ERROR:', error?.stack ?? error);
    exitCode = 1;
} finally {
    await browser.close().catch(() => { });
    await server.close().catch(() => { });
    process.exit(exitCode);
}
