// Minimal Rego/JSON syntax highlighter: renders tokens into a <pre> layered under a transparent <textarea>.

const KEYWORDS = new Set([
    'package', 'import', 'as', 'default', 'if', 'else', 'some', 'in', 'every',
    'not', 'with', 'contains',
]);
const LITERALS = new Set(['true', 'false', 'null']);

const TOKEN = new RegExp([
    '(?<comment>#[^\\n]*)',
    '(?<string>"(?:\\\\.|[^"\\\\\\n])*"?|`[^`]*`?)',
    '(?<number>\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b)',
    '(?<word>[A-Za-z_][A-Za-z0-9_]*)',
    '(?<op>:=|==|!=|<=|>=|[=<>+\\-*/%|&])',
].join('|'), 'g');

function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function highlightRego(src) {
    let out = '';
    let last = 0;
    for (const m of src.matchAll(TOKEN)) {
        out += escapeHtml(src.slice(last, m.index));
        last = m.index + m[0].length;
        const g = m.groups;
        let cls = null;
        if (g.comment) cls = 'tok-comment';
        else if (g.string) cls = 'tok-string';
        else if (g.number) cls = 'tok-number';
        else if (g.op) cls = 'tok-op';
        else if (g.word) {
            if (KEYWORDS.has(g.word)) cls = 'tok-keyword';
            else if (LITERALS.has(g.word)) cls = 'tok-literal';
            else if (src[last] === '(' || (src[last] === '.' && /[A-Za-z_]/.test(src[last + 1] || '') && /^[a-z_]+(\.[a-z_]+)*\(/.test(src.slice(m.index)))) cls = 'tok-func';
        }
        const text = escapeHtml(m[0]);
        out += cls ? `<span class="${cls}">${text}</span>` : text;
    }
    out += escapeHtml(src.slice(last));
    // A trailing newline would otherwise collapse and misalign the last line.
    return out.endsWith('\n') ? out + ' ' : out;
}

const JSON_TOKEN = /(?<key>"(?:\\.|[^"\\\n])*"(?=\s*:))|(?<string>"(?:\\.|[^"\\\n])*"?)|(?<number>-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|(?<literal>\b(?:true|false|null)\b)/g;

export function highlightJson(src) {
    let out = '';
    let last = 0;
    for (const m of src.matchAll(JSON_TOKEN)) {
        out += escapeHtml(src.slice(last, m.index));
        last = m.index + m[0].length;
        const g = m.groups;
        const cls = g.key ? 'tok-key' : g.string ? 'tok-string' : g.number ? 'tok-number' : 'tok-literal';
        out += `<span class="${cls}">${escapeHtml(m[0])}</span>`;
    }
    out += escapeHtml(src.slice(last));
    return out.endsWith('\n') ? out + ' ' : out;
}

// Wire a textarea + pre pair together. Returns a function to call after setting textarea.value in code.
export function attachHighlighter(textarea, pre, highlight = highlightRego) {
    const render = () => { pre.innerHTML = highlight(textarea.value); };
    const syncScroll = () => {
        pre.scrollTop = textarea.scrollTop;
        pre.scrollLeft = textarea.scrollLeft;
    };
    textarea.addEventListener('input', () => { render(); syncScroll(); });
    textarea.addEventListener('scroll', syncScroll);
    render();
    return () => { render(); syncScroll(); };
}
