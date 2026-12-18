// ============================================================
// خدمات | script.js - Core + Router + Sections (Tabs) + Featured + TV Ads
// ============================================================

// ========== PDF.js Config ==========
pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';

// ========== Global State ==========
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

// ========== UI Helpers ==========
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
    userHistory.unshift({ tool: toolName, result, timestamp: new Date().toISOString(), id: Date.now() });
    if (userHistory.length > 20) userHistory.pop();
    try { localStorage.setItem('toolHistory', JSON.stringify(userHistory)); } catch (_) { /* التخزين المحلي قد يكون معطلاً */ }
}

// ========== Ads ==========
function showAdBeforeAction(callback) {
    // لا ينبغي إجبار الزائر على مشاهدة إعلان لاستخدام أداة مجانية.
    if (typeof callback === 'function') callback();
}

// ========== TV Ad Rotator ==========
let tvAdInterval = null;
let tvAdCurrent = 0;

function initTvAds() {
    const section = document.getElementById('tvAdSection');
    if (!section) return;

    const slides = section.querySelectorAll('.tv-ad-slide');
    if (slides.length === 0) return;

    // دالة تبديل الإعلان
    function nextSlide() {
        slides[tvAdCurrent].classList.remove('active');
        tvAdCurrent = (tvAdCurrent + 1) % slides.length;
        slides[tvAdCurrent].classList.add('active');
    }

    // تدوير كل 8 ثوانٍ
    tvAdInterval = setInterval(nextSlide, 8000);

    // إيقاف التدوير إذا كان التبويب غير مرئي (توفير موارد)
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (tvAdInterval) { clearInterval(tvAdInterval); tvAdInterval = null; }
        } else if (!tvAdInterval) {
            tvAdInterval = setInterval(nextSlide, 8000);
        }
    });
}

// ========== Page Navigation ==========
function showPage(pageId, breadcrumbName) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const page = document.getElementById(pageId);
    if (page) page.classList.add('active');
    if (breadcrumbName) updateBreadcrumbs(breadcrumbName);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showToolsPage() {
    showPage('toolsPage', 'الرئيسية');
    renderFeatured();
    renderSectionsTabs();
    renderSection(currentSection);
}

function showPrivacyPage() { showPage('privacyPage', 'سياسة الخصوصية'); }
function showContactPage() { showPage('contactPage', 'اتصل بنا'); }
function showAboutPage()   { showPage('aboutPage', 'من نحن'); }

function updateBreadcrumbs(pageName) {
    const bread = document.getElementById('breadcrumbs');
    if (bread) {
        bread.textContent = '';
        const home = document.createElement('a');
        home.href = '#';
        home.textContent = '⌂ الرئيسية';
        home.addEventListener('click', (event) => { event.preventDefault(); showToolsPage(); });
        const label = document.createElement('span');
        label.textContent = ` / ${String(pageName)}`;
        bread.append(home, label);
    }
}

// ========== Tools Registry (metadata only) ==========
const tools = {
    // ===== IMAGES =====
    'image-to-ico':   { category:'images', name:'تحويل الصورة إلى ICO', desc:'تحويل PNG, JPG إلى أيقونات Windows', icon:'fa-images' },
    'image-compress': { category:'images', name:'ضغط الصور بدون فقدان', desc:'ضغط JPEG, PNG مع الحفاظ على الجودة', icon:'fa-compress' },
    'image-convert':  { category:'images', name:'تحويل الصور', desc:'تحويل بين JPG, PNG, WEBP, BMP', icon:'fa-exchange-alt' },
    'remove-bg':      { category:'images', name:'إزالة خلفية الصور', desc:'إزالة الخلفية من الصور تلقائياً', icon:'fa-eraser' },
    'resize-image':   { category:'images', name:'تغيير حجم الصور', desc:'تغيير أبعاد الصور بدقة عالية', icon:'fa-expand' },
    'crop-image':     { category:'images', name:'قص الصور', desc:'قص الصور بأداة احترافية', icon:'fa-crop' },
    'watermark':      { category:'images', name:'إضافة علامة مائية', desc:'إضافة نص أو صورة كعلامة مائية', icon:'fa-watermark' },
    'heic-to-png':    { category:'images', name:'تحويل HEIC إلى PNG', desc:'تحويل صور الآيفون HEIC إلى PNG', icon:'fa-mobile-alt' },
    'image-filter':   { category:'images', name:'فلتر الصور', desc:'تطبيق فلاتر على الصور', icon:'fa-magic' },
    'ocr-text':       { category:'images', name:'استخراج النص من الصور', desc:'تصوير النص وتحويله إلى نص قابل للنسخ', icon:'fa-file-alt' },
    'rotate-image':   { category:'images', name:'تدوير الصور', desc:'تدوير الصور بأي زاوية', icon:'fa-rotate' },

    // ===== PDF =====
    'images-to-pdf':  { category:'pdf', name:'الصور إلى PDF', desc:'دمج الصور في ملف PDF واحد', icon:'fa-file-pdf' },
    'merge-pdf':      { category:'pdf', name:'دمج PDF', desc:'دمج عدة PDF في ملف واحد', icon:'fa-compress-alt' },
    'split-pdf':      { category:'pdf', name:'تقسيم PDF', desc:'تقسيم ملف PDF إلى صفحات منفصلة', icon:'fa-cut' },
    'compress-pdf':   { category:'pdf', name:'ضغط PDF', desc:'تقليل حجم ملفات PDF', icon:'fa-file-archive' },
    'pdf-to-images':  { category:'pdf', name:'PDF إلى صور', desc:'تحويل PDF إلى صور PNG', icon:'fa-file-image' },
    'pdf-protect':    { category:'pdf', name:'حماية PDF', desc:'إضافة كلمة مرور لملف PDF', icon:'fa-lock' },

    // ===== DEV =====
    'json-formatter': { category:'dev', name:'تنسيق JSON', desc:'تنسيق JSON وعرضه بشكل مرتب', icon:'fa-code' },
    'json-to-dart':   { category:'dev', name:'JSON إلى Dart', desc:'تحويل JSON إلى Model في Dart', icon:'fa-brands fa-dart' },
    'base64':         { category:'dev', name:'Base64', desc:'تشفير وفك تشفير Base64', icon:'fa-lock' },
    'password-generator': { category:'dev', name:'مولد كلمات مرور', desc:'إنشاء كلمات مرور قوية', icon:'fa-key' },
    'uuid-generator': { category:'dev', name:'مولد UUID', desc:'إنشاء معرفات فريدة', icon:'fa-id-card' },
    'color-converter':{ category:'dev', name:'محول الألوان', desc:'تحويل بين HEX و RGB و HSL', icon:'fa-palette' },
    'url-encode':     { category:'dev', name:'تشفير URL', desc:'تشفير وفك تشفير الروابط', icon:'fa-link' },
    'regex-tester':   { category:'dev', name:'اختبار Regex', desc:'اختبار التعابير النمطية', icon:'fa-terminal' },
    'text-to-speech': { category:'dev', name:'تحويل النص إلى صوت', desc:'تحويل النص المكتوب إلى صوت مسموع', icon:'fa-volume-up' },
    'color-palette':  { category:'dev', name:'مولّد لوحة ألوان', desc:'توليد ألوان متناسقة من لون واحد', icon:'fa-palette' },
    'calculator':     { category:'dev', name:'آلة حاسبة', desc:'آلة حاسبة عملية وسريعة', icon:'fa-calculator' },
    'unit-converter': { category:'dev', name:'تحويل وحدات القياس', desc:'تحويل بين وحدات الطول والوزن والحرارة', icon:'fa-ruler' },
    'hash-generator': { category:'dev', name:'مولّد Hash', desc:'توليد MD5 و SHA-1 و SHA-256', icon:'fa-fingerprint' },
    'text-diff':      { category:'dev', name:'مقارنة نصوص', desc:'مقارنة نصين وإظهار الفروقات', icon:'fa-code-compare' },
    'lorem-ipsum':    { category:'dev', name:'مولّد Lorem Ipsum', desc:'نصوص وهمية للتصميم', icon:'fa-paragraph' },
    'number-to-words':{ category:'dev', name:'الأرقام إلى كلمات', desc:'تحويل الأرقام إلى كلمات عربية', icon:'fa-sort-numeric-up' },
    'random-name':    { category:'dev', name:'مولّد أسماء عشوائية', desc:'توليد أسماء عربية وإنجليزية', icon:'fa-user-tag' },

    // ===== QR & BARCODE =====
    'qr-generator':   { category:'qr', name:'مولد QR متقدم', desc:'QR Code مع شعار و vCard', icon:'fa-qrcode' },
    'qr-reader':      { category:'qr', name:'قارئ QR', desc:'قراءة QR Code من الصور', icon:'fa-qrcode' },
    'barcode-generator': { category:'qr', name:'مولد باركود', desc:'إنشاء باركود بأنواع مختلفة', icon:'fa-barcode' },

    // ===== SOCIAL =====
    'profile-downloader': { category:'social', name:'صورة الملف الشخصي', desc:'تحميل صور الملفات الشخصية', icon:'fa-user-circle' },
    'youtube-thumbnail':  { category:'social', name:'مصغر يوتيوب', desc:'استخراج صور مصغرة لليوتيوب', icon:'fa-youtube' },
    'instagram-downloader': { category:'social', name:'تحميل من انستقرام', desc:'تحميل فيديوهات وصور انستقرام', icon:'fa-instagram' }
};

// ========== Sections (Categories) ==========
const sections = [
    { id: 'images', name: 'الصور',          icon: 'fa-image',     colorClass: 'sec-images' },
    { id: 'pdf',    name: 'PDF',            icon: 'fa-file-pdf',  colorClass: 'sec-pdf' },
    { id: 'dev',    name: 'المطورين',       icon: 'fa-code',      colorClass: 'sec-dev' },
    { id: 'qr',     name: 'QR & Barcode',   icon: 'fa-qrcode',    colorClass: 'sec-qr' },
    { id: 'social', name: 'سوشيال ميديا',   icon: 'fa-share-alt', colorClass: 'sec-social' }
];

// ========== Render Featured Tools ==========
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

// ========== Render Section Tabs ==========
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

// ========== Render Section Content ==========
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

// ========== Search ==========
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
                <span>نتائج البحث: "${term}"</span>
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

// ========== Lazy-load tool modules ==========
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

async function openTool(toolId) {
    const tool = tools[toolId];
    if (!tool) return;
    currentToolId = toolId;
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

// ========== Init ==========
document.addEventListener('DOMContentLoaded', () => {
    renderFeatured();
    renderSectionsTabs();
    renderSection(currentSection);
    updateBreadcrumbs('الرئيسية');
    initTvAds();
});

// ========== Site sharing ==========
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

// Escape untrusted text before inserting it into HTML templates.
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

// Client-side upload guard: limits size/count and rejects unsupported or active-content formats.
// Browser-side checks are bypassable and do not replace server-side malware scanning.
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
