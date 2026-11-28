// ==========================================
// ตัวแปรสถานะระบบ (Global States)
// ==========================================
let currentExpr = '';
let isDeg = true;       // true = deg, false = rad
let is2nd = false;      // สถานะปุ่ม 2nd
let isStepOn = false;   // สถานะแสดงวิธีคิด
let calcHistory = [];   // ประวัติการคำนวณ

// ==========================================
// 1. ระบบจัดการการป้อนข้อมูล (Input Handling)
// ==========================================

function updateDisplay() {
    const display = document.getElementById('calc-display');
    if (display) {
        display.innerText = currentExpr || '0';
    }
}

function inputChar(char) {
    if (currentExpr === '0' && char !== '.') {
        currentExpr = char;
    } else {
        currentExpr += char;
    }
    updateDisplay();
}

function inputOp(op) {
    if (currentExpr === '' && op !== '-') return;
    const lastChar = currentExpr.slice(-1);
    if (['+', '-', '×', '÷', '%', '^'].includes(lastChar)) {
        currentExpr = currentExpr.slice(0, -1) + op;
    } else {
        currentExpr += op;
    }
    updateDisplay();
}

function inputFunc(funcStr) {
    if (currentExpr === '0') currentExpr = '';
    currentExpr += funcStr;
    updateDisplay();
}

// กดปุ่มรากที่สอง (√x)
function inputSqrt() {
    if (currentExpr === '0' || currentExpr === '') {
        currentExpr = '√(';
    } else {
        const lastChar = currentExpr.slice(-1);
        if (['+', '-', '×', '÷', '(', '^'].includes(lastChar)) {
            currentExpr += '√(';
        } else {
            currentExpr += '×√(';
        }
    }
    updateDisplay();
}

// กดปุ่มแฟกทอเรียล (x!)
function inputFactorial() {
    if (currentExpr !== '' && !isNaN(currentExpr.slice(-1))) {
        currentExpr += '!';
        updateDisplay();
    }
}

// กดปุ่มส่วนกลับ (1/x)
function inputReciprocal() {
    if (currentExpr !== '') {
        currentExpr = `1/(${currentExpr})`;
        updateDisplay();
    }
}

// ลบตัวอักษรล่าสุด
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

// สลับ Deg / Rad
function toggleDegRad() {
    isDeg = !isDeg;
    const btn = document.getElementById('deg-btn');
    if (btn) btn.innerText = isDeg ? 'deg' : 'rad';
}

// สลับโหมด 2nd (ลิงก์ฟังก์ชันตรีโกณผกผันและเลขยกกำลัง)
function toggle2nd() {
    is2nd = !is2nd;
    const btn2nd = document.querySelector('button[onclick="toggle2nd()"]');
    if (btn2nd) {
        btn2nd.style.background = is2nd ? '#1a73e8' : '';
        btn2nd.style.color = is2nd ? '#ffffff' : '';
    }
}

// ==========================================
// 2. ฟังก์ชันคำนวณหลัก (ปลอดภัยและรองรับ √ 100%)
// ==========================================

function factorial(n) {
    n = Math.floor(Number(n));
    if (isNaN(n) || n < 0) return NaN;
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

        // ปิดวงเล็บที่ค้างไว้โดยอัตโนมัติ
        // เติมวงเล็บปิดให้อัตโนมัติหากผู้ใช้ลืมปิด
        const openParen = (parsed.match(/\(/g) || []).length;
        const closeParen = (parsed.match(/\)/g) || []).length;
        if (openParen > closeParen) {
            const missing = ')'.repeat(openParen - closeParen);
            parsed += missing;
            rawExpr += missing;
        }

        // จัดการกรณีเลขติดหน้าสัญลักษณ์รูท เช่น 5√(4) ให้กลายเป็น 5*√(4)
        parsed = parsed.replace(/(\d+)(√)/g, '$1*√');

        // แปลงเครื่องหมาย √ ให้เป็น Math.sqrt อย่างถูกต้อง
        parsed = parsed.replace(/√\(/g, 'Math.sqrt(');
        parsed = parsed.replace(/√(\d+(\.\d+)?)/g, 'Math.sqrt($1)');

        // แปลงเครื่องหมายคำนวณพื้นฐานและค่าคงที่
        parsed = parsed
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/%/g, '/100')
            .replace(/π/g, 'Math.PI')
            .replace(/\be\b/g, 'Math.E')
            .replace(/\^/g, '**');

        // แปลงฟังก์ชัน Logarithm
        parsed = parsed
            .replace(/\blg\(/g, 'Math.log10(')
            .replace(/\blog\(/g, 'Math.log10(')
            .replace(/\bln\(/g, 'Math.log(');

        // แปลงฟังก์ชันตรีโกณมิติตามโหมด deg/rad
        if (isDeg) {
            parsed = parsed
                .replace(/\bsin\(([^)]+)\)/g, 'Math.sin(($1)*Math.PI/180)')
                .replace(/\bcos\(([^)]+)\)/g, 'Math.cos(($1)*Math.PI/180)')
                .replace(/\btan\(([^)]+)\)/g, 'Math.tan(($1)*Math.PI/180)');
        } else {
            parsed = parsed
                .replace(/\bsin\(/g, 'Math.sin(')
                .replace(/\bcos\(/g, 'Math.cos(')
                .replace(/\btan\(/g, 'Math.tan(');
        }

        // แปลง Factorial
        parsed = parsed.replace(/(\d+(\.\d+)?)!/g, 'factorial($1)');

        // ประมวลผลลัพธ์ผ่าน Function Constructor อย่างปลอดภัย
        const evaluator = new Function('factorial', `"use strict"; return (${parsed});`);
        let res = evaluator(factorial);

        if (typeof res === 'number' && !Number.isInteger(res)) {
            res = parseFloat(res.toFixed(10));
        }

        const exprEl = document.getElementById('calc-expression');
        if (exprEl) exprEl.innerText = rawExpr + ' =';

        // บันทึกลงประวัติ
        addHistory(rawExpr, res);

        // แสดงขั้นตอนวิธีคิด
        if (isStepOn) {
            const stepEl = document.getElementById('step-content');
            if (stepEl) {
                stepEl.innerHTML =
                    `1. นิพจน์เริ่มต้น: <code>${rawExpr}</code><br>` +
                    `2. คำสั่งประมวลผล: <code>${parsed}</code><br>` +
                    `3. ได้ผลลัพธ์: <strong>${res}</strong>`;
            }
        }

        currentExpr = res.toString();
        updateDisplay();

    } catch (e) {
        console.error("Calculation Error:", e);
        const display = document.getElementById('calc-display');
        if (display) display.innerText = 'Error';
    }
}

// ==========================================
// 3. ระบบประวัติ (History Panel)
// ==========================================

function toggleHistory() {
    const panel = document.getElementById('history-panel');
    if (!panel) return;

    // เช็กสถานะการซ่อนจริงจาก DOM
    if (panel.style.display === 'block') {
        panel.style.display = 'none';
    } else {
        panel.style.display = 'block';
        renderHistory(); // วาดข้อมูลล่าสุดทุกครั้งที่กดเปิด
    }
}

function addHistory(expr, result) {
    calcHistory.unshift({ expr, result });
    renderHistory();
}

function renderHistory() {
    const listEl = document.getElementById('history-list');
    if (!listEl) return;

    if (calcHistory.length === 0) {
        listEl.innerHTML = '<p class="empty-msg">ยังไม่มีประวัติการคำนวณ</p>';
        return;
    }

    listEl.innerHTML = calcHistory.slice(0, 15).map(item => `
        <div class="history-item" onclick="useHistoryResult('${item.result}')" title="คลิกเพื่อนำผลลัพธ์ไปคิดต่อ">
            <span>${item.expr} =</span>
            <strong>${item.result}</strong>
        </div>
    `).join('');
}

function clearHistory() {
    calcHistory = [];
    renderHistory();
}

function useHistoryResult(val) {
    currentExpr = val.toString();
    updateDisplay();
    const panel = document.getElementById('history-panel');
    if (panel) panel.style.display = 'none';
}

function toggleStepByStep() {
    isStepOn = !isStepOn;
    const btn = document.getElementById('step-toggle-btn');
    const panel = document.getElementById('step-panel');

    if (btn) {
        btn.innerHTML = `<span class="material-symbols-outlined">footprint</span> วิธีคิด: ${isStepOn ? 'ON' : 'OFF'}`;
    }
    if (panel) {
        panel.style.display = isStepOn ? 'block' : 'none';
    }
}

// ==========================================
// 4. สลับหน้าและ Matrix Calculator
// ==========================================

function switchPage(pageId) {
    document.querySelectorAll('.page-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.top-nav .nav-btn').forEach(el => el.classList.remove('active'));

    const targetPage = document.getElementById(pageId);
    if (targetPage) targetPage.classList.add('active');

    const btns = document.querySelectorAll('.top-nav .nav-btn');
    if (pageId === 'page1' && btns[0]) btns[0].classList.add('active');
    if (pageId === 'page2' && btns[1]) btns[1].classList.add('active');
}

function getMatrix() {
    return [
        [parseFloat(document.getElementById('m00')?.value) || 0, parseFloat(document.getElementById('m01')?.value) || 0],
        [parseFloat(document.getElementById('m10')?.value) || 0, parseFloat(document.getElementById('m11')?.value) || 0]
    ];
}

function calcDet() {
    const m = getMatrix();
    const det = (m[0][0] * m[1][1]) - (m[0][1] * m[1][0]);
    document.getElementById('matrix-result').innerHTML = `<strong>det(A):</strong> ${det}`;
}

function calcTranspose() {
    const m = getMatrix();
    document.getElementById('matrix-result').innerHTML = `
        <strong>Transpose (Aᵀ):</strong><br>
        [ ${m[0][0]}, ${m[1][0]} ]<br>
        [ ${m[0][1]}, ${m[1][1]} ]
    `;
}

function calcInverse() {
    const m = getMatrix();
    const det = (m[0][0] * m[1][1]) - (m[0][1] * m[1][0]);
    if (det === 0) {
        document.getElementById('matrix-result').innerText = 'ไม่สามารถหา Inverse ได้ (det = 0)';
        return;
    }

    const inv = [
        [(m[1][1] / det).toFixed(2), (-m[0][1] / det).toFixed(2)],
        [-m[1][0] / det, (m[0][0] / det).toFixed(2)]
    ];

    document.getElementById('matrix-result').innerHTML = `
        <strong>Inverse (A⁻¹):</strong><br>
        [ ${inv[0][0]}, ${inv[0][1]} ]<br>
        [ ${inv[1][0]}, ${inv[1][1]} ]
    `;
}

// ==========================================
// 5. ระบบแป้นพิมพ์ (Keyboard Listener)
// ==========================================

document.addEventListener('keydown', (e) => {
    // ป้องกันการแย่งพิมพ์เมื่อกรอกตัวเลขใน Matrix
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        return;
    }

    const key = e.key;

    if (/^[0-9.]$/.test(key)) {
        e.preventDefault();
        inputChar(key);
    } else if (key === '+') {
        e.preventDefault();
        inputOp('+');
    } else if (key === '-') {
        e.preventDefault();
        inputOp('-');
    } else if (key === '*') {
        e.preventDefault();
        inputOp('×');
    } else if (key === '/') {
        e.preventDefault();
        inputOp('÷');
    } else if (key === '%') {
        e.preventDefault();
        inputOp('%');
    } else if (key === '^') {
        e.preventDefault();
        inputOp('^');
    } else if (key === '(' || key === ')') {
        e.preventDefault();
        inputChar(key);
    } else if (key.toLowerCase() === 'r') {
        e.preventDefault();
        inputSqrt();
    } else if (key === '!') {
        e.preventDefault();
        inputFactorial();
    } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        calculateResult();
    } else if (key === 'Backspace') {
        e.preventDefault();
        deleteLast();
    } else if (key === 'Escape' || key.toLowerCase() === 'c') {
        e.preventDefault();
        clearAll();
    }
});