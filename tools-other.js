// ============================================================
// خدمات | tools-other.js
// 12 أداة: QR Generator, QR Reader, Barcode,
//          Profile Downloader, YouTube Thumbnail, Instagram
//          + QR WiFi, QR vCard, QR Custom, QR Location,
//          QR Validator, QR Event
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
            let parsedUrl;
            try { parsedUrl = new URL(url); } catch (_) {
                showToast('أدخل رابط Instagram صالحاً', 'error'); return;
            }
            if (!['instagram.com', 'www.instagram.com'].includes(parsedUrl.hostname.toLowerCase()) ||
                !/^\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(parsedUrl.pathname)) {
                showToast('الرابط لا يبدو رابط منشور Instagram صحيح', 'error');
                return;
            }
            const safeInstagramUrl = parsedUrl.href;

            $('instagramPreview').innerHTML = `
                <div style="text-align:center;">
                    <i class="fab fa-instagram" style="font-size:3rem;color:#E1306C;display:block;margin-bottom:0.7rem;"></i>
                    <p style="margin-bottom:0.7rem;">رابط المنشور:</p>
                    <p style="word-break:break-all;font-size:0.85rem;color:var(--text-light);direction:ltr;">${escapeHTML(safeInstagramUrl)}</p>
                    <a href="${escapeHTML(safeInstagramUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="margin-top:0.8rem;">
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

// ========== 7) QR للواي فاي (أداة مستقلة) ==========
ToolModules['qr-wifi'] = {
    html() {
        return `
            <div class="form-group">
                <label>اسم الشبكة (SSID)</label>
                <input type="text" id="wifiSsidQr" class="form-control" placeholder="اسم شبكة الواي فاي">
            </div>
            <div class="form-group">
                <label>كلمة المرور</label>
                <input type="text" id="wifiPasswordQr" class="form-control" placeholder="كلمة المرور">
            </div>
            <div class="form-group">
                <label>نوع الأمان</label>
                <select id="wifiEncryptionQr" class="form-control">
                    <option value="WPA">WPA/WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">بدون كلمة مرور</option>
                </select>
            </div>
            <div class="form-group">
                <label>الحجم: <span id="wifiQrSizeValue">300</span></label>
                <input type="range" id="wifiQrSize" min="150" max="500" value="300">
            </div>
            <div class="preview-area" id="wifiQrPreviewArea">
                <canvas id="wifiQrCanvas" style="max-width:100%;display:none;"></canvas>
                <div id="wifiQrEmptyMsg" style="color:var(--text-light);">سيظهر الكود هنا</div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="generateWifiQrBtn">إنشاء QR</button>
                <button class="btn btn-success" id="downloadWifiQrBtn" style="display:none;">تحميل</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        let lastCanvas = null;

        $('wifiQrSize').oninput = () => $('wifiQrSizeValue').textContent = $('wifiQrSize').value;

        $('generateWifiQrBtn').onclick = () => showAdBeforeAction(() => {
            const ssid = $('wifiSsidQr').value.trim();
            if (!ssid) { showToast('أدخل اسم الشبكة', 'error'); return; }

            const pw = $('wifiPasswordQr').value;
            const enc = $('wifiEncryptionQr').value;
            const content = enc === 'nopass'
                ? `WIFI:T:nopass;S:${ssid};;`
                : `WIFI:T:${enc};S:${ssid};P:${pw};;`;

            const size = parseInt($('wifiQrSize').value);
            const canvas = $('wifiQrCanvas');
            canvas.width = size;
            canvas.height = size;

            new QRious({
                element: canvas,
                value: content,
                size,
                background: '#ffffff',
                foreground: '#000000',
                level: 'M'
            });

            canvas.style.display = 'block';
            $('wifiQrEmptyMsg').style.display = 'none';
            $('downloadWifiQrBtn').style.display = 'inline-flex';
            lastCanvas = canvas;

            addToHistory('QR WiFi', ssid);
            showToast('تم إنشاء QR للواي فاي', 'success');
        });

        $('downloadWifiQrBtn').onclick = () => {
            if (!lastCanvas) return;
            lastCanvas.toBlob(blob => {
                downloadBlob(blob, `wifi_qr_${Date.now()}.png`);
                showToast('تم التحميل', 'success');
            });
        };
    }
};

// ========== 8) QR لبطاقة اتصال vCard (أداة مستقلة) ==========
ToolModules['qr-vcard'] = {
    html() {
        return `
            <div class="form-group">
                <label>الاسم الكامل</label>
                <input type="text" id="vcardFullName" class="form-control" placeholder="مثال: محمد أحمد">
            </div>
            <div class="form-group">
                <label>رقم الهاتف</label>
                <input type="tel" id="vcardTel" class="form-control" placeholder="+201234567890">
            </div>
            <div class="form-group">
                <label>البريد الإلكتروني</label>
                <input type="email" id="vcardMail" class="form-control" placeholder="name@example.com">
            </div>
            <div class="form-group">
                <label>المسمى الوظيفي (اختياري)</label>
                <input type="text" id="vcardTitle" class="form-control" placeholder="مطور ويب">
            </div>
            <div class="form-group">
                <label>الشركة (اختياري)</label>
                <input type="text" id="vcardOrg" class="form-control" placeholder="اسم الشركة">
            </div>
            <div class="form-group">
                <label>الموقع الإلكتروني (اختياري)</label>
                <input type="url" id="vcardUrl" class="form-control" placeholder="https://example.com" style="direction:ltr;">
            </div>
            <div class="form-group">
                <label>الحجم: <span id="vcardQrSizeValue">300</span></label>
                <input type="range" id="vcardQrSize" min="150" max="500" value="300">
            </div>
            <div class="preview-area" id="vcardQrPreviewArea">
                <canvas id="vcardQrCanvas" style="max-width:100%;display:none;"></canvas>
                <div id="vcardQrEmptyMsg" style="color:var(--text-light);">سيظهر الكود هنا</div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="generateVcardQrBtn">إنشاء QR</button>
                <button class="btn btn-success" id="downloadVcardQrBtn" style="display:none;">تحميل</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        let lastCanvas = null;

        $('vcardQrSize').oninput = () => $('vcardQrSizeValue').textContent = $('vcardQrSize').value;

        $('generateVcardQrBtn').onclick = () => showAdBeforeAction(() => {
            const name = $('vcardFullName').value.trim();
            if (!name) { showToast('أدخل الاسم على الأقل', 'error'); return; }

            const lines = [
                'BEGIN:VCARD',
                'VERSION:3.0',
                `FN:${name}`
            ];
            const tel = $('vcardTel').value.trim();
            const mail = $('vcardMail').value.trim();
            const title = $('vcardTitle').value.trim();
            const org = $('vcardOrg').value.trim();
            const url = $('vcardUrl').value.trim();

            if (tel) lines.push(`TEL;TYPE=CELL:${tel}`);
            if (mail) lines.push(`EMAIL:${mail}`);
            if (title) lines.push(`TITLE:${title}`);
            if (org) lines.push(`ORG:${org}`);
            if (url) lines.push(`URL:${url}`);
            lines.push('END:VCARD');

            const content = lines.join('\n');
            const size = parseInt($('vcardQrSize').value);
            const canvas = $('vcardQrCanvas');
            canvas.width = size;
            canvas.height = size;

            new QRious({
                element: canvas,
                value: content,
                size,
                background: '#ffffff',
                foreground: '#000000',
                level: 'M'
            });

            canvas.style.display = 'block';
            $('vcardQrEmptyMsg').style.display = 'none';
            $('downloadVcardQrBtn').style.display = 'inline-flex';
            lastCanvas = canvas;

            addToHistory('QR vCard', name);
            showToast('تم إنشاء QR لبطاقة الاتصال', 'success');
        });

        $('downloadVcardQrBtn').onclick = () => {
            if (!lastCanvas) return;
            lastCanvas.toBlob(blob => {
                downloadBlob(blob, `vcard_qr_${Date.now()}.png`);
                showToast('تم التحميل', 'success');
            });
        };
    }
};

// ========== 9) QR مع شعار وألوان مخصصة ==========
ToolModules['qr-custom'] = {
    html() {
        return `
            <div class="form-group">
                <label>المحتوى (نص أو رابط)</label>
                <textarea id="customQrContent" class="form-control" placeholder="https://example.com"></textarea>
            </div>
            <div class="form-group">
                <label>لون المقدمة</label>
                <input type="color" id="customQrFg" value="#000000" style="width:100%;height:45px;border-radius:12px;border:1px solid var(--glass-border);background:var(--glass-bg);">
            </div>
            <div class="form-group">
                <label>لون الخلفية</label>
                <input type="color" id="customQrBg" value="#ffffff" style="width:100%;height:45px;border-radius:12px;border:1px solid var(--glass-border);background:var(--glass-bg);">
            </div>
            <div class="form-group">
                <label>مستوى تصحيح الأخطاء</label>
                <select id="customQrLevel" class="form-control">
                    <option value="L">L (7%)</option>
                    <option value="M" selected>M (15%)</option>
                    <option value="Q">Q (25%)</option>
                    <option value="H">H (30% - أفضل مع الشعار)</option>
                </select>
            </div>
            <div class="form-group">
                <label>إضافة شعار (اختياري)</label>
                <input type="file" id="customQrLogo" accept="image/*">
            </div>
            <div class="form-group">
                <label>حجم الشعار: <span id="customQrLogoSizeValue">22</span>%</label>
                <input type="range" id="customQrLogoSize" min="10" max="30" value="22">
            </div>
            <div class="form-group">
                <label>الحجم: <span id="customQrSizeValue">350</span></label>
                <input type="range" id="customQrSize" min="150" max="600" value="350">
            </div>
            <div class="preview-area" id="customQrPreviewArea">
                <canvas id="customQrCanvas" style="max-width:100%;display:none;"></canvas>
                <div id="customQrEmptyMsg" style="color:var(--text-light);">سيظهر الكود هنا</div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="generateCustomQrBtn">إنشاء QR</button>
                <button class="btn btn-success" id="downloadCustomQrBtn" style="display:none;">تحميل PNG</button>
                <button class="btn btn-info" id="downloadCustomQrSvgBtn" style="display:none;">تحميل SVG</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        let logoImg = null;
        let lastCanvas = null;
        let lastContent = '';

        $('customQrSize').oninput = () => $('customQrSizeValue').textContent = $('customQrSize').value;
        $('customQrLogoSize').oninput = () => $('customQrLogoSizeValue').textContent = $('customQrLogoSize').value;

        $('customQrLogo').onchange = e => {
            const file = e.target.files[0];
            if (!file) { logoImg = null; return; }
            const reader = new FileReader();
            reader.onload = ev => {
                const img = new Image();
                img.onload = () => { logoImg = img; };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        };

        $('generateCustomQrBtn').onclick = () => showAdBeforeAction(() => {
            const content = $('customQrContent').value.trim();
            if (!content) { showToast('أدخل المحتوى', 'error'); return; }

            const size = parseInt($('customQrSize').value);
            const fg = $('customQrFg').value;
            const bg = $('customQrBg').value;
            const level = $('customQrLevel').value;

            const canvas = $('customQrCanvas');
            canvas.width = size;
            canvas.height = size;

            new QRious({
                element: canvas,
                value: content,
                size,
                background: bg,
                foreground: fg,
                level
            });

            if (logoImg) {
                const ctx = canvas.getContext('2d');
                const logoPercent = parseInt($('customQrLogoSize').value) / 100;
                const logoSize = size * logoPercent;
                const x = (size - logoSize) / 2;
                const y = (size - logoSize) / 2;
                const pad = Math.max(4, size * 0.015);
                ctx.fillStyle = bg;
                ctx.fillRect(x - pad, y - pad, logoSize + pad * 2, logoSize + pad * 2);
                ctx.drawImage(logoImg, x, y, logoSize, logoSize);
            }

            canvas.style.display = 'block';
            $('customQrEmptyMsg').style.display = 'none';
            $('downloadCustomQrBtn').style.display = 'inline-flex';
            $('downloadCustomQrSvgBtn').style.display = 'inline-flex';
            lastCanvas = canvas;
            lastContent = content;

            addToHistory('QR مخصص', content.slice(0, 30));
            showToast('تم إنشاء QR مخصص', 'success');
        });

        $('downloadCustomQrBtn').onclick = () => {
            if (!lastCanvas) return;
            lastCanvas.toBlob(blob => {
                downloadBlob(blob, `qr_custom_${Date.now()}.png`);
                showToast('تم التحميل', 'success');
            });
        };

        $('downloadCustomQrSvgBtn').onclick = () => {
            if (!lastCanvas) return;
            const png = lastCanvas.toDataURL('image/png');
            const size = lastCanvas.width;
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
<image href="${png}" width="${size}" height="${size}"/>
</svg>`;
            const blob = new Blob([svg], { type: 'image/svg+xml' });
            downloadBlob(blob, `qr_custom_${Date.now()}.svg`);
            showToast('تم تحميل SVG', 'success');
        };
    }
};

// ========== 10) QR لعنوان جغرافي ==========
ToolModules['qr-location'] = {
    html() {
        return `
            <div class="form-group">
                <label>خط العرض (Latitude)</label>
                <input type="number" step="any" id="locLat" class="form-control" placeholder="30.0444" style="direction:ltr;">
            </div>
            <div class="form-group">
                <label>خط الطول (Longitude)</label>
                <input type="number" step="any" id="locLng" class="form-control" placeholder="31.2357" style="direction:ltr;">
            </div>
            <div class="form-group">
                <label>الحجم: <span id="locQrSizeValue">300</span></label>
                <input type="range" id="locQrSize" min="150" max="500" value="300">
            </div>
            <div class="preview-area" id="locQrPreviewArea">
                <canvas id="locQrCanvas" style="max-width:100%;display:none;"></canvas>
                <div id="locQrEmptyMsg" style="color:var(--text-light);">سيظهر الكود هنا</div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="generateLocQrBtn">إنشاء QR</button>
                <button class="btn btn-info" id="useMyLocationBtn"><i class="fas fa-location-arrow"></i> استخدم موقعي</button>
                <button class="btn btn-success" id="downloadLocQrBtn" style="display:none;">تحميل</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        let lastCanvas = null;

        $('locQrSize').oninput = () => $('locQrSizeValue').textContent = $('locQrSize').value;

        $('useMyLocationBtn').onclick = () => {
            if (!navigator.geolocation) {
                showToast('المتصفح لا يدعم تحديد الموقع', 'error');
                return;
            }
            showToast('جارٍ تحديد موقعك...', 'info');
            navigator.geolocation.getCurrentPosition(
                pos => {
                    $('locLat').value = pos.coords.latitude.toFixed(6);
                    $('locLng').value = pos.coords.longitude.toFixed(6);
                    showToast('تم تحديد موقعك', 'success');
                },
                err => showToast('فشل تحديد الموقع: ' + err.message, 'error')
            );
        };

        $('generateLocQrBtn').onclick = () => showAdBeforeAction(() => {
            const lat = parseFloat($('locLat').value);
            const lng = parseFloat($('locLng').value);
            if (isNaN(lat) || isNaN(lng)) {
                showToast('أدخل إحداثيات صحيحة', 'error');
                return;
            }
            const content = `geo:${lat},${lng}`;
            const size = parseInt($('locQrSize').value);
            const canvas = $('locQrCanvas');
            canvas.width = size;
            canvas.height = size;

            new QRious({
                element: canvas,
                value: content,
                size,
                background: '#ffffff',
                foreground: '#000000',
                level: 'M'
            });

            canvas.style.display = 'block';
            $('locQrEmptyMsg').style.display = 'none';
            $('downloadLocQrBtn').style.display = 'inline-flex';
            lastCanvas = canvas;

            addToHistory('QR موقع', `${lat},${lng}`);
            showToast('تم إنشاء QR للموقع', 'success');
        });

        $('downloadLocQrBtn').onclick = () => {
            if (!lastCanvas) return;
            lastCanvas.toBlob(blob => {
                downloadBlob(blob, `location_qr_${Date.now()}.png`);
                showToast('تم التحميل', 'success');
            });
        };
    }
};

// ========== 11) فحص قابلية مسح QR ==========
ToolModules['qr-validator'] = {
    html() {
        return `
            <div class="upload-area" id="qrValidatorUploadArea">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>ارفع صورة QR للتحقق منها</h3>
                <button class="browse-btn" id="qrValidatorBrowseBtn">اختر صورة</button>
                <input type="file" id="qrValidatorFileInput" accept="image/*" hidden>
            </div>
            <div id="qrValidatorResult" class="result-box" style="display:none;">
                <div id="qrValidatorStatus" style="margin-bottom:0.8rem;font-weight:800;"></div>
                <p><strong>المحتوى المقروء:</strong></p>
                <textarea id="qrValidatorContent" class="form-control" rows="3" readonly></textarea>
                <div id="qrValidatorDetails" style="margin-top:0.8rem;font-size:0.85rem;color:var(--text-light);"></div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);

        function analyze(file) {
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

                    // إحصائيات التباين
                    let minLum = 255, maxLum = 0, totalLum = 0;
                    const data = imageData.data;
                    for (let i = 0; i < data.length; i += 4) {
                        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                        if (lum < minLum) minLum = lum;
                        if (lum > maxLum) maxLum = lum;
                        totalLum += lum;
                    }
                    const avgLum = totalLum / (data.length / 4);
                    const contrast = maxLum - minLum;

                    const code = jsQR(data, imageData.width, imageData.height);
                    $('qrValidatorResult').style.display = 'block';

                    if (code && code.data) {
                        $('qrValidatorStatus').innerHTML = '<span style="color:var(--green);"><i class="fas fa-check-circle"></i> QR قابل للمسح</span>';
                        $('qrValidatorContent').value = code.data;
                        addToHistory('فحص QR', 'قابل للمسح');
                        showToast('QR قابل للمسح', 'success');
                    } else {
                        $('qrValidatorStatus').innerHTML = '<span style="color:var(--red);"><i class="fas fa-times-circle"></i> غير قابل للمسح</span>';
                        $('qrValidatorContent').value = '';
                        showToast('QR غير قابل للمسح', 'error');
                    }

                    const suggestions = [];
                    if (contrast < 100) suggestions.push('التباين منخفض جداً — قد يساعد زيادة الفرق بين اللون الفاتح والغامق.');
                    if (avgLum < 80) suggestions.push('الصورة داكنة جداً — قد يساعد رفع السطوع.');
                    if (avgLum > 200) suggestions.push('الصورة فاتحة جداً — قد يساعد زيادة التشبع.');
                    if (img.width < 150 || img.height < 150) suggestions.push('أبعاد الصورة صغيرة — استخدم صورة أعلى دقة.');

                    $('qrValidatorDetails').innerHTML = `
                        <p>الأبعاد: ${img.width} × ${img.height} بكسل</p>
                        <p>التباين: ${Math.round(contrast)} / 255</p>
                        <p>متوسط الإضاءة: ${Math.round(avgLum)} / 255</p>
                        ${suggestions.length ? `<p style="margin-top:0.5rem;"><strong>اقتراحات:</strong></p><ul style="padding-right:1.2rem;list-style:disc;">${suggestions.map(s => `<li>${s}</li>`).join('')}</ul>` : ''}
                    `;
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        $('qrValidatorBrowseBtn').onclick = e => { e.stopPropagation(); $('qrValidatorFileInput').click(); };
        $('qrValidatorUploadArea').onclick = () => $('qrValidatorFileInput').click();
        $('qrValidatorFileInput').onchange = e => {
            const file = e.target.files[0];
            if (file) analyze(file);
        };
    }
};

// ========== 12) QR لحدث تقويم ==========
ToolModules['qr-event'] = {
    html() {
        return `
            <div class="form-group">
                <label>عنوان الحدث</label>
                <input type="text" id="eventTitle" class="form-control" placeholder="اجتماع فريق العمل">
            </div>
            <div class="form-group">
                <label>الموقع (اختياري)</label>
                <input type="text" id="eventLocation" class="form-control" placeholder="قاعة الاجتماعات">
            </div>
            <div class="form-group">
                <label>تاريخ ووقت البداية</label>
                <input type="datetime-local" id="eventStart" class="form-control">
            </div>
            <div class="form-group">
                <label>تاريخ ووقت النهاية</label>
                <input type="datetime-local" id="eventEnd" class="form-control">
            </div>
            <div class="form-group">
                <label>الوصف (اختياري)</label>
                <textarea id="eventDesc" class="form-control" rows="2"></textarea>
            </div>
            <div class="form-group">
                <label>الحجم: <span id="eventQrSizeValue">300</span></label>
                <input type="range" id="eventQrSize" min="150" max="500" value="300">
            </div>
            <div class="preview-area" id="eventQrPreviewArea">
                <canvas id="eventQrCanvas" style="max-width:100%;display:none;"></canvas>
                <div id="eventQrEmptyMsg" style="color:var(--text-light);">سيظهر الكود هنا</div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="generateEventQrBtn">إنشاء QR</button>
                <button class="btn btn-success" id="downloadEventQrBtn" style="display:none;">تحميل</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        let lastCanvas = null;

        $('eventQrSize').oninput = () => $('eventQrSizeValue').textContent = $('eventQrSize').value;

        function toIcsDate(val) {
            // datetime-local -> YYYYMMDDTHHMMSS
            if (!val) return '';
            return val.replace(/[-:]/g, '').replace('T', 'T') + '00';
        }

        $('generateEventQrBtn').onclick = () => showAdBeforeAction(() => {
            const title = $('eventTitle').value.trim();
            const start = $('eventStart').value;
            const end = $('eventEnd').value;
            if (!title) { showToast('أدخل عنوان الحدث', 'error'); return; }
            if (!start || !end) { showToast('أدخل تاريخ ووقت البداية والنهاية', 'error'); return; }

            const lines = [
                'BEGIN:VEVENT',
                `SUMMARY:${title}`,
                `DTSTART:${toIcsDate(start)}`,
                `DTEND:${toIcsDate(end)}`
            ];
            const loc = $('eventLocation').value.trim();
            const desc = $('eventDesc').value.trim();
            if (loc) lines.push(`LOCATION:${loc}`);
            if (desc) lines.push(`DESCRIPTION:${desc}`);
            lines.push('END:VEVENT');

            const content = lines.join('\n');
            const size = parseInt($('eventQrSize').value);
            const canvas = $('eventQrCanvas');
            canvas.width = size;
            canvas.height = size;

            new QRious({
                element: canvas,
                value: content,
                size,
                background: '#ffffff',
                foreground: '#000000',
                level: 'M'
            });

            canvas.style.display = 'block';
            $('eventQrEmptyMsg').style.display = 'none';
            $('downloadEventQrBtn').style.display = 'inline-flex';
            lastCanvas = canvas;

            addToHistory('QR حدث', title);
            showToast('تم إنشاء QR للحدث', 'success');
        });

        $('downloadEventQrBtn').onclick = () => {
            if (!lastCanvas) return;
            lastCanvas.toBlob(blob => {
                downloadBlob(blob, `event_qr_${Date.now()}.png`);
                showToast('تم التحميل', 'success');
            });
        };
    }
};
