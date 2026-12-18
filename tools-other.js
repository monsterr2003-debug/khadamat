// ============================================================
// خدمات | tools-other.js
// 6 أدوات: QR Generator, QR Reader, Barcode,
//          Profile Downloader, YouTube Thumbnail, Instagram
// ============================================================

window.ToolModules = window.ToolModules || {};

// ========== 1) مولد QR متقدم ==========
ToolModules['qr-generator'] = {
    html() {
        return `
            <div class="form-group">
                <label>نوع المحتوى</label>
                <select id="qrType" class="form-control">
                    <option value="text">نص / رابط</option>
                    <option value="wifi">Wi-Fi</option>
                    <option value="phone">رقم هاتف</option>
                    <option value="vcard">بطاقة اتصال</option>
                </select>
            </div>
            <div id="qrTextInput">
                <div class="form-group">
                    <label>المحتوى</label>
                    <textarea id="qrContent" class="form-control" placeholder="أدخل النص أو الرابط..."></textarea>
                </div>
            </div>
            <div id="qrWifiInput" style="display:none;">
                <div class="form-group"><label>SSID</label><input type="text" id="wifiSsid" class="form-control"></div>
                <div class="form-group"><label>كلمة المرور</label><input type="text" id="wifiPassword" class="form-control"></div>
                <div class="form-group">
                    <label>نوع الأمان</label>
                    <select id="wifiEncryption" class="form-control">
                        <option value="WPA">WPA/WPA2</option>
                        <option value="WEP">WEP</option>
                        <option value="nopass">بدون</option>
                    </select>
                </div>
            </div>
            <div id="qrPhoneInput" style="display:none;">
                <div class="form-group"><label>رقم الهاتف</label><input type="tel" id="phoneNumber" class="form-control"></div>
            </div>
            <div id="qrVcardInput" style="display:none;">
                <div class="form-group"><label>الاسم</label><input type="text" id="vcardName" class="form-control"></div>
                <div class="form-group"><label>الهاتف</label><input type="text" id="vcardPhone" class="form-control"></div>
                <div class="form-group"><label>البريد</label><input type="email" id="vcardEmail" class="form-control"></div>
            </div>
            <div class="form-group"><label>إضافة شعار</label><input type="file" id="qrLogo" accept="image/*"></div>
            <div class="form-group">
                <label>الحجم: <span id="qrSizeValue">300</span></label>
                <input type="range" id="qrSize" min="150" max="500" value="300">
            </div>
            <div class="preview-area" id="qrPreviewArea">
                <canvas id="qrCanvas" style="max-width:100%;display:none;"></canvas>
                <div id="qrEmptyMsg" style="color:var(--text-light);">سيظهر الكود هنا</div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="generateQrBtn">إنشاء QR</button>
                <button class="btn btn-success" id="downloadQrBtn" style="display:none;">تحميل</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        let logoImg = null;
        let lastCanvas = null;

        $('qrType').onchange = () => {
            const type = $('qrType').value;
            $('qrTextInput').style.display   = type === 'text'  ? 'block' : 'none';
            $('qrWifiInput').style.display   = type === 'wifi'  ? 'block' : 'none';
            $('qrPhoneInput').style.display  = type === 'phone' ? 'block' : 'none';
            $('qrVcardInput').style.display  = type === 'vcard' ? 'block' : 'none';
        };

        $('qrSize').oninput = () => $('qrSizeValue').textContent = $('qrSize').value;

        $('qrLogo').onchange = e => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                const img = new Image();
                img.onload = () => { logoImg = img; };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        };

        function buildContent() {
            const type = $('qrType').value;
            if (type === 'text') return $('qrContent').value.trim();
            if (type === 'wifi') {
                const ssid = $('wifiSsid').value;
                const pw = $('wifiPassword').value;
                const enc = $('wifiEncryption').value;
                return `WIFI:T:${enc};S:${ssid};P:${pw};;`;
            }
            if (type === 'phone') return `tel:${$('phoneNumber').value}`;
            if (type === 'vcard') {
                return `BEGIN:VCARD
VERSION:3.0
FN:${$('vcardName').value}
TEL:${$('vcardPhone').value}
EMAIL:${$('vcardEmail').value}
END:VCARD`;
            }
            return '';
        }

        $('generateQrBtn').onclick = () => showAdBeforeAction(() => {
            const content = buildContent();
            if (!content) { showToast('أدخل المحتوى أولاً', 'error'); return; }

            const size = parseInt($('qrSize').value);
            const canvas = $('qrCanvas');
            canvas.width = size;
            canvas.height = size;

            const qr = new QRious({
                element: canvas,
                value: content,
                size,
                background: '#ffffff',
                foreground: '#000000'
            });

            if (logoImg) {
                const ctx = canvas.getContext('2d');
                const logoSize = size * 0.22;
                const x = (size - logoSize) / 2;
                const y = (size - logoSize) / 2;
                ctx.fillStyle = '#fff';
                ctx.fillRect(x - 4, y - 4, logoSize + 8, logoSize + 8);
                ctx.drawImage(logoImg, x, y, logoSize, logoSize);
            }

            canvas.style.display = 'block';
            $('qrEmptyMsg').style.display = 'none';
            $('downloadQrBtn').style.display = 'inline-flex';
            lastCanvas = canvas;

            addToHistory('QR Code', type);
            showToast('تم إنشاء QR بنجاح', 'success');
        });

        $('downloadQrBtn').onclick = () => {
            if (!lastCanvas) return;
            lastCanvas.toBlob(blob => {
                downloadBlob(blob, `qr_${Date.now()}.png`);
                showToast('تم التحميل', 'success');
            });
        };
    }
};

// ========== 2) قارئ QR ==========
ToolModules['qr-reader'] = {
    html() {
        return `
            <div class="upload-area" id="qrReaderUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>اختر صورة تحتوي على QR Code</h3>
                <button class="browse-btn" id="qrReaderBrowseBtn">اختر صورة</button>
                <input type="file" id="qrReaderFileInput" accept="image/*" hidden>
            </div>
            <div class="form-group">
                <label>أو استخدم الكاميرا</label>
                <button class="btn btn-info" id="openCameraBtn"><i class="fas fa-camera"></i> فتح الكاميرا</button>
                <button class="btn btn-danger" id="closeCameraBtn" style="display:none;">إغلاق الكاميرا</button>
                <video id="cameraVideo" style="width:100%;max-width:400px;margin-top:1rem;border-radius:12px;display:none;" autoplay playsinline></video>
                <canvas id="cameraCanvas" hidden></canvas>
            </div>
            <div id="qrReaderResult" class="result-box" style="display:none;">
                <p><strong>المحتوى المقروء:</strong></p>
                <textarea id="qrReadContent" class="form-control" rows="3" readonly></textarea>
                <button class="btn btn-success" id="copyQrResultBtn" style="margin-top:0.5rem;">نسخ</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        let stream = null;

        function scanImage(file) {
            const reader = new FileReader();
            reader.onload = e => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                    const code = jsQR(imageData.data, imageData.width, imageData.height);
                    if (code && code.data) {
                        $('qrReadContent').value = code.data;
                        $('qrReaderResult').style.display = 'block';
                        addToHistory('قارئ QR', code.data.slice(0, 30));
                        showToast('تم قراءة QR بنجاح', 'success');
                    } else {
                        showToast('لم يتم العثور على QR في الصورة', 'error');
                    }
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        $('qrReaderBrowseBtn').onclick = e => { e.stopPropagation(); $('qrReaderFileInput').click(); };
        $('qrReaderUploadArea').onclick = () => $('qrReaderFileInput').click();
        $('qrReaderFileInput').onchange = e => {
            const file = e.target.files[0];
            if (file) scanImage(file);
        };

        $('openCameraBtn').onclick = async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'environment' }
                });
                const video = $('cameraVideo');
                video.srcObject = stream;
                video.style.display = 'block';
                $('closeCameraBtn').style.display = 'inline-flex';
                $('openCameraBtn').style.display = 'none';

                const canvas = $('cameraCanvas');
                const ctx = canvas.getContext('2d');
                const scan = () => {
                    if (!stream) return;
                    if (video.readyState === video.HAVE_ENOUGH_DATA) {
                        canvas.width = video.videoWidth;
                        canvas.height = video.videoHeight;
                        ctx.drawImage(video, 0, 0);
                        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                        const code = jsQR(imageData.data, imageData.width, imageData.height);
                        if (code && code.data) {
                            $('qrReadContent').value = code.data;
                            $('qrReaderResult').style.display = 'block';
                            showToast('تم قراءة QR بنجاح', 'success');
                            stopCamera();
                            return;
                        }
                    }
                    requestAnimationFrame(scan);
                };
                scan();
            } catch (err) {
                showToast('فشل فتح الكاميرا: ' + err.message, 'error');
            }
        };

        function stopCamera() {
            if (stream) {
                stream.getTracks().forEach(t => t.stop());
                stream = null;
            }
            $('cameraVideo').style.display = 'none';
            $('closeCameraBtn').style.display = 'none';
            $('openCameraBtn').style.display = 'inline-flex';
        }

        $('closeCameraBtn').onclick = stopCamera;

        $('copyQrResultBtn').onclick = () => {
            navigator.clipboard.writeText($('qrReadContent').value);
            showToast('تم النسخ', 'success');
        };
    }
};

// ========== 3) مولد باركود ==========
ToolModules['barcode-generator'] = {
    html() {
        return `
            <div class="form-group">
                <label>نوع الباركود</label>
                <select id="barcodeType" class="form-control">
                    <option value="EAN13">EAN-13</option>
                    <option value="CODE128">Code 128</option>
                    <option value="CODE39">Code 39</option>
                    <option value="UPC">UPC</option>
                </select>
            </div>
            <div class="form-group">
                <label>القيمة</label>
                <input type="text" id="barcodeValue" class="form-control" placeholder="أدخل القيمة">
            </div>
            <div class="form-group">
                <label>الارتفاع: <span id="barcodeHeightValue">100</span></label>
                <input type="range" id="barcodeHeight" min="50" max="200" value="100">
            </div>
            <div class="preview-area" id="barcodePreviewArea">
                <svg id="barcodeSvg"></svg>
                <div id="barcodeEmptyMsg" style="color:var(--text-light);">سيظهر الباركود هنا</div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="generateBarcodeBtn">إنشاء باركود</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);

        $('barcodeHeight').oninput = () => $('barcodeHeightValue').textContent = $('barcodeHeight').value;

        $('generateBarcodeBtn').onclick = () => showAdBeforeAction(() => {
            const value = $('barcodeValue').value.trim();
            if (!value) { showToast('أدخل القيمة', 'error'); return; }
            const type = $('barcodeType').value;
            const height = parseInt($('barcodeHeight').value);

            try {
                JsBarcode($('barcodeSvg'), value, {
                    format: type,
                    width: 2,
                    height,
                    displayValue: true
                });
                $('barcodeEmptyMsg').style.display = 'none';
                addToHistory('باركود', `${type}: ${value}`);
                showToast('تم إنشاء الباركود', 'success');
            } catch (e) {
                showToast('القيمة غير صالحة لهذا النوع', 'error');
            }
        });
    }
};

// ========== 4) صورة الملف الشخصي ==========
ToolModules['profile-downloader'] = {
    html() {
        return `
            <div class="form-group">
                <label>المنصة</label>
                <select id="platformSelect" class="form-control">
                    <option value="github">GitHub</option>
                    <option value="twitter">Twitter</option>
                    <option value="instagram">Instagram</option>
                </select>
            </div>
            <div class="form-group">
                <label>اسم المستخدم</label>
                <input type="text" id="username" class="form-control" placeholder="أدخل اسم المستخدم">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="fetchProfileBtn">البحث</button>
            </div>
            <div id="profileResult" style="display:none;">
                <div class="preview-area">
                    <img id="profileImage" style="max-width:150px;border-radius:50%;">
                    <div class="actions">
                        <a href="#" class="btn btn-success" id="downloadProfileBtn" download>تحميل</a>
                    </div>
                </div>
            </div>
            <div class="info-body" style="margin-top:1rem;background:var(--primary-light);padding:1rem;border-radius:12px;">
                <p style="font-size:0.85rem;color:var(--text-light);margin:0;">
                    <i class="fas fa-info-circle"></i>
                    ملاحظة: بعض المنصات قد تمنع تحميل الصورة مباشرة لأسباب أمنية. سيتم فتح الصورة في تبويب جديد.
                </p>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);

        const getters = {
            github: u => `https://github.com/${u}.png?size=460`,
            twitter: u => `https://unavatar.io/twitter/${u}`,
            instagram: u => `https://unavatar.io/instagram/${u}`
        };

        $('fetchProfileBtn').onclick = () => {
            const platform = $('platformSelect').value;
            const user = $('username').value.trim().replace(/^@/, '');
            if (!user) { showToast('أدخل اسم المستخدم', 'error'); return; }

            const url = getters[platform](user);
            const img = $('profileImage');
            img.src = url;
            img.onload = () => {
                $('profileResult').style.display = 'block';
                $('downloadProfileBtn').href = url;
                $('downloadProfileBtn').download = `${platform}_${user}.png`;
                addToHistory('صورة الملف الشخصي', `${platform}/${user}`);
                showToast('تم جلب الصورة', 'success');
            };
            img.onerror = () => {
                showToast('لم يتم العثور على الصورة', 'error');
                $('profileResult').style.display = 'none';
            };
        };
    }
};

// ========== 5) مصغر يوتيوب ==========
ToolModules['youtube-thumbnail'] = {
    html() {
        return `
            <div class="form-group">
                <label>رابط يوتيوب</label>
                <input type="text" id="youtubeUrl" class="form-control" placeholder="https://youtube.com/watch?v=..." style="direction:ltr;">
            </div>
            <div class="form-group">
                <label>الجودة</label>
                <select id="thumbnailQuality" class="form-control">
                    <option value="maxresdefault">عالية (HD)</option>
                    <option value="hqdefault">جيدة</option>
                    <option value="mqdefault">متوسطة</option>
                    <option value="default">عادية</option>
                </select>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="getThumbnailBtn">استخراج</button>
            </div>
            <div id="thumbnailResult" style="display:none;">
                <div class="preview-area">
                    <img id="thumbnailImage" style="max-width:100%;">
                    <div class="actions">
                        <a href="#" class="btn btn-success" id="downloadThumbnailBtn" download target="_blank">تحميل</a>
                    </div>
                </div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);

        function extractVideoId(url) {
            const patterns = [
                /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
                /^([a-zA-Z0-9_-]{11})$/
            ];
            for (const p of patterns) {
                const m = url.match(p);
                if (m) return m[1];
            }
            return null;
        }

        $('getThumbnailBtn').onclick = () => {
            const url = $('youtubeUrl').value.trim();
            const id = extractVideoId(url);
            if (!id) { showToast('رابط يوتيوب غير صالح', 'error'); return; }

            const quality = $('thumbnailQuality').value;
            const imgUrl = `https://img.youtube.com/vi/${id}/${quality}.jpg`;

            $('thumbnailImage').src = imgUrl;
            $('thumbnailImage').onload = () => {
                $('thumbnailResult').style.display = 'block';
                $('downloadThumbnailBtn').href = imgUrl;
                $('downloadThumbnailBtn').download = `thumbnail_${id}.jpg`;
                addToHistory('مصغر يوتيوب', id);
                showToast('تم استخراج المصغر', 'success');
            };
            $('thumbnailImage').onerror = () => {
                showToast('لم يتم العثور على المصغر بهذه الجودة', 'error');
            };
        };
    }
};

// ========== 6) تحميل من انستقرام ==========
ToolModules['instagram-downloader'] = {
    html() {
        return `
            <div class="form-group">
                <label>رابط منشور Instagram</label>
                <input type="text" id="instagramUrl" class="form-control" placeholder="https://www.instagram.com/p/..." style="direction:ltr;">
            </div>
            <div style="padding:1rem;background:var(--primary-light);border-radius:12px;margin-bottom:1rem;">
                <p style="font-size:0.85rem;color:var(--text-light);margin:0;">
                    <i class="fas fa-info-circle"></i>
                    ملاحظة: هذه الأداة توفر رابط المعاينة فقط. لتحميل المحتوى، استخدم المواقع المتخصصة.
                </p>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="getInstagramBtn">استخراج المعاينة</button>
            </div>
            <div id="instagramResult" style="display:none;">
                <div class="preview-area" id="instagramPreview"></div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);

        $('getInstagramBtn').onclick = () => {
            const url = $('instagramUrl').value.trim();
            if (!url) { showToast('أدخل رابط المنشور', 'error'); return; }
            if (!/instagram\.com\/(p|reel|tv)\//.test(url)) {
                showToast('الرابط لا يبدو رابط منشور Instagram صحيح', 'error');
                return;
            }

            $('instagramPreview').innerHTML = `
                <div style="text-align:center;">
                    <i class="fab fa-instagram" style="font-size:3rem;color:#E1306C;display:block;margin-bottom:0.7rem;"></i>
                    <p style="margin-bottom:0.7rem;">رابط المنشور:</p>
                    <p style="word-break:break-all;font-size:0.85rem;color:var(--text-light);direction:ltr;">${url}</p>
                    <a href="${url}" target="_blank" class="btn btn-primary" style="margin-top:0.8rem;">
                        فتح المنشور <i class="fas fa-external-link-alt"></i>
                    </a>
                </div>
            `;
            $('instagramResult').style.display = 'block';
            addToHistory('انستقرام', 'معاينة');
            showToast('تم استخراج رابط المعاينة', 'info');
        };
    }
};