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
                        div.innerHTML = `<img src="${e.target.result}" style="width:80px;height:80px;object-fit:cover;border-radius:8px;"><br><small>${file.name}</small>`;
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
                    div.innerHTML = `<i class="fas fa-file-pdf"></i> ${file.name} (${formatFileSize(file.size)})`;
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