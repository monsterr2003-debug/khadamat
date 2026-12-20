// ============================================================
// خدمات | script.js - Core + Router + Sections + Ads + Progress
// نسخة منظمة: نظام شاشة إعلانات موحد + تأخير تنفيذ 30 ثانية
// ============================================================

/* ============================================================
   1) PDF.js Configuration
   ============================================================ */
if (window.pdfjsLib && pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
}

/* ============================================================
   2) Global State
   ============================================================ */
let lastAdTime = 0;
let pendingAction = null;
let currentToolId = null;
let currentSection = 'images';
let userHistory = [];
try {
    const storedHistory = JSON.parse(localStorage.getItem('toolHistory') || '[]');
    userHistory = Array.isArray(storedHistory) ? storedHistory.slice(0, 20) : [];
} catch (_) {
    userHistory = [];
}

/* ============================================================
   3) UI Helpers
   ============================================================ */
function showLoading(show = true) {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) spinner.style.display = show ? 'flex' : 'none';
}

function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? 'fa-check-circle'
               : type === 'error' ? 'fa-exclamation-circle'
               : 'fa-info-circle';
    const iconEl = document.createElement('i');
    iconEl.className = `fas ${icon}`;
    toast.append(iconEl, document.createTextNode(` ${String(message)}`));
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024, sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}

function addToHistory(toolName, result) {
    userHistory.unshift({
        tool: toolName, result,
        timestamp: new Date().toISOString(),
        id: Date.now()
    });
    if (userHistory.length > 20) userHistory.pop();
    try {
        localStorage.setItem('toolHistory', JSON.stringify(userHistory));
    } catch (_) { /* التخزين المحلي قد يكون معطلاً */ }
}

// Escape untrusted text before inserting it into HTML templates.
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

/* ============================================================
   4) Ads (Legacy Hook - not blocking)
   ============================================================ */
function showAdBeforeAction(callback) {
    // لا ينبغي إجبار الزائر على مشاهدة إعلان لاستخدام أداة مجانية.
    if (typeof callback === 'function') callback();
}

/* ============================================================
   5) TV Ad Rotator (Homepage Only)
   ============================================================ */
let tvAdInterval = null;
let tvAdCurrent = 0;

function initTvAds() {
    const section = document.getElementById('tvAdSection');
    if (!section) return;
    const slides = section.querySelectorAll('.tv-ad-slide');
    if (slides.length === 0) return;

    function nextSlide() {
        slides[tvAdCurrent].classList.remove('active');
        tvAdCurrent = (tvAdCurrent + 1) % slides.length;
        slides[tvAdCurrent].classList.add('active');
    }

    tvAdInterval = setInterval(nextSlide, 8000);

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (tvAdInterval) { clearInterval(tvAdInterval); tvAdInterval = null; }
        } else if (!tvAdInterval) {
            tvAdInterval = setInterval(nextSlide, 8000);
        }
    });
}

/* ============================================================
   6) Page Navigation & Router
   ============================================================ */
function showPage(pageId, breadcrumbName) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const page = document.getElementById(pageId);
    if (page) page.classList.add('active');
    if (breadcrumbName) updateBreadcrumbs(breadcrumbName);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function clearToolRoute() {
    try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('tool')) {
            url.searchParams.delete('tool');
            window.history.replaceState({}, '', url.pathname + url.search + url.hash);
        }
    } catch (_) {}
    document.title = 'Khadamat | أدوات وخدمات مجانية عبر الإنترنت';
    const descriptionMeta = document.querySelector('meta[name="description"]');
    if (descriptionMeta) descriptionMeta.content = 'Khadamat منصة أدوات وخدمات مجانية عبر الإنترنت للصور وPDF وQR والمطورين.';
}

function showToolsPage() {
    clearToolRoute();
    showPage('toolsPage', 'الرئيسية');
    renderFeatured();
    renderSectionsTabs();
    renderSection(currentSection);
}

function showPrivacyPage() { clearToolRoute(); showPage('privacyPage', 'سياسة الخصوصية'); document.title = 'سياسة الخصوصية | Khadamat'; }
function showContactPage() { clearToolRoute(); showPage('contactPage', 'اتصل بنا'); document.title = 'اتصل بنا | Khadamat'; }
function showAboutPage()   { clearToolRoute(); showPage('aboutPage', 'من نحن'); document.title = 'من نحن | Khadamat'; }

function updateBreadcrumbs(pageName) {
    const bread = document.getElementById('breadcrumbs');
    if (!bread) return;
    bread.textContent = '';
    const home = document.createElement('a');
    home.href = '#';
    home.textContent = '⌂ الرئيسية';
    home.addEventListener('click', (event) => {
        event.preventDefault();
        showToolsPage();
    });
    const label = document.createElement('span');
    label.textContent = ` / ${String(pageName)}`;
    bread.append(home, label);
}

/* ============================================================
   7) Tools Registry (metadata only)
   ============================================================ */
const tools = {
    // ===== IMAGES =====
    'image-to-ico':        { category:'images', name:'تحويل الصورة إلى ICO', desc:'تحويل PNG, JPG إلى أيقونات Windows', icon:'fa-images' },
    'image-compress':      { category:'images', name:'ضغط الصور بدون فقدان', desc:'ضغط JPEG, PNG مع الحفاظ على الجودة', icon:'fa-compress' },
    'image-convert':       { category:'images', name:'تحويل الصور', desc:'تحويل بين JPG, PNG, WEBP, BMP', icon:'fa-exchange-alt' },
    'remove-bg':           { category:'images', name:'إزالة خلفية الصور', desc:'إزالة لون الخلفية المتجانس أو القريب من لون حواف الصورة؛ ليست أداة ذكاء اصطناعي', icon:'fa-eraser' },
    'resize-image':        { category:'images', name:'تغيير حجم الصور', desc:'تغيير أبعاد الصور بدقة عالية', icon:'fa-expand' },
    'crop-image':          { category:'images', name:'قص الصور', desc:'قص الصور بأداة احترافية', icon:'fa-crop' },
    'watermark':           { category:'images', name:'إضافة علامة مائية', desc:'إضافة نص أو صورة كعلامة مائية', icon:'fa-watermark' },
    'heic-to-png':         { category:'images', name:'تحويل HEIC إلى PNG', desc:'تحويل صور الآيفون HEIC إلى PNG', icon:'fa-mobile-alt' },
    'image-filter':        { category:'images', name:'فلتر الصور', desc:'تطبيق فلاتر على الصور', icon:'fa-magic' },
    'ocr-text':            { category:'images', name:'استخراج النص من الصور', desc:'تصوير النص وتحويله إلى نص قابل للنسخ', icon:'fa-file-alt' },
    'rotate-image':        { category:'images', name:'تدوير الصور', desc:'تدوير الصور بأي زاوية', icon:'fa-rotate' },
    'image-resize-batch':  { category:'images', name:'تغيير حجم دفعة صور', desc:'تغيير حجم عدة صور دفعة واحدة + ZIP', icon:'fa-layer-group' },
    'image-merge':         { category:'images', name:'دمج الصور', desc:'دمج صورتين أو أكثر أفقياً أو عمودياً', icon:'fa-object-group' },
    'image-color-extract': { category:'images', name:'استخراج ألوان الصورة', desc:'لوحة الألوان السائدة من الصورة', icon:'fa-palette' },
    'image-base64':        { category:'images', name:'صورة إلى Base64', desc:'تحويل صورة إلى Base64 والعكس', icon:'fa-code' },
    'image-compare':       { category:'images', name:'مقارنة صورتين', desc:'عرض الفرق البصري بين صورتين', icon:'fa-code-compare' },
    'image-to-gif':        { category:'images', name:'صور إلى GIF', desc:'تحويل عدة صور إلى GIF متحرك', icon:'fa-film' },
    'image-metadata':      { category:'images', name:'معلومات الصورة', desc:'عرض أبعاد وحجم ونوع الصورة', icon:'fa-info-circle' },

    // ===== PDF =====
    'images-to-pdf':       { category:'pdf', name:'الصور إلى PDF', desc:'دمج الصور في ملف PDF واحد', icon:'fa-file-pdf' },
    'merge-pdf':           { category:'pdf', name:'دمج PDF', desc:'دمج عدة PDF في ملف واحد', icon:'fa-compress-alt' },
    'split-pdf':           { category:'pdf', name:'تقسيم PDF', desc:'تقسيم ملف PDF إلى صفحات منفصلة', icon:'fa-cut' },
    'compress-pdf':        { category:'pdf', name:'ضغط PDF', desc:'تقليل حجم ملفات PDF', icon:'fa-file-archive' },
    'pdf-to-images':       { category:'pdf', name:'PDF إلى صور', desc:'تحويل PDF إلى صور PNG', icon:'fa-file-image' },
    'pdf-protect':         { category:'pdf', name:'حماية PDF', desc:'إضافة كلمة مرور لملف PDF', icon:'fa-lock' },
    'rotate-pdf':          { category:'pdf', name:'تدوير PDF', desc:'تدوير صفحات PDF بزوايا مختلفة', icon:'fa-rotate' },
    'pdf-to-text':         { category:'pdf', name:'PDF إلى نص', desc:'استخراج النص من ملفات PDF', icon:'fa-file-alt' },
    'pdf-page-numbers':    { category:'pdf', name:'أرقام صفحات PDF', desc:'إضافة أرقام صفحات لملف PDF', icon:'fa-list-ol' },
    'pdf-watermark':       { category:'pdf', name:'علامة مائية PDF', desc:'إضافة علامة مائية لملف PDF', icon:'fa-tint' },
    'pdf-extract-pages':   { category:'pdf', name:'استخراج صفحات', desc:'استخراج صفحات محددة من PDF', icon:'fa-file-export' },
    'pdf-delete-pages':    { category:'pdf', name:'حذف صفحات', desc:'حذف صفحات محددة من PDF', icon:'fa-trash-alt' },
    'pdf-reorder-pages':   { category:'pdf', name:'ترتيب الصفحات', desc:'إعادة ترتيب صفحات PDF', icon:'fa-sort' },
    'pdf-info':            { category:'pdf', name:'معلومات PDF', desc:'عرض معلومات تفصيلية عن PDF', icon:'fa-info-circle' },

    // ===== DEV =====
    'json-formatter':      { category:'dev', name:'تنسيق JSON', desc:'تنسيق JSON وعرضه بشكل مرتب', icon:'fa-code' },
    'json-to-dart':        { category:'dev', name:'JSON إلى Dart', desc:'تحويل JSON إلى Model في Dart', icon:'fa-brands fa-dart' },
    'base64':              { category:'dev', name:'Base64', desc:'تشفير وفك تشفير Base64', icon:'fa-lock' },
    'password-generator':  { category:'dev', name:'مولد كلمات مرور', desc:'إنشاء كلمات مرور قوية', icon:'fa-key' },
    'uuid-generator':      { category:'dev', name:'مولد UUID', desc:'إنشاء معرفات فريدة', icon:'fa-id-card' },
    'color-converter':     { category:'dev', name:'محول الألوان', desc:'تحويل بين HEX و RGB و HSL', icon:'fa-palette' },
    'url-encode':          { category:'dev', name:'تشفير URL', desc:'تشفير وفك تشفير الروابط', icon:'fa-link' },
    'regex-tester':        { category:'dev', name:'اختبار Regex', desc:'اختبار التعابير النمطية', icon:'fa-terminal' },
    'text-to-speech':      { category:'dev', name:'تحويل النص إلى صوت', desc:'تحويل النص المكتوب إلى صوت مسموع', icon:'fa-volume-up' },
    'color-palette':       { category:'dev', name:'مولّد لوحة ألوان', desc:'توليد ألوان متناسقة من لون واحد', icon:'fa-palette' },
    'calculator':          { category:'dev', name:'آلة حاسبة', desc:'آلة حاسبة عملية وسريعة', icon:'fa-calculator' },
    'unit-converter':      { category:'dev', name:'تحويل وحدات القياس', desc:'تحويل بين وحدات الطول والوزن والحرارة', icon:'fa-ruler' },
    'hash-generator':      { category:'dev', name:'مولّد Hash', desc:'توليد MD5 و SHA-1 و SHA-256', icon:'fa-fingerprint' },
    'text-diff':           { category:'dev', name:'مقارنة نصوص', desc:'مقارنة نصين وإظهار الفروقات', icon:'fa-code-compare' },
    'lorem-ipsum':         { category:'dev', name:'مولّد Lorem Ipsum', desc:'نصوص وهمية للتصميم', icon:'fa-paragraph' },
    'number-to-words':     { category:'dev', name:'الأرقام إلى كلمات', desc:'تحويل الأرقام إلى كلمات عربية', icon:'fa-sort-numeric-up' },
    'random-name':         { category:'dev', name:'مولّد أسماء عشوائية', desc:'توليد أسماء عربية وإنجليزية', icon:'fa-user-tag' },
    'json-to-csv':         { category:'dev', name:'JSON إلى CSV', desc:'تحويل مصفوفة JSON إلى جدول CSV', icon:'fa-file-csv' },
    'csv-to-json':         { category:'dev', name:'CSV إلى JSON', desc:'تحويل جدول CSV إلى JSON', icon:'fa-file-code' },
    'json-to-typescript':  { category:'dev', name:'JSON إلى TypeScript', desc:'توليد interfaces من JSON', icon:'fa-code' },
    'json-to-yaml':        { category:'dev', name:'JSON ↔ YAML', desc:'تحويل بين JSON و YAML', icon:'fa-exchange-alt' },
    'timestamp-converter': { category:'dev', name:'محول Timestamp', desc:'Unix ↔ تاريخ قابل للقراءة', icon:'fa-clock' },
    'jwt-decoder':         { category:'dev', name:'فك تشفير JWT', desc:'قراءة محتوى JWT دون التحقق', icon:'fa-key' },
    'utm-builder':         { category:'dev', name:'مولّد UTM', desc:'إنشاء روابط تتبع التسويق', icon:'fa-link' },
    'text-case-converter': { category:'dev', name:'محول حالة النص', desc:'UPPER / lower / camelCase وغيرها', icon:'fa-font' },

    // ===== QR & BARCODE =====
    'qr-generator':        { category:'qr', name:'مولد QR متقدم', desc:'QR Code مع شعار و vCard', icon:'fa-qrcode' },
    'qr-reader':           { category:'qr', name:'قارئ QR', desc:'قراءة QR Code من الصور', icon:'fa-qrcode' },
    'barcode-generator':   { category:'qr', name:'مولد باركود', desc:'إنشاء باركود بأنواع مختلفة', icon:'fa-barcode' },
    'qr-wifi':             { category:'qr', name:'QR للواي فاي', desc:'إنشاء QR للاتصال بالواي فاي', icon:'fa-wifi' },
    'qr-vcard':            { category:'qr', name:'QR بطاقة اتصال', desc:'QR لإضافة جهة اتصال', icon:'fa-address-card' },
    'qr-custom':           { category:'qr', name:'QR مخصص', desc:'QR بألوان وشعار مخصص', icon:'fa-qrcode' },
    'qr-location':         { category:'qr', name:'QR موقع', desc:'QR لعنوان جغرافي', icon:'fa-map-marker-alt' },
    'qr-validator':        { category:'qr', name:'فحص QR', desc:'التحقق من قابلية مسح QR', icon:'fa-check-circle' },
    'qr-event':            { category:'qr', name:'QR حدث', desc:'QR لإضافة حدث للتقويم', icon:'fa-calendar-plus' },

    // ===== SOCIAL =====
    'profile-downloader':  { category:'social', name:'معاينة صورة الملف الشخصي', desc:'جلب ومعاينة صورة الحساب من مصادر خارجية؛ قد لا تدعم كل الحسابات', icon:'fa-user-circle' },
    'youtube-thumbnail':   { category:'social', name:'مصغر يوتيوب', desc:'استخراج صور مصغرة لليوتيوب', icon:'fa-youtube' },
    'instagram-downloader':{ category:'social', name:'معاينة منشورات Instagram', desc:'التحقق من رابط المنشور وفتحه؛ لا تقوم الأداة بتنزيل الصور أو الفيديوهات', icon:'fa-instagram' }
};

/* ============================================================
   8) Sections (Categories)
   ============================================================ */
const sections = [
    { id: 'images', name: 'الصور',          icon: 'fa-image',     colorClass: 'sec-images' },
    { id: 'pdf',    name: 'PDF',            icon: 'fa-file-pdf',  colorClass: 'sec-pdf' },
    { id: 'dev',    name: 'المطورين',       icon: 'fa-code',      colorClass: 'sec-dev' },
    { id: 'qr',     name: 'QR & Barcode',   icon: 'fa-qrcode',    colorClass: 'sec-qr' },
    { id: 'social', name: 'سوشيال ميديا',   icon: 'fa-share-alt', colorClass: 'sec-social' }
];

/* ============================================================
   9) Renderers (Featured, Tabs, Section)
   ============================================================ */
function renderFeatured() {
    const grid = document.getElementById('featuredGrid');
    if (!grid) return;
    const featured = window.FEATURED_TOOLS || [];
    if (featured.length === 0) { grid.style.display = 'none'; return; }
    const colorClass = ['fc-blue', 'fc-purple', 'fc-green', 'fc-orange', 'fc-red'];

    grid.innerHTML = featured.map((item, idx) => {
        const tool = tools[item.id];
        if (!tool) return '';
        const badgeClass = `badge-${item.badge || 'free'}`;
        const fcClass = colorClass[idx % colorClass.length];
        return `
            <div class="featured-card" onclick="openTool('${item.id}')">
                <span class="featured-badge ${badgeClass}">${item.label || ''}</span>
                <div class="featured-icon ${fcClass}">
                    <i class="fas ${tool.icon}"></i>
                </div>
                <h3>${tool.name}</h3>
                <p>${tool.desc}</p>
                <button class="featured-btn">استخدام الأداة <i class="fas fa-arrow-left"></i></button>
            </div>
        `;
    }).join('');
}

function renderSectionsTabs() {
    const tabsContainer = document.getElementById('sectionsTabs');
    if (!tabsContainer) return;

    tabsContainer.innerHTML = sections.map(sec => {
        const count = Object.values(tools).filter(t => t.category === sec.id).length;
        return `
            <button class="section-tab ${sec.id === currentSection ? 'active' : ''}" data-section="${sec.id}">
                <i class="fas ${sec.icon}"></i>
                ${sec.name}
                <span class="tab-count">${count}</span>
            </button>
        `;
    }).join('');

    tabsContainer.querySelectorAll('.section-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            currentSection = btn.dataset.section;
            tabsContainer.querySelectorAll('.section-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderSection(currentSection);
        });
    });
}

function renderSection(sectionId) {
    const content = document.getElementById('sectionContent');
    if (!content) return;

    const sec = sections.find(s => s.id === sectionId);
    if (!sec) return;

    const filtered = Object.entries(tools).filter(([id, t]) => t.category === sectionId);

    content.innerHTML = `
        <div class="section-header">
            <div class="section-header-title">
                <div class="section-icon ${sec.colorClass}">
                    <i class="fas ${sec.icon}"></i>
                </div>
                <span>أدوات ${sec.name}</span>
            </div>
            <span class="section-header-count">${filtered.length} أداة</span>
        </div>
        <div class="section-tools-grid">
            ${filtered.map(([id, tool]) => `
                <div class="tool-card" onclick="openTool('${id}')">
                    <i class="fas ${tool.icon}"></i>
                    <h3>${tool.name}</h3>
                    <p>${tool.desc}</p>
                    <button class="tool-btn">استخدام الأداة</button>
                </div>
            `).join('')}
        </div>
    `;
}

function searchTools() {
    const term = (document.getElementById('searchTools')?.value || '').toLowerCase().trim();
    const content = document.getElementById('sectionContent');
    if (!content) return;

    if (!term) {
        renderSection(currentSection);
        return;
    }

    const filtered = Object.entries(tools).filter(([id, tool]) =>
        tool.name.toLowerCase().includes(term) || tool.desc.toLowerCase().includes(term)
    );

    content.innerHTML = `
        <div class="section-header">
            <div class="section-header-title">
                <div class="section-icon sec-dev"><i class="fas fa-search"></i></div>
                <span>نتائج البحث: "${escapeHTML(term)}"</span>
            </div>
            <span class="section-header-count">${filtered.length} نتيجة</span>
        </div>
        ${filtered.length ? `
            <div class="section-tools-grid">
                ${filtered.map(([id, tool]) => `
                    <div class="tool-card" onclick="openTool('${id}')">
                        <i class="fas ${tool.icon}"></i>
                        <h3>${tool.name}</h3>
                        <p>${tool.desc}</p>
                        <button class="tool-btn">استخدام الأداة</button>
                    </div>
                `).join('')}
            </div>
        ` : `
            <div style="text-align:center;padding:2rem;color:var(--text-light);">
                <i class="fas fa-search" style="font-size:2rem;display:block;margin-bottom:0.5rem;"></i>
                لا توجد نتائج مطابقة
            </div>
        `}
    `;
}

/* ============================================================
   10) Lazy-load Tool Modules
   ============================================================ */
const categoryScripts = {
    images: 'tools-images.js',
    pdf:    'tools-pdf.js',
    dev:    'tools-dev.js',
    qr:     'tools-other.js',
    social: 'tools-other.js'
};

const loadedScripts = {};

function loadScript(src) {
    if (loadedScripts[src]) return loadedScripts[src];
    loadedScripts[src] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });
    return loadedScripts[src];
}

async function openTool(toolId, options = {}) {
    const tool = tools[toolId];
    if (!tool) return;
    currentToolId = toolId;

    if (!options.fromUrl) {
        try {
            const url = new URL(window.location.href);
            url.searchParams.set('tool', toolId);
            window.history.pushState({ tool: toolId }, '', url.pathname + url.search + url.hash);
        } catch (_) {}
    }
    document.title = `${tool.name} | Khadamat`;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    if (descriptionMeta) descriptionMeta.content = `${tool.name}: ${tool.desc} — أداة مجانية من Khadamat تعمل مباشرة في المتصفح.`;

    showPage('toolPage', tool.name);
    document.getElementById('toolTitle').textContent = tool.name;
    document.getElementById('toolDesc').textContent = tool.desc;
    document.getElementById('toolBody').innerHTML =
        `<div style="text-align:center;padding:2rem;color:var(--text-light);">
            <div class="spinner" style="margin:0 auto 1rem;"></div>
            جاري تحميل الأداة...
        </div>`;

    try {
        await loadScript(categoryScripts[tool.category]);
        const mod = window.ToolModules && window.ToolModules[toolId];
        if (!mod) {
            showToast('الأداة غير متوفرة حالياً', 'error');
            return;
        }
        document.getElementById('toolBody').innerHTML = mod.html();
        setTimeout(() => mod.init(), 50);
    } catch (err) {
        console.error(err);
        showToast('فشل تحميل الأداة', 'error');
    }
}

/* ============================================================
   11) Init
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    renderFeatured();
    renderSectionsTabs();
    renderSection(currentSection);
    updateBreadcrumbs('الرئيسية');
    initTvAds();

    const requestedTool = new URLSearchParams(window.location.search).get('tool');
    if (requestedTool && tools[requestedTool]) openTool(requestedTool, { fromUrl: true });
});

window.addEventListener('popstate', () => {
    const requestedTool = new URLSearchParams(window.location.search).get('tool');
    if (requestedTool && tools[requestedTool]) openTool(requestedTool, { fromUrl: true });
    else showToolsPage();
});

/* ============================================================
   12) Site Sharing Dialog
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    const dialog = document.getElementById('shareDialog');
    const openBtn = document.getElementById('shareSiteBtn');
    const closeBtn = document.getElementById('shareCloseBtn');
    const copyBtn = document.getElementById('copySiteLinkBtn');
    const nativeBtn = document.getElementById('nativeShareBtn');
    const siteUrl = 'https://khadamat-tools.netlify.app/';

    if (openBtn && dialog) openBtn.addEventListener('click', () => { dialog.style.display = 'flex'; });
    if (closeBtn && dialog) closeBtn.addEventListener('click', () => { dialog.style.display = 'none'; });
    if (dialog) dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.style.display = 'none'; });

    if (copyBtn) copyBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(siteUrl);
            showToast('تم نسخ رابط الموقع', 'success');
        } catch (_) {
            showToast('تعذر النسخ تلقائياً. انسخ الرابط: ' + siteUrl, 'info');
        }
    });

    if (nativeBtn) nativeBtn.addEventListener('click', async () => {
        if (navigator.share) {
            try { await navigator.share({ title: 'Khadamat', text: 'أدوات وخدمات مجانية', url: siteUrl }); } catch (_) {}
        } else {
            try { await navigator.clipboard.writeText(siteUrl); showToast('تم نسخ رابط الموقع', 'success'); }
            catch (_) { showToast(siteUrl, 'info'); }
        }
    });
});

/* ============================================================
   13) Client-side Upload Guard
   ============================================================ */
document.addEventListener('change', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'file' || !input.files?.length) return;
    const files = Array.from(input.files);
    const accept = (input.getAttribute('accept') || '').toLowerCase();
    const isPdfInput = accept.includes('.pdf') || files.some(f => f.type === 'application/pdf');
    const maxSize = isPdfInput ? 50 * 1024 * 1024 : 20 * 1024 * 1024;
    const maxCount = input.multiple ? 10 : 1;
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/heic', 'image/heif'];

    const invalid = files.length > maxCount || files.some(file => {
        if (!file.size || file.size > maxSize) return true;
        const ext = file.name.split('.').pop().toLowerCase();
        if (isPdfInput) return file.type !== 'application/pdf' || ext !== 'pdf';
        if (accept.includes('image')) return !allowedImageTypes.includes(file.type) || ['svg', 'svgz'].includes(ext);
        return false;
    });

    if (invalid) {
        input.value = '';
        showToast(isPdfInput
            ? 'ملف PDF غير مدعوم أو يتجاوز الحد المسموح (50MB / 10 ملفات).'
            : 'ملف غير مدعوم أو يتجاوز الحد المسموح (20MB / 10 ملفات).', 'error');
    }
}, true);

/* ============================================================
   14) Unified Tool Ad Screen + 30s Delayed Execution System
   ============================================================
   النظام الجديد:
   - المستخدم يستخدم الأداة طبيعياً (لا حجب للصفحة، لا veil)
   - عند الضغط على زر الإنشاء/التحويل: يُعطَّل الزر + يظهر شريط تقدم عائم
   - الزر يتحول إلى "جارٍ التجهيز..." مع spinner
   - شريط تقدم عائم أسفل الشاشة يظهر دائماً
   - بعد 30 ثانية بالضبط: تُنفَّذ الخدمة فعلياً (يُستدعى الزر الأصلي)
   - أزرار اختيار الملفات (<input type="file"> و <label>) مستثناة تماماً

   ملاحظة: CSS الخاص بـ .khadamat-waiting و .khadamat-floating-bar
   موجود في style.css (وليس محقوناً من هنا).
   ============================================================ */
(function () {
    'use strict';

    /* -------- Configuration -------- */
    var ADSENSE_CLIENT = 'ca-pub-2811989436900408';
    var ADSENSE_SLOTS = []; // لا تستخدم أرقاماً تجريبية؛ أضف أرقام الوحدات الحقيقية عند توفرها
    var AD_ROTATE_INTERVAL = 30000;      // تدوير الإعلان كل 30 ثانية
    var MIN_PROGRESS_MS = 30000;         // مدة الانتظار الإلزامية (30 ثانية)
    var COMPLETE_FADE_MS = 280;          // مدة ظهور "100%" قبل الإخفاء
    var TASK_MONITOR_MAX_MS = 15000;     // أقصى مدة لمراقبة انتهاء المهمة

    /* -------- State -------- */
    var state = {
        adMounted: false,
        adSlides: [],
        currentSlide: 0,
        rotateTimer: null,
        adsPushed: false,
        toolActive: false,

        /* Delayed execution state */
        waiting: false,
        waitStartTime: 0,
        waitTimer: null,
        waitFinishTimer: null,
        pendingButton: null,

        /* Task monitoring */
        taskRunning: false,
        domObserver: null,
        spinnerObserver: null,
        btnObserver: null,
        autoFinishTimer: null,

        progressOverlay: null,
        progressFill: null,
        progressPercentEl: null,
        progressTitleEl: null,
        errorOverlay: null,
        errorMessageEl: null,
        retryBtn: null
    };

    /* ============================================================
       A) Ad Screen Builder (بدون veil)
       ============================================================ */
    function buildToolAdScreen() {
        var mount = document.getElementById('toolTvAdMount');
        if (!mount) return null;
        if (document.getElementById('toolTvAdSection')) return document.getElementById('toolTvAdSection');

        var adSlidesHtml = ADSENSE_SLOTS.map(function (slot, idx) {
            return (
                '<div class="tv-ad-slide' + (idx === 0 ? ' active' : '') + '">'
                + '<ins class="adsbygoogle" '
                + 'style="display:block;width:100%;height:100%;" '
                + 'data-ad-client="' + ADSENSE_CLIENT + '" '
                + 'data-ad-slot="' + slot + '" '
                + 'data-ad-format="auto" '
                + 'data-full-width-responsive="true"></ins>'
                + '</div>'
            );
        }).join('');

        var fallbackHtml =
            '<div class="tv-ad-slide khadamat-fallback-slide" aria-hidden="true">'
            + '<div class="khadamat-fallback-inner">'
            + '<div class="khadamat-fallback-text">'
            + '<h3>مساحة إعلانية</h3>'
            + '<p>تظهر الإعلانات هنا عند ضبط وحدات AdSense الحقيقية</p>'
            + '</div>'
            + '<span class="khadamat-fallback-cta">'
            + '<i class="fas fa-chevron-left"></i> اكتشف مصر'
            + '</span>'
            + '</div>'
            + '</div>';

        var section = document.createElement('section');
        section.id = 'toolTvAdSection';
        section.className = 'tv-ad-section';
        section.setAttribute('aria-label', 'شاشة الإعلانات');
        section.innerHTML =
            '<div class="tv-container">'
            + '<div class="tv-frame">'
            + '<div class="tv-screen">'
            + '<div class="tv-live">'
            + '<span class="live-dot"></span>'
            + '<span>مباشر</span>'
            + '</div>'
            + '<div class="tv-ad-rotator">'
            + adSlidesHtml
            + fallbackHtml
            + '</div>'
            + '<div class="tv-shine"></div>'
            + '<div class="tv-progress-overlay" id="toolProgressOverlay" hidden>'
            + '<div class="tv-progress-card" role="status" aria-live="polite">'
            + '<div class="tv-progress-ring" aria-hidden="true"></div>'
            + '<div class="tv-progress-title" id="toolProgressTitle">جارٍ تجهيز طلبك، يرجى الانتظار...</div>'
            + '<div class="tv-progress-bar-row">'
            + '<div class="tv-progress-track">'
            + '<div class="tv-progress-fill" id="toolProgressFill"></div>'
            + '</div>'
            + '<span class="tv-progress-percent" id="toolProgressPercent">0%</span>'
            + '</div>'
            + '<div class="tv-progress-note">'
            + '<i class="fas fa-info-circle"></i>'
            + '<span>قد تستغرق العملية حتى 30 ثانية</span>'
            + '</div>'
            + '</div>'
            + '</div>'
            + '<div class="tv-error-overlay" id="toolErrorOverlay" hidden>'
            + '<div class="tv-error-card" role="alert">'
            + '<div class="tv-error-icon"><i class="fas fa-exclamation-triangle"></i></div>'
            + '<div class="tv-error-title">تعذر إتمام العملية</div>'
            + '<p class="tv-error-message" id="toolErrorMessage">حدث خطأ غير متوقع أثناء التنفيذ.</p>'
            + '<button type="button" class="tv-retry-btn" id="toolRetryBtn">'
            + '<i class="fas fa-redo"></i> إعادة المحاولة'
            + '</button>'
            + '</div>'
            + '</div>'
            + '</div>'
            + '</div>'
            + '<div class="tv-stand">'
            + '<div class="tv-stand-neck"></div>'
            + '<div class="tv-stand-base"></div>'
            + '</div>'
            + '</div>';

        mount.innerHTML = '';
        mount.appendChild(section);

        state.adMounted = true;
        state.adSlides = Array.prototype.slice.call(
            section.querySelectorAll('.tv-ad-slide:not(.khadamat-fallback-slide)')
        );
        state.currentSlide = 0;

        state.progressOverlay = section.querySelector('#toolProgressOverlay');
        state.progressFill = section.querySelector('#toolProgressFill');
        state.progressPercentEl = section.querySelector('#toolProgressPercent');
        state.progressTitleEl = section.querySelector('#toolProgressTitle');
        state.errorOverlay = section.querySelector('#toolErrorOverlay');
        state.errorMessageEl = section.querySelector('#toolErrorMessage');
        state.retryBtn = section.querySelector('#toolRetryBtn');

        if (state.retryBtn) {
            state.retryBtn.addEventListener('click', function () {
                hideErrorOverlay();
                if (state.pendingButton && typeof state.pendingButton.click === 'function') {
                    executeButtonNatively(state.pendingButton);
                }
            });
        }

        activateSlide(0);
        return section;
    }

    /* ============================================================
       B) AdSense Push + Slide Rotation
       ============================================================ */
    function pushAdSenseUnits() {
        if (!state.adMounted || state.adsPushed) return;
        var insElements = document.querySelectorAll('#toolTvAdSection ins.adsbygoogle');
        if (!insElements.length) return;
        insElements.forEach(function (ins) {
            try {
                if (ins.offsetWidth > 0 || ins.getClientRects().length > 0) {
                    (window.adsbygoogle = window.adsbygoogle || []).push({});
                }
            } catch (e) { /* ignore */ }
        });
        state.adsPushed = true;
    }

    function activateSlide(index) {
        if (!state.adSlides.length) return;
        var normalized = ((index % state.adSlides.length) + state.adSlides.length) % state.adSlides.length;
        state.adSlides.forEach(function (slide, i) {
            slide.classList.toggle('active', i === normalized);
        });
        state.currentSlide = normalized;
    }

    function startAdRotation() {
        stopAdRotation();
        state.rotateTimer = setInterval(function () {
            if (!state.toolActive) return;
            activateSlide(state.currentSlide + 1);
        }, AD_ROTATE_INTERVAL);
    }

    function stopAdRotation() {
        if (state.rotateTimer) {
            clearInterval(state.rotateTimer);
            state.rotateTimer = null;
        }
    }

    /* ============================================================
       C) Tool Page Activation / Deactivation
       ============================================================ */
    function activateToolPage() {
        state.toolActive = true;
        document.body.classList.add('khadamat-tool-open');
        buildToolAdScreen();
        startAdRotation();
        setTimeout(pushAdSenseUnits, 120);
        resetProgressUI();
        hideErrorOverlay();
    }

    function deactivateToolPage() {
        state.toolActive = false;
        document.body.classList.remove('khadamat-tool-open');
        stopAdRotation();
        cancelWaiting();
        hideFloatingBar();
        cleanupTaskObservers();
        hideErrorOverlay();
    }

    /* ============================================================
       D) Progress UI (داخل شاشة الإعلانات)
       ============================================================ */
    function updateProgressUI(percent) {
        var p = Math.max(0, Math.min(100, percent));
        if (state.progressFill) state.progressFill.style.width = p.toFixed(1) + '%';
        if (state.progressPercentEl) state.progressPercentEl.textContent = Math.round(p) + '%';
    }

    function resetProgressUI() {
        cancelWaiting();
        updateProgressUI(0);
        hideFloatingBar();
        if (state.progressOverlay) state.progressOverlay.hidden = true;
    }

    function calculateProgress(elapsed) {
        if (elapsed >= MIN_PROGRESS_MS) {
            var extra = Math.min(1, (elapsed - MIN_PROGRESS_MS) / 15000);
            return 98 + extra * 0.99;
        }
        var ratio = elapsed / MIN_PROGRESS_MS;
        return 4 + 94 * (1 - Math.pow(1 - ratio, 2.5));
    }

    /* ============================================================
       D2) Floating Progress Bar (always visible near bottom)
       ============================================================ */
    function ensureFloatingBar() {
        if (document.getElementById('khadamatFloatingBar')) {
            return document.getElementById('khadamatFloatingBar');
        }
        var bar = document.createElement('div');
        bar.id = 'khadamatFloatingBar';
        bar.className = 'khadamat-floating-bar';
        bar.setAttribute('role', 'status');
        bar.setAttribute('aria-live', 'polite');
        bar.innerHTML =
            '<div class="khadamat-floating-bar-head">'
            + '<span class="khadamat-fb-spinner"></span>'
            + '<span id="khadamatFbText">جارٍ تجهيز طلبك...</span>'
            + '</div>'
            + '<div class="khadamat-floating-bar-track">'
            + '<div class="khadamat-floating-bar-fill" id="khadamatFbFill"></div>'
            + '</div>'
            + '<div class="khadamat-floating-bar-foot">'
            + '<span>يرجى الانتظار حتى اكتمال المعالجة</span>'
            + '<span class="khadamat-floating-bar-percent" id="khadamatFbPercent">0%</span>'
            + '</div>';
        document.body.appendChild(bar);
        return bar;
    }

    function showFloatingBar(message) {
        var bar = ensureFloatingBar();
        var textEl = document.getElementById('khadamatFbText');
        if (textEl) textEl.textContent = message || 'جارٍ تجهيز طلبك...';
        bar.classList.add('visible');
    }

    function updateFloatingBar(percent) {
        var p = Math.max(0, Math.min(100, percent));
        var fill = document.getElementById('khadamatFbFill');
        var pctEl = document.getElementById('khadamatFbPercent');
        if (fill) fill.style.width = p.toFixed(1) + '%';
        if (pctEl) pctEl.textContent = Math.round(p) + '%';
    }

    function hideFloatingBar() {
        var bar = document.getElementById('khadamatFloatingBar');
        if (bar) bar.classList.remove('visible');
    }

    function startWaitingBar(message) {
        if (!state.adMounted) buildToolAdScreen();

        hideErrorOverlay();
        cancelWaiting();

        state.waiting = true;
        state.waitStartTime = Date.now();

        // اعرض الشريط العائم دائماً
        showFloatingBar(message || 'جارٍ تجهيز طلبك...');
        updateFloatingBar(4);

        // إذا لم توجد شاشة إعلانات، انتظر 30 ثانية مع الشريط العائم فقط
        if (!state.progressOverlay) {
            return new Promise(function (resolve) {
                state.waitTimer = setInterval(function () {
                    if (!state.waiting) return;
                    var elapsed = Date.now() - state.waitStartTime;
                    updateFloatingBar(Math.min(98, calculateProgress(elapsed)));
                }, 60);

                state.waitFinishTimer = setTimeout(function () {
                    if (!state.waiting) return;
                    if (state.waitTimer) { clearInterval(state.waitTimer); state.waitTimer = null; }
                    updateFloatingBar(100);
                    setTimeout(function () {
                        hideFloatingBar();
                        state.waiting = false;
                        resolve();
                    }, COMPLETE_FADE_MS);
                }, MIN_PROGRESS_MS);
            });
        }

        if (state.progressTitleEl) {
            state.progressTitleEl.textContent = message || 'جارٍ تجهيز طلبك، يرجى الانتظار...';
        }

        updateProgressUI(4);
        state.progressOverlay.hidden = false;

        return new Promise(function (resolve) {
            state.waitTimer = setInterval(function () {
                if (!state.waiting) return;
                var elapsed = Date.now() - state.waitStartTime;
                var pct = Math.min(98, calculateProgress(elapsed));
                updateProgressUI(pct);
                updateFloatingBar(pct);
            }, 60);

            state.waitFinishTimer = setTimeout(function () {
                if (!state.waiting) return;
                if (state.waitTimer) { clearInterval(state.waitTimer); state.waitTimer = null; }

                updateProgressUI(100);
                updateFloatingBar(100);

                setTimeout(function () {
                    if (state.progressOverlay) state.progressOverlay.hidden = true;
                    hideFloatingBar();
                    state.waiting = false;
                    resolve();
                }, COMPLETE_FADE_MS);
            }, MIN_PROGRESS_MS);
        });
    }

    function cancelWaiting() {
        if (state.waitTimer) { clearInterval(state.waitTimer); state.waitTimer = null; }
        if (state.waitFinishTimer) { clearTimeout(state.waitFinishTimer); state.waitFinishTimer = null; }
        state.waiting = false;
        hideFloatingBar();
    }

    function showErrorOverlay(message) {
        if (!state.adMounted) buildToolAdScreen();
        cancelWaiting();
        hideFloatingBar();
        if (state.progressOverlay) state.progressOverlay.hidden = true;
        if (state.errorMessageEl) {
            state.errorMessageEl.textContent = message || 'حدث خطأ أثناء تنفيذ العملية. يرجى المحاولة مرة أخرى.';
        }
        if (state.errorOverlay) state.errorOverlay.hidden = false;
    }

    function hideErrorOverlay() {
        if (state.errorOverlay) state.errorOverlay.hidden = true;
    }

    /* ============================================================
       E) Button Classification — مع استثناء كامل لأزرار الملفات
       ============================================================ */
    function shouldIgnoreButton(btn) {
        if (!btn) return true;
        if (btn.closest('#toolTvAdSection')) return true;
        if (btn.closest('#khadamatFloatingBar')) return true;
        if (btn.closest('.modal')) return true;
        if (btn.classList.contains('back-btn')) return true;
        if (btn.hasAttribute('data-no-progress')) return true;
        if (btn.closest('.tabs, .tab-list, .tool-tabs, .nav-tabs, .sections-tabs')) return true;
        if (btn.classList.contains('tab') || btn.classList.contains('tab-btn')) return true;

        // ===== File input related — must NEVER be intercepted =====
        if (btn.matches('input[type="file"]')) return true;

        var parentLabel = btn.closest('label');
        if (parentLabel && parentLabel.querySelector('input[type="file"]')) return true;

        var forAttr = btn.getAttribute('for');
        if (forAttr) {
            var targetInput = document.getElementById(forAttr);
            if (targetInput && targetInput.type === 'file') return true;
        }

        if (btn.querySelector('input[type="file"]')) return true;

        var onclickAttr = (btn.getAttribute('onclick') || '').toLowerCase();
        if (/input\[type=.?file|fileinput|file-input|\.click\(\s*\)/i.test(onclickAttr)) {
            var t = (btn.textContent || '').trim();
            if (/اختر|اختيار|رفع|upload|choose|select|file|ملف/i.test(t)) return true;
        }

        var text = (btn.textContent || '').trim();
        if (/اختر ملف|اختيار ملف|رفع ملف|choose file|select file|upload file|اختيار صورة|اختر صورة|اختيار صور|اختر صور/i.test(text)) return true;

        // ===== Non-action buttons =====
        if (/تحميل|تنزيل|نسخ|مسح|حذف|إغلاق|رجوع|إلغاء|تصفير|إعادة تعيين|download|copy|clear|reset|close|cancel/i.test(text)) return true;

        // ===== Primary action buttons — these SHOULD be intercepted =====
        if (/إنشاء|استخدام|تحويل|ضغط|معالجة|استخراج|توليد|ابدأ|بدء|حساب|بحث|إزالة|قص|دمج|تقسيم|تعديل|رفع|إرسال|فحص|فك|ترميز|تطبيق|تنفيذ|معاينة|رسم|تلوين|تحسين|تكبير|تصغير|تشفير|فك تشفير/i.test(text)) return false;

        if (btn.type === 'submit' || (btn.type === 'button' && btn.closest('form'))) return false;

        if (btn.classList.contains('btn-primary') ||
            btn.classList.contains('primary-btn') ||
            btn.classList.contains('generate-btn') ||
            btn.classList.contains('action-btn') ||
            btn.classList.contains('tool-action-btn')) return false;

        if (!btn.classList.contains('btn-secondary') &&
            !btn.classList.contains('secondary') &&
            !btn.classList.contains('icon-btn') &&
            btn.closest('.tool-body, .tool-controls, form')) {
            return false;
        }

        return true;
    }

    /* ============================================================
       F) Delayed Execution Flow — نسخة نهائية
       ============================================================ */
    function interceptActionClick(btn, originalEvent) {
        if (state.waiting || state.taskRunning) return;

        // منع التنفيذ الفوري
        originalEvent.preventDefault();
        originalEvent.stopImmediatePropagation();
        originalEvent.stopPropagation();

        state.pendingButton = btn;

        var wasDisabled = btn.disabled;
        var originalHTML = btn.innerHTML;
        btn.disabled = true;
        btn.classList.add('khadamat-waiting');

        // غيّر نص الزر مؤقتاً إلى "جارٍ التجهيز..."
        try {
            btn.innerHTML = '<span style="display:inline-flex;align-items:center;gap:8px;">'
                + '<span style="width:14px;height:14px;border:2px solid rgba(255,255,255,0.35);border-top-color:#fff;border-radius:50%;animation:khadamatBtnSpin 0.8s linear infinite;display:inline-block;"></span>'
                + 'جارٍ التجهيز...'
                + '</span>';
        } catch (_) { /* ignore */ }

        startWaitingBar('جارٍ تجهيز طلبك، يرجى الانتظار...').then(function () {
            btn.disabled = wasDisabled;
            btn.classList.remove('khadamat-waiting');
            try { btn.innerHTML = originalHTML; } catch (_) { /* ignore */ }

            state.taskRunning = true;
            beginMonitoringTask(btn);
            executeButtonNatively(btn);
        });
    }

    /**
     * ينفّذ الزر الأصلي بعد الانتظار.
     */
    function executeButtonNatively(btn) {
        // 1) إذا كان هناك onclick inline، استدعيه مباشرة (الأضمن)
        if (typeof btn.onclick === 'function') {
            try {
                var ev = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
                btn.onclick.call(btn, ev);
                return;
            } catch (e) {
                console.error('onclick inline failed:', e);
            }
        }

        // 2) وإلا أطلق حدث click جديد مع علامة bypass
        try {
            var ev2 = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
            ev2.__khadamatBypass = true;
            btn.dispatchEvent(ev2);
        } catch (e) {
            console.error('dispatchEvent failed:', e);
            btn.__khadamatBypass = true;
            try { btn.click(); } catch (_) {}
            setTimeout(function () { btn.__khadamatBypass = false; }, 200);
        }
    }

    /* ============================================================
       G) Task Monitoring (بعد بدء التنفيذ الفعلي)
       ============================================================ */
    function cleanupTaskObservers() {
        if (state.domObserver) { state.domObserver.disconnect(); state.domObserver = null; }
        if (state.spinnerObserver) { state.spinnerObserver.disconnect(); state.spinnerObserver = null; }
        if (state.btnObserver) { state.btnObserver.disconnect(); state.btnObserver = null; }
        if (state.autoFinishTimer) { clearTimeout(state.autoFinishTimer); state.autoFinishTimer = null; }
        state.taskRunning = false;
    }

    function finishTaskMonitoring() {
        state.taskRunning = false;
        cleanupTaskObservers();
    }

    function beginMonitoringTask(buttonEl) {
        cleanupTaskObservers();
        state.taskRunning = true;

        var toolBody = document.getElementById('toolBody');
        var loadingSpinner = document.getElementById('loadingSpinner');

        if (toolBody && window.MutationObserver) {
            state.domObserver = new MutationObserver(function (mutations) {
                if (!state.taskRunning) return;
                var relevant = mutations.some(function (m) {
                    return m.type === 'childList' || m.type === 'characterData' ||
                           (m.type === 'attributes' && m.target !== buttonEl);
                });
                if (relevant) {
                    scheduleTaskEnd();
                }
            });
            state.domObserver.observe(toolBody, {
                childList: true, subtree: true, characterData: true,
                attributes: true, attributeFilter: ['class', 'style', 'disabled', 'value', 'hidden']
            });
        }

        if (loadingSpinner && window.MutationObserver) {
            state.spinnerObserver = new MutationObserver(function () {
                if (!state.taskRunning) return;
                var visible = loadingSpinner.style.display !== 'none' &&
                              window.getComputedStyle(loadingSpinner).display !== 'none';
                if (!visible) scheduleTaskEnd();
            });
            state.spinnerObserver.observe(loadingSpinner, {
                attributes: true, attributeFilter: ['style', 'class', 'hidden']
            });
        }

        if (buttonEl && window.MutationObserver) {
            state.btnObserver = new MutationObserver(function () {
                if (!state.taskRunning) return;
                if (!buttonEl.disabled) scheduleTaskEnd();
            });
            state.btnObserver.observe(buttonEl, { attributes: true, attributeFilter: ['disabled', 'class'] });
        }

        state.autoFinishTimer = setTimeout(function () {
            if (!state.taskRunning) return;
            finishTaskMonitoring();
        }, TASK_MONITOR_MAX_MS);
    }

    function scheduleTaskEnd() {
        if (!state.taskRunning) return;
        setTimeout(function () {
            if (state.taskRunning) finishTaskMonitoring();
        }, 1500);
    }

    /* ============================================================
       H) Global Listeners — مع تجاوز عبر علامة على الحدث نفسه
       ============================================================ */
    function bindGlobalListeners() {
        document.addEventListener('click', function (e) {
            // ===== 1) تجاوز فوري إذا كان الحدث نفسه عليه علامة bypass =====
            if (e.__khadamatBypass) {
                return;
            }

            var toolPage = document.getElementById('toolPage');
            if (!toolPage || !toolPage.classList.contains('active')) return;

            var rawTarget = e.target;

            // ===== 2) تجاوز إذا كان العنصر نفسه عليه علامة bypass =====
            if (rawTarget && rawTarget.__khadamatBypass) {
                rawTarget.__khadamatBypass = false;
                return;
            }

            // ===== 3) فحص مباشر: input[type=file] أو label مرتبط به =====
            if (rawTarget && rawTarget.nodeType === 1) {
                if (rawTarget.matches('input[type="file"]')) return;
                if (rawTarget.matches('label')) {
                    var forId = rawTarget.getAttribute('for');
                    if (forId) {
                        var inp = document.getElementById(forId);
                        if (inp && inp.type === 'file') return;
                    }
                    if (rawTarget.querySelector('input[type="file"]')) return;
                }
            }

            var btn = e.target.closest('button, .btn, [role="button"], input[type="submit"], input[type="button"], label');
            if (!btn) return;
            if (!toolPage.contains(btn)) return;

            // ===== 4) تجاوز إذا كان الزر نفسه عليه علامة bypass =====
            if (btn.__khadamatBypass) {
                btn.__khadamatBypass = false;
                return;
            }

            if (shouldIgnoreButton(btn)) return;

            interceptActionClick(btn, e);
        }, true);

        window.addEventListener('error', function (e) {
            if (!state.taskRunning) return;
            var msg = (e && e.message) ? e.message : 'حدث خطأ أثناء تنفيذ العملية.';
            showErrorOverlay('حدث خطأ أثناء التنفيذ: ' + msg);
        });

        window.addEventListener('unhandledrejection', function (e) {
            if (!state.taskRunning) return;
            var reason = e && e.reason ? (e.reason.message || String(e.reason)) : '';
            showErrorOverlay('تعذر إتمام العملية' + (reason ? ': ' + reason : '. يرجى إعادة المحاولة.'));
        });
    }

    /* ============================================================
       I) Observe #toolPage visibility
       ============================================================ */
    function observeToolPageVisibility() {
        var toolPage = document.getElementById('toolPage');
        if (!toolPage) return;

        if (toolPage.classList.contains('active')) activateToolPage();

        if (window.MutationObserver) {
            var pageObserver = new MutationObserver(function () {
                var isActive = toolPage.classList.contains('active');
                if (isActive && !state.toolActive) activateToolPage();
                else if (!isActive && state.toolActive) deactivateToolPage();
                else if (isActive && state.toolActive && !state.adMounted) buildToolAdScreen();
            });
            pageObserver.observe(toolPage, { attributes: true, attributeFilter: ['class', 'style'] });
        }
    }

    /* ============================================================
       J) Public API
       ============================================================ */
    window.KhadamatProgress = {
        start: function (msg) {
            return startWaitingBar(msg || 'جارٍ تجهيز طلبك، يرجى الانتظار...');
        },
        update: function (p) { updateProgressUI(p); updateFloatingBar(p); },
        finish: function () { hideFloatingBar(); },
        fail: function (msg) { showErrorOverlay(msg); },
        run: function (asyncTaskFn, options) {
            options = options || {};
            return startWaitingBar(options.message || 'جارٍ تجهيز طلبك، يرجى الانتظار...').then(function () {
                state.taskRunning = true;
                if (options.button) beginMonitoringTask(options.button);

                var result;
                try {
                    result = typeof asyncTaskFn === 'function' ? asyncTaskFn() : null;
                } catch (err) {
                    showErrorOverlay('حدث خطأ أثناء التنفيذ: ' + (err && err.message ? err.message : 'خطأ غير معروف'));
                    return Promise.reject(err);
                }

                if (result && typeof result.then === 'function') {
                    return result
                        .then(function (res) { finishTaskMonitoring(); return res; })
                        .catch(function (err) {
                            showErrorOverlay('تعذر إتمام العملية: ' + (err && err.message ? err.message : 'يرجى المحاولة مرة أخرى.'));
                            throw err;
                        });
                }

                scheduleTaskEnd();
                return result;
            });
        }
    };

    /* ============================================================
       K) Init
       ============================================================ */
    function init() {
        bindGlobalListeners();
        observeToolPageVisibility();
        var toolPage = document.getElementById('toolPage');
        if (toolPage && toolPage.classList.contains('active')) activateToolPage();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();