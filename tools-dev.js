// ============================================================
// خدمات | tools-dev.js
// 18 أداة مطورين
// ============================================================

window.ToolModules = window.ToolModules || {};

// ========== 1) تنسيق JSON ==========
ToolModules['json-formatter'] = {
    html() {
        return `
            <div class="form-group">
                <label>JSON النص</label>
                <textarea id="jsonInput" class="form-control" placeholder='{"name": "example"}' rows="5"></textarea>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="formatJsonBtn">تنسيق</button>
                <button class="btn btn-info" id="minifyJsonBtn">تصغير</button>
                <button class="btn btn-accent" id="validateJsonBtn">تحقق</button>
            </div>
            <div id="jsonOutput" class="result-box" style="display:none;">
                <pre id="formattedJson" style="background:var(--white);color:var(--text);padding:1rem;border-radius:8px;overflow:auto;direction:ltr;text-align:left;"></pre>
            </div>
            <div id="jsonValidation" style="display:none;margin-top:1rem;"></div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        const parse = () => {
            try { return { ok: true, v: JSON.parse($('jsonInput').value) }; }
            catch (e) {
                $('jsonValidation').style.display = 'block';
                $('jsonValidation').innerHTML = `<div style="color:var(--red);font-weight:700;">خطأ: ${e.message}</div>`;
                $('jsonOutput').style.display = 'none';
                return { ok: false };
            }
        };
        $('formatJsonBtn').onclick = () => showAdBeforeAction(() => {
            const r = parse(); if (!r.ok) return;
            $('jsonValidation').style.display = 'none';
            $('formattedJson').textContent = JSON.stringify(r.v, null, 2);
            $('jsonOutput').style.display = 'block';
            addToHistory('تنسيق JSON', '');
            showToast('تم التنسيق', 'success');
        });
        $('minifyJsonBtn').onclick = () => showAdBeforeAction(() => {
            const r = parse(); if (!r.ok) return;
            $('jsonValidation').style.display = 'none';
            $('formattedJson').textContent = JSON.stringify(r.v);
            $('jsonOutput').style.display = 'block';
            showToast('تم التصغير', 'success');
        });
        $('validateJsonBtn').onclick = () => showAdBeforeAction(() => {
            const r = parse(); if (!r.ok) return;
            $('jsonValidation').innerHTML = `<div style="color:var(--green);font-weight:700;">✓ JSON صحيح</div>`;
            $('jsonValidation').style.display = 'block';
            showToast('JSON صحيح', 'success');
        });
    }
};

// ========== 2) JSON إلى Dart ==========
ToolModules['json-to-dart'] = {
    html() {
        return `
            <div class="form-group">
                <label>JSON</label>
                <textarea id="dartJsonInput" class="form-control" placeholder='{"name":"John","age":30}' rows="5"></textarea>
            </div>
            <div class="form-group">
                <label>اسم الـ Class</label>
                <input type="text" id="className" class="form-control" value="MyModel">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="convertToDartBtn">تحويل</button>
                <button class="btn btn-success" id="copyDartCodeBtn">نسخ</button>
            </div>
            <div id="dartOutput" class="result-box" style="display:none;">
                <pre id="dartCode" style="background:var(--dark);color:#e2e8f0;padding:1rem;border-radius:8px;overflow:auto;direction:ltr;text-align:left;font-size:0.85rem;"></pre>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        function toDart(json, cls) {
            let code = `class ${cls} {\n`;
            const obj = typeof json === 'string' ? JSON.parse(json) : json;
            for (const [k, v] of Object.entries(obj)) {
                let t = 'dynamic';
                if (typeof v === 'string') t = 'String?';
                else if (typeof v === 'number') t = 'num?';
                else if (typeof v === 'boolean') t = 'bool?';
                else if (Array.isArray(v)) t = 'List<dynamic>?';
                else if (typeof v === 'object' && v !== null) t = 'Map<String, dynamic>?';
                code += `  ${t} ${k};\n`;
            }
            code += `\n  ${cls}({`;
            for (const k of Object.keys(obj)) code += ` this.${k},`;
            code += `});\n\n  factory ${cls}.fromJson(Map<String,dynamic> json) {\n    return ${cls}(\n`;
            for (const k of Object.keys(obj)) code += `      ${k}: json['${k}'],\n`;
            code += `    );\n  }\n\n  Map<String,dynamic> toJson() {\n    return {\n`;
            for (const k of Object.keys(obj)) code += `      '${k}': ${k},\n`;
            code += `    };\n  }\n}\n`;
            return code;
        }
        $('convertToDartBtn').onclick = () => showAdBeforeAction(() => {
            try {
                const json = JSON.parse($('dartJsonInput').value);
                const cls = $('className').value.trim() || 'MyModel';
                $('dartCode').textContent = toDart(json, cls);
                $('dartOutput').style.display = 'block';
                addToHistory('JSON→Dart', cls);
                showToast('تم التحويل', 'success');
            } catch (e) { showToast('JSON غير صالح', 'error'); }
        });
        $('copyDartCodeBtn').onclick = () => {
            navigator.clipboard.writeText($('dartCode').textContent);
            showToast('تم النسخ', 'success');
        };
    }
};

// ========== 3) Base64 ==========
ToolModules['base64'] = {
    html() {
        return `
            <div class="form-group">
                <label>النص</label>
                <textarea id="base64Text" class="form-control" placeholder="أدخل النص..." rows="3"></textarea>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="encodeBase64Btn">تشفير</button>
                <button class="btn btn-info" id="decodeBase64Btn">فك تشفير</button>
            </div>
            <div id="base64Result" class="result-box" style="display:none;">
                <div class="form-group">
                    <label>النتيجة</label>
                    <textarea id="base64Output" class="form-control" rows="3" readonly></textarea>
                    <button class="btn btn-success" id="copyBase64Btn" style="margin-top:0.5rem;">نسخ</button>
                </div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        $('encodeBase64Btn').onclick = () => showAdBeforeAction(() => {
            $('base64Output').value = btoa(unescape(encodeURIComponent($('base64Text').value)));
            $('base64Result').style.display = 'block';
            showToast('تم التشفير', 'success');
        });
        $('decodeBase64Btn').onclick = () => showAdBeforeAction(() => {
            try {
                $('base64Output').value = decodeURIComponent(escape(atob($('base64Text').value)));
                $('base64Result').style.display = 'block';
                showToast('تم فك التشفير', 'success');
            } catch { showToast('النص غير صالح', 'error'); }
        });
        $('copyBase64Btn').onclick = () => {
            navigator.clipboard.writeText($('base64Output').value);
            showToast('تم النسخ', 'success');
        };
    }
};

// ========== 4) مولد كلمات المرور ==========
ToolModules['password-generator'] = {
    html() {
        return `
            <div class="form-group">
                <label>الطول: <span id="passwordLengthValue">12</span></label>
                <input type="range" id="passwordLength" min="6" max="32" value="12">
            </div>
            <div class="form-group"><label><input type="checkbox" id="useUppercase" checked> أحرف كبيرة</label></div>
            <div class="form-group"><label><input type="checkbox" id="useLowercase" checked> أحرف صغيرة</label></div>
            <div class="form-group"><label><input type="checkbox" id="useNumbers" checked> أرقام</label></div>
            <div class="form-group"><label><input type="checkbox" id="useSymbols" checked> رموز</label></div>
            <div class="actions">
                <button class="btn btn-primary" id="generatePasswordBtn">إنشاء</button>
                <button class="btn btn-success" id="copyPasswordBtn">نسخ</button>
            </div>
            <div id="passwordResult" class="result-box" style="display:none;">
                <input type="text" id="generatedPassword" class="form-control" readonly style="font-family:monospace;direction:ltr;text-align:center;font-size:1.1rem;">
                <div id="passwordStrength" style="margin-top:0.7rem;text-align:center;font-weight:800;"></div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const lower = 'abcdefghijklmnopqrstuvwxyz';
        const nums  = '0123456789';
        const syms  = '!@#$%^&*()_+-=[]{}|;:,.<>?';
        $('passwordLength').oninput = () => $('passwordLengthValue').textContent = $('passwordLength').value;
        function strength(pw) {
            let s = 0;
            if (pw.length >= 12) s++;
            if (/[A-Z]/.test(pw)) s++;
            if (/[a-z]/.test(pw)) s++;
            if (/[0-9]/.test(pw)) s++;
            if (/[^A-Za-z0-9]/.test(pw)) s++;
            if (s <= 2) return { t: 'ضعيفة', c: 'var(--red)' };
            if (s <= 3) return { t: 'متوسطة', c: 'var(--accent)' };
            return { t: 'قوية جداً', c: 'var(--green)' };
        }
        $('generatePasswordBtn').onclick = () => {
            let chars = '';
            if ($('useUppercase').checked) chars += upper;
            if ($('useLowercase').checked) chars += lower;
            if ($('useNumbers').checked) chars += nums;
            if ($('useSymbols').checked) chars += syms;
            if (!chars) return showToast('اختر نوعاً على الأقل', 'error');
            const len = parseInt($('passwordLength').value);
            let pw = '';
            for (let i = 0; i < len; i++) pw += chars[Math.floor(Math.random() * chars.length)];
            $('generatedPassword').value = pw;
            $('passwordResult').style.display = 'block';
            const st = strength(pw);
            $('passwordStrength').textContent = `القوة: ${st.t}`;
            $('passwordStrength').style.color = st.c;
            addToHistory('كلمة مرور', `${len} حرف`);
            showToast('تم الإنشاء', 'success');
        };
        $('copyPasswordBtn').onclick = () => {
            const pw = $('generatedPassword').value;
            if (!pw) return showToast('أنشئ أولاً', 'error');
            navigator.clipboard.writeText(pw);
            showToast('تم النسخ', 'success');
        };
    }
};

// ========== 5) مولد UUID ==========
ToolModules['uuid-generator'] = {
    html() {
        return `
            <div class="form-group">
                <label>العدد</label>
                <input type="number" id="uuidCount" class="form-control" value="1" min="1" max="100">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="generateUuidBtn">إنشاء</button>
                <button class="btn btn-success" id="copyUuidBtn">نسخ الكل</button>
            </div>
            <div id="uuidResult" class="result-box" style="display:none;">
                <pre id="uuidList" style="background:var(--white);padding:1rem;border-radius:8px;direction:ltr;text-align:left;overflow:auto;font-family:monospace;"></pre>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        const gen = () => crypto.randomUUID ? crypto.randomUUID()
            : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
                const r = Math.random() * 16 | 0;
                return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
            });
        $('generateUuidBtn').onclick = () => {
            const n = Math.min(100, Math.max(1, parseInt($('uuidCount').value) || 1));
            $('uuidList').textContent = Array.from({ length: n }, gen).join('\n');
            $('uuidResult').style.display = 'block';
            showToast(`تم إنشاء ${n} UUID`, 'success');
        };
        $('copyUuidBtn').onclick = () => {
            const t = $('uuidList').textContent;
            if (!t) return showToast('أنشئ أولاً', 'error');
            navigator.clipboard.writeText(t);
            showToast('تم النسخ', 'success');
        };
    }
};

// ========== 6) محول الألوان ==========
ToolModules['color-converter'] = {
    html() {
        return `
            <div class="form-group">
                <label>اللون (HEX / RGB)</label>
                <input type="text" id="colorInput" class="form-control" placeholder="#FF5733 أو rgb(255,87,51)" style="direction:ltr;text-align:center;">
            </div>
            <div class="actions"><button class="btn btn-primary" id="convertColorBtn">تحويل</button></div>
            <div id="colorResult" class="preview-area" style="display:none;">
                <div id="colorPreview" style="width:100px;height:100px;border-radius:12px;margin:0 auto 1rem;"></div>
                <p><strong>HEX:</strong> <span id="hexResult"></span></p>
                <p><strong>RGB:</strong> <span id="rgbResult"></span></p>
                <p><strong>HSL:</strong> <span id="hslResult"></span></p>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        function hexToRgb(hex) {
            hex = hex.replace('#', '');
            if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
            const n = parseInt(hex, 16);
            return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
        }
        function rgbToHsl(r, g, b) {
            r /= 255; g /= 255; b /= 255;
            const max = Math.max(r, g, b), min = Math.min(r, g, b);
            let h, s, l = (max + min) / 2;
            if (max === min) h = s = 0;
            else {
                const d = max - min;
                s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
                switch (max) {
                    case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                    case g: h = (b - r) / d + 2; break;
                    case b: h = (r - g) / d + 4; break;
                }
                h /= 6;
            }
            return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
        }
        $('convertColorBtn').onclick = () => {
            const input = $('colorInput').value.trim();
            let rgb;
            if (input.startsWith('#')) rgb = hexToRgb(input);
            else if (input.startsWith('rgb')) {
                const m = input.match(/\d+/g);
                if (!m || m.length < 3) return showToast('صيغة RGB غير صحيحة', 'error');
                rgb = { r: +m[0], g: +m[1], b: +m[2] };
            } else return showToast('أدخل HEX أو RGB', 'error');
            const { r, g, b } = rgb;
            const hex = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
            const hsl = rgbToHsl(r, g, b);
            $('colorPreview').style.background = hex;
            $('hexResult').textContent = hex;
            $('rgbResult').textContent = `rgb(${r}, ${g}, ${b})`;
            $('hslResult').textContent = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
            $('colorResult').style.display = 'block';
            showToast('تم التحويل', 'success');
        };
    }
};

// ========== 7) تشفير URL ==========
ToolModules['url-encode'] = {
    html() {
        return `
            <div class="form-group">
                <label>الرابط / النص</label>
                <textarea id="urlInput" class="form-control" rows="3"></textarea>
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="encodeUrlBtn">تشفير</button>
                <button class="btn btn-info" id="decodeUrlBtn">فك تشفير</button>
            </div>
            <div id="urlResult" class="result-box" style="display:none;">
                <textarea id="urlOutput" class="form-control" rows="3" readonly></textarea>
                <button class="btn btn-success" id="copyUrlBtn" style="margin-top:0.5rem;">نسخ</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        $('encodeUrlBtn').onclick = () => showAdBeforeAction(() => {
            $('urlOutput').value = encodeURIComponent($('urlInput').value);
            $('urlResult').style.display = 'block';
            showToast('تم التشفير', 'success');
        });
        $('decodeUrlBtn').onclick = () => showAdBeforeAction(() => {
            try {
                $('urlOutput').value = decodeURIComponent($('urlInput').value);
                $('urlResult').style.display = 'block';
                showToast('تم فك التشفير', 'success');
            } catch { showToast('النص غير صالح', 'error'); }
        });
        $('copyUrlBtn').onclick = () => {
            navigator.clipboard.writeText($('urlOutput').value);
            showToast('تم النسخ', 'success');
        };
    }
};

// ========== 8) اختبار Regex ==========
ToolModules['regex-tester'] = {
    html() {
        return `
            <div class="form-group">
                <label>النمط (Regex)</label>
                <input type="text" id="regexPattern" class="form-control" placeholder="[a-z]+" style="direction:ltr;text-align:left;">
            </div>
            <div class="form-group">
                <label>النص</label>
                <textarea id="regexText" class="form-control" rows="4"></textarea>
            </div>
            <div class="form-group"><label><input type="checkbox" id="regexGlobal"> البحث العام</label></div>
            <div class="actions"><button class="btn btn-primary" id="testRegexBtn">اختبار</button></div>
            <div id="regexResult" class="result-box" style="display:none;">
                <pre id="regexMatches" style="background:var(--white);padding:1rem;border-radius:8px;overflow:auto;direction:ltr;text-align:left;"></pre>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        $('testRegexBtn').onclick = () => {
            const p = $('regexPattern').value;
            if (!p) return showToast('أدخل النمط', 'error');
            try {
                const re = new RegExp(p, $('regexGlobal').checked ? 'g' : '');
                const text = $('regexText').value;
                const matches = [];
                let m;
                if ($('regexGlobal').checked) {
                    while ((m = re.exec(text)) !== null) {
                        matches.push(m[0]);
                        if (m.index === re.lastIndex) re.lastIndex++;
                    }
                } else {
                    m = re.exec(text);
                    if (m) matches.push(m[0]);
                }
                $('regexMatches').textContent = matches.length
                    ? `عدد المطابقات: ${matches.length}\n\n${matches.join('\n')}`
                    : 'لا توجد مطابقات';
                $('regexResult').style.display = 'block';
                showToast(`عدد المطابقات: ${matches.length}`, 'success');
            } catch (e) { showToast('Regex غير صالح: ' + e.message, 'error'); }
        };
    }
};

// ========== 9) تحويل النص إلى صوت (TTS) ==========
ToolModules['text-to-speech'] = {
    html() {
        return `
            <div class="form-group">
                <label>النص المراد تحويله</label>
                <textarea id="ttsText" class="form-control" rows="4">مرحباً بك في منصة خدمات</textarea>
            </div>
            <div class="form-group">
                <label>الصوت</label>
                <select id="ttsVoice" class="form-control"></select>
            </div>
            <div class="form-group">
                <label>السرعة: <span id="ttsRateValue">1</span></label>
                <input type="range" id="ttsRate" min="0.5" max="2" step="0.1" value="1">
            </div>
            <div class="form-group">
                <label>النغمة: <span id="ttsPitchValue">1</span></label>
                <input type="range" id="ttsPitch" min="0" max="2" step="0.1" value="1">
            </div>
            <div class="actions">
                <button class="btn btn-primary" id="ttsSpeakBtn"><i class="fas fa-volume-up"></i> نطق</button>
                <button class="btn btn-danger" id="ttsStopBtn"><i class="fas fa-stop"></i> إيقاف</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        const synth = window.speechSynthesis;
        let voices = [];
        const load = () => {
            voices = synth.getVoices();
            $('ttsVoice').innerHTML = voices.map((v, i) =>
                `<option value="${i}">${v.name} (${v.lang})</option>`).join('');
            const ar = voices.findIndex(v => v.lang.startsWith('ar'));
            if (ar >= 0) $('ttsVoice').value = ar;
        };
        load();
        if (synth.onvoiceschanged !== undefined) synth.onvoiceschanged = load;
        $('ttsRate').oninput = () => $('ttsRateValue').textContent = $('ttsRate').value;
        $('ttsPitch').oninput = () => $('ttsPitchValue').textContent = $('ttsPitch').value;
        $('ttsSpeakBtn').onclick = () => {
            const text = $('ttsText').value.trim();
            if (!text) return showToast('أدخل نصاً', 'error');
            synth.cancel();
            const u = new SpeechSynthesisUtterance(text);
            const i = parseInt($('ttsVoice').value);
            if (voices[i]) u.voice = voices[i];
            u.rate = parseFloat($('ttsRate').value);
            u.pitch = parseFloat($('ttsPitch').value);
            u.lang = voices[i]?.lang || 'ar-SA';
            synth.speak(u);
            showToast('جاري النطق...', 'info');
        };
        $('ttsStopBtn').onclick = () => { synth.cancel(); showToast('تم الإيقاف', 'info'); };
    }
};

// ========== 10) مولّد لوحة ألوان ==========
ToolModules['color-palette'] = {
    html() {
        return `
            <div class="form-group">
                <label>اللون الأساسي</label>
                <input type="color" id="paletteBase" class="form-control" value="#1e5eff" style="height:60px;cursor:pointer;">
            </div>
            <div class="actions"><button class="btn btn-primary" id="generatePaletteBtn">توليد لوحة</button></div>
            <div id="paletteResult" style="display:none;margin-top:1.5rem;"></div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        function hexToHsl(hex) {
            let r = parseInt(hex.slice(1, 3), 16) / 255;
            let g = parseInt(hex.slice(3, 5), 16) / 255;
            let b = parseInt(hex.slice(5, 7), 16) / 255;
            const max = Math.max(r, g, b), min = Math.min(r, g, b);
            let h, s, l = (max + min) / 2;
            if (max === min) h = s = 0;
            else {
                const d = max - min;
                s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
                switch (max) {
                    case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                    case g: h = (b - r) / d + 2; break;
                    case b: h = (r - g) / d + 4; break;
                }
                h /= 6;
            }
            return { h: h * 360, s: s * 100, l: l * 100 };
        }
        function hslToHex(h, s, l) {
            h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
            const c = (1 - Math.abs(2 * l - 1)) * s;
            const x = c * (1 - Math.abs((h / 60) % 2 - 1));
            const m = l - c / 2;
            let r = 0, g = 0, b = 0;
            if (h < 60) { r = c; g = x; }
            else if (h < 120) { r = x; g = c; }
            else if (h < 180) { g = c; b = x; }
            else if (h < 240) { g = x; b = c; }
            else if (h < 300) { r = x; b = c; }
            else { r = c; b = x; }
            const hx = v => Math.round((v + m) * 255).toString(16).padStart(2, '0');
            return `#${hx(r)}${hx(g)}${hx(b)}`;
        }
        $('generatePaletteBtn').onclick = () => showAdBeforeAction(() => {
            const base = $('paletteBase').value;
            const { h, s, l } = hexToHsl(base);
            const p = [
                { n: 'الأساسي', c: base },
                { n: 'مكمّل', c: hslToHex(h + 180, s, l) },
                { n: 'متماثل 1', c: hslToHex(h + 30, s, l) },
                { n: 'متماثل 2', c: hslToHex(h - 30, s, l) },
                { n: 'أفتح', c: hslToHex(h, s, Math.min(90, l + 25)) },
                { n: 'أغمق', c: hslToHex(h, s, Math.max(10, l - 25)) }
            ];
            $('paletteResult').innerHTML = `
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:1rem;">
                    ${p.map(x => `
                        <div style="text-align:center;">
                            <div style="width:100%;height:90px;background:${x.c};border-radius:12px;box-shadow:var(--shadow-sm);margin-bottom:0.5rem;"></div>
                            <strong style="font-size:0.85rem;">${x.n}</strong><br>
                            <code style="font-size:0.8rem;color:var(--text-light);direction:ltr;">${x.c}</code>
                        </div>
                    `).join('')}
                </div>
            `;
            $('paletteResult').style.display = 'block';
            addToHistory('لوحة ألوان', base);
            showToast('تم التوليد', 'success');
        });
    }
};

// ========== 11) آلة حاسبة ==========
ToolModules['calculator'] = {
    html() {
        return `
            <div class="form-group">
                <input type="text" id="calcDisplay" class="form-control" readonly style="font-size:1.8rem;text-align:left;direction:ltr;height:70px;font-weight:800;">
            </div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0.5rem;">
                <button class="btn btn-danger" data-calc="C">C</button>
                <button class="btn btn-info" data-calc="DEL">⌫</button>
                <button class="btn btn-info" data-calc="%">%</button>
                <button class="btn btn-primary" data-calc="/">÷</button>
                <button class="btn btn-primary" data-calc="7">7</button>
                <button class="btn btn-primary" data-calc="8">8</button>
                <button class="btn btn-primary" data-calc="9">9</button>
                <button class="btn btn-primary" data-calc="*">×</button>
                <button class="btn btn-primary" data-calc="4">4</button>
                <button class="btn btn-primary" data-calc="5">5</button>
                <button class="btn btn-primary" data-calc="6">6</button>
                <button class="btn btn-primary" data-calc="-">−</button>
                <button class="btn btn-primary" data-calc="1">1</button>
                <button class="btn btn-primary" data-calc="2">2</button>
                <button class="btn btn-primary" data-calc="3">3</button>
                <button class="btn btn-primary" data-calc="+">+</button>
                <button class="btn btn-primary" data-calc="0">0</button>
                <button class="btn btn-primary" data-calc=".">.</button>
                <button class="btn btn-success" data-calc="=" style="grid-column:span 2;">=</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        let expr = '';
        $('calcDisplay').value = '0';
        document.querySelectorAll('[data-calc]').forEach(btn => {
            btn.onclick = () => {
                const v = btn.dataset.calc;
                if (v === 'C') { expr = ''; $('calcDisplay').value = '0'; }
                else if (v === 'DEL') { expr = expr.slice(0, -1); $('calcDisplay').value = expr || '0'; }
                else if (v === '=') {
                    try {
                        const r = Function('"use strict";return (' + expr + ')')();
                        $('calcDisplay').value = r;
                        expr = String(r);
                        addToHistory('آلة حاسبة', r);
                    } catch { $('calcDisplay').value = 'خطأ'; expr = ''; }
                } else {
                    expr += v;
                    $('calcDisplay').value = expr;
                }
            };
        });
    }
};

// ========== 12) تحويل وحدات القياس ==========
ToolModules['unit-converter'] = {
    html() {
        return `
            <div class="form-group">
                <label>الفئة</label>
                <select id="unitCategory" class="form-control">
                    <option value="length">الطول</option>
                    <option value="weight">الوزن</option>
                    <option value="temp">الحرارة</option>
                    <option value="area">المساحة</option>
                    <option value="volume">الحجم</option>
                </select>
            </div>
            <div class="form-group">
                <label>القيمة</label>
                <input type="number" id="unitValue" class="form-control" value="1">
            </div>
            <div class="form-group">
                <label>من</label>
                <select id="unitFrom" class="form-control"></select>
            </div>
            <div class="form-group">
                <label>إلى</label>
                <select id="unitTo" class="form-control"></select>
            </div>
            <div class="actions"><button class="btn btn-primary" id="convertUnitBtn">تحويل</button></div>
            <div id="unitResult" class="result-box" style="display:none;">
                <div id="unitResultText" style="text-align:center;font-size:1.3rem;font-weight:800;"></div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        const units = {
            length: { 'متر':1, 'كيلومتر':1000, 'سنتيمتر':0.01, 'مليمتر':0.001, 'ميل':1609.34, 'ياردة':0.9144, 'قدم':0.3048, 'بوصة':0.0254 },
            weight: { 'كيلوجرام':1, 'جرام':0.001, 'مليجرام':0.000001, 'طن':1000, 'رطل':0.453592, 'أونصة':0.0283495 },
            temp: { 'مئوية':'C', 'فهرنهايت':'F', 'كلفن':'K' },
            area: { 'متر مربع':1, 'كيلومتر مربع':1e6, 'سنتيمتر مربع':0.0001, 'هكتار':10000, 'فدان':4046.86, 'قدم مربع':0.092903 },
            volume: { 'لتر':1, 'مليلتر':0.001, 'متر مكعب':1000, 'جالون':3.78541, 'كوب':0.236588 }
        };
        function load() {
            const list = Object.keys(units[$('unitCategory').value]);
            $('unitFrom').innerHTML = list.map(u => `<option>${u}</option>`).join('');
            $('unitTo').innerHTML = list.map(u => `<option>${u}</option>`).join('');
            if (list.length > 1) $('unitTo').value = list[1];
        }
        $('unitCategory').onchange = load;
        load();
        $('convertUnitBtn').onclick = () => {
            const cat = $('unitCategory').value;
            const val = parseFloat($('unitValue').value);
            const from = $('unitFrom').value, to = $('unitTo').value;
            if (isNaN(val)) return showToast('أدخل قيمة صحيحة', 'error');
            let result;
            if (cat === 'temp') {
                let c;
                if (from === 'مئوية') c = val;
                else if (from === 'فهرنهايت') c = (val - 32) * 5 / 9;
                else c = val - 273.15;
                if (to === 'مئوية') result = c;
                else if (to === 'فهرنهايت') result = c * 9 / 5 + 32;
                else result = c + 273.15;
            } else {
                result = val * units[cat][from] / units[cat][to];
            }
            const formatted = Math.abs(result) < 0.001 ? result.toExponential(4) : parseFloat(result.toFixed(6));
            $('unitResultText').textContent = `${val} ${from} = ${formatted} ${to}`;
            $('unitResult').style.display = 'block';
            addToHistory('تحويل وحدات', `${val} ${from}`);
            showToast('تم التحويل', 'success');
        };
    }
};

// ========== 13) مولّد Hash ==========
ToolModules['hash-generator'] = {
    html() {
        return `
            <div class="form-group">
                <label>النص</label>
                <textarea id="hashInput" class="form-control" rows="3" placeholder="أدخل النص..."></textarea>
            </div>
            <div class="form-group">
                <label>الخوارزمية</label>
                <select id="hashAlgo" class="form-control">
                    <option value="SHA-256">SHA-256</option>
                    <option value="SHA-1">SHA-1</option>
                    <option value="SHA-512">SHA-512</option>
                </select>
            </div>
            <div class="actions"><button class="btn btn-primary" id="generateHashBtn">توليد Hash</button></div>
            <div id="hashResult" class="result-box" style="display:none;">
                <div class="form-group">
                    <label>النتيجة</label>
                    <textarea id="hashOutput" class="form-control" rows="2" readonly style="font-family:monospace;direction:ltr;text-align:left;"></textarea>
                    <button class="btn btn-success" id="copyHashBtn" style="margin-top:0.5rem;">نسخ</button>
                </div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        $('generateHashBtn').onclick = () => showAdBeforeAction(async () => {
            const text = $('hashInput').value;
            if (!text) return showToast('أدخل نصاً', 'error');
            const algo = $('hashAlgo').value;
            try {
                const buf = new TextEncoder().encode(text);
                const hashBuf = await crypto.subtle.digest(algo, buf);
                const hash = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
                $('hashOutput').value = hash;
                $('hashResult').style.display = 'block';
                addToHistory('Hash', algo);
                showToast('تم التوليد', 'success');
            } catch (e) { showToast('فشل التوليد: ' + e.message, 'error'); }
        });
        $('copyHashBtn').onclick = () => {
            navigator.clipboard.writeText($('hashOutput').value);
            showToast('تم النسخ', 'success');
        };
    }
};

// ========== 14) مقارنة نصوص (Diff) ==========
ToolModules['text-diff'] = {
    html() {
        return `
            <div class="form-group"><label>النص الأول</label>
                <textarea id="diffA" class="form-control" rows="5"></textarea>
            </div>
            <div class="form-group"><label>النص الثاني</label>
                <textarea id="diffB" class="form-control" rows="5"></textarea>
            </div>
            <div class="actions"><button class="btn btn-primary" id="compareDiffBtn">مقارنة</button></div>
            <div id="diffResult" class="result-box" style="display:none;">
                <div id="diffOutput" style="font-family:monospace;direction:ltr;text-align:left;white-space:pre-wrap;"></div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        $('compareDiffBtn').onclick = () => {
            const a = $('diffA').value;
            const b = $('diffB').value;
            const linesA = a.split('\n');
            const linesB = b.split('\n');
            const max = Math.max(linesA.length, linesB.length);
            let html = '';
            let changes = 0;

            for (let i = 0; i < max; i++) {
                const la = linesA[i] ?? '';
                const lb = linesB[i] ?? '';
                if (la === lb) {
                    html += `<div style="padding:2px 6px;">${escapeHtml(la) || '&nbsp;'}</div>`;
                } else {
                    changes++;
                    if (la) html += `<div style="background:#ffe5e5;color:#b91c1c;padding:2px 6px;">- ${escapeHtml(la)}</div>`;
                    if (lb) html += `<div style="background:#e5f8e5;color:#166534;padding:2px 6px;">+ ${escapeHtml(lb)}</div>`;
                }
            }
            $('diffOutput').innerHTML = html || '<div>النصوص متطابقة تماماً</div>';
            $('diffResult').style.display = 'block';
            addToHistory('مقارنة نصوص', `${changes} فرق`);
            showToast(changes ? `عدد الفروقات: ${changes}` : 'النصوص متطابقة', 'success');
        };
        function escapeHtml(s) {
            return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }
    }
};

// ========== 15) مولّد Lorem Ipsum ==========
ToolModules['lorem-ipsum'] = {
    html() {
        return `
            <div class="form-group"><label>عدد الفقرات</label>
                <input type="number" id="loremCount" class="form-control" value="3" min="1" max="20">
            </div>
            <div class="form-group"><label>نوع النص</label>
                <select id="loremType" class="form-control">
                    <option value="lorem">Lorem Ipsum (لاتيني)</option>
                    <option value="arabic">نص عربي</option>
                </select>
            </div>
            <div class="actions"><button class="btn btn-primary" id="generateLoremBtn">توليد</button></div>
            <div id="loremResult" class="result-box" style="display:none;">
                <div id="loremOutput" style="line-height:1.8;padding:0.5rem;"></div>
                <button class="btn btn-success" id="copyLoremBtn" style="margin-top:0.7rem;">نسخ</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        const loremWords = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua'.split(' ');
        const arabicWords = 'هذا نص تجريبي يُستخدم للعرض والتصميم وهو لا يحمل معنى محدداً ويُستعمل في النماذج والعروض التجريبية'.split(' ');

        function makeParagraph(words) {
            const len = 30 + Math.floor(Math.random() * 30);
            const out = [];
            for (let i = 0; i < len; i++) out.push(words[Math.floor(Math.random() * words.length)]);
            return out.join(' ') + '.';
        }

        $('generateLoremBtn').onclick = () => {
            const count = Math.min(20, Math.max(1, parseInt($('loremCount').value) || 3));
            const type = $('loremType').value;
            const words = type === 'arabic' ? arabicWords : loremWords;
            const paragraphs = Array.from({ length: count }, () => makeParagraph(words));
            $('loremOutput').innerHTML = paragraphs.map(p => `<p style="margin-bottom:0.8rem;">${p}</p>`).join('');
            $('loremResult').style.display = 'block';
            addToHistory('Lorem Ipsum', `${count} فقرة`);
            showToast('تم التوليد', 'success');
        };
        $('copyLoremBtn').onclick = () => {
            navigator.clipboard.writeText($('loremOutput').innerText);
            showToast('تم النسخ', 'success');
        };
    }
};

// ========== 16) الأرقام إلى كلمات ==========
ToolModules['number-to-words'] = {
    html() {
        return `
            <div class="form-group"><label>الرقم</label>
                <input type="number" id="numInput" class="form-control" placeholder="1234">
            </div>
            <div class="actions"><button class="btn btn-primary" id="convertNumBtn">تحويل</button></div>
            <div id="numResult" class="result-box" style="display:none;">
                <div id="numOutput" style="text-align:center;font-size:1.3rem;font-weight:800;"></div>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        const ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة',
                      'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر',
                      'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
        const tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
        const hundreds = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];

        function toWords(n) {
            if (n === 0) return 'صفر';
            if (n < 0) return 'سالب ' + toWords(-n);
            if (n < 20) return ones[n];
            if (n < 100) {
                const t = Math.floor(n / 10), o = n % 10;
                return o ? `${ones[o]} و${tens[t]}` : tens[t];
            }
            if (n < 1000) {
                const h = Math.floor(n / 100), r = n % 100;
                return r ? `${hundreds[h]} و${toWords(r)}` : hundreds[h];
            }
            if (n < 1000000) {
                const th = Math.floor(n / 1000), r = n % 1000;
                let thWord = '';
                if (th === 1) thWord = 'ألف';
                else if (th === 2) thWord = 'ألفان';
                else if (th < 11) thWord = `${ones[th]} آلاف`;
                else thWord = `${toWords(th)} ألف`;
                return r ? `${thWord} و${toWords(r)}` : thWord;
            }
            const m = Math.floor(n / 1000000), r = n % 1000000;
            let mWord = m === 1 ? 'مليون' : m === 2 ? 'مليونان' : `${toWords(m)} مليون`;
            return r ? `${mWord} و${toWords(r)}` : mWord;
        }

        $('convertNumBtn').onclick = () => {
            const v = parseInt($('numInput').value);
            if (isNaN(v)) return showToast('أدخل رقماً صحيحاً', 'error');
            $('numOutput').textContent = toWords(v);
            $('numResult').style.display = 'block';
            addToHistory('أرقام→كلمات', v);
            showToast('تم التحويل', 'success');
        };
    }
};

// ========== 17) مولّد أسماء عشوائية ==========
ToolModules['random-name'] = {
    html() {
        return `
            <div class="form-group"><label>عدد الأسماء</label>
                <input type="number" id="nameCount" class="form-control" value="5" min="1" max="50">
            </div>
            <div class="form-group"><label>النوع</label>
                <select id="nameType" class="form-control">
                    <option value="arabic">أسماء عربية</option>
                    <option value="english">أسماء إنجليزية</option>
                </select>
            </div>
            <div class="actions"><button class="btn btn-primary" id="generateNameBtn">توليد</button></div>
            <div id="nameResult" class="result-box" style="display:none;">
                <div id="nameOutput" style="line-height:2;"></div>
                <button class="btn btn-success" id="copyNameBtn" style="margin-top:0.5rem;">نسخ</button>
            </div>
        `;
    },
    init() {
        const $ = id => document.getElementById(id);
        const arabic = ['أحمد','محمد','علي','حسن','خالد','عمر','سعيد','يوسف','إبراهيم','مصطفى','فاطمة','عائشة','مريم','زينب','سارة','نور','ليلى','هدى','رنا','دانا','كريم','طارق','سامي','رامي','نادر'];
        const english = ['John','Michael','David','James','Robert','William','Richard','Joseph','Thomas','Charles','Mary','Patricia','Jennifer','Linda','Elizabeth','Barbara','Susan','Jessica','Sarah','Karen','Daniel','Matthew','Anthony','Mark','Steven'];

        $('generateNameBtn').onclick = () => {
            const count = Math.min(50, Math.max(1, parseInt($('nameCount').value) || 5));
            const list = $('nameType').value === 'arabic' ? arabic : english;
            const names = Array.from({ length: count }, () => list[Math.floor(Math.random() * list.length)]);
            $('nameOutput').innerHTML = names.map((n, i) =>
                `<div style="padding:0.3rem 0;border-bottom:1px solid var(--gray-light);">${i + 1}. ${n}</div>`).join('');
            $('nameResult').style.display = 'block';
            addToHistory('أسماء عشوائية', `${count} اسم`);
            showToast('تم التوليد', 'success');
        };
        $('copyNameBtn').onclick = () => {
            navigator.clipboard.writeText($('nameOutput').innerText);
            showToast('تم النسخ', 'success');
        };
    }
};

// ========== 18) تحويل Markdown إلى HTML (اختياري - بسيط) ==========
ToolModules['random-name'] = ToolModules['random-name'] || ToolModules['random-name'];