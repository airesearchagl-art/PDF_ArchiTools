import React, { useEffect, useState } from 'react';
import {
    PenTool, Ruler, ZoomIn, Download, Blend, FileText, UploadCloud, Combine,
    ArrowUp, ArrowDown, ScanText, Settings, History, Play, Stamp, ChevronDown,
    Layers, Eye, MousePointer2, Scissors,
    FileSpreadsheet, FolderOpen,
} from 'lucide-react';
import { TOOL_VERSIONS } from '../config/versions';
import { USAGE_SCREENSHOTS } from './usageScreenshotBadges';
import measuredGeometry from './usage-screenshot-geometry.json';
import './HowToUse.css';

/**
 * ユーザー向けの更新履歴。
 *
 * technical changelog ではなく「使う人から見て何ができるようになったか」を書く。
 * PR番号・SHA・内部実装の用語はここには入れない。新しいものを先頭に追加する。
 */
interface ReleaseNote {
    date: string;
    tool: string;
    version: string;
    headline?: string;
    changes: string[];
}

const releaseHistory: ReleaseNote[] = [
    {
        date: '2026/12/17',
        tool: 'PDF加工',
        version: '1.5.2',
        headline: '半透明レイヤ追加で、確かめられないページだけ元のまま残して続行',
        changes: [
            '「半透明レイヤ追加」で、内容を安全に確かめられないページがあると、これまではPDF全体を加工せずに中止していました。今後は、そのページだけレイヤーを追加せずに元のまま残し、ほかのページには追加します。',
            '元のまま残したページは、結果の欄にページ番号で表示します。「理由を見る」で、ページごとの理由を確認できます。',
            '「両方実行」でも同じです。モノクロ化はすべてのページに行い、半透明レイヤは確かめられたページだけに重ねます。',
            'どのページも確かめられない場合や、PDFのレイヤー設定を安全に読み取れない場合は、これまでどおり理由を表示して中止します。',
        ],
    },
    {
        date: '2026/12/17',
        tool: 'PDF抽出・統合',
        version: '2.0.15',
        headline: 'レイヤーを含む一部のPDFで抽出・統合の対応を改善',
        changes: [
            'レイヤー一覧に登録されていないレイヤーを含む一部のPDF（CADから書き出した図面など）を、抽出・統合できるようになりました。これまでは理由を表示して中止していました。登録されていないレイヤーは、元のPDFと同じく登録されないまま出力に残ります。',
            'レイヤーの自動表示設定（表示・印刷・書き出し時の設定）のうち、出力するページで使わないレイヤーの分は除いて書き出します。除いた場合は、その件数を画面でお知らせします。出力に残るレイヤーの初期表示と切り替えの設定は、元のPDFから引き継ぎます。',
            '出力するページで使わないレイヤーは含めないため、PDFビューアのレイヤー一覧の項目が元のPDFより少なくなる場合があります。',
            'レイヤー設定を安全に読み取れないPDFは、これまでどおり理由を表示して中止します。',
        ],
    },
    {
        date: '2026/11/13',
        tool: 'PDF抽出・統合',
        version: '2.0.14',
        headline: 'ページを選んでもサムネイルが消えないように修正',
        changes: [
            '「抽出」でページを選ぶと、すべてのサムネイルが「…」に戻り、表示されなくなる不具合を修正しました。',
            '「統合」のタブに切り替えてから「抽出」に戻ったときも、同じように表示されなくなっていました。こちらも修正しています。',
            'ページの選択を変えると、実行中の書き出しはこれまでどおり中止します。書き出したPDFの内容は変わりません。',
        ],
    },
    {
        date: '2026/11/13',
        tool: '図面管理',
        version: '0.3.0',
        headline: '図面一式のチェックと判断記録を追加',
        changes: [
            '図面番号の重複、表題欄の未確定項目、手入力した図面一覧との照合ができます。',
            '指摘ごとに判断とコメントを記録し、履歴を確認できます。',
            '作業の保存・再開と最終レポートには、まだ対応していません。',
        ],
    },
    {
        date: '2026/11/13',
        tool: 'PDF加工',
        version: '1.5.1',
        headline: '高さの低いウィンドウでも「実行開始」まで操作可能に',
        changes: [
            '右側の設定欄を縦にスクロールできるようになりました。高さの低いウィンドウでも「実行開始」まで移動できます。',
        ],
    },
    {
        date: '2026/11/13',
        tool: 'PDF比較',
        version: '1.2.1',
        headline: '回転設定がそろった図面を本来の向きで表示',
        changes: [
            '対応するページの回転設定が同じ場合、比較画面と書き出しを図面本来の向きにそろえます。',
            '回転設定が混在する場合は用紙の向きで表示します。回転設定だけの違いは差分として数えません。',
        ],
    },
    {
        date: '2026/10/31',
        tool: 'PDF加工',
        version: '1.5.0',
        changes: [
            '「半透明レイヤ追加」で重ねた色が、独立したPDFレイヤー「PDF ArchiTools 半透明オーバーレイ」になりました。対応PDFビューアのレイヤー一覧で、表示・非表示を切り替えられます（初期状態は表示）。非表示にすると、重ねる前の図面が表示されます。',
            '重ねた色は、注釈ではなく、ページ本体の描画として加えます。そのため、注釈として選択される対象にはなりません。元のPDFにある注釈は、これまでどおりレイヤーより上に表示されます。',
            '「両方実行」では、レイヤーを非表示にして表示されるのは、モノクロ化した後の内容です。元の色には戻りません。',
            '「半透明レイヤ追加」では、PDFにもともとあるレイヤーはそのまま残し、その後ろに新しいレイヤーを加えます。PDFのレイヤー設定やページの内容を安全に読み取れない場合は、そのPDFは加工せずに理由を表示して中止します。',
            '加工の前にページの内容を確かめるようになったため、大きなPDFでは以前より時間がかかることがあります。レイヤーの表示や切り替えの方法は、お使いのPDFビューアによって異なります。',
        ],
    },
    {
        date: '2026/10/20',
        tool: '図面管理',
        version: '0.2.0',
        changes: [
            '表題欄の読み取りと確定に対応しました。ページの上で、図面番号・図面名称・版・日付の4つの範囲をご自身でドラッグして指定し（プロファイル）、チェックしたページに割り当てて読み取ります。表題欄を自動で探したり、用紙サイズなどから推測して割り当てたりはしません。',
            'PDFに文字がある範囲はその文字を、ない範囲はブラウザ内の文字認識（OCR）で読み取ります。読み取りは途中で中止できます。',
            '読み取った値は、ページごとに表題欄の原図（指定した範囲の画像）と見比べて、1ページずつ確定します。値ごとに取得方法（PDFの文字／OCR／読み取れず）が表示され、値は修正できます。まとめて確定する機能はありません。',
            '読み取りや確定の後でプロファイルの範囲を変えると、読み取りと確定のやり直しが必要になります。以前の確定は履歴に残ります。',
            '読み取りを中止した後も、文字認識（OCR）の終了を待つため、ほかの操作ができるようになるまで時間がかかることがあります。文字認識（OCR）を安全に終了できたことを確かめられない場合は、表題欄の読み取りができなくなります。開いたPDFを安全に閉じられたことを確かめられない場合も、読み取りや確定ができなくなります。どちらの場合も、ページを再読み込みしてください。',
            '処理はすべてブラウザ内で行い、PDFをサーバーや外部のサービスへ送信しません。プロファイル・読み取り値・確定した値も保存されず、ページを閉じると消えます。',
            '図面一式のチェック（番号の重複や抜けなど）と、作業内容の保存・再開には、まだ対応していません。',
        ],
    },
    {
        date: '2026/10/10',
        tool: '図面管理',
        version: '0.1.0',
        changes: [
            '新しいツール「図面管理」を追加しました。図面一式のPDFをまとめて読み込み、どのファイルに何ページあり、各ページがどの用紙サイズ・向きかを一覧で確認できます。',
            '複数のPDFを選ぶと、1ファイルずつ順に読み込みます。ファイルごとに内容の識別情報（SHA-256）を計算し、名前が違っても中身が同じファイルは重ねて追加しません。',
            'ページ一覧には、用紙サイズ・向き・回転と、PDF内にテキスト情報があるかどうかを表示します。ページ数が多くても一覧は軽く動きます。',
            '一覧で選んだページを、読み取り専用のプレビューで拡大・縮小しながら確認できます。PDFファイル自体は変更しません。',
            '処理はすべてブラウザ内で行い、PDFをサーバーへ送信しません。読み込んだ内容は保存されず、ページを閉じると消えます。',
            '表題欄の読み取り、図面一式のチェック、作業内容の保存・再開には、まだ対応していません。',
        ],
    },
    {
        date: '2026/10/03',
        tool: 'PDF加工',
        version: '1.4.0',
        changes: [
            '「最適化」が、PDFに埋め込まれた画像を無損失で圧縮し直すようになりました。画質と解像度はそのままで、図面のスキャンや比較結果のPDFなど、画像が大部分を占めるPDFが大幅に小さくなることがあります。',
            '検索できる文字・ベクター・注釈・リンク・フォーム・回転・メタデータはそのまま残ります。JPEGへの変換や解像度の低下は行いません。JPEGなど、すでに効率のよい形式の画像はそのまま残します。',
            '1%以上小さくならなかった場合は、元のファイルをそのまま返します。',
            '最適化は1ファイルずつ処理します。複数のファイルを選んだまま実行した場合は、どのファイルも処理せずに理由を表示します。ほかの加工は、これまでどおり複数ファイルをまとめて処理できます。',
            '約250 MiBのPDFを最適化するには、処理メモリ上限を1 GiB以上にしてください。足りない場合は、処理を始める前に理由を表示して中止します。',
        ],
    },
    {
        date: '2026/09/29',
        tool: 'PDF比較',
        version: '1.2.0',
        changes: [
            '比較結果のPDF（Export）を、画質を落とさずに圧縮して書き出すようになりました。A1の図面5ページ・150 DPIのような大判の比較も、ページを分けずに1つのPDFとして書き出せます。',
            '書き出したPDFのファイルサイズは、図面の内容によって以前より大幅に小さくなります（線画中心の図面では数MB程度）。',
            '選んだ解像度（DPI）やページを、アプリが自動で下げたり減らしたりすることはありません。安全に書き出せない場合は、理由を表示して中止し、ファイルは作成されません。',
            '書き出し設定に、作業メモリの見積りと出力サイズの安全上限を表示するようにしました。実際のファイルサイズは図面の内容によってこれより小さくなります。',
            '変更箇所抽出レポートの書き出し方法は変わりません。',
        ],
    },
    {
        date: '2026/09/27',
        tool: 'PDF抽出・統合',
        version: '2.0.13',
        changes: [
            '安全のために設けている読み込み・書き出しの上限値を見直しました。一部の上限はより慎重な値に変更しています。',
            'これらの上限は「この数値まで対応できることを保証する」ものではなく、安全に処理できないと判断した場合に理由を示して中止するための基準です。',
        ],
    },
    {
        date: '2026/09/08',
        tool: 'PDF加工',
        version: '1.3.1',
        changes: [
            'PDFの読み込み・表示に必要なPDF.js workerを、外部CDNから取得せずアプリ同梱のものを使用するよう修正しました。',
            'PDFファイル自体を外部サービスへ送信する処理はありません。',
        ],
    },
    {
        date: '2026/09/08',
        tool: 'PDF抽出・統合',
        version: '1.1.2',
        changes: [
            'PDFの読み込み・ページ表示で外部CDNを使用せず、アプリ同梱のworkerを利用するよう修正しました。',
            'この修正により、PDF表示に使うPDF.js workerについては、すべてのツールで外部CDNからの取得がなくなりました。',
        ],
    },

    {
        date: '2026/09/08',
        tool: 'PDF加筆',
        version: '1.2.0',
        changes: [
            '注釈を付けたPDFを保存しても、元のPDFのベクターの線や検索できる文字情報が残るようになりました。',
            '書き加えた文字注釈も、PDF上で検索できる文字として保存されます。',
            '文字の書体は、保存時にアプリ同梱の互換フォントへ置き換わります。',
            '互換フォントで表現できない文字を含む文字注釈は、画像として保存され、検索の対象外になります。',
            '表示中のレイヤーだけが保存されます。非表示のレイヤーは出力されません。',
            '消しゴム（ピクセル）を使った部分は、その周囲だけが透明画像として保存されます。',
            '電子署名付き・パスワード保護・破損したPDFは保存できません。理由を表示して中断します。',
            '元のPDFは変更されず、別名（例: drawing_annotated.pdf）で保存されます。',
        ],
    },
    {
        date: '2026/09/07',
        tool: 'PDF加筆',
        version: '1.1.2',
        changes: [
            'PDFを開く際、表示処理に必要なPDF.js workerを外部CDNから取得せず、アプリに同梱されたworkerを使用するよう修正しました。',
            'PDFファイル自体を外部サービスへ送信する処理はありません。',
        ],
    },
    {
        date: '2026/09/07',
        tool: 'PDFテキスト化',
        version: '1.7.0',
        changes: [
            '表題欄の位置を指定して、1ページ1行の図面一覧をExcel（.xlsx）へ書き出せるようになりました。',
            '図面番号・図面名称・版・日付の4項目を、代表ページ上で範囲指定します。',
            '指定した表題欄をどのページに使うかは、ページ番号で明示的に割り当てます。',
            '文字情報がある項目はそのまま読み取り、ない項目だけ画像から認識します。',
            'すべての行を1件ずつ確認するまで、Excelは作成されません。',
            '未割り当てのページも一覧から消えず、理由付きの行として残ります。',
        ],
    },
    {
        date: '2026/09/06',
        tool: 'PDFテキスト化',
        version: '1.6.0',
        changes: [
            '文字情報を持つPDFの表を、範囲を指定してExcel（.xlsx）へ書き出せるようになりました。',
            'ページ上で範囲をドラッグすると、罫線のある表は罫線に合わせて調整されます。',
            '復元した表は画面で確認・編集でき、確定するまでExcelは作成されません。',
            'すべての値はテキストとして書き出します。空白セルは空白のまま保持します。',
            '結合セルの復元、書式・数式の再現、画像PDF（スキャン）の表抽出には対応していません。',
        ],
    },
    {
        date: '2026/09/05',
        tool: 'PDFテキスト化',
        version: '1.5.0',
        changes: [
            'PDFの文字を編集可能なWord（.docx）へ書き出せるようになりました。',
            '文字情報を持つページはその文字を、スキャンページはOCRの結果を使います。',
            '元のPDFのページ順を保ち、ページの区切りをWordの改ページとして入れます。',
            '元PDFのレイアウト・表・画像を再現する機能ではありません。',
        ],
    },
    {
        date: '2026/09/05',
        tool: 'PDFテキスト化',
        version: '1.4.0',
        changes: [
            'スキャンPDFのOCR前に、ページの傾きを補正できるようになりました。',
            '軽微なスキャンノイズを取り除いてから文字認識へ渡せるようになりました。',
            '前処理は文字認識用の画像だけに適用され、元のPDFの見た目は変わりません。',
            'どちらも初期状態はオフです。必要なときにチェックしてご利用ください。',
        ],
    },
    {
        date: '2026/09/05',
        tool: 'PDFテキスト化',
        version: '1.3.1',
        changes: [
            'PDF読み込み時に1ページ目のプレビューが正しく表示されない問題を修正しました。',
        ],
    },
    {
        date: '2026/09/05',
        tool: 'PDFテキスト化',
        version: '1.3.0',
        changes: [
            'PDFから文字をTXTファイルとして書き出せるようになりました。',
            '文字情報を持つページは、その文字を直接取得します。',
            'スキャンページは日本語・英語のOCRを行います。',
            '文字ページとスキャンページが混在したPDFにも対応します。',
            '元のPDFのページ順を維持して書き出します。',
        ],
    },
    {
        date: '2026/09/04',
        tool: 'PDF加工',
        version: '1.3.0',
        changes: [
            '「図枠一括更新」を追加しました。',
            '図枠の日付やステータスの文字を、複数ページへ一括で反映できます。',
            '代表ページで更新したい場所をドラッグして選び、最大3か所まで設定できます。',
            '用紙に対する相対位置で反映するため、A1とA3が混在していても同じ位置に入ります。',
            'ページ全体を画像化せずに処理します。',
        ],
    },
    {
        date: '2026/09/04',
        tool: 'PDF加工',
        version: '1.2.0',
        changes: [
            '「図面サイズ統一」を追加しました。',
            'A0〜A4への一括統一、または「最初のページに合わせる」を選べます。',
            'A1とA3などが混在したPDFを、1つの用紙サイズにそろえられます。',
            '線や文字はベクターのまま、検索できる文字情報も保持したまま処理します。',
        ],
    },
    {
        date: '2026/09/03',
        tool: 'PDFテキスト化',
        version: '1.2.0',
        changes: [
            '日本語・英語の文字認識（OCR）に対応しました。',
            'スキャンしたPDFから、検索・選択できるPDFを作れます。',
            'ページごとに「文字情報あり」「スキャン画像」を判定します。',
            '文字情報がないページだけをOCRするため、必要なところだけ処理します。',
            '文字認識はブラウザ内で実行されます。',
        ],
    },
];

const VersionBadge = ({ version }: { version: string }) => (
    <span style={{
        fontSize: '0.75rem',
        backgroundColor: '#f0f0f0',
        color: '#666',
        padding: '2px 8px',
        borderRadius: '12px',
        border: '1px solid #ddd',
        whiteSpace: 'nowrap',
        flexShrink: 0,
    }}>
        v{version}
    </span>
);

/** The six tools, in the order the top navigation shows them. */
const TOOL_IDS = ['annotator', 'comparator', 'processor', 'split-merge', 'textifier', 'drawing-set'] as const;
type ToolId = typeof TOOL_IDS[number];

/** The tool a URL hash points at, or null when it points elsewhere. */
function hashToolId(): ToolId | null {
    if (typeof window === 'undefined') return null;
    const id = window.location.hash.replace('#', '');
    return (TOOL_IDS as readonly string[]).includes(id) ? (id as ToolId) : null;
}

function scrollToHash(): void {
    const id = window.location.hash.replace('#', '');
    if (!id) return;
    // After the panel has been laid out, or the browser lands where the header
    // used to be rather than where it is now.
    requestAnimationFrame(() => {
        // A tool link points at its section wrapper; anything else -- the
        // release history -- is an id in its own right.
        const target = document.getElementById(`usage-section-${id}`) ?? document.getElementById(id);
        target?.scrollIntoView({ block: 'start' });
    });
}

const latestReleaseDate = releaseHistory[0]?.date;
const latestReleases = releaseHistory.filter((release) => release.date === latestReleaseDate);

export function HowToUse() {
    // Everything starts closed, so opening the guide shows the six tools
    // rather than the first tool's manual. A link straight to one tool is the
    // exception, and it is read here rather than in an effect so the very
    // first render already has the right section open.
    const [openId, setOpenId] = useState<ToolId | null>(hashToolId);

    useEffect(() => {
        const onHashChange = () => {
            const id = hashToolId();
            if (id) setOpenId(id);
            scrollToHash();
        };
        window.addEventListener('hashchange', onHashChange);
        // A deep link that was already in the URL still has to be scrolled to.
        if (window.location.hash) scrollToHash();
        return () => window.removeEventListener('hashchange', onHashChange);
    }, []);

    const toggle = (id: ToolId) => setOpenId((current) => (current === id ? null : id));

    return (
        <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', overflowY: 'auto', height: '100%', boxSizing: 'border-box' }}>
            <div style={{ textAlign: 'center', marginBottom: '24px', padding: '0 12px' }}>
                <h2 style={{ fontSize: 'clamp(1.3rem, 3.2vw, 2rem)', margin: '0 0 8px', color: '#fff' }}>
                    建築設計お役立ちPDFツール集へようこそ
                </h2>
                <p style={{ color: '#ccc', margin: '0 0 8px' }}>
                    6つのツールの使い方ガイドです。読みたいツールを選ぶと説明が開きます。
                </p>
                <p style={{ margin: '0 0 8px', fontSize: '0.85em', color: '#ffecb3', lineHeight: 1.6 }}>
                    ※ 読み込んだPDFファイルは、お使いのブラウザ内で処理されます。
                    文字認識（OCR）もブラウザ内で実行され、PDFを外部のAI・OCRサービスへ送信することはありません。
                </p>
                <p style={{ margin: 0, fontSize: '0.85em', color: '#9fd3ff' }}>
                    <History size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '6px' }} />
                    最近の更新: {latestReleases.map((release, index) => (
                        <span key={`${release.tool}:${release.version}`}>
                            {index > 0 && ' ／ '}
                            <b>{release.tool}</b>：{release.headline ?? release.changes[0]}（v{release.version}）
                        </span>
                    ))}
                    — <a href="#release-history" style={{ color: '#9fd3ff' }}>更新履歴</a>
                </p>
            </div>

            <div className="usage-accordion">
                {/* 1. ANNOTATOR */}
                <ToolSection
                    id="annotator"
                    number={1}
                    accent="#4a90e2"
                    icon={<PenTool size={22} />}
                    titleJa="PDF加筆"
                    titleEn="Annotator"
                    summary="PDFへ手書き・文字・計測情報を追加"
                    version={TOOL_VERSIONS.annotator.version}
                    open={openId === 'annotator'}
                    onToggle={toggle}
                >
                    <p style={{ marginTop: 0 }}>
                        PDF図面に手書き感覚で加筆できるツールです。タブレットやペン入力に対応し、
                        距離・面積の計測もできます。PDF表示・読み込みに必要な処理も、
                        アプリに同梱されたworkerを使用します。
                    </p>

                    <ScreenWithBadges screenshot="annotator" />

                    <div style={gridStyle}>
                        <BadgeCard n={1} icon={<ZoomIn size={18} />} title="表示・ズーム">
                            <ul style={listStyle}>
                                <li>ズームの拡大・縮小、スライダー、等倍に戻すボタン。</li>
                                <li>Alt キーを押しながらホイールでもズームできます。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={2} icon={<MousePointer2 size={18} />} title="描画・消去・テキスト・範囲選択">
                            <ul style={listStyle}>
                                <li><b>ペン:</b> フリーハンドで描きます。</li>
                                <li><b>消しゴム:</b> ピクセル／線ごと／矩形／投げ縄の4種類。</li>
                                <li><b>テキスト:</b> クリックした位置に文字を入力します（サイズ・書体を選択可）。</li>
                                <li><b>選択:</b> クリック選択のほか、矩形・投げ縄で範囲選択できます。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={3} icon={<Ruler size={18} />} title="計測・縮尺の設定">
                            <ul style={listStyle}>
                                <li><b>計測:</b> 距離（直線）／折れ線／面積の3種類。折れ線と面積はダブルクリックで確定します。</li>
                                <li><b>縮尺校正:</b> 長さの分かっている箇所をなぞり、実寸を入力します。</li>
                                <li><b>プリセット:</b> 1:1 〜 1:1000 から選べます。単位は mm / cm / m / km / in / ft。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={4} icon={<Layers size={18} />} title="複製・削除／色・太さ・透明度／レイヤー">
                            <ul style={listStyle}>
                                <li>選択した内容の複製・削除。Delete キーでも削除できます。</li>
                                <li>色は10色のパレットと自由な色指定。太さ・透明度・筆圧のオン／オフ。</li>
                                <li>レイヤーの追加・表示切替・削除ができます。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={5} icon={<Download size={18} />} title="PDFとして保存">
                            <ul style={listStyle}>
                                <li>加筆した内容を含めてPDFとしてダウンロードします。</li>
                            </ul>
                        </BadgeCard>
                    </div>

                    <div style={{ ...cardStyle, borderLeft: '6px solid #b0b0b0', marginTop: '20px' }}>
                        <h4 style={cardHeadStyle}><Settings size={18} /> 知っておくこと</h4>
                        <ul style={listStyle}>
                            <li>
                                <b>保存されるPDFは、元のPDFに注釈を書き加えたものです。</b>
                                元のPDFが持っていた文字情報・ベクターの線・画像・フォーム・注釈は、
                                保存後のファイルにも残ります。
                                元のPDFは変更されず、別名（例: drawing_annotated.pdf）で保存されます。
                            </li>
                            <li>
                                書き加えた文字注釈は、PDF上で検索できる文字として保存されます。
                                ただし画面で選んだ書体はPDFに埋め込めないため、
                                <b>アプリ同梱の互換フォントへ置き換わります</b>。
                                互換フォントに字形がない文字（絵文字など）を含む文字注釈は画像として保存され、
                                その注釈は検索の対象外になります。保存後に件数を表示します。
                            </li>
                            <li>
                                保存されるのは<b>表示中のレイヤーだけ</b>です。非表示のレイヤーは出力されません。
                            </li>
                            <li>
                                消しゴム（ピクセル）で消した部分は、PDFの図形として表現できないため、
                                その周囲だけが透明画像として保存されます。
                                画像化に必要な大きさが上限（800万ピクセル）を超える場合は、保存を中断します。
                                画質を落としたりページ全体を画像化したりはしません。
                            </li>
                            <li>
                                電子署名付き・パスワード保護・破損したPDF、
                                署名の有無を確認できないPDF、およびXFAフォームを含むPDFは保存できません。
                                強制保存はできません。
                            </li>
                            <li>
                                消しゴムが消すのは書き加えた注釈だけです。
                                <b>元のPDFの内容は消えません（黒塗り・墨消しではありません）。</b>
                            </li>
                            <li>四角・円・矢印などの図形を描くツールはありません。ペン・テキスト・計測が対象です。</li>
                            <li>レイヤーは追加・表示切替・削除のみです（名前の変更・並べ替え・レイヤーごとの透明度はありません）。</li>
                            <li>計測の線は青色・固定の太さで描かれ、パレットの色や太さの設定は反映されません。</li>
                        </ul>
                    </div>
                </ToolSection>

                {/* 2. COMPARATOR */}
                <ToolSection
                    id="comparator"
                    number={2}
                    accent="#e24a4a"
                    icon={<Blend size={22} />}
                    titleJa="PDF比較"
                    titleEn="Comparator"
                    summary="最大4つのPDFを重ねて変更箇所を確認"
                    version={TOOL_VERSIONS.comparator.version}
                    open={openId === 'comparator'}
                    onToggle={toggle}
                >
                    <p style={{ marginTop: 0 }}>
                        複数のPDFを色分けして重ね合わせ、どこが変わったかを目で確認するツールです。
                        一致している部分と変わっている部分を色で見分けられます。
                    </p>

                    <ScreenWithBadges screenshot="comparator" />

                    <div style={gridStyle}>
                        <BadgeCard n={1} icon={<UploadCloud size={18} />} title="PDFの読み込みと表示切替">
                            <ul style={listStyle}>
                                <li>最大4つまで読み込めます。<b>Blue (Base)</b> ／ <b>Red</b> ／ <b>Green</b> ／ <b>Yellow</b> の色が割り当てられます。</li>
                                <li>各枠の目のアイコンで、そのPDFの表示・非表示を切り替えられます。</li>
                                <li>比較には表示中のPDFが2つ以上必要です。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={2} icon={<Eye size={18} />} title="一致箇所の色と透明度">
                            <ul style={listStyle}>
                                <li>すべてのPDFで一致している部分の色と、その透明度を変更できます。</li>
                                <li>一致箇所を薄くすると、変更箇所が見つけやすくなります。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={3} icon={<FileText size={18} />} title="変更箇所抽出レポート">
                            <ul style={listStyle}>
                                <li>変更が見つかったページだけを切り出したPDFを作成します。</li>
                                <li>表示中のPDFが2つ以上必要です。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={4} icon={<ZoomIn size={18} />} title="ページ移動・ズーム・許容値">
                            <ul style={listStyle}>
                                <li>ページの前後移動、ズーム（スライダー／Fit／1:1、Ctrl+ホイール）。</li>
                                <li><b>許容値（同じ位置とみなす距離）：</b>0〜0.15 mm（0.05 mm刻み、既定値0）。許容値を大きくすると微小な位置差を吸収できますが、小さな文字・寸法・記号・形状の変更も検出されにくくなる場合があります。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={5} icon={<Download size={18} />} title="書き出し設定と実行">
                            <ul style={listStyle}>
                                <li><b>対象ページ:</b> すべて／現在のページ／範囲指定（例: 1-3, 5）。</li>
                                <li><b>画質:</b> 72 / 150 / 300 / 450 DPI から選べます。</li>
                                <li><b>作業メモリの上限:</b> 512 MiB（推奨）／1 GiB／2 GiB。自動で上がることはありません。</li>
                                <li>設定欄に、作業メモリの見積りと<b>出力サイズの安全上限</b>、書き出せるかどうかが表示されます。実際のファイルサイズは図面の内容によってこれより小さくなります。</li>
                            </ul>
                        </BadgeCard>
                    </div>

                    <p style={calloutStyle}>
                        比較結果は画像として重ね合わせたものです。文字を検索できるPDFにはなりません。
                        比較結果のPDFは画質を落とさずに圧縮して書き出すため、A1の図面を複数ページまとめて書き出せます。
                        選んだDPIやページが自動で下がることはなく、安全に書き出せない場合は理由を表示して中止します（ファイルは作成されません）。
                        高いDPIを選ぶほど書き出しに時間がかかり、300 DPI以上では作業メモリの上限を1 GiB以上にする必要がある場合があります。
                    </p>
                </ToolSection>

                {/* 3. PROCESSOR */}
                <ToolSection
                    id="processor"
                    number={3}
                    accent="#7b4ae2"
                    icon={<Settings size={22} />}
                    titleJa="PDF加工"
                    titleEn="Processor"
                    summary="図面サイズ統一・図枠更新など7種類の加工"
                    version={TOOL_VERSIONS.tools.version}
                    open={openId === 'processor'}
                    onToggle={toggle}
                >
                    <p style={{ marginTop: 0 }}>
                        複数のPDFへ同じ加工をまとめて行うツールです。7種類の加工から1つを選んで実行します。
                    </p>

                    <ScreenWithBadges screenshot="processor" />

                    <div style={gridStyle}>
                        <BadgeCard n={1} icon={<Settings size={18} />} title="7種類の加工メニュー">
                            <ul style={listStyle}>
                                <li><b>半透明レイヤ追加</b> — 全ページへ半透明の色を重ねます。重ねた色は独立したPDFレイヤー「PDF ArchiTools 半透明オーバーレイ」になり、対応PDFビューアのレイヤー一覧で表示・非表示を切り替えられます。非表示にすると重ねる前の図面が表示されます。重ねた色は注釈ではなくページ本体の描画なので、注釈として選択される対象にはなりません。内容を安全に確かめられないページは、レイヤーを追加せず元のまま残し、結果の欄にページ番号を表示します。</li>
                                <li><b>モノクロ化</b> — グレースケールにします。</li>
                                <li><b>両方実行</b> — モノクロ化のあとに半透明レイヤを重ねます。レイヤーを非表示にして表示されるのはモノクロ化した後の内容で、元の色や構造には戻りません。</li>
                                <li><b>余白生成</b> — 指定した向きへ余白を追加します。</li>
                                <li><b>図面サイズ統一</b> — 用紙サイズをそろえます。</li>
                                <li><b>図枠一括更新</b> — 図枠の文字を全ページへ反映します。</li>
                                <li><b>最適化</b> — 画質・解像度を保ったまま、埋め込み画像を無損失で圧縮し直して軽くします（1ファイルずつ）。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={2} icon={<UploadCloud size={18} />} title="PDFの読み込み">
                            <ul style={listStyle}>
                                <li>ドラッグ&amp;ドロップ、またはクリックして選択します。複数まとめて追加できます。</li>
                                <li>1ファイルならPDFがそのまま、複数ならZIPでダウンロードされます（最適化は1ファイルずつ）。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={3} icon={<Settings size={18} />} title="選んだ加工の設定">
                            <ul style={listStyle}>
                                <li>選んだ加工に応じて、色・不透明度・用紙サイズなどの設定が表示されます。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={4} icon={<Play size={18} />} title="実行開始">
                            <ul style={listStyle}>
                                <li>「実行開始」で処理します。ファイルごとに進捗と結果が表示されます。</li>
                            </ul>
                        </BadgeCard>
                    </div>

                    <div style={gridStyle}>
                        <div style={{ ...cardStyle, borderLeft: '6px solid #7b4ae2' }}>
                            <h4 style={cardHeadStyle}><Ruler size={18} /> 図面サイズ統一</h4>
                            <ul style={listStyle}>
                                <li>A0 / A1 / A2 / A3 / A4 のいずれか、または「最初のページに合わせる」を選べます（初期値は A1）。</li>
                                <li>縦横比が違う場合は、内容が切れないように中央に配置します。切り取りは行いません。</li>
                                <li>線や文字はベクターのまま、検索できる文字情報も保持したまま処理します。</li>
                            </ul>
                            <p style={noteStyle}>
                                表示範囲の外に隠れていた注釈が新しい用紙で見えてしまう可能性がある場合は、
                                安全のため処理を中止します。
                            </p>
                        </div>

                        <div style={{ ...cardStyle, borderLeft: '6px solid #7b4ae2' }}>
                            <h4 style={cardHeadStyle}><Stamp size={18} /> 図枠一括更新</h4>
                            <ul style={listStyle}>
                                <li>代表ページで更新したい場所をドラッグして選び、最大3か所まで設定できます。</li>
                                <li>入力した文字を全ページの同じ位置へ反映します。</li>
                                <li>用紙に対する相対位置で反映するため、A1とA3が混在していても同じ位置に入ります。</li>
                                <li>実行前にプレビューで位置と文字を確認してください。</li>
                            </ul>
                            <p style={{ ...calloutStyle, background: '#fdecea', borderColor: '#f5c6cb', color: '#8a2b22', marginTop: '10px' }}>
                                <b>墨消し（redaction）ではありません。</b>
                                新しい文字で表示を上書きするだけで、元の文字はPDFの内部に残る可能性があります。
                                機密情報を消す目的では使用しないでください。
                            </p>
                        </div>

                        <div style={{ ...cardStyle, borderLeft: '6px solid #7b4ae2' }}>
                            <h4 style={cardHeadStyle}><FileText size={18} /> 最適化</h4>
                            <ul style={listStyle}>
                                <li>埋め込み画像のうち再圧縮に向くものを、画質・解像度を保ったまま無損失で圧縮し直します。</li>
                                <li>文字・ベクター・注釈・リンク・フォーム・回転・メタデータはそのまま残ります。</li>
                                <li>JPEGへの変換や解像度の低下は行いません。JPEGなど、すでに効率のよい形式の画像はそのまま残します。</li>
                                <li>1%以上小さくならなかった場合は、元のファイルをそのまま返します。</li>
                            </ul>
                            <p style={noteStyle}>
                                1ファイルずつ処理します。約250 MiBのPDFには処理メモリ上限1 GiB以上が必要です。
                                どのPDFでも大きく小さくなるとは限りません。
                            </p>
                        </div>
                    </div>
                </ToolSection>

                {/* 4. EXTRACT & MERGE */}
                <ToolSection
                    id="split-merge"
                    number={4}
                    accent="#2aa198"
                    icon={<Combine size={22} />}
                    titleJa="PDF抽出・統合"
                    titleEn="Extract / Merge"
                    summary="ページの抜き出しと複数PDFの結合"
                    version={TOOL_VERSIONS.splitMerge.version}
                    open={openId === 'split-merge'}
                    onToggle={toggle}
                >
                    <p style={{ marginTop: 0 }}>
                        1つのPDFから必要なページだけを抜き出す「PDF抽出」と、複数のPDFを1つにまとめる「PDF統合」があります。
                        <b>画面上部のタブで切り替えて使います。抽出と統合が同時に表示されることはありません。</b>
                    </p>

                    <h4 style={subHeadStyle}>PDF抽出 (Extract)</h4>
                    <ScreenWithBadges screenshot="split_extract" />

                    <div style={gridStyle}>
                        <BadgeCard n={1} icon={<Scissors size={18} />} title="抽出／統合の切替タブ">
                            <ul style={listStyle}>
                                <li>「PDF抽出 (Extract)」と「PDF統合 (Merge)」をここで切り替えます。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={2} icon={<UploadCloud size={18} />} title="PDFの読み込みと表示サイズ">
                            <ul style={listStyle}>
                                <li>PDFを1つ読み込むと、全ページがサムネイルで並びます。</li>
                                <li>「表示サイズ」でサムネイルの大きさを変えられます。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={3} icon={<FileText size={18} />} title="ページを選択">
                            <ul style={listStyle}>
                                <li>サムネイルをクリックすると選択され、青い枠が付きます。もう一度クリックで解除します。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={4} icon={<Download size={18} />} title="選択したページを書き出し">
                            <ul style={listStyle}>
                                <li>1ページ以上選ぶとボタンが表示されます。</li>
                                <li>書き出されるページは、選んだ順ではなく元のページ順に並びます。</li>
                            </ul>
                        </BadgeCard>
                    </div>

                    <h4 style={{ ...subHeadStyle, marginTop: '24px' }}>PDF統合 (Merge)</h4>
                    <ScreenWithBadges screenshot="split_merge" />

                    <div style={gridStyle}>
                        <BadgeCard n={1} icon={<Scissors size={18} />} title="抽出／統合の切替タブ">
                            <ul style={listStyle}>
                                <li>「PDF統合 (Merge)」を選ぶと、結合の画面に切り替わります。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={2} icon={<UploadCloud size={18} />} title="PDFを追加">
                            <ul style={listStyle}>
                                <li>複数のPDFをまとめて追加できます。追加するたびにリストへ積み上がります。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={3} icon={<ArrowUp size={18} />} title="順序の入れ替えと削除">
                            <ul style={listStyle}>
                                <li>各行の <ArrowUp size={12} /> <ArrowDown size={12} /> で順番を入れ替えます。</li>
                                <li>×ボタンでリストから外します。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={4} icon={<Download size={18} />} title="統合PDFを書き出し">
                            <ul style={listStyle}>
                                <li>リストの順番どおりに、全ページを1つのPDFへ結合します。</li>
                            </ul>
                        </BadgeCard>
                    </div>

                    <h4 style={{ ...subHeadStyle, marginTop: '24px' }}>レイヤーを含むPDF</h4>
                    <ul style={listStyle}>
                        <li>レイヤー一覧に登録されていないレイヤーを含む一部のPDF（CADから書き出した図面など）も、抽出・統合できます。登録されていないレイヤーは、元のPDFと同じく登録されないまま出力に残ります。</li>
                        <li>レイヤーの自動表示設定（表示・印刷・書き出し時の設定）のうち、出力するページで使わないレイヤーの分は除いて書き出します。除いた場合は、その件数を画面でお知らせします。出力に残るレイヤーの初期表示と切り替えの設定は、元のPDFから引き継ぎます。</li>
                        <li>出力するページで使わないレイヤーは含めないため、PDFビューアのレイヤー一覧の項目が元のPDFより少なくなる場合があります。</li>
                        <li>レイヤー設定を安全に読み取れないPDFは、これまでどおり理由を表示して中止します。</li>
                    </ul>
                </ToolSection>

                {/* 5. TEXTIFIER */}
                <ToolSection
                    id="textifier"
                    number={5}
                    accent="#9e4ae2"
                    icon={<ScanText size={22} />}
                    titleJa="PDFテキスト化"
                    titleEn="Textifier"
                    summary="OCR・TXT・Wordへの文字情報変換"
                    version={TOOL_VERSIONS.textifier.version}
                    open={openId === 'textifier'}
                    onToggle={toggle}
                >
                    <p style={{ marginTop: 0 }}>
                        PDFの文字を取り出すツールです。日本語と英語に対応し、2つのモードがあります。
                    </p>
                    <ul style={{ ...listStyle, marginBottom: '16px' }}>
                        <li>
                            <b>OCR</b> — スキャンして画像になったPDFを文字認識し、
                            <b>文字を検索・選択できるPDF</b>を作ります。見た目は元のPDFのまま変わりません。
                        </li>
                        <li>
                            <b>Text Extraction</b> — PDFの文字を<b>TXTファイル</b>または
                            <b>編集可能なWord（.docx）</b>として書き出します。
                            文字情報を持つページはその文字をそのまま取り出し、スキャンページはOCRを行います。
                            元のPDFのページ順は維持されます。
                        </li>
                    </ul>

                    <ScreenWithBadges screenshot="textifier" />

                    <div style={gridStyle}>
                        <BadgeCard n={1} icon={<UploadCloud size={18} />} title="PDFの読み込みとプレビュー">
                            <ul style={listStyle}>
                                <li>1回につき1ファイルを処理します。1ページ目がプレビュー表示されます。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={2} icon={<Settings size={18} />} title="OCR前処理・モード・出力形式">
                            <ul style={listStyle}>
                                <li><b>OCR</b> → 出力形式は <b>PDF (Searchable)</b>。</li>
                                <li><b>Text Extraction</b> → <b>Text (.txt)</b> または <b>Word (.docx)</b>。</li>
                                <li><b>OCR前処理</b>（傾き補正・ノイズ除去）は初期状態はオフです。</li>
                                <li>すでに文字情報を持つページには文字認識を行いません。</li>
                            </ul>
                            <p style={noteStyle}>
                                モードや前処理を切り替えると、前の設定で作った結果は破棄されます。
                                切り替えたあとにもう一度実行してください。
                            </p>
                        </BadgeCard>

                        <BadgeCard n={3} icon={<Play size={18} />} title="実行開始">
                            <ul style={listStyle}>
                                <li>進捗がページ単位で表示され、途中でキャンセルできます（現在のページの認識完了後に反映）。</li>
                                <li>キャンセルした場合、途中までのファイルは保存されません。</li>
                                <li>完了後に「Download Result」から保存します（<b>_searchable.pdf</b> ／ <b>_extracted.txt</b> ／ <b>_extracted.docx</b>）。</li>
                            </ul>
                        </BadgeCard>
                    </div>

                    <div style={gridStyle}>
                        <div style={{ ...cardStyle, borderLeft: '6px solid #9e4ae2' }}>
                            <h4 style={cardHeadStyle}><ScanText size={18} /> TXT書き出しについて</h4>
                            <ul style={listStyle}>
                                <li>TXTにはページの区切り（<code>===== Page 1 =====</code>）が入り、ページ順は元のPDFのままです。</li>
                                <li>文字のないページも、ページの見出しだけは残ります。</li>
                                <li>段組みや表が複雑なページでは、文字の順序が見た目どおりにならない場合があります。</li>
                                <li>表をExcelの表として復元する機能ではありません。</li>
                                <li>スキャンページの文字の正確さは、元の画像の品質によって変わります。</li>
                            </ul>
                        </div>

                        <div style={{ ...cardStyle, borderLeft: '6px solid #2b579a' }}>
                            <h4 style={cardHeadStyle}><FileText size={18} /> Word（.docx）書き出しについて</h4>
                            <ul style={listStyle}>
                                <li>元のPDFのページ順を保ち、ページの区切りをWordの改ページとして入れます。文字のないページも区切りを残します。</li>
                                <li><b>PDFの見た目をWordへ再現する機能ではありません。</b></li>
                                <li>表の構造は復元しません。</li>
                                <li>画像・図形・線はWordへ移しません。文字だけを書き出します。</li>
                                <li>フォント・文字サイズ・太字などの体裁は再現しません。</li>
                                <li>Word側での実際のページ数は、お使いの環境やフォントによって変わることがあります。</li>
                            </ul>
                        </div>

                        <div style={{ ...cardStyle, borderLeft: '6px solid #4a90e2' }}>
                            <h4 style={cardHeadStyle}><Settings size={18} /> OCR前処理について</h4>
                            <ul style={listStyle}>
                                <li>補正するのは<b>文字認識用の画像だけ</b>です。元のPDFの見た目・線・文字情報は変更しません。</li>
                                <li>効果は元のスキャン画像の品質によって変わります。</li>
                                <li>傾きがほとんどないページや、判断できるだけの文字がないページでは、補正を行わないことがあります。</li>
                                <li>ノイズ除去は、紙の上に単独で載っている点だけを取り除きます。</li>
                                <li>ページサイズが非常に大きい場合は、前処理を行わずに文字認識します。その場合は画面にお知らせが出ます。</li>
                            </ul>
                        </div>

                        <div style={{ ...cardStyle, borderLeft: '6px solid #27ae60' }}>
                            <h4 style={cardHeadStyle}><FileSpreadsheet size={18} /> Excel (.xlsx) 出力 — 表を範囲指定して書き出す</h4>
                            <ScreenWithBadges screenshot="textifier_excel" />
                            <p style={noteStyle}>
                                Output Format で「Excel (.xlsx)」を選ぶと、ページ上で表の範囲を指定して
                                Excelへ書き出せます。PDF全体から表を自動で探す機能ではありません。
                            </p>
                            <ul style={listStyle}>
                                <li><b>文字情報を持つPDFのみ</b>対応します。画像PDF（スキャン）のページは対象外です。</li>
                                <li>ページを選び、表の範囲を<b>ドラッグで指定</b>します。</li>
                                <li>罫線のある表は、範囲が多少ずれていても<b>罫線に合わせて調整</b>されます。</li>
                                <li>罫線のない表は、指定した範囲の中の文字位置から復元します。</li>
                                <li>復元結果は<b>編集できる表として画面に表示</b>されます。内容を確認し、必要なら修正できます。</li>
                                <li><b>「内容を確認してこの表を確定」</b>を押すまでExcelは作成されません。</li>
                                <li>複数の表を確定でき、確定した表ごとに1シートを作成します。</li>
                                <li>ページの回転（90/180/270度）にも対応しています。</li>
                            </ul>
                            <p style={{ ...noteStyle, fontWeight: 600 }}>
                                内容の意味は自動判定していません。図枠・凡例など表の形をした部分を指定した場合も
                                表として復元されます。書き出す前に必ず内容をご確認ください。
                            </p>
                        </div>

                        <div style={{ ...cardStyle, borderLeft: '6px solid #16a085' }}>
                            <h4 style={cardHeadStyle}><FileSpreadsheet size={18} /> 図面一覧（Excel）— 表題欄から1ページ1行の一覧を作る</h4>
                            <p style={noteStyle}>
                                Output Format で「図面一覧（Excel）」を選ぶと、表題欄の位置を指定して
                                <b>1ページ＝1行</b>の図面一覧を作成できます。上の「Excel (.xlsx) 出力」は
                                1ページの中の表を書き出す機能で、こちらは<b>文書全体の図面リスト</b>を作る別の機能です。
                            </p>
                            <ul style={listStyle}>
                                <li>読み取る項目は<b>図面番号・図面名称・版・日付の4項目</b>です。これ以外は取得しません。</li>
                                <li>代表ページの上で、4つの範囲を<b>ご自身でドラッグして指定</b>します。表題欄を自動では探しません。</li>
                                <li>指定した範囲は「プロファイル」として保存し、<b>どのページに使うかをページ番号で割り当て</b>ます。
                                    用紙サイズが同じでも表題欄が違うことがあるため、割り当ては推測しません。</li>
                                <li>用紙サイズが違うページへの当てはめ方は、
                                    <b>「用紙サイズに比例」</b>か<b>「実寸固定」</b>から選びます。図面によってどちらが正しいかは異なります。</li>
                                <li>項目ごとに、<b>文字情報があればそれをそのまま読み取り</b>、無い項目だけ画像から文字認識します。
                                    ページ単位ではなく項目単位で切り替えます。</li>
                                <li>文字認識は<b>この端末の中だけ</b>で行います。ファイルが外部へ送信されることはありません。</li>
                                <li>大きな用紙（A1・A0など）でも、<b>表題欄の範囲だけ</b>を画像化して読み取ります。</li>
                                <li>ページの回転（90/180/270度）にも対応しています。</li>
                                <li>読み取った文字は<b>全文をそのまま確認できます</b>。表示される値は、その全文から取り出した候補です。</li>
                            </ul>
                            <p style={{ ...noteStyle, fontWeight: 600 }}>
                                <b>すべての行を1件ずつ確認するまで、Excelは作成されません。</b>
                                注意表示が付いていない行も確認が必要です。表示される「OCR内部スコア」は
                                認識エンジン自身の指標であり、<b>内容が正しいことの保証ではありません</b>。
                            </p>
                            <ul style={listStyle}>
                                <li><b>未割り当てのページも一覧から消えません。</b>理由付きの行として残ります。
                                    どのプロファイルにあたるかを勝手に推測することはありません。</li>
                                <li>図面番号が同じ行があれば注意表示を出します。文字が完全に一致する場合のみで、
                                    「A-101」と「A101」は別のものとして扱います。</li>
                                <li><b>抜けている図面番号の推定は行いません。</b>図面番号が飛んでいても、
                                    それが欠番なのか意図的なのかは判断できないためです。</li>
                                <li>プロファイルや割り当てを変更すると、確認済みの行は<b>未確認に戻ります</b>。
                                    画面の内容とダウンロードされるファイルが食い違わないようにするためです。</li>
                                <li>プロファイルは<b>その場限り</b>です。別のPDFへの引き継ぎや保存には対応していません。</li>
                                <li>一度に扱えるのは<b>1つのPDF</b>です。複数PDFのまとめ出力には対応していません。</li>
                                <li>すべての値はテキストとして書き出します。「001」のような先頭の0もそのまま保ちます。</li>
                            </ul>
                        </div>

                        <div style={{ ...cardStyle, borderLeft: '6px solid #b0b0b0' }}>
                            <h4 style={cardHeadStyle}><Settings size={18} /> Excel出力で対応していないこと</h4>
                            <ul style={listStyle}>
                                <li><b>すべての値はテキストとして書き出します。</b>「001」「1:100」「D13@200」などをそのまま保つためで、「12」もテキストになります。</li>
                                <li><b>空白セルは空白のまま</b>保持します。詰めたり繰り上げたりしません。</li>
                                <li><b>結合セルは復元しません。</b>元が結合されていても、通常のセルとして書き出します。</li>
                                <li>書式・列幅・数式・スタイルは再現しません。</li>
                                <li>PDF全体からの自動抽出、ページをまたぐ表には対応していません。</li>
                                <li><b>画像PDF（スキャン）の表抽出は未対応です。</b>該当ページでは画面にお知らせが出ます。</li>
                            </ul>
                        </div>
                    </div>

                    <p style={calloutStyle}>
                        <b>データの取り扱い:</b> 文字認識・OCR前処理・TXT／Word／Excelの書き出しは、
                        いずれもお使いのブラウザ内で実行されます。
                        PDFを外部のAI・OCR・表認識サービスへ送信することはありません。
                    </p>
                </ToolSection>

                {/* 6. DRAWING SET */}
                <ToolSection
                    id="drawing-set"
                    number={6}
                    accent="#d4a017"
                    icon={<Layers size={22} />}
                    titleJa="図面管理"
                    titleEn="Drawing Set"
                    summary="図面一式のページ構成と表題欄を確認"
                    version={TOOL_VERSIONS.drawingSet.version}
                    open={openId === 'drawing-set'}
                    onToggle={toggle}
                >
                    <p style={{ marginTop: 0 }}>
                        図面一式のPDFをまとめて読み込み、<b>どのファイルに何ページあり、各ページがどの用紙サイズ・向きか</b>を
                        一覧で確認するツールです。選んだページは読み取り専用のプレビューで確認できます。
                        また、<b>表題欄（図面番号・図面名称・版・日付）を読み取り、原図と見比べながら1ページずつ確定</b>できます。
                        「QA・図面一覧」では、<b>図面番号の重複・表題欄の未確定項目・手入力で宣言した図面一覧との照合</b>を調べ、指摘ごとに判断を記録できます。
                    </p>

                    <div style={gridStyle}>
                        <BadgeCard n={1} icon={<FolderOpen size={18} />} title="PDFを選んで読み込む">
                            <ul style={listStyle}>
                                <li>「PDFを選択」（読み込んだ後は「PDFを追加」）から、複数のPDFをまとめて選べます。</li>
                                <li>1ファイルずつ順に読み込みます。進み具合と、ファイルごとの結果（追加・重複・読み込めない理由）が表示されます。</li>
                                <li>読み込めないファイルがあっても、すでに読み込んだファイルはそのまま残ります。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={2} icon={<FileText size={18} />} title="同じ内容のファイルを見分ける">
                            <ul style={listStyle}>
                                <li>ファイルごとに内容の識別情報（SHA-256）を計算します。ファイル名ではなく中身で見分けるので、名前が違っても中身が同じファイルは追加されません。</li>
                                <li>SHA-256は同じ内容かどうかを確かめるための値です。署名や改ざん防止の証明ではありません。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={3} icon={<Layers size={18} />} title="ページ一覧">
                            <ul style={listStyle}>
                                <li>全ページを1行ずつ並べ、ファイル名・ページ番号・用紙サイズ・向きを表示します。ページ数が多くても軽く動きます。</li>
                                <li>「テキストあり／なし」は、PDF内に読み取れるテキスト情報があるかどうかです（この判定には文字認識（OCR）を使いません）。</li>
                                <li>キーボードの ↑ ↓・Home・End でも選べます。左上のファイル一覧からファイルを外すこともできます。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={4} icon={<Eye size={18} />} title="読み取り専用のプレビュー">
                            <ul style={listStyle}>
                                <li>選んだページを1ページずつ表示します。拡大・縮小と、ページ全体の表示ができます。</li>
                                <li>右側に、ページの用紙・向き・回転と、ファイルの大きさ・ページ数を表示します。</li>
                                <li>注釈・編集・保存はできません。PDFファイル自体は変更しません。</li>
                            </ul>
                        </BadgeCard>

                        <BadgeCard n={5} icon={<FileSpreadsheet size={18} />} title="表題欄の読み取りと確定">
                            <ul style={listStyle}>
                                <li><b>プロファイル</b>: 選んだページの上で、図面番号・図面名称・版・日付の4つの範囲を<b>ご自身でドラッグして指定</b>します。表題欄を自動では探しません。用紙の大きさが違うページでの範囲の扱い（用紙の大きさに比例／右下の角から実寸で固定）も選びます。</li>
                                <li><b>割り当て</b>: ページ一覧でチェックを付けたページに、プロファイルを明示的に割り当てます。用紙サイズなどから推測して割り当てることはありません。</li>
                                <li><b>読み取り</b>: 「チェックしたページを読み取る」で読み取ります。PDFの文字がある範囲はその文字を、ない範囲は同じサイトにあるOCRで読み取ります。読み取り中はほかの操作ができません。途中で中止できます。</li>
                                <li><b>確定</b>: ページごとに、表題欄の<b>原図</b>（指定した4つの範囲の画像）と、読み取った値・取得方法（PDFの文字／OCR／読み取れず）を見比べて、「このページを確定」で1ページずつ確定します。値は修正でき、修正した項目は記録されます。まとめて確定する機能はありません。</li>
                                <li>プロファイルを割り当てていないページは確定できません。読み取りや確定の後でプロファイルの範囲を変えると、読み取りと確定のやり直しが必要になります。以前の確定は履歴に残ります。</li>
                                <li><b>中止と再読み込み</b>: 中止した後も、文字認識（OCR）の終了を待つため、ほかの操作ができるようになるまで時間がかかることがあります（その間は「中止しています…」と表示されます）。文字認識（OCR）を安全に終了できたことを確かめられない場合は、表題欄の読み取りができなくなります。開いたPDFを安全に閉じられたことを確かめられない場合も、読み取りや確定ができなくなります。どちらの場合も、ページの再読み込みを案内します。図面一式は保存されていないため、再読み込みの後でファイルを追加し直してください。</li>
                                <li>読み取りの値は機械が読んだもので、確定した値は人が原図と見比べたものです。どちらも、図面の内容を保証するものではありません。</li>
                            </ul>
                        </BadgeCard>
                    </div>

                    <div style={{ ...cardStyle, borderLeft: '6px solid #b0b0b0', marginTop: '20px' }}>
                        <h4 style={cardHeadStyle}><Settings size={18} /> 対応している範囲と、まだ対応していないこと</h4>
                        <ul style={listStyle}>
                            <li><b>図面一式のチェックは、図面番号の重複・表題欄の未確定項目・手入力の図面一覧との照合に対応しています。</b>図面の内容そのものの良し悪しや設計の意図は判断しません。<b>最終レポート（Final QA Report）には、まだ対応していません。</b></li>
                            <li><b>作業内容の保存・再開には、まだ対応していません。</b>読み込んだ内容は保存されず、ページを閉じたり、ほかのツールに切り替えたり、「新しい図面一式」を押したりすると消えます。</li>
                            <li>読み込めるのは、いまのところ1ファイル256 MiBまで、図面一式で合計5000ページまでです（今後変わることがあります）。一覧から外したファイルのページも合計に数えるため、上限に達したら「新しい図面一式」で始め直してください。パスワード付きのPDFは読み込めません。</li>
                        </ul>
                    </div>

                    <p style={calloutStyle}>
                        <b>データの取り扱い:</b> 読み込み・識別情報の計算・ページ情報の確認・プレビュー・表題欄の読み取りと確定は、
                        すべてお使いのブラウザ内で実行されます。OCRには、このサイトにある認識用のデータを使います。PDFをサーバーや外部のサービスへ送信することはありません。
                        プロファイル・読み取り値・確定した値も保存されず、ページを閉じると消えます。
                        ファイル名や図面の内容は機密情報であることがあるため、共有のパソコンでは使い終わったらページを閉じてください。
                    </p>
                </ToolSection>
            </div>

            {/* RELEASE HISTORY */}
            <section id="release-history" style={{ margin: '48px 0 60px', scrollMarginTop: '20px' }}>
                <h3 style={{ borderBottom: '2px solid #bbb', paddingBottom: '10px', color: '#ddd', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <History size={24} /> 更新履歴
                </h3>
                <p style={{ marginBottom: '20px', color: '#ccc' }}>
                    ユーザーの皆さまから見て何ができるようになったかを、新しい順に記載しています。
                </p>

                <div style={gridStyle}>
                    {/* A tool can ship twice on one day, so the version belongs in the key. */}
                    {releaseHistory.map((release) => (
                        <div key={`${release.date}-${release.tool}-${release.version}`} style={cardStyle}>
                            <h4 style={cardHeadStyle}>
                                <span style={{ color: '#333' }}>{release.date}</span>
                                <span style={{ color: '#666', fontWeight: 'normal' }}>／ {release.tool}</span>
                                <span style={{ marginLeft: 'auto' }}><VersionBadge version={release.version} /></span>
                            </h4>
                            <ul style={listStyle}>
                                {release.changes.map((change) => (
                                    <li key={change}>{change}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}

/**
 * One collapsible tool.
 *
 * The header is a real button, so Enter and Space work, focus is visible and
 * the expanded state is announced without any of it being re-implemented. The
 * body is only mounted while open, which keeps a screenful of screenshots out
 * of the first paint and out of reach of anyone reading a collapsed section.
 */
function ToolSection({
    id, number, accent, icon, titleJa, titleEn, summary, version, open, onToggle, children,
}: {
    id: ToolId;
    number: number;
    accent: string;
    icon: React.ReactNode;
    titleJa: string;
    titleEn: string;
    summary: string;
    version: string;
    open: boolean;
    onToggle: (id: ToolId) => void;
    children: React.ReactNode;
}) {
    return (
        <section
            id={`usage-section-${id}`}
            style={{ scrollMarginTop: '16px', ['--usage-accent' as string]: accent }}
        >
            <h3 style={{ margin: 0 }}>
                <button
                    type="button"
                    className="usage-header"
                    id={`usage-header-${id}`}
                    aria-expanded={open}
                    aria-controls={`usage-panel-${id}`}
                    onClick={() => onToggle(id)}
                    data-usage-tool={id}
                >
                    <span className="usage-header-icon">{icon}</span>
                    <span className="usage-header-text">
                        <span className="usage-header-title">
                            {number}. {titleJa}
                            <span className="usage-header-en">{titleEn}</span>
                        </span>
                        <span className="usage-header-summary">{summary}</span>
                    </span>
                    <VersionBadge version={version} />
                    <ChevronDown size={20} className="usage-header-chevron" aria-hidden="true" />
                </button>
            </h3>
            <div
                className="usage-panel"
                id={`usage-panel-${id}`}
                role="region"
                aria-labelledby={`usage-header-${id}`}
                hidden={!open}
            >
                {open ? children : null}
            </div>
        </section>
    );
}

function BadgeCard({ n, icon, title, children }: {
    n: number; icon: React.ReactNode; title: string; children: React.ReactNode;
}) {
    return (
        <div style={cardStyle}>
            <h4 style={cardHeadStyle}>
                <span style={{
                    background: 'red', color: '#fff', borderRadius: '50%',
                    width: '22px', height: '22px', display: 'inline-flex',
                    alignItems: 'center', justifyContent: 'center',
                    fontSize: '13px', flexShrink: 0,
                }}>{n}</span>
                {icon} {title}
            </h4>
            {children}
        </div>
    );
}

interface MeasuredRect { left: number; top: number; width: number; height: number }
interface MeasuredScreen {
    frame: { width: number; height: number };
    screenshot: { file: string; width: number; height: number; sha256: string };
    targets: Record<string, MeasuredRect | null>;
}

const GEOMETRY = measuredGeometry as unknown as Record<string, MeasuredScreen>;

/**
 * A screenshot with its numbered boxes.
 *
 * Positions come from usage-screenshot-geometry.json, which is measured from
 * the running app rather than typed by hand -- that is what stops the boxes
 * drifting away from the controls every time a screen is recaptured. A badge
 * covering several controls is drawn as the union of them.
 */
function ScreenWithBadges({ screenshot }: { screenshot: string }) {
    const config = USAGE_SCREENSHOTS[screenshot];
    const measured = GEOMETRY[screenshot];
    if (!config || !measured) return null;

    const boxes = config.badges.map((badge) => {
        const rects = badge.targets.map((t) => measured.targets[t]);
        // All of a badge's targets or none of them. A box drawn from whichever
        // half happened to be measured would point somewhere nobody chose, and
        // would look exactly as authoritative as a correct one. The gate keeps
        // this from happening; this keeps it from being drawn if it ever does.
        if (rects.some((r) => !r)) return null;
        const left = Math.min(...(rects as MeasuredRect[]).map((r) => r.left));
        const top = Math.min(...(rects as MeasuredRect[]).map((r) => r.top));
        const right = Math.max(...(rects as MeasuredRect[]).map((r) => r.left + r.width));
        const bottom = Math.max(...(rects as MeasuredRect[]).map((r) => r.top + r.height));
        return { left, top, width: right - left, height: bottom - top, desc: badge.desc };
    });

    return (
        <div className="usage-screen" data-usage-screenshot={screenshot}>
            <img src={config.src} alt={`${screenshot} の画面`} loading="lazy" />
            {boxes.map((box, i) => box && (
                <React.Fragment key={i}>
                    <div
                        className="usage-screen-box"
                        data-usage-box={i + 1}
                        style={{
                            left: `${box.left}%`, top: `${box.top}%`,
                            width: `${box.width}%`, height: `${box.height}%`,
                        }}
                    />
                    <div
                        className="usage-screen-number"
                        data-usage-number={i + 1}
                        // Clamped inside the frame: a marker hanging off the top
                        // left corner of a control at the edge would be cut off.
                        style={{
                            left: `max(2px, calc(${box.left}% - 13px))`,
                            top: `max(2px, calc(${box.top}% - 13px))`,
                        }}
                        title={box.desc}
                    >
                        {i + 1}
                    </div>
                </React.Fragment>
            ))}
        </div>
    );
}

const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px',
    marginTop: '20px',
};

const cardStyle: React.CSSProperties = {
    background: 'white',
    padding: '16px',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    border: '1px solid #eee',
};

const cardHeadStyle: React.CSSProperties = {
    marginTop: 0,
    marginBottom: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
    color: '#333',
    fontSize: '0.95rem',
};

const subHeadStyle: React.CSSProperties = {
    margin: '0 0 8px',
    fontSize: '1rem',
    color: '#333',
};

const listStyle: React.CSSProperties = {
    paddingLeft: '20px',
    margin: 0,
    fontSize: '0.9em',
    color: '#555',
    lineHeight: 1.7,
    overflowWrap: 'anywhere',
};

const noteStyle: React.CSSProperties = {
    fontSize: '0.85em',
    color: '#777',
    margin: '8px 0 0',
};

const calloutStyle: React.CSSProperties = {
    fontSize: '0.9em',
    color: '#555',
    background: '#fff8e1',
    border: '1px solid #ffe0a3',
    borderRadius: '6px',
    padding: '10px 12px',
    marginTop: '16px',
};
