// ==========================================
// ตัวแปรสถานะระบบ (Global States)
// ==========================================
let currentExpr = '';
let isDeg = true;       // สถานะมุม (true = deg, false = rad)
let is2nd = false;      // สถานะปุ่ม 2nd
let isStepOn = false;   // สถานะปุ่มแสดงวิธีคิด
let calcHistory = [];   // ตัวแปรเก็บประวัติ

// ==========================================
// 1. ระบบจัดการการป้อนข้อมูล (Input Handling)
// ==========================================

// ป้อนตัวเลขและตัวอักษรทั่วไป (0-9, ., (, ), π, e)
function inputChar(char) {
    currentExpr += char;
    updateDisplay();
}

// ป้อนตัวดำเนินการ (+, -, ×, ÷, %, ^)
function inputOp(op) {
    if (currentExpr === '' && op !== '-') return;
    currentExpr += op;
    updateDisplay();
}

// ป้อนฟังก์ชัน (sin, cos, tan, lg, ln)
function inputFunc(funcStr) {
    currentExpr += funcStr;
    updateDisplay();
}

// ป้อนรากที่สอง (√x)
function inputSqrt() {
    currentExpr += '√(';
    updateDisplay();
}

// ป้อนแฟกทอเรียล (x!)
function inputFactorial() {
    if (currentExpr !== '') {
        currentExpr += '!';
        updateDisplay();
    }
}

// ป้อนส่วนกลับ (1/x)
function inputReciprocal() {
    if (currentExpr !== '') {
        currentExpr = `1/(${currentExpr})`;
        updateDisplay();
    }
}

// ลบตัวอักษรล่าสุด (Backspace)
function deleteLast() {
    currentExpr = currentExpr.slice(0, -1);
    updateDisplay();
}

// ล้างหน้าจอทั้งหมด (AC)
function clearAll() {
    currentExpr = '';
    const exprEl = document.getElementById('calc-expression');
    if (exprEl) exprEl.innerText = '';
    
    const stepEl = document.getElementById('step-content');
    if (stepEl) stepEl.innerHTML = '-';
    
    updateDisplay();
}

// อัปเดตหน้าจอแสดงผล
function updateDisplay() {
    const display = document.getElementById('calc-display');
    if (display) {
        display.innerText = currentExpr || '0';
    }
}

// สลับโหมด deg / rad
function toggleDegRad() {
    isDeg = !isDeg;
    const btn = document.getElementById('deg-btn');
    if (btn) {
        btn.innerText = isDeg ? 'deg' : 'rad';
    }
}

// สลับโหมด 2nd
function toggle2nd() {
    is2nd = !is2nd;
    // สามารถเพิ่มความสามารถเปลี่ยนปุ่ม sin->asin, cos->acos ได้ตรงนี้
}

// ==========================================
// 2. ฟังก์ชันคำนวณหลัก (Main Calculation Logic)
// ==========================================

// ฟังก์ชันคำนวณ แฟกทอเรียล (n!)
function factorial(n) {
    if (n < 0) return NaN;
    if (n === 0 || n === 1) return 1;
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
}

function calculateResult() {
    if (!currentExpr) return;
    
    try {
        let rawExpr = currentExpr;
        let parsed = currentExpr;

        // 1. แปลงเครื่องหมายคำนวณพื้นฐาน
        parsed = parsed
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/%/g, '/100');

        // 2. แปลงค่าคงที่ (Constants)
        parsed = parsed
            .replace(/π/g, 'Math.PI')
            .replace(/\be\b/g, 'Math.E');

        // 3. แปลงเลขยกกำลัง (x^y)
        parsed = parsed.replace(/\^/g, '**');

        // 4. แปลงสัญลักษณ์รากที่สอง (√) และ sqrt ให้เป็น Math.sqrt
        parsed = parsed
            .replace(/√\(/g, 'Math.sqrt(')
            .replace(/√(\d+(\.\d+)?)/g, 'Math.sqrt($1)')
            .replace(/\bsqrt\(/g, 'Math.sqrt(');

        // 5. แปลง Logarithm (lg = log10, ln = log ฐาน e, log)
        parsed = parsed
            .replace(/\blg\(/g, 'Math.log10(')
            .replace(/\blog\(/g, 'Math.log10(')
            .replace(/\bln\(/g, 'Math.log(');

        // 6. แปลง ตรีโกณมิติ (sin, cos, tan) ให้รองรับ deg / rad
        if (isDeg) {
            parsed = parsed
                .replace(/\bsin\(([^)]+)\)/g, 'Math.sin(($1) * Math.PI / 180)')
                .replace(/\bcos\(([^)]+)\)/g, 'Math.cos(($1) * Math.PI / 180)')
                .replace(/\btan\(([^)]+)\)/g, 'Math.tan(($1) * Math.PI / 180)');
        } else {
            parsed = parsed
                .replace(/\bsin\(/g, 'Math.sin(')
                .replace(/\bcos\(/g, 'Math.cos(')
                .replace(/\btan\(/g, 'Math.tan(');
        }

        // 7. แปลง Factorial (เช่น 5! -> factorial(5))
        parsed = parsed.replace(/(\d+)!/g, 'factorial($1)');

        // คำนวณผลลัพธ์ผ่าน Function Constructor (ปลอดภัยกว่า eval ทั่วไป)
        let calcFunc = new Function('factorial', `return ${parsed};`);
        let res = calcFunc(factorial);

        // จัดการความถูกต้องของทศนิยม (Precision Correction)
        if (typeof res === 'number' && !Number.isInteger(res)) {
            res = parseFloat(res.toFixed(10));
        }

        // แสดงสมการเดิมบนแถบเล็ก
        const exprEl = document.getElementById('calc-expression');
        if (exprEl) exprEl.innerText = rawExpr + ' =';

        // บันทึกประวัติ
        addHistory(rawExpr, res);

        // อัปเดตการแสดงวิธีคิด (Step-by-Step)
        if (isStepOn) {
            const stepEl = document.getElementById('step-content');
            if (stepEl) {
                stepEl.innerHTML = 
                    `1. สมการ: <code>${rawExpr}</code><br>` +
                    `2. รูปแบบแปลงคำนวณ: <code>${parsed}</code><br>` +
                    `3. คำนวณได้ผลลัพธ์ = <strong>${res}</strong>`;
            }
        }

        // นำผลลัพธ์ขึ้นจอหลัก
        currentExpr = res.toString();
        updateDisplay();

    } catch (e) {
        console.error("Calculation Error:", e);
        const display = document.getElementById('calc-display');
        if (display) display.innerText = 'Error';
    }
}

// ==========================================
// 3. ระบบสลับหน้า & เครื่องมือเสริม (Nav & Tools)
// ==========================================

// สลับหน้าหลัก (Top Nav)
function switchPage(pageId) {
    document.querySelectorAll('.page-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));

    const targetPage = document.getElementById(pageId);
    if (targetPage) targetPage.classList.add('active');

    // ไฮไลต์ปุ่มตาม index
    const btns = document.querySelectorAll('.nav-btn');
    if (pageId === 'page1' && btns[0]) btns[0].classList.add('active');
    if (pageId === 'page2' && btns[1]) btns[1].classList.add('active');
    if (pageId === 'page3' && btns[2]) btns[2].classList.add('active');
}

// สลับเมนูย่อยหน้าที่ 2
function switchSubTool(btn, toolName) {
    document.querySelectorAll('#page2 .subnav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('#page2 .subtool-card').forEach(c => c.classList.remove('active'));

    btn.classList.add('active');
    const target = document.getElementById('tool-' + toolName);
    if (target) target.classList.add('active');
}

// สลับเมนูย่อยหน้าที่ 3
function switchFinanceTool(btn, toolName) {
    document.querySelectorAll('#page3 .subnav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('#page3 .subtool-card').forEach(c => c.classList.remove('active'));

    btn.classList.add('active');
    const target = document.getElementById('tool-' + toolName);
    if (target) target.classList.add('active');
}

// เปิด/ปิด แถบประวัติการคำนวณ
function toggleHistory() {
    const panel = document.getElementById('history-panel');
    if (panel) {
        panel.classList.toggle('show');
    }
}

// เพิ่มข้อมูลลงในประวัติ
function addHistory(expr, result) {
    calcHistory.unshift({ expr, result });
    renderHistory();
}

// แสดงรายการประวัติ
function renderHistory() {
    const listEl = document.getElementById('history-list');
    if (!listEl) return;

    if (calcHistory.length === 0) {
        listEl.innerHTML = '<p class="empty-msg">ยังไม่มีประวัติการคำนวณ</p>';
        return;
    }

    listEl.innerHTML = calcHistory.map(item => `
        <div class="history-item" onclick="useHistoryResult('${item.result}')">
            <span class="hist-expr">${item.expr} =</span>
            <span class="hist-res">${item.result}</span>
        </div>
    `).join('');
}

// ล้างประวัติ
function clearHistory() {
    calcHistory = [];
    renderHistory();
}

// กดเลือกผลลัพธ์จากประวัติมาใช้งานต่อ
function useHistoryResult(val) {
    currentExpr = val.toString();
    updateDisplay();
    toggleHistory();
}

// เปิด/ปิด แถบวิธีคิด
function toggleStepByStep() {
    isStepOn = !isStepOn;
    const btn = document.getElementById('step-toggle-btn');
    const panel = document.getElementById('step-panel');

    if (btn) {
        btn.querySelector('span').innerText = `วิธีคิด: ${isStepOn ? 'ON' : 'OFF'}`;
    }
    if (panel) {
        panel.style.display = isStepOn ? 'block' : 'none';
    }
}

// ==========================================
// 4. คำนวณเมทริกซ์ & สถิติ (Page 2)
// ==========================================

function calcDet() {
    const a = parseFloat(document.getElementById('m00').value) || 0;
    const b = parseFloat(document.getElementById('m01').value) || 0;
    const c = parseFloat(document.getElementById('m10').value) || 0;
    const d = parseFloat(document.getElementById('m11').value) || 0;

    const det = (a * d) - (b * c);
    document.getElementById('matrix-result').innerText = `det(A) = ${det}`;
}

function calcTranspose() {
    const a = document.getElementById('m00').value || '0';
    const b = document.getElementById('m01').value || '0';
    const c = document.getElementById('m10').value || '0';
    const d = document.getElementById('m11').value || '0';

    document.getElementById('matrix-result').innerHTML = `
        A<sup>T</sup> = <br>
        [ ${a}  ${c} ]<br>
        [ ${b}  ${d} ]
    `;
}

function calcInverse() {
    const a = parseFloat(document.getElementById('m00').value) || 0;
    const b = parseFloat(document.getElementById('m01').value) || 0;
    const c = parseFloat(document.getElementById('m10').value) || 0;
    const d = parseFloat(document.getElementById('m11').value) || 0;

    const det = (a * d) - (b * c);
    if (det === 0) {
        document.getElementById('matrix-result').innerText = 'ไม่สามารถหา Inverse ได้ (det = 0)';
        return;
    }

    const invA = (d / det).toFixed(2);
    const invB = (-b / det).toFixed(2);
    const invC = (-c / det).toFixed(2);
    const invD = (a / det).toFixed(2);

    document.getElementById('matrix-result').innerHTML = `
        A<sup>-1</sup> = <br>
        [ ${invA}  ${invB} ]<br>
        [ ${invC}  ${invD} ]
    `;
}

function calcStats() {
    const raw = document.getElementById('stats-input').value;
    const nums = raw.split(',').map(n => parseFloat(n.trim())).filter(n => !isNaN(n));

    if (nums.length === 0) return;

    // Mean
    const sum = nums.reduce((acc, v) => acc + v, 0);
    const mean = sum / nums.length;

    // Median
    const sorted = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

    // Mode
    const freq = {};
    nums.forEach(n => freq[n] = (freq[n] || 0) + 1);
    let maxFreq = 0;
    let mode = [];
    for (let k in freq) {
        if (freq[k] > maxFreq) {
            maxFreq = freq[k];
            mode = [k];
        } else if (freq[k] === maxFreq) {
            mode.push(k);
        }
    }

    // Variance & S.D.
    const variance = nums.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / nums.length;
    const sd = Math.sqrt(variance);

    document.getElementById('st-mean').innerText = mean.toFixed(2);
    document.getElementById('st-median').innerText = median.toFixed(2);
    document.getElementById('st-mode').innerText = mode.join(', ');
    document.getElementById('st-var').innerText = variance.toFixed(2);
    document.getElementById('st-sd').innerText = sd.toFixed(2);

    document.getElementById('stats-result').style.display = 'grid';
}

// ==========================================
// 5. คำนวณการเงิน & กราฟ (Page 3)
// ==========================================

let compoundChartInstance = null;

function calcCompoundInterest() {
    const P = parseFloat(document.getElementById('ci-principal').value) || 0;
    const r = (parseFloat(document.getElementById('ci-rate').value) || 0) / 100;
    const t = parseInt(document.getElementById('ci-years').value) || 0;

    const labels = [];
    const dataPoints = [];

    for (let year = 0; year <= t; year++) {
        labels.push('ปีที่ ' + year);
        const amount = P * Math.pow(1 + r, year);
        dataPoints.push(amount.toFixed(2));
    }

    const ctx = document.getElementById('compoundChart');
    if (!ctx) return;

    if (compoundChartInstance) {
        compoundChartInstance.destroy();
    }

    compoundChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'มูลค่าเงินรวม (บาท)',
                data: dataPoints,
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function calcInflation() {
    const amount = parseFloat(document.getElementById('inf-amount').value) || 0;
    const rate = (parseFloat(document.getElementById('inf-rate').value) || 0) / 100;
    const years = parseInt(document.getElementById('inf-years').value) || 0;

    const futureValue = amount / Math.pow(1 + rate, years);

    const resBox = document.getElementById('inf-result');
    const resText = document.getElementById('inf-text');

    if (resBox && resText) {
        resBox.style.display = 'block';
        resText.innerHTML = `เงินจำนวน <strong>${amount.toLocaleString()} บาท</strong> ในอีก ${years} ปีข้างหน้า <br>จะมีอำนาจซื้อเทียบเท่าเงินเพียง <strong>${futureValue.toLocaleString(undefined, {maximumFractionDigits: 2})} บาท</strong> ในปัจจุบัน`;
    }
}