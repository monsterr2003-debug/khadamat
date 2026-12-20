// ============================================================
// خدمات | tools-images.js
// 10 أدوات: ICO, Compress, Convert, Remove-BG, Resize, Crop,
//           Watermark, HEIC, Filter, OCR (جديدة)
// ============================================================

window.ToolModules = window.ToolModules || {};

// ========== 1) تحويل الصورة إلى ICO ==========
ToolModules['image-to-ico'] = {
    html() {
        return `
            <div class="upload-area" id="icoUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اسحب وأفلت صورتك هنا</h3>
                <p>PNG, JPG, GIF, WEBP (حد أقصى 5 م.ب)</p>
                <button class="browse-btn" id="icoBrowseBtn">اختر صورة</button>
                <input type="file" id="icoFileInput" accept="image/*" hidden>
            </div>
            <div id="icoPreview" style="display:none;">
                <div class="preview-area">
                    <img id="icoPreviewImg" style="max-width:100px;">
                    <p id="icoPreviewInfo"></p>
                </div>
                <h4 style="text-align:center;margin-bottom:0.5rem;">معاينة الأحجام</h4>
                <div class="sizes-preview" id="sizesPreview"></div>
            </div>
            <div class="form-group">
                <label>اسم الملف</label>
                <input type="text" id="icoFileName" class="form-control" value="icon">
            </div>
            <div class="progress-bar" id="icoProgress" style="display:none;">
                <div class="progress-fill"></div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="convertICObtn"><i class="fas fa-magic"></i> تحويل إلى ICO</button>
            </div>
        `;
    },
    init() {
        let currentICOCanvas = null;
        let currentICOFile = null;

        const $ = id => document.getElementById(id);
        const uploadArea = $('icoUploadArea');
        const browseBtn = $('icoBrowseBtn');
        const fileInput = $('icoFileInput');
        const convertBtn = $('convertICObtn');
        const fileNameInput = $('icoFileName');
        const progress = $('icoProgress');
        const fill = progress?.querySelector('.progress-fill');

        function handleFile(file) {
            if (!file) return;
            if (file.size > 5 * 1024 * 1024) {
                showToast('حجم الملف كبير جداً (الحد 5 م.ب)', 'error');
                return;
            }
            currentICOFile = file;
            const reader = new FileReader();
            reader.onload = e => {
                const img = new Image();
                img.onload = () => {
                    $('icoPreviewImg').src = e.target.result;
                    $('icoPreviewInfo').innerHTML = `${escapeHTML(file.name)} (${formatFileSize(file.size)})`;
                    $('icoPreview').style.display = 'block';

                    const sizes = [16, 32, 48, 64, 128, 256];
                    const previewDiv = $('sizesPreview');
                    previewDiv.innerHTML = '';
                    sizes.forEach(size => {
                        const canvas = document.createElement('canvas');
                        canvas.width = size;
                        canvas.height = size;
                        canvas.getContext('2d').drawImage(img, 0, 0, size, size);
                        const div = document.createElement('div');
                        div.className = 'size-preview-item';
                        div.innerHTML = `<strong>${size}×${size}</strong><br>`;
                        div.appendChild(canvas);
                        previewDiv.appendChild(div);
                    });
                    currentICOCanvas = img;
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        function canvasToBMP(canvas) {
            const w = canvas.width, h = canvas.height;
            const ctx = canvas.getContext('2d');
            const imgData = ctx.getImageData(0, 0, w, h);
            const pixelData = imgData.data;
            const bmp = [];
            const rowPadding = (4 - ((w * 3) % 4)) % 4;

            for (let y = h - 1; y >= 0; y--) {
                for (let x = 0; x < w; x++) {
                    const i = (y * w + x) * 4;
                    bmp.push(pixelData[i + 2]);
                    bmp.push(pixelData[i + 1]);
                    bmp.push(pixelData[i + 0]);
                }
                for (let p = 0; p < rowPadding; p++) bmp.push(0);
            }
            return new Uint8Array(bmp);
        }

        async function convertToICO() {
            if (!currentICOFile) {
                showToast('الرجاء اختيار صورة أولاً', 'error');
                return;
            }
            if (progress) progress.style.display = 'block';
            if (fill) fill.style.width = '20%';

            const sizes = [16, 32, 48, 64, 128, 256];
            const img = currentICOCanvas;
            const icoParts = [];
            let offset = 6 + (sizes.length * 16);

            for (let i = 0; i < sizes.length; i++) {
                const size = sizes[i];
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                canvas.getContext('2d').drawImage(img, 0, 0, size, size);
                const bmp = canvasToBMP(canvas);
                icoParts.push({ width: size, height: size, size: bmp.length + 40, offset, bmp });
                offset += bmp.length + 40;
                if (fill) fill.style.width = `${40 + (i / sizes.length) * 50}%`;
            }

            const header = new ArrayBuffer(offset);
            const dv = new DataView(header);
            dv.setUint16(0, 0, true);
            dv.setUint16(2, 1, true);
            dv.setUint16(4, icoParts.length, true);

            let pos = 6;
            icoParts.forEach(part => {
                dv.setUint8(pos, part.width === 256 ? 0 : part.width);
                dv.setUint8(pos + 1, part.height === 256 ? 0 : part.height);
                dv.setUint8(pos + 2, 0);
                dv.setUint8(pos + 3, 0);
                dv.setUint16(pos + 4, 1, true);
                dv.setUint16(pos + 6, 24, true);
                dv.setUint32(pos + 8, part.size, true);
                dv.setUint32(pos + 12, part.offset, true);
                pos += 16;
            });

            icoParts.forEach(part => {
                const dv2 = new DataView(header, part.offset);
                dv2.setUint32(0, 40, true);
                dv2.setInt32(4, part.width, true);
                dv2.setInt32(8, part.height * 2, true);
                dv2.setUint16(12, 1, true);
                dv2.setUint16(14, 24, true);
                dv2.setUint32(20, part.bmp.length, true);
                const bmpData = new Uint8Array(header, part.offset + 40);
                bmpData.set(part.bmp);
            });

            if (fill) fill.style.width = '100%';
            setTimeout(() => { if (progress) progress.style.display = 'none'; }, 500);

            const blob = new Blob([header], { type: 'image/x-icon' });
            const fileName = fileNameInput.value.trim() || 'icon';
            downloadBlob(blob, `${fileName}.ico`);

            addToHistory('تحويل إلى ICO', `${fileName}.ico`);
            showToast('تم تحويل الصورة إلى أيقونة ICO بنجاح!', 'success');
        }

        if (uploadArea) uploadArea.onclick = () => fileInput.click();
        if (browseBtn) browseBtn.onclick = () => fileInput.click();
        if (fileInput) fileInput.onchange = e => handleFile(e.target.files[0]);
        if (convertBtn) convertBtn.onclick = () => showAdBeforeAction(convertToICO);

        if (uploadArea) {
            uploadArea.addEventListener('dragover', e => {
                e.preventDefault();
                uploadArea.classList.add('dragover');
            });
            uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
            uploadArea.addEventListener('drop', e => {
                e.preventDefault();
                uploadArea.classList.remove('dragover');
                const file = e.dataTransfer.files[0];
                if (file && file.type.startsWith('image/')) handleFile(file);
            });
        }
    }
};

// ========== 2) ضغط الصور ==========
ToolModules['image-compress'] = {
    html() {
        return `
            <div class="upload-area" id="compressUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورة لضغطها</h3>
                <button class="browse-btn" id="compressBrowseBtn">اختر صورة</button>
                <input type="file" id="compressFileInput" accept="image/*" hidden>
            </div>
            <div class="form-group">
                <label>جودة الضغط: <span id="qualityValue">80</span>%</label>
                <input type="range" id="compressQuality" min="10" max="100" value="80">
            </div>
            <div id="compressPreview" style="display:none;">
                <div class="preview-area">
                    <p>الأصل: <span id="originalSize"></span> | المضغوط: <span id="compressedSize"></span></p>
                    <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;">
                        <div><p>الأصلية</p><img id="originalPreview" style="max-width:150px;"></div>
                        <div><p>بعد الضغط</p><img id="compressedPreview" style="max-width:150px;"></div>
                    </div>
                </div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="compressBtn">ضغط الصورة</button>
            </div>
        `;
    },
    init() {
        let originalFile = null;
        let compressedBlob = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            originalFile = file;
            const reader = new FileReader();
            reader.onload = e => {
                $('originalPreview').src = e.target.result;
                $('originalSize').innerHTML = formatFileSize(file.size);
                $('compressPreview').style.display = 'block';
            };
            reader.readAsDataURL(file);
        }

        function compressImage() {
            if (!originalFile) { showToast('اختر صورة أولاً', 'error'); return; }
            const quality = $('compressQuality').value / 100;
            const reader = new FileReader();
            reader.onload = e => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    canvas.getContext('2d').drawImage(img, 0, 0);

                    let mimeType = originalFile.type;
                    if (mimeType === 'image/heic' || mimeType === 'image/heif') mimeType = 'image/jpeg';

                    canvas.toBlob(blob => {
                        compressedBlob = blob;
                        $('compressedPreview').src = URL.createObjectURL(blob);
                        $('compressedSize').innerHTML = formatFileSize(blob.size);
                        const ratio = ((1 - blob.size / originalFile.size) * 100).toFixed(1);
                        downloadBlob(blob, `compressed_${Date.now()}.${originalFile.name.split('.').pop()}`);
                        addToHistory('ضغط الصورة', `${ratio}% توفير`);
                        showToast(`تم الضغط بنسبة ${ratio}%`, 'success');
                    }, mimeType, quality);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(originalFile);
        }

        $('compressQuality').oninput = () => $('qualityValue').textContent = $('compressQuality').value;
        $('compressUploadArea').onclick = () => $('compressFileInput').click();
        $('compressBrowseBtn').onclick = () => $('compressFileInput').click();
        $('compressFileInput').onchange = e => handleFile(e.target.files[0]);
        $('compressBtn').onclick = () => showAdBeforeAction(compressImage);
    }
};

// ========== 3) تحويل الصور ==========
ToolModules['image-convert'] = {
    html() {
        return `
            <div class="upload-area" id="convertUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورة للتحويل</h3>
                <button class="browse-btn" id="convertBrowseBtn">اختر صورة</button>
                <input type="file" id="convertFileInput" accept="image/*" hidden>
            </div>
            <div class="form-group">
                <label>صيغة الإخراج</label>
                <select id="outputFormat" class="form-control">
                    <option value="image/png">PNG</option>
                    <option value="image/jpeg">JPEG</option>
                    <option value="image/webp">WEBP</option>
                    <option value="image/bmp">BMP</option>
                </select>
            </div>
            <div id="convertPreview" style="display:none;">
                <div class="preview-area"><img id="convertPreviewImg" style="max-width:200px;"></div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="convertImageBtn">تحويل</button>
            </div>
        `;
    },
    init() {
        let file = null;
        const $ = id => document.getElementById(id);

        $('convertBrowseBtn').onclick = () => $('convertFileInput').click();
        $('convertUploadArea').onclick = () => $('convertFileInput').click();
        $('convertFileInput').onchange = e => {
            file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                $('convertPreviewImg').src = ev.target.result;
                $('convertPreview').style.display = 'block';
            };
            reader.readAsDataURL(file);
        };
        $('convertImageBtn').onclick = () => showAdBeforeAction(() => {
            if (!file) { showToast('اختر صورة أولاً', 'error'); return; }
            const reader = new FileReader();
            reader.onload = e => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    canvas.getContext('2d').drawImage(img, 0, 0);
                    const mimeType = $('outputFormat').value;
                    const ext = mimeType.split('/')[1];
                    canvas.toBlob(blob => {
                        downloadBlob(blob, `converted_${Date.now()}.${ext}`);
                        addToHistory('تحويل الصورة', `to ${ext}`);
                        showToast(`تم التحويل إلى ${ext.toUpperCase()}`, 'success');
                    }, mimeType);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }
};

// ========== 4) إزالة الخلفية ==========
ToolModules['remove-bg'] = {
    html() {
        return `
            <div class="upload-area" id="removeBgUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورة لإزالة الخلفية</h3>
                <p>للحصول على أفضل النتائج، اختر صورة ذات خلفية موحدة</p>
                <button class="browse-btn" id="removeBgBrowseBtn">اختر صورة</button>
                <input type="file" id="removeBgFileInput" accept="image/*" hidden>
            </div>
            <div class="form-group">
                <label>حساسية الإزالة: <span id="thresholdValue">50</span></label>
                <input type="range" id="bgThreshold" min="10" max="100" value="50">
            </div>
            <div id="removeBgPreview" style="display:none;">
                <div class="preview-area">
                    <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;">
                        <div><p>الأصل</p><img id="originalBgImg" style="max-width:150px;"></div>
                        <div><p>بعد الإزالة</p><img id="removedBgImg" style="max-width:150px;"></div>
                    </div>
                </div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="removeBgBtn">إزالة الخلفية</button>
            </div>
        `;
    },
    init() {
        let originalImage = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                originalImage = e.target.result;
                $('originalBgImg').src = originalImage;
                $('removeBgPreview').style.display = 'block';
            };
            reader.readAsDataURL(file);
        }

        function removeBackground() {
            if (!originalImage) { showToast('اختر صورة أولاً', 'error'); return; }
            const threshold = parseInt($('bgThreshold').value);
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const data = imageData.data;
                const bgR = data[0], bgG = data[1], bgB = data[2];

                for (let i = 0; i < data.length; i += 4) {
                    const diff = Math.abs(data[i] - bgR) + Math.abs(data[i+1] - bgG) + Math.abs(data[i+2] - bgB);
                    if (diff < threshold) data[i+3] = 0;
                }
                ctx.putImageData(imageData, 0, 0);

                canvas.toBlob(blob => {
                    const url = URL.createObjectURL(blob);
                    $('removedBgImg').src = url;
                    downloadBlob(blob, `nobg_${Date.now()}.png`);
                    addToHistory('إزالة الخلفية', '');
                    showToast('تمت إزالة الخلفية بنجاح', 'success');
                }, 'image/png');
            };
            img.src = originalImage;
        }

        $('bgThreshold').oninput = () => $('thresholdValue').textContent = $('bgThreshold').value;
        $('removeBgUploadArea').onclick = () => $('removeBgFileInput').click();
        $('removeBgBrowseBtn').onclick = () => $('removeBgFileInput').click();
        $('removeBgFileInput').onchange = e => handleFile(e.target.files[0]);
        $('removeBgBtn').onclick = () => showAdBeforeAction(removeBackground);
    }
};

// ========== 5) تغيير حجم الصور ==========
ToolModules['resize-image'] = {
    html() {
        return `
            <div class="upload-area" id="resizeUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورة لتغيير حجمها</h3>
                <button class="browse-btn" id="resizeBrowseBtn">اختر صورة</button>
                <input type="file" id="resizeFileInput" accept="image/*" hidden>
            </div>
            <div class="form-group"><label>العرض (بكسل)</label><input type="number" id="resizeWidth" class="form-control"></div>
            <div class="form-group"><label>الارتفاع (بكسل)</label><input type="number" id="resizeHeight" class="form-control"></div>
            <div class="form-group"><label><input type="checkbox" id="keepAspect" checked> الحفاظ على النسبة</label></div>
            <div id="resizePreview" style="display:none;">
                <div class="preview-area"><img id="resizePreviewImg" style="max-width:200px;"><p id="resizeInfo"></p></div>
            </div>
            <div class="actions"><button class="btn btn-primary" id="resizeBtn">تغيير الحجم</button></div>
        `;
    },
    init() {
        let originalImage = null;
        let originalWidth = 0, originalHeight = 0;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                const img = new Image();
                img.onload = () => {
                    originalWidth = img.width;
                    originalHeight = img.height;
                    originalImage = img;
                    $('resizePreviewImg').src = e.target.result;
                    $('resizeInfo').innerHTML = `الأبعاد الأصلية: ${originalWidth}×${originalHeight}`;
                    $('resizePreview').style.display = 'block';
                    $('resizeWidth').value = originalWidth;
                    $('resizeHeight').value = originalHeight;
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        $('resizeWidth').oninput = () => {
            if (!$('keepAspect').checked || !originalWidth) return;
            const w = parseInt($('resizeWidth').value);
            if (!isNaN(w) && w > 0) $('resizeHeight').value = Math.round(w * originalHeight / originalWidth);
        };
        $('resizeHeight').oninput = () => {
            if (!$('keepAspect').checked || !originalHeight) return;
            const h = parseInt($('resizeHeight').value);
            if (!isNaN(h) && h > 0) $('resizeWidth').value = Math.round(h * originalWidth / originalHeight);
        };

        $('resizeUploadArea').onclick = () => $('resizeFileInput').click();
        $('resizeBrowseBtn').onclick = () => $('resizeFileInput').click();
        $('resizeFileInput').onchange = e => handleFile(e.target.files[0]);
        $('resizeBtn').onclick = () => showAdBeforeAction(() => {
            if (!originalImage) { showToast('اختر صورة أولاً', 'error'); return; }
            let w = parseInt($('resizeWidth').value) || originalImage.width;
            let h = parseInt($('resizeHeight').value) || originalImage.height;
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            canvas.getContext('2d').drawImage(originalImage, 0, 0, w, h);
            canvas.toBlob(blob => {
                downloadBlob(blob, `resized_${Date.now()}.png`);
                addToHistory('تغيير الحجم', `${w}×${h}`);
                showToast(`تم التغيير إلى ${w}×${h}`, 'success');
            }, 'image/png');
        });
    }
};

// ========== 6) قص الصور ==========
ToolModules['crop-image'] = {
    html() {
        return `
            <div class="upload-area" id="cropUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورة لقصها</h3>
                <button class="browse-btn" id="cropBrowseBtn">اختر صورة</button>
                <input type="file" id="cropFileInput" accept="image/*" hidden>
            </div>
            <div id="cropContainer" style="display:none;">
                <div style="max-width:100%;max-height:400px;"><img id="cropImage" style="max-width:100%;"></div>
                <div class="form-group">
                    <label>نسبة القص</label>
                    <select id="aspectRatio" class="form-control">
                        <option value="0">حر</option>
                        <option value="1">1:1</option>
                        <option value="4/3">4:3</option>
                        <option value="16/9">16:9</option>
                    </select>
                </div>
                <div class="actions"><button class="btn btn-primary" id="cropBtn">قص الصورة</button></div>
            </div>
        `;
    },
    init() {
        let cropperInstance = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                $('cropImage').src = e.target.result;
                $('cropContainer').style.display = 'block';
                if (cropperInstance) cropperInstance.destroy();
                cropperInstance = new Cropper($('cropImage'), {
                    aspectRatio: parseFloat($('aspectRatio').value) || NaN,
                    viewMode: 1,
                    autoCropArea: 0.8
                });
            };
            reader.readAsDataURL(file);
        }

        $('aspectRatio').onchange = () => {
            if (cropperInstance) {
                const ratio = parseFloat($('aspectRatio').value);
                cropperInstance.setAspectRatio(ratio || NaN);
            }
        };
        $('cropUploadArea').onclick = () => $('cropFileInput').click();
        $('cropBrowseBtn').onclick = () => $('cropFileInput').click();
        $('cropFileInput').onchange = e => handleFile(e.target.files[0]);
        $('cropBtn').onclick = () => showAdBeforeAction(() => {
            if (!cropperInstance) { showToast('اختر صورة أولاً', 'error'); return; }
            cropperInstance.getCroppedCanvas().toBlob(blob => {
                downloadBlob(blob, `cropped_${Date.now()}.png`);
                addToHistory('قص الصورة', '');
                showToast('تم قص الصورة بنجاح', 'success');
            });
        });
    }
};

// ========== 7) العلامة المائية ==========
ToolModules['watermark'] = {
    html() {
        return `
            <div class="upload-area" id="watermarkUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورة لإضافة علامة مائية</h3>
                <button class="browse-btn" id="watermarkBrowseBtn">اختر صورة</button>
                <input type="file" id="watermarkFileInput" accept="image/*" hidden>
            </div>
            <div class="form-group">
                <label>نوع العلامة</label>
                <select id="watermarkType" class="form-control">
                    <option value="text">نص</option>
                    <option value="image">صورة</option>
                </select>
            </div>
            <div id="watermarkTextOptions">
                <div class="form-group"><label>النص</label><input type="text" id="watermarkText" class="form-control" value="علامة مائية"></div>
                <div class="form-group"><label>اللون</label><input type="color" id="watermarkColor" class="form-control" value="#ffffff"></div>
            </div>
            <div id="watermarkImageOptions" style="display:none;">
                <div class="upload-area" id="watermarkImageUploadArea">
                    <h3>اختر صورة العلامة المائية</h3>
                    <button class="browse-btn" id="watermarkImageBrowseBtn">اختر صورة</button>
                    <input type="file" id="watermarkImageFile" accept="image/*" hidden>
                </div>
            </div>
            <div class="form-group">
                <label>الشفافية: <span id="watermarkOpacityValue">50</span>%</label>
                <input type="range" id="watermarkOpacity" min="0" max="100" value="50">
            </div>
            <div id="watermarkPreview" style="display:none;">
                <div class="preview-area"><img id="watermarkPreviewImg" style="max-width:300px;"></div>
            </div>
            <div class="actions"><button class="btn btn-primary" id="applyWatermarkBtn">تطبيق العلامة</button></div>
        `;
    },
    init() {
        let originalImage = null;
        let watermarkImage = null;
        const $ = id => document.getElementById(id);

        $('watermarkType').onchange = () => {
            const type = $('watermarkType').value;
            $('watermarkTextOptions').style.display = type === 'text' ? 'block' : 'none';
            $('watermarkImageOptions').style.display = type === 'image' ? 'block' : 'none';
        };
        $('watermarkOpacity').oninput = () => $('watermarkOpacityValue').textContent = $('watermarkOpacity').value;

        function handleFile(file) {
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                const img = new Image();
                img.onload = () => {
                    originalImage = img;
                    $('watermarkPreviewImg').src = e.target.result;
                    $('watermarkPreview').style.display = 'block';
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        $('watermarkImageUploadArea').onclick = () => $('watermarkImageFile').click();
        $('watermarkImageBrowseBtn').onclick = () => $('watermarkImageFile').click();
        $('watermarkImageFile').onchange = e => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                const img = new Image();
                img.onload = () => { watermarkImage = img; };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        };

        $('watermarkUploadArea').onclick = () => $('watermarkFileInput').click();
        $('watermarkBrowseBtn').onclick = () => $('watermarkFileInput').click();
        $('watermarkFileInput').onchange = e => handleFile(e.target.files[0]);

        $('applyWatermarkBtn').onclick = () => showAdBeforeAction(() => {
            if (!originalImage) { showToast('اختر صورة أولاً', 'error'); return; }
            const canvas = document.createElement('canvas');
            canvas.width = originalImage.width;
            canvas.height = originalImage.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(originalImage, 0, 0);
            ctx.globalAlpha = $('watermarkOpacity').value / 100;

            if ($('watermarkType').value === 'text') {
                ctx.font = `${Math.min(originalImage.width / 10, 50)}px Tajawal`;
                ctx.fillStyle = $('watermarkColor').value;
                ctx.textAlign = 'center';
                ctx.fillText($('watermarkText').value, canvas.width / 2, canvas.height / 2);
            } else if (watermarkImage) {
                const size = Math.min(originalImage.width / 4, 150);
                ctx.drawImage(watermarkImage, (canvas.width - size) / 2, (canvas.height - size) / 2, size, size);
            }

            canvas.toBlob(blob => {
                downloadBlob(blob, `watermarked_${Date.now()}.png`);
                addToHistory('علامة مائية', $('watermarkType').value);
                showToast('تمت إضافة العلامة المائية', 'success');
            }, 'image/png');
        });
    }
};

// ========== 8) HEIC إلى PNG ==========
ToolModules['heic-to-png'] = {
    html() {
        return `
            <div class="upload-area" id="heicUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورة HEIC للتحويل</h3>
                <p>صور الآيفون (HEIC/HEIF) إلى PNG</p>
                <button class="browse-btn" id="heicBrowseBtn">اختر صورة</button>
                <input type="file" id="heicFileInput" accept=".heic,.heif,image/heic,image/heif" hidden>
            </div>
            <div id="heicPreview" style="display:none;">
                <div class="preview-area"><img id="heicPreviewImg" style="max-width:200px;"></div>
            </div>
            <div class="actions"><button class="btn btn-primary" id="convertHeicBtn">تحويل إلى PNG</button></div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);

        $('heicBrowseBtn').onclick = () => $('heicFileInput').click();
        $('heicUploadArea').onclick = () => $('heicFileInput').click();

        $('heicFileInput').onchange = e => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async ev => {
                try {
                    const blob = new Blob([ev.target.result], { type: file.type });
                    const pngBlob = await heic2any({ blob, toType: 'image/png' });
                    const url = URL.createObjectURL(pngBlob);
                    $('heicPreviewImg').src = url;
                    $('heicPreview').style.display = 'block';
                    downloadBlob(pngBlob, file.name.replace(/\.(heic|heif)$/i, '.png'));
                    addToHistory('HEIC to PNG', file.name);
                    showToast('تم التحويل بنجاح', 'success');
                } catch (err) {
                    showToast('فشل التحويل: ' + err.message, 'error');
                }
            };
            reader.readAsArrayBuffer(file);
        };

        $('convertHeicBtn').onclick = () => $('heicFileInput').click();
    }
};

// ========== 9) فلتر الصور ==========
ToolModules['image-filter'] = {
    html() {
        return `
            <div class="upload-area" id="filterUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورة لتطبيق الفلتر</h3>
                <button class="browse-btn" id="filterBrowseBtn">اختر صورة</button>
                <input type="file" id="filterFileInput" accept="image/*" hidden>
            </div>
            <div class="form-group">
                <label>الفلتر</label>
                <select id="filterType" class="form-control">
                    <option value="none">بدون فلتر</option>
                    <option value="grayscale">أبيض وأسود</option>
                    <option value="sepia">سيبيا</option>
                    <option value="invert">عكس الألوان</option>
                    <option value="brightness">سطوع +50%</option>
                    <option value="contrast">تباين +50%</option>
                    <option value="blur">ضبابية</option>
                </select>
            </div>
            <div id="filterPreview" style="display:none;">
                <div class="preview-area"><img id="filterPreviewImg" style="max-width:200px;"></div>
            </div>
            <div class="actions"><button class="btn btn-primary" id="applyFilterBtn">تطبيق الفلتر</button></div>
        `;
    },
    init() {
        let currentImage = null;
        const $ = id => document.getElementById(id);

        $('filterBrowseBtn').onclick = () => $('filterFileInput').click();
        $('filterUploadArea').onclick = () => $('filterFileInput').click();
        $('filterFileInput').onchange = e => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                const img = new Image();
                img.onload = () => {
                    currentImage = img;
                    $('filterPreviewImg').src = ev.target.result;
                    $('filterPreview').style.display = 'block';
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        };

        $('applyFilterBtn').onclick = () => showAdBeforeAction(() => {
            if (!currentImage) { showToast('اختر صورة أولاً', 'error'); return; }
            const canvas = document.createElement('canvas');
            canvas.width = currentImage.width;
            canvas.height = currentImage.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(currentImage, 0, 0);

            const filter = $('filterType').value;
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;

            switch (filter) {
                case 'grayscale':
                    for (let i = 0; i < data.length; i += 4) {
                        const gray = (data[i] + data[i+1] + data[i+2]) / 3;
                        data[i] = data[i+1] = data[i+2] = gray;
                    }
                    break;
                case 'sepia':
                    for (let i = 0; i < data.length; i += 4) {
                        const r = data[i], g = data[i+1], b = data[i+2];
                        data[i]   = Math.min(255, r*0.393 + g*0.769 + b*0.189);
                        data[i+1] = Math.min(255, r*0.349 + g*0.686 + b*0.168);
                        data[i+2] = Math.min(255, r*0.272 + g*0.534 + b*0.131);
                    }
                    break;
                case 'invert':
                    for (let i = 0; i < data.length; i += 4) {
                        data[i]   = 255 - data[i];
                        data[i+1] = 255 - data[i+1];
                        data[i+2] = 255 - data[i+2];
                    }
                    break;
                case 'brightness':
                    for (let i = 0; i < data.length; i += 4) {
                        data[i]   = Math.min(255, data[i] + 50);
                        data[i+1] = Math.min(255, data[i+1] + 50);
                        data[i+2] = Math.min(255, data[i+2] + 50);
                    }
                    break;
                case 'contrast': {
                    const factor = (259 * (50 + 255)) / (255 * (259 - 50));
                    for (let i = 0; i < data.length; i += 4) {
                        data[i]   = Math.min(255, factor * (data[i]   - 128) + 128);
                        data[i+1] = Math.min(255, factor * (data[i+1] - 128) + 128);
                        data[i+2] = Math.min(255, factor * (data[i+2] - 128) + 128);
                    }
                    break;
                }
                case 'blur': {
                    const temp = data.slice();
                    const width = canvas.width;
                    for (let y = 1; y < canvas.height - 1; y++) {
                        for (let x = 1; x < width - 1; x++) {
                            const idx = (y * width + x) * 4;
                            let r = 0, g = 0, b = 0;
                            for (let dy = -1; dy <= 1; dy++) {
                                for (let dx = -1; dx <= 1; dx++) {
                                    const nidx = ((y + dy) * width + (x + dx)) * 4;
                                    r += temp[nidx];
                                    g += temp[nidx + 1];
                                    b += temp[nidx + 2];
                                }
                            }
                            data[idx] = r / 9;
                            data[idx + 1] = g / 9;
                            data[idx + 2] = b / 9;
                        }
                    }
                    break;
                }
            }

            ctx.putImageData(imageData, 0, 0);
            canvas.toBlob(blob => {
                downloadBlob(blob, `filtered_${Date.now()}.png`);
                addToHistory('فلتر الصور', filter);
                showToast('تم تطبيق الفلتر بنجاح', 'success');
            });
        });
    }
};

// ========== 10) استخراج النص من الصور (OCR) — جديدة ==========
ToolModules['ocr-text'] = {
    html() {
        return `
            <div class="upload-area" id="ocrUploadArea">
                <i class="fas fa-camera"></i>
                <h3>التقط صورة أو اختر صورة نص</h3>
                <p>ورقة، كتاب، لافتة... الأداة تستخرج النص تلقائياً</p>
                <div style="display:flex;gap:0.5rem;justify-content:center;flex-wrap:wrap;">
                    <button class="browse-btn" id="ocrBrowseBtn">اختر صورة</button>
                    <button class="browse-btn" id="ocrCameraBtn" style="background:var(--green);">التقاط صورة</button>
                </div>
                <input type="file" id="ocrFileInput" accept="image/*" hidden>
                <input type="file" id="ocrCameraInput" accept="image/*" capture="environment" hidden>
            </div>

            <div class="form-group">
                <label>لغة النص</label>
                <select id="ocrLang" class="form-control">
                    <option value="ara+eng">العربية + الإنجليزية</option>
                    <option value="ara">العربية فقط</option>
                    <option value="eng">الإنجليزية فقط</option>
                </select>
            </div>

            <div id="ocrPreview" style="display:none;">
                <div class="preview-area">
                    <img id="ocrPreviewImg" style="max-width:250px;">
                </div>
            </div>

            <div class="progress-bar" id="ocrProgress" style="display:none;">
                <div class="progress-fill" id="ocrProgressFill" style="width:0%;"></div>
            </div>
            <p id="ocrProgressText" style="text-align:center;color:var(--text-light);font-size:0.85rem;margin-top:0.4rem;"></p>

            <div class="actions">
                <button class="btn btn-primary" id="ocrExtractBtn">
                    <i class="fas fa-file-alt"></i> استخراج النص
                </button>
            </div>

            <div id="ocrResult" class="result-box" style="display:none;">
                <label style="font-weight:800;display:block;margin-bottom:0.5rem;">النص المستخرج:</label>
                <textarea id="ocrOutput" class="form-control" rows="6" readonly></textarea>
                <div class="actions">
                    <button class="btn btn-success" id="ocrCopyBtn"><i class="fas fa-copy"></i> نسخ النص</button>
                    <button class="btn btn-info" id="ocrDownloadBtn"><i class="fas fa-download"></i> تحميل .txt</button>
                </div>
            </div>
        `;
    },
    init() {
        let selectedFile = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            selectedFile = file;
            const reader = new FileReader();
            reader.onload = e => {
                $('ocrPreviewImg').src = e.target.result;
                $('ocrPreview').style.display = 'block';
            };
            reader.readAsDataURL(file);
        }

        $('ocrBrowseBtn').onclick = e => { e.stopPropagation(); $('ocrFileInput').click(); };
        $('ocrCameraBtn').onclick = e => { e.stopPropagation(); $('ocrCameraInput').click(); };
        $('ocrFileInput').onchange = e => handleFile(e.target.files[0]);
        $('ocrCameraInput').onchange = e => handleFile(e.target.files[0]);

        $('ocrExtractBtn').onclick = () => showAdBeforeAction(async () => {
            if (!selectedFile) { showToast('اختر صورة أولاً', 'error'); return; }

            const progress = $('ocrProgress');
            const progressFill = $('ocrProgressFill');
            const progressText = $('ocrProgressText');
            progress.style.display = 'block';
            progressFill.style.width = '0%';
            progressText.textContent = 'جاري تحميل اللغة...';

            try {
                const lang = $('ocrLang').value;
                const result = await Tesseract.recognize(selectedFile, lang, {
                    logger: m => {
                        if (m.status === 'recognizing text') {
                            const pct = Math.round(m.progress * 100);
                            progressFill.style.width = pct + '%';
                            progressText.textContent = `جاري استخراج النص... ${pct}%`;
                        } else if (m.status) {
                            progressText.textContent = m.status;
                        }
                    }
                });

                const text = (result.data.text || '').trim();
                $('ocrOutput').value = text || '(لم يتم العثور على نص)';
                $('ocrResult').style.display = 'block';
                progressFill.style.width = '100%';
                progressText.textContent = 'تم الاستخراج بنجاح ✓';
                addToHistory('استخراج النص', `${text.length} حرف`);
                showToast('تم استخراج النص بنجاح', 'success');
            } catch (err) {
                console.error(err);
                progressText.textContent = 'فشل الاستخراج';
                showToast('فشل استخراج النص: ' + err.message, 'error');
            }
        });

        $('ocrCopyBtn').onclick = () => {
            const text = $('ocrOutput').value;
            if (!text) return showToast('لا يوجد نص لنسخه', 'error');
            navigator.clipboard.writeText(text);
            showToast('تم نسخ النص', 'success');
        };

        $('ocrDownloadBtn').onclick = () => {
            const text = $('ocrOutput').value;
            if (!text) return showToast('لا يوجد نص لتحميله', 'error');
            const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
            downloadBlob(blob, `ocr_text_${Date.now()}.txt`);
            showToast('تم تحميل الملف', 'success');
        };
    }
};
// ========== 11) تدوير الصور ==========
ToolModules['rotate-image'] = {
    html() {
        return `
            <div class="upload-area" id="rotUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورة لتدويرها</h3>
                <button class="browse-btn" id="rotBrowseBtn">اختر صورة</button>
                <input type="file" id="rotFileInput" accept="image/*" hidden>
            </div>
            <div class="form-group">
                <label>الزاوية: <span id="rotAngleValue">90</span>°</label>
                <input type="range" id="rotAngle" min="0" max="360" step="15" value="90">
            </div>
            <div class="form-group">
                <label>اتجاه</label>
                <select id="rotDirection" class="form-control">
                    <option value="cw">مع عقارب الساعة</option>
                    <option value="ccw">عكس عقارب الساعة</option>
                </select>
            </div>
            <div id="rotPreview" style="display:none;">
                <div class="preview-area">
                    <img id="rotPreviewImg" style="max-width:250px;">
                </div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="rotateBtn">تدوير الصورة</button>
            </div>
        `;
    },
    init() {
        let img = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                const image = new Image();
                image.onload = () => {
                    img = image;
                    $('rotPreviewImg').src = e.target.result;
                    $('rotPreview').style.display = 'block';
                };
                image.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        $('rotAngle').oninput = () => $('rotAngleValue').textContent = $('rotAngle').value;
        $('rotBrowseBtn').onclick = e => { e.stopPropagation(); $('rotFileInput').click(); };
        $('rotUploadArea').onclick = () => $('rotFileInput').click();
        $('rotFileInput').onchange = e => handleFile(e.target.files[0]);

        $('rotateBtn').onclick = () => showAdBeforeAction(() => {
            if (!img) { showToast('اختر صورة أولاً', 'error'); return; }

            const angle = parseInt($('rotAngle').value) * Math.PI / 180;
            const dir = $('rotDirection').value === 'cw' ? angle : -angle;

            const sin = Math.abs(Math.sin(dir));
            const cos = Math.abs(Math.cos(dir));
            const newW = Math.round(img.width * cos + img.height * sin);
            const newH = Math.round(img.width * sin + img.height * cos);

            const canvas = document.createElement('canvas');
            canvas.width = newW;
            canvas.height = newH;
            const ctx = canvas.getContext('2d');

            ctx.translate(newW / 2, newH / 2);
            ctx.rotate(dir);
            ctx.drawImage(img, -img.width / 2, -img.height / 2);

            canvas.toBlob(blob => {
                const url = URL.createObjectURL(blob);
                $('rotPreviewImg').src = url;
                downloadBlob(blob, `rotated_${Date.now()}.png`);
                addToHistory('تدوير الصور', `${$('rotAngle').value}°`);
                showToast(`تم التدوير ${$('rotAngle').value}°`, 'success');
            }, 'image/png');
        });
    }
};
// ========== 12) تغيير حجم دفعة صور ==========
ToolModules['image-resize-batch'] = {
    html() {
        return `
            <div class="upload-area" id="batchResizeUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر عدة صور لتغيير حجمها</h3>
                <p>يمكنك اختيار حتى 10 صور</p>
                <button class="browse-btn" id="batchResizeBrowseBtn">اختر صوراً</button>
                <input type="file" id="batchResizeFileInput" accept="image/*" multiple hidden>
            </div>
            <div class="form-group">
                <label>العرض (بكسل)</label>
                <input type="number" id="batchResizeWidth" class="form-control" value="800">
            </div>
            <div class="form-group">
                <label>الارتفاع (بكسل)</label>
                <input type="number" id="batchResizeHeight" class="form-control" value="600">
            </div>
            <div class="form-group">
                <label><input type="checkbox" id="batchKeepAspect" checked> الحفاظ على النسبة</label>
            </div>
            <div id="batchResizePreview" class="preview-area" style="display:none;">
                <div id="batchResizeList" style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;"></div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="batchResizeBtn">تغيير الحجم وتحميل ZIP</button>
            </div>
        `;
    },
    init() {
        let files = [];
        const $ = id => document.getElementById(id);

        function handleFiles(fileList) {
            files = Array.from(fileList).filter(f => f.type.startsWith('image/'));
            const list = $('batchResizeList');
            list.innerHTML = '';
            files.forEach(file => {
                const div = document.createElement('div');
                div.style.textAlign = 'center';
                div.innerHTML = `<img src="${URL.createObjectURL(file)}" style="width:80px;height:80px;object-fit:cover;border-radius:8px;"><br><small>${escapeHTML(file.name)}</small>`;
                list.appendChild(div);
            });
            $('batchResizePreview').style.display = files.length ? 'block' : 'none';
        }

        async function resizeBatch() {
            if (!files.length) { showToast('اختر صوراً أولاً', 'error'); return; }
            showLoading(true);
            try {
                const zip = new JSZip();
                const w = parseInt($('batchResizeWidth').value) || 800;
                const h = parseInt($('batchResizeHeight').value) || 600;
                const keepAspect = $('batchKeepAspect').checked;

                for (const file of files) {
                    const dataUrl = await new Promise(res => {
                        const r = new FileReader();
                        r.onload = e => res(e.target.result);
                        r.readAsDataURL(file);
                    });
                    const img = await new Promise(res => {
                        const i = new Image();
                        i.onload = () => res(i);
                        i.src = dataUrl;
                    });

                    let targetW = w, targetH = h;
                    if (keepAspect) {
                        const ratio = Math.min(w / img.width, h / img.height);
                        targetW = Math.round(img.width * ratio);
                        targetH = Math.round(img.height * ratio);
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = targetW;
                    canvas.height = targetH;
                    canvas.getContext('2d').drawImage(img, 0, 0, targetW, targetH);

                    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
                    zip.file(file.name.replace(/\.[^.]+$/, '') + `_${targetW}x${targetH}.png`, blob);
                }

                const content = await zip.generateAsync({ type: 'blob' });
                downloadBlob(content, `resized_batch_${Date.now()}.zip`);
                addToHistory('تغيير حجم دفعة', `${files.length} صورة`);
                showToast(`تم تغيير حجم ${files.length} صورة`, 'success');
            } catch (e) {
                showToast('فشل: ' + e.message, 'error');
            }
            showLoading(false);
        }

        $('batchResizeUploadArea').onclick = () => $('batchResizeFileInput').click();
        $('batchResizeBrowseBtn').onclick = e => { e.stopPropagation(); $('batchResizeFileInput').click(); };
        $('batchResizeFileInput').onchange = e => handleFiles(e.target.files);
        $('batchResizeBtn').onclick = () => showAdBeforeAction(resizeBatch);
    }
};

// ========== 13) دمج الصور ==========
ToolModules['image-merge'] = {
    html() {
        return `
            <div class="upload-area" id="mergeImgUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورتين أو أكثر للدمج</h3>
                <button class="browse-btn" id="mergeImgBrowseBtn">اختر صوراً</button>
                <input type="file" id="mergeImgFileInput" accept="image/*" multiple hidden>
            </div>
            <div class="form-group">
                <label>اتجاه الدمج</label>
                <select id="mergeDirection" class="form-control">
                    <option value="horizontal">أفقي (جانباً إلى جانب)</option>
                    <option value="vertical">عمودي (فوق بعض)</option>
                </select>
            </div>
            <div id="mergeImgPreview" class="preview-area" style="display:none;">
                <div id="mergeImgList" style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;"></div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="mergeImgBtn">دمج الصور</button>
            </div>
        `;
    },
    init() {
        let images = [];
        const $ = id => document.getElementById(id);

        async function handleFiles(fileList) {
            images = [];
            const list = $('mergeImgList');
            list.innerHTML = '';
            for (const file of Array.from(fileList)) {
                if (!file.type.startsWith('image/')) continue;
                const dataUrl = await new Promise(res => {
                    const r = new FileReader();
                    r.onload = e => res(e.target.result);
                    r.readAsDataURL(file);
                });
                const img = await new Promise(res => {
                    const i = new Image();
                    i.onload = () => res(i);
                    i.src = dataUrl;
                });
                images.push(img);
                const div = document.createElement('div');
                div.innerHTML = `<img src="${dataUrl}" style="width:80px;height:80px;object-fit:cover;border-radius:8px;">`;
                list.appendChild(div);
            }
            $('mergeImgPreview').style.display = images.length ? 'block' : 'none';
        }

        function mergeImages() {
            if (images.length < 2) { showToast('اختر صورتين على الأقل', 'error'); return; }
            const direction = $('mergeDirection').value;
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            if (direction === 'horizontal') {
                const totalW = images.reduce((s, i) => s + i.width, 0);
                const maxH = Math.max(...images.map(i => i.height));
                canvas.width = totalW;
                canvas.height = maxH;
                let x = 0;
                images.forEach(img => {
                    ctx.drawImage(img, x, (maxH - img.height) / 2);
                    x += img.width;
                });
            } else {
                const maxW = Math.max(...images.map(i => i.width));
                const totalH = images.reduce((s, i) => s + i.height, 0);
                canvas.width = maxW;
                canvas.height = totalH;
                let y = 0;
                images.forEach(img => {
                    ctx.drawImage(img, (maxW - img.width) / 2, y);
                    y += img.height;
                });
            }

            canvas.toBlob(blob => {
                downloadBlob(blob, `merged_${Date.now()}.png`);
                addToHistory('دمج الصور', `${images.length} صورة`);
                showToast('تم دمج الصور بنجاح', 'success');
            }, 'image/png');
        }

        $('mergeImgUploadArea').onclick = () => $('mergeImgFileInput').click();
        $('mergeImgBrowseBtn').onclick = e => { e.stopPropagation(); $('mergeImgFileInput').click(); };
        $('mergeImgFileInput').onchange = e => handleFiles(e.target.files);
        $('mergeImgBtn').onclick = () => showAdBeforeAction(mergeImages);
    }
};

// ========== 14) استخراج ألوان الصورة ==========
ToolModules['image-color-extract'] = {
    html() {
        return `
            <div class="upload-area" id="colorExtractUploadArea">
                <i class="fas fa-palette"></i>
                <h3>اختر صورة لاستخراج ألوانها</h3>
                <button class="browse-btn" id="colorExtractBrowseBtn">اختر صورة</button>
                <input type="file" id="colorExtractFileInput" accept="image/*" hidden>
            </div>
            <div id="colorExtractPreview" style="display:none;">
                <div class="preview-area">
                    <img id="colorExtractImg" style="max-width:250px;">
                </div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="colorExtractBtn">استخراج الألوان</button>
            </div>
            <div id="colorExtractResult" style="display:none;">
                <div id="colorPalette" style="display:flex;flex-wrap:wrap;gap:0.7rem;justify-content:center;margin-top:1rem;"></div>
            </div>
        `;
    },
    init() {
        let img = null;
        const $ = id => document.getElementById(id);

        function handleFile(file) {
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                const image = new Image();
                image.onload = () => {
                    img = image;
                    $('colorExtractImg').src = e.target.result;
                    $('colorExtractPreview').style.display = 'block';
                };
                image.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        function rgbToHex(r, g, b) {
            return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
        }

        function extractColors() {
            if (!img) { showToast('اختر صورة أولاً', 'error'); return; }
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            canvas.getContext('2d').drawImage(img, 0, 0);
            const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;

            const colorCounts = {};
            for (let i = 0; i < data.length; i += 4 * 10) {
                const r = Math.round(data[i] / 32) * 32;
                const g = Math.round(data[i + 1] / 32) * 32;
                const b = Math.round(data[i + 2] / 32) * 32;
                const key = `${r},${g},${b}`;
                colorCounts[key] = (colorCounts[key] || 0) + 1;
            }

            const sorted = Object.entries(colorCounts).sort((a, b) => b[1] - a[1]).slice(0, 10);
            const palette = $('colorPalette');
            palette.innerHTML = '';

            sorted.forEach(([key, count]) => {
                const [r, g, b] = key.split(',').map(Number);
                const hex = rgbToHex(r, g, b);
                const div = document.createElement('div');
                div.style.cssText = 'text-align:center;cursor:pointer;';
                div.innerHTML = `
                    <div style="width:70px;height:70px;background:${hex};border-radius:12px;box-shadow:0 4px 12px rgba(0,0,0,0.3);margin-bottom:0.3rem;"></div>
                    <small style="font-family:monospace;font-size:0.75rem;">${hex}</small>
                `;
                div.onclick = () => {
                    navigator.clipboard.writeText(hex);
                    showToast(`تم نسخ ${hex}`, 'success');
                };
                palette.appendChild(div);
            });

            $('colorExtractResult').style.display = 'block';
            addToHistory('استخراج ألوان', `${sorted.length} لون`);
            showToast('تم استخراج الألوان', 'success');
        }

        $('colorExtractUploadArea').onclick = () => $('colorExtractFileInput').click();
        $('colorExtractBrowseBtn').onclick = e => { e.stopPropagation(); $('colorExtractFileInput').click(); };
        $('colorExtractFileInput').onchange = e => handleFile(e.target.files[0]);
        $('colorExtractBtn').onclick = () => showAdBeforeAction(extractColors);
    }
};

// ========== 15) صورة إلى Base64 والعكس ==========
ToolModules['image-base64'] = {
    html() {
        return `
            <div class="form-group">
                <label>الوضع</label>
                <select id="base64Mode" class="form-control">
                    <option value="encode">صورة → Base64</option>
                    <option value="decode">Base64 → صورة</option>
                </select>
            </div>
            <div id="base64EncodeSection">
                <div class="upload-area" id="base64UploadArea">
                    <i class="fas fa-cloud-upload-alt"></i>
                    <h3>اختر صورة للتحويل</h3>
                    <button class="browse-btn" id="base64BrowseBtn">اختر صورة</button>
                    <input type="file" id="base64FileInput" accept="image/*" hidden>
                </div>
                <div id="base64Preview" style="display:none;">
                    <div class="preview-area"><img id="base64PreviewImg" style="max-width:200px;"></div>
                </div>
                <div class="actions">
                    <button class="btn btn-primary" id="encodeBase64Btn">تحويل إلى Base64</button>
                </div>
                <div id="base64Result" class="result-box" style="display:none;">
                    <label style="font-weight:800;display:block;margin-bottom:0.5rem;">Base64:</label>
                    <textarea id="base64Output" class="form-control" rows="6" readonly style="direction:ltr;text-align:left;"></textarea>
                    <div class="actions">
                        <button class="btn btn-success" id="copyBase64Btn">نسخ</button>
                    </div>
                </div>
            </div>
            <div id="base64DecodeSection" style="display:none;">
                <div class="form-group">
                    <label>الصق نص Base64 هنا</label>
                    <textarea id="base64Input" class="form-control" rows="5" placeholder="data:image/png;base64,... أو النص فقط" style="direction:ltr;text-align:left;"></textarea>
                </div>
                <div class="actions">
                    <button class="btn btn-primary" id="decodeBase64Btn">تحويل إلى صورة</button>
                </div>
                <div id="base64DecodeResult" class="preview-area" style="display:none;">
                    <img id="base64DecodedImg" style="max-width:250px;">
                    <div class="actions">
                        <button class="btn btn-success" id="downloadDecodedBtn">تحميل</button>
                    </div>
                </div>
            </div>
        `;
    },
    init() {
        let currentFile = null;
        let decodedBlob = null;
        const $ = id => document.getElementById(id);

        $('base64Mode').onchange = () => {
            const mode = $('base64Mode').value;
            $('base64EncodeSection').style.display = mode === 'encode' ? 'block' : 'none';
            $('base64DecodeSection').style.display = mode === 'decode' ? 'block' : 'none';
        };

        $('base64UploadArea').onclick = () => $('base64FileInput').click();
        $('base64BrowseBtn').onclick = e => { e.stopPropagation(); $('base64FileInput').click(); };
        $('base64FileInput').onchange = e => {
            const file = e.target.files[0];
            if (!file) return;
            currentFile = file;
            const reader = new FileReader();
            reader.onload = ev => {
                $('base64PreviewImg').src = ev.target.result;
                $('base64Preview').style.display = 'block';
            };
            reader.readAsDataURL(file);
        };

        $('encodeBase64Btn').onclick = () => {
            if (!currentFile) { showToast('اختر صورة أولاً', 'error'); return; }
            const reader = new FileReader();
            reader.onload = ev => {
                $('base64Output').value = ev.target.result;
                $('base64Result').style.display = 'block';
                addToHistory('صورة إلى Base64', '');
                showToast('تم التحويل بنجاح', 'success');
            };
            reader.readAsDataURL(currentFile);
        };

        $('copyBase64Btn').onclick = () => {
            navigator.clipboard.writeText($('base64Output').value);
            showToast('تم النسخ', 'success');
        };

        $('decodeBase64Btn').onclick = () => {
            let text = $('base64Input').value.trim();
            if (!text) { showToast('الصق نص Base64', 'error'); return; }
            if (!text.startsWith('data:')) {
                text = 'data:image/png;base64,' + text;
            }
            try {
                const byteString = atob(text.split(',')[1]);
                const mimeString = text.split(',')[0].split(':')[1].split(';')[0];
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
                decodedBlob = new Blob([ab], { type: mimeString });
                const url = URL.createObjectURL(decodedBlob);
                $('base64DecodedImg').src = url;
                $('base64DecodeResult').style.display = 'block';
                addToHistory('Base64 إلى صورة', '');
                showToast('تم التحويل بنجاح', 'success');
            } catch (e) {
                showToast('نص Base64 غير صالح', 'error');
            }
        };

        $('downloadDecodedBtn').onclick = () => {
            if (!decodedBlob) return;
            downloadBlob(decodedBlob, `from_base64_${Date.now()}.png`);
            showToast('تم التحميل', 'success');
        };
    }
};

// ========== 16) مقارنة صورتين ==========
ToolModules['image-compare'] = {
    html() {
        return `
            <div class="form-group">
                <label>الصورة الأولى</label>
                <input type="file" id="compareImg1" class="form-control" accept="image/*">
            </div>
            <div class="form-group">
                <label>الصورة الثانية</label>
                <input type="file" id="compareImg2" class="form-control" accept="image/*">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="compareBtn">مقارنة</button>
            </div>
            <div id="compareResult" style="display:none;">
                <div class="preview-area">
                    <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;">
                        <div><p>الأولى</p><img id="comparePreview1" style="max-width:180px;"></div>
                        <div><p>الثانية</p><img id="comparePreview2" style="max-width:180px;"></div>
                        <div><p>الفرق</p><img id="compareDiffImg" style="max-width:180px;"></div>
                    </div>
                    <div id="compareStats" style="margin-top:1rem;color:var(--text-light);"></div>
                </div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        let img1 = null, img2 = null;

        function loadImage(input, cb) {
            const file = input.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                const img = new Image();
                img.onload = () => cb(img, e.target.result);
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        $('compareImg1').onchange = () => loadImage($('compareImg1'), (img, src) => {
            img1 = img;
            $('comparePreview1').src = src;
        });
        $('compareImg2').onchange = () => loadImage($('compareImg2'), (img, src) => {
            img2 = img;
            $('comparePreview2').src = src;
        });

        $('compareBtn').onclick = () => {
            if (!img1 || !img2) { showToast('اختر صورتين أولاً', 'error'); return; }
            const w = Math.min(img1.width, img2.width);
            const h = Math.min(img1.height, img2.height);

            const c1 = document.createElement('canvas');
            c1.width = w; c1.height = h;
            const ctx1 = c1.getContext('2d');
            ctx1.drawImage(img1, 0, 0, w, h);
            const d1 = ctx1.getImageData(0, 0, w, h).data;

            const c2 = document.createElement('canvas');
            c2.width = w; c2.height = h;
            const ctx2 = c2.getContext('2d');
            ctx2.drawImage(img2, 0, 0, w, h);
            const d2 = ctx2.getImageData(0, 0, w, h).data;

            const diffCanvas = document.createElement('canvas');
            diffCanvas.width = w;
            diffCanvas.height = h;
            const diffCtx = diffCanvas.getContext('2d');
            const diffData = diffCtx.createImageData(w, h);
            let diffCount = 0;

            for (let i = 0; i < d1.length; i += 4) {
                const dr = Math.abs(d1[i] - d2[i]);
                const dg = Math.abs(d1[i + 1] - d2[i + 1]);
                const db = Math.abs(d1[i + 2] - d2[i + 2]);
                const diff = (dr + dg + db) / 3;
                if (diff > 10) diffCount++;
                diffData.data[i] = Math.min(255, dr * 3);
                diffData.data[i + 1] = Math.min(255, dg * 3);
                diffData.data[i + 2] = Math.min(255, db * 3);
                diffData.data[i + 3] = 255;
            }
            diffCtx.putImageData(diffData, 0, 0);

            $('compareDiffImg').src = diffCanvas.toDataURL('image/png');
            const totalPixels = (w * h);
            const pct = ((diffCount / totalPixels) * 100).toFixed(2);
            $('compareStats').innerHTML = `عدد البكسلات المختلفة: ${diffCount} من ${totalPixels} (${pct}%)`;
            $('compareResult').style.display = 'block';
            addToHistory('مقارنة الصور', `${pct}% اختلاف`);
            showToast('تمت المقارنة', 'success');
        };
    }
};

// ========== 17) صور إلى GIF ==========
ToolModules['image-to-gif'] = {
    html() {
        return `
            <div class="upload-area" id="gifUploadArea">
                <i class="fas fa-images"></i>
                <h3>اختر عدة صور لتحويلها إلى GIF</h3>
                <button class="browse-btn" id="gifBrowseBtn">اختر صوراً</button>
                <input type="file" id="gifFileInput" accept="image/*" multiple hidden>
            </div>
            <div class="form-group">
                <label>سرعة الإطارات: <span id="gifDelayValue">500</span> ملي ثانية</label>
                <input type="range" id="gifDelay" min="100" max="2000" step="100" value="500">
            </div>
            <div id="gifPreview" class="preview-area" style="display:none;">
                <div id="gifFileList" style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;"></div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="createGifBtn">إنشاء GIF</button>
            </div>
        `;
    },
    init() {
        let files = [];
        const $ = id => document.getElementById(id);

        $('gifDelay').oninput = () => $('gifDelayValue').textContent = $('gifDelay').value;

        function handleFiles(fileList) {
            files = Array.from(fileList).filter(f => f.type.startsWith('image/'));
            const list = $('gifFileList');
            list.innerHTML = '';
            files.forEach(file => {
                const div = document.createElement('div');
                div.innerHTML = `<img src="${URL.createObjectURL(file)}" style="width:80px;height:80px;object-fit:cover;border-radius:8px;">`;
                list.appendChild(div);
            });
            $('gifPreview').style.display = files.length ? 'block' : 'none';
        }

        async function createGif() {
            if (files.length < 2) { showToast('اختر صورتين على الأقل', 'error'); return; }
            if (typeof GIF === 'undefined') {
                showToast('مكتبة GIF غير محملة', 'error');
                return;
            }
            showLoading(true);
            try {
                const delay = parseInt($('gifDelay').value);
                const gif = new GIF({
                    workers: 2,
                    quality: 10,
                    width: 320,
                    height: 320
                });

                for (const file of files) {
                    const dataUrl = await new Promise(res => {
                        const r = new FileReader();
                        r.onload = e => res(e.target.result);
                        r.readAsDataURL(file);
                    });
                    const img = await new Promise(res => {
                        const i = new Image();
                        i.onload = () => res(i);
                        i.src = dataUrl;
                    });
                    const canvas = document.createElement('canvas');
                    canvas.width = 320;
                    canvas.height = 320;
                    canvas.getContext('2d').drawImage(img, 0, 0, 320, 320);
                    gif.addFrame(canvas, { delay });
                }

                gif.on('finished', blob => {
                    downloadBlob(blob, `animation_${Date.now()}.gif`);
                    addToHistory('صور إلى GIF', `${files.length} صورة`);
                    showToast('تم إنشاء GIF بنجاح', 'success');
                    showLoading(false);
                });
                gif.render();
            } catch (e) {
                showToast('فشل: ' + e.message, 'error');
                showLoading(false);
            }
        }

        $('gifUploadArea').onclick = () => $('gifFileInput').click();
        $('gifBrowseBtn').onclick = e => { e.stopPropagation(); $('gifFileInput').click(); };
        $('gifFileInput').onchange = e => handleFiles(e.target.files);
        $('createGifBtn').onclick = () => showAdBeforeAction(createGif);
    }
};

// ========== 18) معلومات الصورة ==========
ToolModules['image-metadata'] = {
    html() {
        return `
            <div class="upload-area" id="metaUploadArea">
                <i class="fas fa-info-circle"></i>
                <h3>اختر صورة لعرض معلوماتها</h3>
                <button class="browse-btn" id="metaBrowseBtn">اختر صورة</button>
                <input type="file" id="metaFileInput" accept="image/*" hidden>
            </div>
            <div id="metaResult" class="result-box" style="display:none;">
                <div class="preview-area">
                    <img id="metaPreviewImg" style="max-width:200px;">
                </div>
                <div id="metaInfo" style="margin-top:1rem;"></div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);

        $('metaUploadArea').onclick = () => $('metaFileInput').click();
        $('metaBrowseBtn').onclick = e => { e.stopPropagation(); $('metaFileInput').click(); };
        $('metaFileInput').onchange = e => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                const img = new Image();
                img.onload = () => {
                    const orientation = img.naturalWidth > img.naturalHeight ? 'أفقي' : img.naturalWidth < img.naturalHeight ? 'عمودي' : 'مربع';
                    const megapixels = ((img.width * img.height) / 1000000).toFixed(2);
                    const info = `
                        <p><strong>اسم الملف:</strong> ${escapeHTML(file.name)}</p>
                        <p><strong>الحجم:</strong> ${formatFileSize(file.size)}</p>
                        <p><strong>النوع:</strong> ${escapeHTML(file.type || 'غير معروف')}</p>
                        <p><strong>الأبعاد:</strong> ${img.width} × ${img.height} بكسل</p>
                        <p><strong>الميغابكسل:</strong> ${megapixels} MP</p>
                        <p><strong>الاتجاه:</strong> ${orientation}</p>
                        <p><strong>آخر تعديل:</strong> ${new Date(file.lastModified).toLocaleString('ar-EG')}</p>
                    `;
                    $('metaInfo').innerHTML = info;
                    $('metaPreviewImg').src = ev.target.result;
                    $('metaResult').style.display = 'block';
                    addToHistory('معلومات الصورة', file.name);
                    showToast('تم عرض المعلومات', 'success');
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        };
    }
};