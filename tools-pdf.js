// ============================================================
// خدمات | tools-pdf.js
// 6 أدوات: Images→PDF, Merge, Split, Compress, PDF→Images, Protect
// ============================================================

window.ToolModules = window.ToolModules || {};

// ========== 1) الصور إلى PDF ==========
ToolModules['images-to-pdf'] = {
    html() {
        return `
            <div class="upload-area" id="pdfUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صوراً متعددة</h3>
                <button class="browse-btn" id="pdfBrowseBtn">اختر صوراً</button>
                <input type="file" id="pdfFilesInput" multiple accept="image/*" hidden>
            </div>
            <div id="pdfImagesPreview" class="preview-area" style="display:none;">
                <div id="imageList" style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;"></div>
            </div>
            <div class="form-group">
                <label>حجم الصفحة</label>
                <select id="pdfPageSize" class="form-control">
                    <option value="a4">A4</option>
                    <option value="letter">Letter</option>
                    <option value="fit">تلقائي</option>
                </select>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="createPdfBtn">إنشاء PDF</button>
            </div>
        `;
    },
    init() {
        let images = [];
        const $ = id => document.getElementById(id);

        function handleFiles(files) {
            images = [];
            $('imageList').innerHTML = '';
            Array.from(files).forEach(file => {
                if (file.type.startsWith('image/')) {
                    const reader = new FileReader();
                    reader.onload = e => {
                        images.push({ name: file.name, data: e.target.result });
                        const div = document.createElement('div');
                        div.innerHTML = `<img src="${e.target.result}" style="width:80px;height:80px;object-fit:cover;border-radius:8px;"><br><small>${escapeHTML(file.name)}</small>`;
                        $('imageList').appendChild(div);
                    };
                    reader.readAsDataURL(file);
                }
            });
            $('pdfImagesPreview').style.display = 'block';
        }

        async function createPdf() {
            if (images.length === 0) {
                showToast('الرجاء اختيار صور أولاً', 'error');
                return;
            }
            showLoading(true);
            const { PDFDocument } = PDFLib;
            const pdfDoc = await PDFDocument.create();
            const pageSize = $('pdfPageSize').value;

            for (const image of images) {
                let img;
                if (image.data.includes('data:image/png')) {
                    img = await pdfDoc.embedPng(image.data);
                } else {
                    img = await pdfDoc.embedJpg(image.data);
                }

                const imgDims = img.scale(1);
                let page;
                if (pageSize === 'a4') page = pdfDoc.addPage([595, 842]);
                else if (pageSize === 'letter') page = pdfDoc.addPage([612, 792]);
                else page = pdfDoc.addPage([imgDims.width, imgDims.height]);

                const pw = page.getWidth(), ph = page.getHeight();
                const scale = Math.min(pw / imgDims.width, ph / imgDims.height);
                const w = imgDims.width * scale, h = imgDims.height * scale;
                page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
            }

            const pdfBytes = await pdfDoc.save();
            downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `images_${Date.now()}.pdf`);
            showLoading(false);
            addToHistory('صور إلى PDF', `${images.length} صورة`);
            showToast('تم إنشاء PDF بنجاح', 'success');
        }

        $('pdfUploadArea').onclick = () => $('pdfFilesInput').click();
        $('pdfBrowseBtn').onclick = e => { e.stopPropagation(); $('pdfFilesInput').click(); };
        $('pdfFilesInput').onchange = e => handleFiles(e.target.files);
        $('createPdfBtn').onclick = () => showAdBeforeAction(createPdf);
    }
};

// ========== 2) دمج PDF ==========
ToolModules['merge-pdf'] = {
    html() {
        return `
            <div class="upload-area" id="mergePdfUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر ملفات PDF للدمج</h3>
                <button class="browse-btn" id="mergePdfBrowseBtn">اختر PDF</button>
                <input type="file" id="mergePdfFiles" multiple accept=".pdf" hidden>
            </div>
            <div id="mergePdfList" class="preview-area" style="display:none;">
                <div id="pdfFileList"></div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doMergePdfBtn">دمج الملفات</button>
            </div>
        `;
    },
    init() {
        let pdfFiles = [];
        const $ = id => document.getElementById(id);

        async function handleFiles(files) {
            pdfFiles = [];
            $('pdfFileList').innerHTML = '';
            for (const file of files) {
                if (file.type === 'application/pdf') {
                    const arrayBuffer = await file.arrayBuffer();
                    pdfFiles.push({ name: file.name, data: arrayBuffer });
                    const div = document.createElement('div');
                    div.innerHTML = `<i class="fas fa-file-pdf"></i> ${escapeHTML(file.name)} (${formatFileSize(file.size)})`;
                    div.style.padding = '5px';
                    div.style.borderBottom = '1px solid var(--gray-light)';
                    $('pdfFileList').appendChild(div);
                }
            }
            $('mergePdfList').style.display = 'block';
        }

        async function mergePdfs() {
            if (pdfFiles.length < 2) {
                showToast('الرجاء اختيار ملفين PDF على الأقل', 'error');
                return;
            }
            showLoading(true);
            const { PDFDocument } = PDFLib;
            const mergedPdf = await PDFDocument.create();

            for (const pdfFile of pdfFiles) {
                const pdf = await PDFDocument.load(pdfFile.data);
                const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                pages.forEach(page => mergedPdf.addPage(page));
            }

            const pdfBytes = await mergedPdf.save();
            downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `merged_${Date.now()}.pdf`);
            showLoading(false);
            addToHistory('دمج PDF', `${pdfFiles.length} ملف`);
            showToast('تم دمج ملفات PDF بنجاح', 'success');
        }

        $('mergePdfUploadArea').onclick = () => $('mergePdfFiles').click();
        $('mergePdfBrowseBtn').onclick = e => { e.stopPropagation(); $('mergePdfFiles').click(); };
        $('mergePdfFiles').onchange = e => handleFiles(e.target.files);
        $('doMergePdfBtn').onclick = () => showAdBeforeAction(mergePdfs);
    }
};

// ========== 3) تقسيم PDF ==========
ToolModules['split-pdf'] = {
    html() {
        return `
            <div class="upload-area" id="splitPdfUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر ملف PDF للتقسيم</h3>
                <button class="browse-btn" id="splitPdfBrowseBtn">اختر PDF</button>
                <input type="file" id="splitPdfFile" accept=".pdf" hidden>
            </div>
            <div id="splitResult" class="preview-area" style="display:none;">
                <div id="splitPagesList"></div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doSplitPdfBtn">تقسيم PDF</button>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        async function splitPdf() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            showLoading(true);
            const arrayBuffer = await pdfFile.arrayBuffer();
            const { PDFDocument } = PDFLib;
            const sourcePdf = await PDFDocument.load(arrayBuffer);
            const pageCount = sourcePdf.getPageCount();

            $('splitPagesList').innerHTML = '';
            const zip = new JSZip();

            for (let i = 0; i < pageCount; i++) {
                const newPdf = await PDFDocument.create();
                const [page] = await newPdf.copyPages(sourcePdf, [i]);
                newPdf.addPage(page);
                const pdfBytes = await newPdf.save();
                zip.file(`page_${i + 1}.pdf`, pdfBytes);

                const div = document.createElement('div');
                div.innerHTML = `<i class="fas fa-file-pdf"></i> الصفحة ${i + 1}`;
                div.style.padding = '5px';
                $('splitPagesList').appendChild(div);
            }

            $('splitResult').style.display = 'block';
            const content = await zip.generateAsync({ type: 'blob' });
            downloadBlob(content, `pdf_pages_${Date.now()}.zip`);
            showLoading(false);
            addToHistory('تقسيم PDF', `${pageCount} صفحة`);
            showToast(`تم التقسيم إلى ${pageCount} صفحة`, 'success');
        }

        $('splitPdfUploadArea').onclick = () => $('splitPdfFile').click();
        $('splitPdfBrowseBtn').onclick = e => { e.stopPropagation(); $('splitPdfFile').click(); };
        $('splitPdfFile').onchange = e => handleFile(e.target.files[0]);
        $('doSplitPdfBtn').onclick = () => showAdBeforeAction(splitPdf);
    }
};

// ========== 4) ضغط PDF ==========
ToolModules['compress-pdf'] = {
    html() {
        return `
            <div class="upload-area" id="compressPdfUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF للضغط</h3>
                <button class="browse-btn" id="compressPdfBrowseBtn">اختر PDF</button>
                <input type="file" id="compressPdfFile" accept=".pdf" hidden>
            </div>
            <div class="form-group">
                <label>جودة الضغط: <span id="pdfQualityValue">80</span>%</label>
                <input type="range" id="pdfCompressQuality" min="10" max="100" value="80">
            </div>
            <div id="compressPdfResult" class="preview-area" style="display:none;">
                <p>الأصلي: <span id="originalPdfSize"></span> | المضغوط: <span id="compressedPdfSize"></span></p>
                <p>التوفير: <span id="saveRatio"></span>%</p>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doCompressPdfBtn">ضغط PDF</button>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        $('pdfCompressQuality').oninput = () => $('pdfQualityValue').textContent = $('pdfCompressQuality').value;

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            $('originalPdfSize').innerHTML = formatFileSize(file.size);
            $('compressPdfResult').style.display = 'block';
        }

        async function compressPdf() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            showLoading(true);
            const arrayBuffer = await pdfFile.arrayBuffer();
            const { PDFDocument } = PDFLib;
            const pdfDoc = await PDFDocument.load(arrayBuffer);
            const pdfBytes = await pdfDoc.save();
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });

            $('compressedPdfSize').innerHTML = formatFileSize(blob.size);
            const ratio = ((1 - blob.size / pdfFile.size) * 100).toFixed(1);
            $('saveRatio').innerHTML = ratio;

            downloadBlob(blob, `compressed_${pdfFile.name}`);
            showLoading(false);
            addToHistory('ضغط PDF', `${ratio}% توفير`);
            showToast(`تم الضغط بنسبة ${ratio}%`, 'success');
        }

        $('compressPdfUploadArea').onclick = () => $('compressPdfFile').click();
        $('compressPdfBrowseBtn').onclick = e => { e.stopPropagation(); $('compressPdfFile').click(); };
        $('compressPdfFile').onchange = e => handleFile(e.target.files[0]);
        $('doCompressPdfBtn').onclick = () => showAdBeforeAction(compressPdf);
    }
};

// ========== 5) PDF إلى صور ==========
ToolModules['pdf-to-images'] = {
    html() {
        return `
            <div class="upload-area" id="pdfToImagesUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF للتحويل إلى صور</h3>
                <button class="browse-btn" id="pdfToImagesBrowseBtn">اختر PDF</button>
                <input type="file" id="pdfToImagesFile" accept=".pdf" hidden>
            </div>
            <div class="form-group">
                <label>الدقة</label>
                <select id="pdfImageQuality" class="form-control">
                    <option value="1">منخفضة</option>
                    <option value="2" selected>متوسطة</option>
                    <option value="3">عالية</option>
                </select>
            </div>
            <div id="pdfToImagesResult" style="display:none;">
                <div class="preview-area" id="pdfImagesPreview"></div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doPdfToImagesBtn">تحويل إلى صور</button>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        async function convertPdfToImages() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            showLoading(true);
            const quality = parseInt($('pdfImageQuality').value);
            const scale = quality === 1 ? 1 : quality === 2 ? 1.5 : 2;

            const arrayBuffer = await pdfFile.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            $('pdfImagesPreview').innerHTML = '';
            const zip = new JSZip();

            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const viewport = page.getViewport({ scale });
                const canvas = document.createElement('canvas');
                canvas.width = viewport.width;
                canvas.height = viewport.height;
                const ctx = canvas.getContext('2d');
                await page.render({ canvasContext: ctx, viewport }).promise;

                const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
                zip.file(`page_${i}.png`, blob);

                const img = document.createElement('img');
                img.src = URL.createObjectURL(blob);
                img.style.maxWidth = '100px';
                img.style.margin = '5px';
                $('pdfImagesPreview').appendChild(img);
            }

            $('pdfToImagesResult').style.display = 'block';
            const content = await zip.generateAsync({ type: 'blob' });
            downloadBlob(content, `pdf_images_${Date.now()}.zip`);
            showLoading(false);
            addToHistory('PDF إلى صور', `${pdf.numPages} صفحة`);
            showToast(`تم تحويل ${pdf.numPages} صفحة`, 'success');
        }

        $('pdfToImagesUploadArea').onclick = () => $('pdfToImagesFile').click();
        $('pdfToImagesBrowseBtn').onclick = e => { e.stopPropagation(); $('pdfToImagesFile').click(); };
        $('pdfToImagesFile').onchange = e => handleFile(e.target.files[0]);
        $('doPdfToImagesBtn').onclick = () => showAdBeforeAction(convertPdfToImages);
    }
};

// ========== 6) حماية PDF ==========
ToolModules['pdf-protect'] = {
    html() {
        return `
            <div class="upload-area" id="protectPdfUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF للحماية</h3>
                <button class="browse-btn" id="protectPdfBrowseBtn">اختر PDF</button>
                <input type="file" id="protectPdfFile" accept=".pdf" hidden>
            </div>
            <div class="form-group">
                <label>كلمة المرور</label>
                <input type="password" id="pdfPassword" class="form-control" placeholder="أدخل كلمة المرور">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doProtectPdfBtn">حماية PDF</button>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        async function protectPdf() {
            const password = $('pdfPassword').value;
            if (!password) { showToast('أدخل كلمة المرور', 'error'); return; }
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            showLoading(true);
            const arrayBuffer = await pdfFile.arrayBuffer();
            const { PDFDocument } = PDFLib;
            const pdfDoc = await PDFDocument.load(arrayBuffer);

            await pdfDoc.encrypt({
                userPassword: password,
                ownerPassword: password,
                permissions: { printing: 'highResolution', modifying: false, copying: false }
            });

            const pdfBytes = await pdfDoc.save();
            downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `protected_${pdfFile.name}`);
            showLoading(false);
            addToHistory('حماية PDF', 'بكلمة مرور');
            showToast('تم حماية PDF بنجاح', 'success');
        }

        $('protectPdfUploadArea').onclick = () => $('protectPdfFile').click();
        $('protectPdfBrowseBtn').onclick = e => { e.stopPropagation(); $('protectPdfFile').click(); };
        $('protectPdfFile').onchange = e => handleFile(e.target.files[0]);
        $('doProtectPdfBtn').onclick = () => showAdBeforeAction(protectPdf);
    }
};
// ========== 7) تدوير صفحات PDF ==========
ToolModules['rotate-pdf'] = {
    html() {
        return `
            <div class="upload-area" id="rotatePdfUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF للتدوير</h3>
                <button class="browse-btn" id="rotatePdfBrowseBtn">اختر PDF</button>
                <input type="file" id="rotatePdfFile" accept=".pdf" hidden>
            </div>
            <div class="form-group">
                <label>زاوية التدوير</label>
                <select id="rotateAngle" class="form-control">
                    <option value="90">90° يميناً</option>
                    <option value="180">180°</option>
                    <option value="270">90° يساراً</option>
                </select>
            </div>
            <div class="form-group">
                <label>نطاق الصفحات (اتركه فارغاً للكل)</label>
                <input type="text" id="rotatePages" class="form-control" placeholder="مثال: 1,3,5 أو 2-5" style="direction:ltr;">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doRotatePdfBtn">تدوير PDF</button>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        function parsePages(input, totalPages) {
            if (!input.trim()) return Array.from({ length: totalPages }, (_, i) => i);
            const pages = new Set();
            input.split(',').forEach(part => {
                part = part.trim();
                if (part.includes('-')) {
                    const [a, b] = part.split('-').map(Number);
                    for (let i = a; i <= b; i++) if (i >= 1 && i <= totalPages) pages.add(i - 1);
                } else {
                    const n = Number(part);
                    if (n >= 1 && n <= totalPages) pages.add(n - 1);
                }
            });
            return Array.from(pages);
        }

        async function rotatePdf() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            showLoading(true);
            try {
                const { PDFDocument, degrees } = PDFLib;
                const arrayBuffer = await pdfFile.arrayBuffer();
                const pdfDoc = await PDFDocument.load(arrayBuffer);
                const angle = parseInt($('rotateAngle').value);
                const totalPages = pdfDoc.getPageCount();
                const pages = parsePages($('rotatePages').value, totalPages);

                pages.forEach(i => {
                    const page = pdfDoc.getPage(i);
                    const current = page.getRotation().angle;
                    page.setRotation(degrees((current + angle) % 360));
                });

                const pdfBytes = await pdfDoc.save();
                downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `rotated_${pdfFile.name}`);
                addToHistory('تدوير PDF', `${pages.length} صفحة`);
                showToast('تم تدوير PDF بنجاح', 'success');
            } catch (e) {
                showToast('فشل التدوير: ' + e.message, 'error');
            }
            showLoading(false);
        }

        $('rotatePdfUploadArea').onclick = () => $('rotatePdfFile').click();
        $('rotatePdfBrowseBtn').onclick = e => { e.stopPropagation(); $('rotatePdfFile').click(); };
        $('rotatePdfFile').onchange = e => handleFile(e.target.files[0]);
        $('doRotatePdfBtn').onclick = () => showAdBeforeAction(rotatePdf);
    }
};

// ========== 8) استخراج النص من PDF ==========
ToolModules['pdf-to-text'] = {
    html() {
        return `
            <div class="upload-area" id="pdfToTextUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF لاستخراج النص</h3>
                <button class="browse-btn" id="pdfToTextBrowseBtn">اختر PDF</button>
                <input type="file" id="pdfToTextFile" accept=".pdf" hidden>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doPdfToTextBtn">استخراج النص</button>
            </div>
            <div id="pdfTextResult" class="result-box" style="display:none;">
                <p><strong>النص المستخرج:</strong></p>
                <textarea id="pdfTextContent" class="form-control" rows="10" readonly style="direction:ltr;text-align:left;"></textarea>
                <div class="actions">
                    <button class="btn btn-success" id="copyPdfTextBtn">نسخ النص</button>
                    <button class="btn btn-info" id="downloadPdfTextBtn">تحميل .txt</button>
                </div>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        async function extractText() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            showLoading(true);
            try {
                const arrayBuffer = await pdfFile.arrayBuffer();
                const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                let fullText = '';

                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    const pageText = textContent.items.map(item => item.str).join(' ');
                    fullText += `--- صفحة ${i} ---\n${pageText}\n\n`;
                }

                $('pdfTextContent').value = fullText;
                $('pdfTextResult').style.display = 'block';
                addToHistory('PDF إلى نص', `${pdf.numPages} صفحة`);
                showToast('تم استخراج النص بنجاح', 'success');
            } catch (e) {
                showToast('فشل الاستخراج: ' + e.message, 'error');
            }
            showLoading(false);
        }

        $('pdfToTextUploadArea').onclick = () => $('pdfToTextFile').click();
        $('pdfToTextBrowseBtn').onclick = e => { e.stopPropagation(); $('pdfToTextFile').click(); };
        $('pdfToTextFile').onchange = e => handleFile(e.target.files[0]);
        $('doPdfToTextBtn').onclick = () => showAdBeforeAction(extractText);

        $('copyPdfTextBtn').onclick = () => {
            navigator.clipboard.writeText($('pdfTextContent').value);
            showToast('تم نسخ النص', 'success');
        };

        $('downloadPdfTextBtn').onclick = () => {
            const blob = new Blob([$('pdfTextContent').value], { type: 'text/plain;charset=utf-8' });
            downloadBlob(blob, `pdf_text_${Date.now()}.txt`);
            showToast('تم التحميل', 'success');
        };
    }
};

// ========== 9) إضافة أرقام صفحات ==========
ToolModules['pdf-page-numbers'] = {
    html() {
        return `
            <div class="upload-area" id="pdfNumbersUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF لإضافة أرقام صفحات</h3>
                <button class="browse-btn" id="pdfNumbersBrowseBtn">اختر PDF</button>
                <input type="file" id="pdfNumbersFile" accept=".pdf" hidden>
            </div>
            <div class="form-group">
                <label>موضع الرقم</label>
                <select id="numbersPosition" class="form-control">
                    <option value="bottom-center">أسفل الوسط</option>
                    <option value="bottom-right">أسفل اليمين</option>
                    <option value="bottom-left">أسفل اليسار</option>
                    <option value="top-center">أعلى الوسط</option>
                </select>
            </div>
            <div class="form-group">
                <label>حجم الخط: <span id="numbersFontSizeValue">12</span></label>
                <input type="range" id="numbersFontSize" min="8" max="24" value="12">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doPdfNumbersBtn">إضافة الأرقام</button>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        $('numbersFontSize').oninput = () => $('numbersFontSizeValue').textContent = $('numbersFontSize').value;

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        async function addNumbers() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            showLoading(true);
            try {
                const { PDFDocument, rgb, StandardFonts } = PDFLib;
                const arrayBuffer = await pdfFile.arrayBuffer();
                const pdfDoc = await PDFDocument.load(arrayBuffer);
                const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
                const pages = pdfDoc.getPages();
                const fontSize = parseInt($('numbersFontSize').value);
                const position = $('numbersPosition').value;

                pages.forEach((page, idx) => {
                    const { width, height } = page.getSize();
                    const text = String(idx + 1);
                    const textWidth = font.widthOfTextAtSize(text, fontSize);
                    let x, y;
                    if (position === 'bottom-center') { x = (width - textWidth) / 2; y = 20; }
                    else if (position === 'bottom-right') { x = width - textWidth - 20; y = 20; }
                    else if (position === 'bottom-left') { x = 20; y = 20; }
                    else { x = (width - textWidth) / 2; y = height - fontSize - 20; }
                    page.drawText(text, { x, y, size: fontSize, font, color: rgb(0.3, 0.3, 0.3) });
                });

                const pdfBytes = await pdfDoc.save();
                downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `numbered_${pdfFile.name}`);
                addToHistory('أرقام صفحات PDF', `${pages.length} صفحة`);
                showToast('تم إضافة الأرقام بنجاح', 'success');
            } catch (e) {
                showToast('فشل الإضافة: ' + e.message, 'error');
            }
            showLoading(false);
        }

        $('pdfNumbersUploadArea').onclick = () => $('pdfNumbersFile').click();
        $('pdfNumbersBrowseBtn').onclick = e => { e.stopPropagation(); $('pdfNumbersFile').click(); };
        $('pdfNumbersFile').onchange = e => handleFile(e.target.files[0]);
        $('doPdfNumbersBtn').onclick = () => showAdBeforeAction(addNumbers);
    }
};

// ========== 10) إضافة علامة مائية ==========
ToolModules['pdf-watermark'] = {
    html() {
        return `
            <div class="upload-area" id="pdfWatermarkUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF لإضافة علامة مائية</h3>
                <button class="browse-btn" id="pdfWatermarkBrowseBtn">اختر PDF</button>
                <input type="file" id="pdfWatermarkFile" accept=".pdf" hidden>
            </div>
            <div class="form-group">
                <label>نص العلامة المائية</label>
                <input type="text" id="watermarkText" class="form-control" placeholder="مثال: سري">
            </div>
            <div class="form-group">
                <label>الشفافية: <span id="watermarkOpacityValue">0.3</span></label>
                <input type="range" id="watermarkOpacity" min="0.1" max="1" step="0.05" value="0.3">
            </div>
            <div class="form-group">
                <label>حجم الخط: <span id="watermarkFontSizeValue">50</span></label>
                <input type="range" id="watermarkFontSize" min="20" max="100" value="50">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doPdfWatermarkBtn">إضافة العلامة</button>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        $('watermarkOpacity').oninput = () => $('watermarkOpacityValue').textContent = $('watermarkOpacity').value;
        $('watermarkFontSize').oninput = () => $('watermarkFontSizeValue').textContent = $('watermarkFontSize').value;

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        async function addWatermark() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            const text = $('watermarkText').value.trim();
            if (!text) { showToast('أدخل نص العلامة المائية', 'error'); return; }
            showLoading(true);
            try {
                const { PDFDocument, rgb, StandardFonts, degrees } = PDFLib;
                const arrayBuffer = await pdfFile.arrayBuffer();
                const pdfDoc = await PDFDocument.load(arrayBuffer);
                const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
                const pages = pdfDoc.getPages();
                const opacity = parseFloat($('watermarkOpacity').value);
                const fontSize = parseInt($('watermarkFontSize').value);

                pages.forEach(page => {
                    const { width, height } = page.getSize();
                    const textWidth = font.widthOfTextAtSize(text, fontSize);
                    const textHeight = font.heightAtSize(fontSize);
                    page.drawText(text, {
                        x: (width - textWidth) / 2,
                        y: (height - textHeight) / 2,
                        size: fontSize,
                        font,
                        color: rgb(0.6, 0.6, 0.6),
                        opacity,
                        rotate: degrees(-30)
                    });
                });

                const pdfBytes = await pdfDoc.save();
                downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `watermarked_${pdfFile.name}`);
                addToHistory('علامة مائية PDF', text);
                showToast('تم إضافة العلامة المائية', 'success');
            } catch (e) {
                showToast('فشل الإضافة: ' + e.message, 'error');
            }
            showLoading(false);
        }

        $('pdfWatermarkUploadArea').onclick = () => $('pdfWatermarkFile').click();
        $('pdfWatermarkBrowseBtn').onclick = e => { e.stopPropagation(); $('pdfWatermarkFile').click(); };
        $('pdfWatermarkFile').onchange = e => handleFile(e.target.files[0]);
        $('doPdfWatermarkBtn').onclick = () => showAdBeforeAction(addWatermark);
    }
};

// ========== 11) استخراج صفحات محددة ==========
ToolModules['pdf-extract-pages'] = {
    html() {
        return `
            <div class="upload-area" id="pdfExtractUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF لاستخراج صفحات</h3>
                <button class="browse-btn" id="pdfExtractBrowseBtn">اختر PDF</button>
                <input type="file" id="pdfExtractFile" accept=".pdf" hidden>
            </div>
            <div class="form-group">
                <label>أرقام الصفحات (مثل 1,3,5 أو 2-5)</label>
                <input type="text" id="extractPagesInput" class="form-control" placeholder="1,3,5-8" style="direction:ltr;">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doPdfExtractBtn">استخراج</button>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        function parsePages(input, totalPages) {
            const pages = new Set();
            input.split(',').forEach(part => {
                part = part.trim();
                if (part.includes('-')) {
                    const [a, b] = part.split('-').map(Number);
                    for (let i = a; i <= b; i++) if (i >= 1 && i <= totalPages) pages.add(i - 1);
                } else {
                    const n = Number(part);
                    if (n >= 1 && n <= totalPages) pages.add(n - 1);
                }
            });
            return Array.from(pages);
        }

        async function extractPages() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            const input = $('extractPagesInput').value.trim();
            if (!input) { showToast('أدخل أرقام الصفحات', 'error'); return; }
            showLoading(true);
            try {
                const { PDFDocument } = PDFLib;
                const arrayBuffer = await pdfFile.arrayBuffer();
                const sourcePdf = await PDFDocument.load(arrayBuffer);
                const total = sourcePdf.getPageCount();
                const pages = parsePages(input, total);
                if (pages.length === 0) { showToast('لا توجد صفحات صالحة', 'error'); showLoading(false); return; }

                const newPdf = await PDFDocument.create();
                const copied = await newPdf.copyPages(sourcePdf, pages);
                copied.forEach(p => newPdf.addPage(p));

                const pdfBytes = await newPdf.save();
                downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `extracted_${Date.now()}.pdf`);
                addToHistory('استخراج صفحات', `${pages.length} صفحة`);
                showToast(`تم استخراج ${pages.length} صفحة`, 'success');
            } catch (e) {
                showToast('فشل الاستخراج: ' + e.message, 'error');
            }
            showLoading(false);
        }

        $('pdfExtractUploadArea').onclick = () => $('pdfExtractFile').click();
        $('pdfExtractBrowseBtn').onclick = e => { e.stopPropagation(); $('pdfExtractFile').click(); };
        $('pdfExtractFile').onchange = e => handleFile(e.target.files[0]);
        $('doPdfExtractBtn').onclick = () => showAdBeforeAction(extractPages);
    }
};

// ========== 12) حذف صفحات محددة ==========
ToolModules['pdf-delete-pages'] = {
    html() {
        return `
            <div class="upload-area" id="pdfDeleteUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF لحذف صفحات</h3>
                <button class="browse-btn" id="pdfDeleteBrowseBtn">اختر PDF</button>
                <input type="file" id="pdfDeleteFile" accept=".pdf" hidden>
            </div>
            <div class="form-group">
                <label>أرقام الصفحات المراد حذفها (مثل 1,3,5 أو 2-5)</label>
                <input type="text" id="deletePagesInput" class="form-control" placeholder="1,3,5-8" style="direction:ltr;">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doPdfDeleteBtn">حذف الصفحات</button>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        function parsePages(input, totalPages) {
            const pages = new Set();
            input.split(',').forEach(part => {
                part = part.trim();
                if (part.includes('-')) {
                    const [a, b] = part.split('-').map(Number);
                    for (let i = a; i <= b; i++) if (i >= 1 && i <= totalPages) pages.add(i - 1);
                } else {
                    const n = Number(part);
                    if (n >= 1 && n <= totalPages) pages.add(n - 1);
                }
            });
            return Array.from(pages);
        }

        async function deletePages() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            const input = $('deletePagesInput').value.trim();
            if (!input) { showToast('أدخل أرقام الصفحات', 'error'); return; }
            showLoading(true);
            try {
                const { PDFDocument } = PDFLib;
                const arrayBuffer = await pdfFile.arrayBuffer();
                const pdfDoc = await PDFDocument.load(arrayBuffer);
                const total = pdfDoc.getPageCount();
                const toDelete = parsePages(input, total);
                if (toDelete.length >= total) { showToast('لا يمكن حذف جميع الصفحات', 'error'); showLoading(false); return; }

                // حذف من الأعلى للأسفل لتجنب تغيير الفهارس
                toDelete.sort((a, b) => b - a).forEach(i => pdfDoc.removePage(i));

                const pdfBytes = await pdfDoc.save();
                downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `deleted_${pdfFile.name}`);
                addToHistory('حذف صفحات', `${toDelete.length} صفحة`);
                showToast(`تم حذف ${toDelete.length} صفحة`, 'success');
            } catch (e) {
                showToast('فشل الحذف: ' + e.message, 'error');
            }
            showLoading(false);
        }

        $('pdfDeleteUploadArea').onclick = () => $('pdfDeleteFile').click();
        $('pdfDeleteBrowseBtn').onclick = e => { e.stopPropagation(); $('pdfDeleteFile').click(); };
        $('pdfDeleteFile').onchange = e => handleFile(e.target.files[0]);
        $('doPdfDeleteBtn').onclick = () => showAdBeforeAction(deletePages);
    }
};

// ========== 13) إعادة ترتيب الصفحات ==========
ToolModules['pdf-reorder-pages'] = {
    html() {
        return `
            <div class="upload-area" id="pdfReorderUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF لإعادة ترتيب الصفحات</h3>
                <button class="browse-btn" id="pdfReorderBrowseBtn">اختر PDF</button>
                <input type="file" id="pdfReorderFile" accept=".pdf" hidden>
            </div>
            <div class="form-group">
                <label>الترتيب الجديد (أرقام الصفحات مفصولة بفواصل)</label>
                <input type="text" id="reorderInput" class="form-control" placeholder="3,1,2,4" style="direction:ltr;">
                <small style="color:var(--text-light);font-size:0.85rem;">مثال: 3,1,2,4 يعني الصفحة 3 ثم 1 ثم 2 ثم 4</small>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doPdfReorderBtn">إعادة الترتيب</button>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        async function reorderPages() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            const input = $('reorderInput').value.trim();
            if (!input) { showToast('أدخل الترتيب الجديد', 'error'); return; }
            showLoading(true);
            try {
                const { PDFDocument } = PDFLib;
                const arrayBuffer = await pdfFile.arrayBuffer();
                const sourcePdf = await PDFDocument.load(arrayBuffer);
                const total = sourcePdf.getPageCount();
                const order = input.split(',').map(n => Number(n.trim()) - 1).filter(n => n >= 0 && n < total);
                if (order.length === 0) { showToast('ترتيب غير صالح', 'error'); showLoading(false); return; }

                const newPdf = await PDFDocument.create();
                const copied = await newPdf.copyPages(sourcePdf, order);
                copied.forEach(p => newPdf.addPage(p));

                const pdfBytes = await newPdf.save();
                downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `reordered_${Date.now()}.pdf`);
                addToHistory('إعادة ترتيب PDF', `${order.length} صفحة`);
                showToast('تم إعادة الترتيب بنجاح', 'success');
            } catch (e) {
                showToast('فشل الترتيب: ' + e.message, 'error');
            }
            showLoading(false);
        }

        $('pdfReorderUploadArea').onclick = () => $('pdfReorderFile').click();
        $('pdfReorderBrowseBtn').onclick = e => { e.stopPropagation(); $('pdfReorderFile').click(); };
        $('pdfReorderFile').onchange = e => handleFile(e.target.files[0]);
        $('doPdfReorderBtn').onclick = () => showAdBeforeAction(reorderPages);
    }
};

// ========== 14) معلومات PDF ==========
ToolModules['pdf-info'] = {
    html() {
        return `
            <div class="upload-area" id="pdfInfoUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر PDF لعرض معلوماته</h3>
                <button class="browse-btn" id="pdfInfoBrowseBtn">اختر PDF</button>
                <input type="file" id="pdfInfoFile" accept=".pdf" hidden>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="doPdfInfoBtn">عرض المعلومات</button>
            </div>
            <div id="pdfInfoResult" class="result-box" style="display:none;">
                <div id="pdfInfoContent"></div>
            </div>
        `;
    },
    init() {
        let pdfFile = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            pdfFile = file;
            showToast('تم اختيار ملف PDF', 'info');
        }

        async function showInfo() {
            if (!pdfFile) { showToast('اختر ملف PDF أولاً', 'error'); return; }
            showLoading(true);
            try {
                const { PDFDocument } = PDFLib;
                const arrayBuffer = await pdfFile.arrayBuffer();
                const pdfDoc = await PDFDocument.load(arrayBuffer);
                const pages = pdfDoc.getPageCount();
                const pageSizes = [];
                for (let i = 0; i < Math.min(pages, 5); i++) {
                    const { width, height } = pdfDoc.getPage(i).getSize();
                    pageSizes.push(`${Math.round(width)} × ${Math.round(height)} pt`);
                }
                const title = pdfDoc.getTitle() || '—';
                const author = pdfDoc.getAuthor() || '—';
                const subject = pdfDoc.getSubject() || '—';
                const creator = pdfDoc.getCreator() || '—';
                const producer = pdfDoc.getProducer() || '—';

                $('pdfInfoContent').innerHTML = `
                    <p><strong>اسم الملف:</strong> ${escapeHTML(pdfFile.name)}</p>
                    <p><strong>الحجم:</strong> ${formatFileSize(pdfFile.size)}</p>
                    <p><strong>عدد الصفحات:</strong> ${pages}</p>
                    <p><strong>أبعاد الصفحات (أول 5):</strong> ${pageSizes.join('، ')}</p>
                    <hr style="border-color:var(--glass-border);margin:0.8rem 0;">
                    <p><strong>العنوان:</strong> ${escapeHTML(title)}</p>
                    <p><strong>المؤلف:</strong> ${escapeHTML(author)}</p>
                    <p><strong>الموضوع:</strong> ${escapeHTML(subject)}</p>
                    <p><strong>المنشئ:</strong> ${escapeHTML(creator)}</p>
                    <p><strong>المنتج:</strong> ${escapeHTML(producer)}</p>
                `;
                $('pdfInfoResult').style.display = 'block';
                addToHistory('معلومات PDF', pdfFile.name);
                showToast('تم عرض المعلومات', 'success');
            } catch (e) {
                showToast('فشل قراءة الملف: ' + e.message, 'error');
            }
            showLoading(false);
        }

        $('pdfInfoUploadArea').onclick = () => $('pdfInfoFile').click();
        $('pdfInfoBrowseBtn').onclick = e => { e.stopPropagation(); $('pdfInfoFile').click(); };
        $('pdfInfoFile').onchange = e => handleFile(e.target.files[0]);
        $('doPdfInfoBtn').onclick = () => showAdBeforeAction(showInfo);
    }
};