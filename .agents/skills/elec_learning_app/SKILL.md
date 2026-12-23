---
name: elec_learning_app
description: Comprehensive guidelines, architectural design systems, physical semiconductor models, mathematical simulation engines, schematic vector standards, Google Apps Script integration, and standardized 5-tab template for building interactive Electronics Web Learning Labs based on Diode, BJT, FET, BJT AC, and FET AC flagship architectures.
---

# คู่มือและมาตรฐานสถาปัตยกรรมห้องปฏิบัติการอิเล็กทรอนิกส์เสมือนจริง (Electronics Web Learning Lab Architecture & Template Standard)

เอกสารมาตรฐานแม่แบบ (Standard Template) และข้อกำหนดสถาปัตยกรรมการพัฒนาแอปพลิเคชันเว็บเพื่อการเรียนรู้วิชาอิเล็กทรอนิกส์ (Electronics Web Learning Lab) ในรูปแบบ Interactive Single-Page Application (SPA) ที่ถอดแบบโครงสร้างมาตรฐานมาจาก 5 ห้องปฏิบัติการสารกึ่งตัวนำเรือธง (Flagship Semiconductor Labs):
1. **Diode Basics & Rectifiers Lab** (`diode_app/` | Port 3003)
2. **BJT Transistor & DC Bias Lab** (`bjt_app/` | Port 3004)
3. **FET & MOSFET Learning Lab** (`fet_apps/` | Port 3007)
4. **BJT Small-Signal AC Models Lab** (`bjt_small_signal_app/` | Port 3006)
5. **FET Small-Signal AC Models Lab** (`fet_small_signal/` | Port 3005)

---

## 1. สถาปัตยกรรมระบบรวมศูนย์ (Master Portal & App Directory Structure)

ระบบประกอบด้วยหน้า **Master Dashboard Portal (`index.html`)** ที่ Root Directory ควบคู่กับ **Master Unified HTTP Server (`server.js`)** บนพอร์ต **8080** ซึ่งทำหน้าที่เป็น Single Entry Point และรองรับการเผยแพร่บน **GitHub Pages** ได้ 100%:

```
d:\ELEC_WEB_APP\ (Root Directory)
├── index.html                  # 🌐 Main Dashboard Portal (รวมศูนย์ 14 Labs, กรองหมวดหมู่, Modal Workspace)
├── server.js                   # 🚀 Master Unified HTTP Server (Port 8080) จัดการ Sub-paths ทั้งหมด
├── package.json                # Master NPM Metadata ("start": "node server.js")
├── README.md                   # เอกสารแนะนำภาพรวมทั้ง 14 Labs และผังการเรียนรู้
│
├── resistor-sheet-app/         # 🔴 1. Resistor Color Code & DC Circuits (Port 3001 | /resistor/)
├── multimeter_app/             # 🎛️ 2. Multimeter Simulator Lab (Port 3002 | /multimeter/)
├── osc_apps/                   # 📊 3. Oscilloscope Simulator (Port 3000 | /oscilloscope/)
├── diode_app/                  # ⚡ 4. Diode Basics & Rectifiers (Port 3003 | /diode/)
├── bjt_app/                    # 🔌 5. BJT Transistor & DC Bias (Port 3004 | /bjt/)
├── fet_apps/                   # 🔬 6. FET & MOSFET Learning Lab (Port 3007 | /fet/)
├── bjt_small_signal_app/       # 📻 7. BJT Small-Signal AC Models (Port 3006 | /bjt-ac/)
├── fet_small_signal/           # 🌊 8. FET Small-Signal AC Models (Port 3005 | /fet-ac/)
├── diode_application/          # ✂️ 9. Diode Applications (Port 3008 | /diode-app/)
├── opamp/                      # 🎛️ 10. Op-Amp Interactive Lab (Port 3009 | /opamp/)
├── power_amp/                  # ⚡ 11. Power Amplifier Classes Lab (Port 3010 | /power-amp/)
├── passive_filter/             # 📉 12. Passive Filter Circuits Lab (Port 3011 | /passive-filter/)
├── signal_analysis/            # 〰️ 13. Electrical & Electronic Signals Lab (Port 3012 | /signal/)
└── active_filter/              # 🎛️ 14. Active Filter Circuits (Op-Amp 741) Lab (Port 3013 | /active-filter/)
```

---

## 2. พอร์ตและเส้นทางเข้าถึงแอปพลิเคชัน (Port & Route Standards)

| ลำดับ | แอปพลิเคชัน | โฟลเดอร์ | Master Route (Port 8080) | Standalone Port | หมวดหมู่ |
| :---: | :--- | :--- | :--- | :---: | :--- |
| **—** | **Master Dashboard** | `.` | [`http://localhost:8080/`](http://localhost:8080/) | `8080` | ศูนย์รวมทุกบทเรียน |
| **1** | **Resistor & DC Circuits** | `resistor-sheet-app` | [`/resistor/`](http://localhost:8080/resistor/) | `3001` | เครื่องมือ & RLC |
| **2** | **Multimeter Simulator** | `multimeter_app` | [`/multimeter/`](http://localhost:8080/multimeter/) | `3002` | เครื่องมือ & RLC |
| **3** | **Oscilloscope Simulator** | `osc_apps` | [`/oscilloscope/`](http://localhost:8080/oscilloscope/) | `3000` | เครื่องมือ & RLC |
| **4** | **Diode Basics & Rectifier** | `diode_app` | [`/diode/`](http://localhost:8080/diode/) | `3003` | สารกึ่งตัวนำ (Flagship 1) |
| **5** | **BJT Transistor & DC Bias** | `bjt_app` | [`/bjt/`](http://localhost:8080/bjt/) | `3004` | สารกึ่งตัวนำ (Flagship 2) |
| **6** | **FET & MOSFET Transistors** | `fet_apps` | [`/fet/`](http://localhost:8080/fet/) | `3007` | สารกึ่งตัวนำ (Flagship 3) |
| **7** | **BJT Small-Signal AC** | `bjt_small_signal_app` | [`/bjt-ac/`](http://localhost:8080/bjt-ac/) | `3006` | วงจรขยายสัญญาณ (Flagship 4) |
| **8** | **FET Small-Signal AC** | `fet_small_signal` | [`/fet-ac/`](http://localhost:8080/fet-ac/) | `3005` | วงจรขยายสัญญาณ (Flagship 5) |
| **9** | **Diode Applications** | `diode_application` | [`/diode-app/`](http://localhost:8080/diode-app/) | `3008` | แปรรูปคลื่น & ไอซี |
| **10** | **Op-Amp Interactive Lab** | `opamp` | [`/opamp/`](http://localhost:8080/opamp/) | `3009` | แปรรูปคลื่น & ไอซี |
| **11** | **Power Amplifier Classes Lab** | `power_amp` | [`/power-amp/`](http://localhost:8080/power-amp/) | `3010` | วงจรขยายกำลัง |
| **12** | **Passive Filter Circuits Lab** | `passive_filter` | [`/passive-filter/`](http://localhost:8080/passive-filter/) | `3011` | วงจรกรองความถี่ & RLC |
| **13** | **Signal Analysis & Waveforms Lab**| `signal_analysis`| [`/signal/`](http://localhost:8080/signal/) | `3012` | สัญญาณ & รูปคลื่น |
| **14** | **Active Filter Circuits (741)** | `active_filter` | [`/active-filter/`](http://localhost:8080/active-filter/) | `3013` | วงจรกรองความถี่ & แอนะล็อก |

---

## 3. สถาปัตยกรรมโครงสร้างแลปมาตรฐาน 5 แท็บ (The 5-Tab Flagship Template Architecture)

ทุกแอปพลิเคชันห้องปฏิบัติการสารกึ่งตัวนำและอิเล็กทรอนิกส์ **ต้องยึดโครงสร้าง 5 แท็บการเรียนรู้ (5-Tab Learning Hierarchy)** ตามแม่แบบมาตรฐานของ 5 แลปเรือธง:

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│  [Tab 1: ฟิสิกส์โครงสร้าง]  [Tab 2: กราฟคุณลักษณะ]  [Tab 3: ห้องทดลองวงจร]  [Tab 4: การทดสอบอุปกรณ์]  [Tab 5: แบบทดสอบ & Sheets]  │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### รายละเอียดข้อกำหนดแต่ละแท็บ (Tab Breakdown):

### แท็บที่ 1: โครงสร้างสารกึ่งตัวนำ & ฟิสิกส์การเคลื่อนที่ของพาหะ (Semiconductor Carrier Physics & Models)
- **วัตถุประสงค์:** แสดงกลไกระดับอะตอม การเคลื่อนที่ของอนุภาคอิเล็กตรอนอิสระและโฮล รอยต่อ P-N หรือช่องนำกระแส (Channel)
- **องค์ประกอบฝั่งซ้าย (Visualizer Canvas):**
  - แอนิเมชันอนุภาคพาหะประจุไฟฟ้า (Carrier Movement Animation) บน HTML5 Canvas แบบเรียลไทม์
  - แสดงบริเวณปลอดพาหะ (Depletion Region), รอยต่อสาร, และทิศทางการไหลของกระแส
  - โมเดลสมมูล AC (เช่น BJT $r_e$ Dynamic Resistance, Two-Port $h$-Parameters, หรือ FET $g_m$ Transconductance)
- **องค์ประกอบฝั่งขวา (Controls & Physics Solvers):**
  - สไลเดอร์ปรับระดับการไบอัส (Forward/Reverse Bias Voltage, $V_{BE}, V_{GS}$)
  - ตัวเลือกชนิดสารกึ่งตัวนำ (Silicon $0.7\text{ V}$, Germanium $0.3\text{ V}$, GaAs $1.2\text{ V}$) หรือชนิด NPN/PNP, N-Channel/P-Channel
  - การ์ดวิเคราะห์สูตรฟิสิกส์สด: แสดงสมการทางกายภาพ เช่น ความกว้างดีพลีชัน $W$, ความเข้มสนามไฟฟ้า $E$, หรือความต้านทานรอยต่อ $r_e = \frac{26\text{ mV}}{I_E}$

### แท็บที่ 2: กราฟคุณลักษณะเฉพาะ & จุดทำงาน Q-Point (Characteristic Curves & Dynamic Load Line)
- **วัตถุประสงค์:** ให้ผู้เรียนเข้าใจความสัมพันธ์ระหว่างกระแสและแรงดัน การวิเคราะห์เส้นโหลด DC (DC Load Line) และตำแหน่งจุดทำงาน (Operating Q-Point)
- **องค์ประกอบฝั่งซ้าย (Interactive Graph Canvas):**
  - กราฟตระกูลลักษณะสมบัติ (Family of Curves):
    - Diode: กราฟ $I_D$ vs $V_D$ (Shockley Curve)
    - BJT: กราฟ $I_C$ vs $V_{CE}$ แต่ละระดับ $I_B$
    - FET: กราฟ Drain Curves $I_D$ vs $V_{DS}$ แต่ละระดับ $V_{GS}$ ควบคู่กับ Transfer Curve ($I_D$ vs $V_{GS}$)
  - เส้นโหลดกระแสตรง (DC Load Line) เส้นประ/เส้นทึบ พาดระหว่างจุด Cutoff ($V_{CC}, 0\text{ mA}$) กับจุด Saturation ($0\text{ V}, \frac{V_{CC}}{R_C}$)
  - จุดทำงาน **Dynamic Q-Point** เคลื่อนที่ตามสไลเดอร์ พร้อมป้ายเรืองแสงบอกพิกัด $(V_{CE(Q)}, I_{C(Q)})$ แบบสด
- **องค์ประกอบฝั่งขวา (Parameters & Live Solvers):**
  - สไลเดอร์ควบคุมแหล่งจ่าย $V_{CC}/V_{DD}$, ตัวต้านทานโหลด $R_C/R_D$, และกระแสเบส $I_B$ หรือแรงดันเกต $V_{GS}$
  - การ์ดแสดงสถานะทางวิศวกรรม (Engineering Status Badges):
    - BJT: Active Linear, Saturation (สวิตช์ปิด ON), หรือ Cutoff (สวิตช์เปิด OFF)
    - FET: Ohmic / Triode Region, Saturation / Pinch-off, หรือ Cutoff
  - การ์ดคำนวณกำลังสูญเสียความร้อน $P_D = V_{CE} \cdot I_C$ เปรียบเทียบกับพิกัดสูงสุด $P_{D(\max)}$

### แท็บที่ 3: ห้องทดลองวงจรเสมือนจริง & ออสซิลโลสโคป 2 แชนแนล (Virtual Circuit Lab & Dual-Trace Scope)
- **วัตถุประสงค์:** จำลองการต่อวงจรใช้งานจริง (Biasing Topologies & AC Amplifiers) พร้อมเครื่องวัดสัญญาณ
- **องค์ประกอบฝั่งซ้าย (Schematic & Scope View):**
  - ผังวงจรมาตรฐาน IEEE/IEC (Fixed-Bias, Self-Bias, Voltage-Divider Bias, CE/CC/CB, CS/CD/CG)
  - แอนิเมชันกระแสไฟฟ้าไหลตามสายตัวนำ (Dynamic Glow Current Flow)
  - จอออสซิลโลสโคป 2 ช่องสัญญาณ (Dual-Channel Digital Scope):
    - **CH1 (สีเหลือง):** สัญญาณอินพุต $V_{in}$
    - **CH2 (สีฟ้าไซแอน):** สัญญาณเอาต์พุต $V_{out}$
    - แสดงการขยายสัญญาณ ($A_v$) และการกลับเฟส $180^\circ$ (Inverting Phase) อย่างถูกต้อง
    - จำลองการเกิดรูปคลื่นตัดยอด (Clipping / Saturation Distortion) เมื่อสัญญาณเกินขอบเขตเส้นโหลด
- **องค์ประกอบฝั่งขวา (Circuit Controls & Step-by-Step Solver):**
  - เลือกโครงแบบวงจร (Circuit Topologies Picker)
  - สไลเดอร์ปรับค่า $R_1, R_2, R_C, R_E, R_D, R_S, R_L$ และความถี่/แอมพลิจูดของสัญญาณเข้า
  - **Live Step-by-Step Math Solver:** แสดงสมการทางวิศวกรรม, การแทนค่าตัวเลขสด, และคำตอบพร้อมหน่วย (เช่น $I_B, I_C, V_B, V_E, V_C, V_{CE}, A_v, Z_{in}, Z_{out}$)

### แท็บที่ 4: เครื่องมือทดสอบอุปกรณ์ & วิเคราะห์ความผิดพร่อง (Device Tester, Datasheet & Faults)
- **วัตถุประสงค์:** ฝึกทักษะการปฏิบัติงานช่าง การตรวจวัดขั้วอุปกรณ์ การใช้มัลติมิเตอร์ และการอ่านสเปกเบอร์มาตรฐาน
- **องค์ประกอบสำคัญ:**
  - **Virtual Component Tester:** จำลองการนำมัลติมิเตอร์เข็มหรือดิจิทัลมาวัดขั้วอุปกรณ์ (Diode Cathode/Anode, BJT Base-Collector-Emitter, FET Gate-Drain-Source)
  - **Datasheet Selector:** ฐานข้อมูลเบอร์อุปกรณ์ยอดนิยม (เช่น 1N4007, 2N2222, 2N3904, 2N3055, 2N5458, 2N7000, IRF540)
  - **Fault Simulator:** จำลองอาการเสียในวงจร (ตัวต้านทานยืดค่า, ทรานซิสเตอร์ขาด B-E, ทรานซิสเตอร์ช็อต C-E) เพื่อฝึกทักษะการค้นหาข้อบกพร่อง (Troubleshooting)
  - หรือ **Comparison Matrix:** ตารางเปรียบเทียบเชิงวิศวกรรม (เช่น เปรียบเทียบ BJT vs FET, เปรียบเทียบ $r_e$ Model vs $h$-Parameter)

### แท็บที่ 5: แบบทดสอบวัดผลสัมฤทธิ์ & ระบบส่งคะแนน Google Sheets (Assessment & GAS Integration)
- **วัตถุประสงค์:** วัดผลสัมฤทธิ์ทางการเรียนรู้ของผู้เรียน บันทึกประวัติและคะแนนสอบแบบรวมศูนย์
- **เลย์เอาต์ 2 คอลัมน์มาตรฐาน (Standard 2-Column Split):**
  - **คอลัมน์ซ้าย (Interactive Quiz 10 ข้อ):**
    - ข้อสอบปรนัย 10 ข้อ ครอบคลุมเนื้อหาทั้ง 4 แท็บแรก
    - แสดงคะแนนสด `คะแนน: X / 10`, ปุ่มเริ่มใหม่ (Reset Quiz)
    - แสดงป้ายเฉลยและคำอธิบายทางวิศวกรรมทันทีเมื่อตอบ (Immediate Rationale Badge)
    - ปุ่มส่งออกไฟล์ CSV ภาษาไทย (UTF-8 BOM)
    - ปุ่มบันทึกผลสอบลง Google Sheets
  - **คอลัมน์ขวา (Student Info & Teacher GAS Integration):**
    - ฟอร์มกรอกข้อมูลผู้เรียน:
      - `#input-student-id` (รหัสประจำตัวนักเรียน)
      - `#input-student-name` (ชื่อ-นามสกุล ผู้เรียน)
      - `#input-student-class` (ระดับชั้น / กลุ่ม / ห้อง)
    - ชุดเครื่องมือครูผู้สอน (Google Apps Script Web App URL):
      - ปุ่ม `📥 โหลด Code.gs` (1-Click Download)
      - ปุ่ม `📋 คัดลอก Code.gs` (1-Click Clipboard Copy)
      - ปุ่ม `🔗 คัดลอกลิงก์ให้นักเรียน` (URL Binding พร้อมแนบ `?gas=...`)
      - ปุ่ม `⚡ ทดสอบการเชื่อมต่อ` (Test Connection to Google Sheets `testGasConnection()`)
      - ช่องกรอก `#gas-url` (บันทึกจำใน LocalStorage อัตโนมัติ)
    - ตารางประวัติการส่งคะแนนในเซสชัน (วัน-เวลา, ชื่อผู้เรียน, กิจกรรม, คะแนน)
    - ปุ่มตรวจสอบคะแนนแบบทดสอบ: **ไม่แสดงเฉลยแบบทดสอบ** ให้แสดงเฉพาะคะแนนรวม และระบุข้อที่ผู้เรียนตอบผิดเท่านั้น เพื่อส่งเสริมการค้นคว้าและทบทวนเนื้อหาด้วยตนเอง

---

## 4. ระบบการออกแบบหน้าจอมาตรฐาน (Dark Glassmorphism 2.0 UI Standards)

โครงสร้างหน้าเว็บต้องยึดมั่นในระบบการออกแบบ **Dark Glassmorphism 2.0** เพื่อความสวยงาม ทันสมัย และลดความเมื่อยล้าสายตา:

### 1. โทนสีและ Design Tokens:
```css
:root {
  --bg-dark: #070b13;
  --bg-card: rgba(20, 29, 47, 0.72);
  --card-border: rgba(255, 255, 255, 0.06);
  --text-main: #f1f5f9;
  --text-muted: #94a3b8;
  
  /* Accent Colors */
  --accent-cyan: #06b6d4;     /* Primary signal & Digital highlights */
  --accent-blue: #38bdf8;     /* DC Voltage & CH2 Scope */
  --accent-amber: #f59e0b;    /* Q-point, Warnings, CH1 Scope */
  --accent-rose: #f43f5e;     /* Cutoff, Inverting inputs, Errors */
  --accent-emerald: #10b981;  /* Normal/Linear status, Success */
  --accent-purple: #a855f7;   /* Hybrid parameters, Math badges */
  
  /* Fonts */
  --font-display: 'Chakra Petch', 'Outfit', sans-serif;
  --font-body: 'Sarabun', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}
```

### 2. แถบหัวข้อส่วนบน (Fixed Header Standard):
- โลโก้ไอคอนพร้อมชื่อบทเรียน (Title & Subtitle ภาษาไทยและอังกฤษ)
- ปุ่มเปิด/ปิดเสียงเอฟเฟกต์ (Audio Synthesizer Toggle)
- ปุ่มกลับหน้าหลักรวมศูนย์ (`🏠 กลับสู่หน้าหลัก Portal` ลิงก์ไปยัง `../`)
- ป้ายสถานะการเชื่อมต่อฐานข้อมูล (`#gas-status`)

### 3. เลย์เอาต์ตารางตอบสนอง (Responsive 2-Column Lab Grid):
```css
.lab-grid {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}
@media (max-width: 1024px) {
  .lab-grid { grid-template-columns: 1fr; }
}
```
- **ฝั่งซ้าย (`.col-left`):** พื้นที่แสดงผลกราฟิกเชิงทัศน์ (Canvas Visualizer, Schematic, Graph, Scope) ควบคู่กับป้ายสถานะสด (Dynamic Badges)
- **ฝั่งขวา (`.col-right`):** พื้นที่แผงควบคุม (Sliders, Selectors) และการ์ดแสดงวิธีคำนวณสดทีละขั้นตอน (Step-by-Step Solvers)

---

## 5. มาตรฐานเอ็นจิ้นการจำลองทางคณิตศาสตร์และฟิสิกส์ (Physical & Math Simulation Engines)

ทุกโมเดลจำลองต้องใช้สมการทางฟิสิกส์ที่ถูกต้อง ไม่ใช้ตัวเลขสุ่มหรือค่าคงที่ปลอม:

### 1. แบบจำลองไดโอด (Diode Physical Model):
- **สมการช็อกลีย์ (Shockley Diode Equation):**
  $$I_D = I_S \left( e^{\frac{V_D}{n V_T}} - 1 \right)$$
  โดย $V_T = \frac{k T}{q} \approx 26\text{ mV}$ ที่อุณหภูมิห้อง ($300\text{ K}$), $n \approx 1\text{--}2$
- **โมเดลแบบเส้นตรงเป็นช่วง (Piecewise Linear Model):**
  $$V_D = V_\gamma + I_D \cdot r_d$$
  โดย $V_\gamma = 0.7\text{ V}$ (Silicon), $0.3\text{ V}$ (Germanium)

### 2. แบบจำลอง BJT (DC Bias & Small-Signal AC Models):
- **จุดทำงานไฟฟ้ากระแสตรง (DC Operating Point):**
  $$I_B = \frac{V_{CC} - V_{BE}}{R_B + (\beta + 1)R_E}$$
  $$I_C = \beta I_B, \quad I_E = I_B + I_C = (\beta + 1)I_B$$
  $$V_{CE} = V_{CC} - I_C R_C - I_E R_E$$
- **ความต้านทานไดนามิก AC ($r_e$ Model):**
  $$r_e = \frac{26\text{ mV}}{I_E}$$
- **อัตราขยายแรงดันวงจรขยาย Common Emitter (CE Voltage Gain):**
  $$A_v = -\frac{R_C \parallel R_L}{r_e + R_E}$$
  พร้อมการกลับขั้วเฟสสัญญาณ $180^\circ$

### 3. แบบจำลอง FET & MOSFET (Shockley & Transconductance Models):
- **สมการช็อกลีย์ของ JFET และ D-MOSFET:**
  $$I_D = I_{DSS} \left( 1 - \frac{V_{GS}}{V_P} \right)^2$$
- **ความนำข้าม (Transconductance $g_m$):**
  $$g_m = g_{m0} \left( 1 - \frac{V_{GS}}{V_P} \right), \quad g_{m0} = \frac{2 I_{DSS}}{|V_P|}$$
- **ขอบเขตพินช์ออฟ (Pinch-off Boundary Condition):**
  $$V_{DS(\text{sat})} = V_{GS} - V_P$$
- **อัตราขยายแรงดันวงจรขยาย Common Source (CS Voltage Gain):**
  $$A_v = -g_m (r_d \parallel R_D \parallel R_L)$$

---

## 6. มาตรฐานการวาดเวกเตอร์วงจรอิเล็กทรอนิกส์บน HTML5 Canvas (IEEE/IEC Vector Schematic Standards)

การวาดสัญลักษณ์วงจรทั้งหมดต้องทำด้วย Code บน HTML5 Canvas API (ห้ามใช้ไฟล์รูปภาพภายนอก):

1. **สัญลักษณ์ทรานซิสเตอร์ BJT (มาตรฐาน IEEE):**
   - แผ่น Base หนาแนวตั้ง (`lineWidth = 3.5px`, ปลายมน) ที่ $x = cx - 18$
   - ขา Collector เอียงทแยงขึ้นบนขวา ขา Emitter เอียงทแยงลงล่างขวา
   - หัวลูกศรบน Emitter: **NPN ชี้พุ่งออกทแยงลงขวา ($\searrow$)**, **PNP ชี้พุ่งเข้าทแยงขึ้นซ้าย ($\nwarrow$)**
   - วงกลมตัวถังโปร่งแสงบาง (`lineWidth = 1.8px`, `strokeStyle = rgba(100, 116, 139, 0.4)`)

2. **สัญลักษณ์ FET & MOSFET:**
   - JFET: ลูกศรบนขั้ว Gate: **N-Channel ชี้พุ่งเข้าหา Channel ($\rightarrow$)**, **P-Channel ชี้พุ่งออกจาก Channel ($\leftarrow$)**
   - D-MOSFET: เส้น Channel เป็นเส้นทึบต่อเนื่อง
   - E-MOSFET: เส้น Channel ต้องเป็น **เส้นประ 3 ท่อน (3 Broken Segments)**

3. **ระยะขอบปลอดภัยและการจัดระเบียบสายวงจร (Zero Line Crossing Rule):**
   - **Canvas Padding Safety:** ต้องเว้นระยะขอบรอบ Canvas อย่างน้อย $40\text{--}50\text{ px}$ ทุกด้าน ป้องกันไม่ให้ข้อความ $V_{in}, V_{out}$ หรือขั้วต่อล้นขอบ Canvas (Canvas Overflow)
   - **Zero Line Crossing:** ห้ามเดินสายสัญญาณตัดผ่านตัวอุปกรณ์ (เช่น ห้ามเดินสาย $V_+$ ตัดผ่านตัวต้านทาน $R_1$ หรือ Shunt ของ Twin-T Notch)
   - วงจร Twin-T: Shunt ของ Upper T ($2C$) ต้องชี้ขึ้นบนหากราวด์, Shunt ของ Lower T ($R/2$) ต้องชี้ลงล่างหากราวด์

4. **แอนิเมชันกระแสไฟฟ้า (Dynamic Charge Particle Flow):**
   - ใช้การวาดอนุภาควงกลมเรืองแสงขนาดเล็ก (`arc(..., 2.8px)`) เคลื่อนที่ไปตามสายตัวนำ
   - ความเร็วและทิศทางของอนุภาคต้องสอดคล้องกับค่ากระแสจริงในวงจร

---

## 7. กฎเหล็กทางเทคนิคและสถาปัตยกรรม (Core Architectural Rules)

1. **ความเข้ากันได้กับ GitHub Pages (Relative Path Rule):**
   - **ห้ามใช้ Absolute Paths ที่ขึ้นต้นด้วย `/` เดี่ยวๆ** ในลิงก์นำทางหรือทรัพยากร
   - **ต้องใช้ Relative Directory Path เสมอ:** เช่น `resistor-sheet-app/`, `diode_app/`, `bjt_app/` เพื่อให้ทำงานได้ทั้งบน GitHub Pages, Node.js Local Server, และ `file:///...`
   - ทุกโฟลเดอร์แอปต้องมีไฟล์ `index.html` อยู่เสมอ

2. **ไวยากรณ์ Regular Expression ใน JavaScript:**
   - ใน JS RegExp Literals **ห้ามใส่ Backslash ซ้อนกัน** เช่น `/^\d{3}$/` ผิด ให้ใช้ `/^\d{3}$/` เท่านั้น

3. **ระบบบันทึกคะแนน Google Apps Script (GAS 1-Click & URL Parameter Binding):**
   - รองรับการแชร์ลิงก์พร้อมแนบพารามิเตอร์ URL: `?gas=<WEB_APP_URL>` เพื่อให้ระบบนำเข้า URL ลงช่อง `#gas-url` อัตโนมัติเมื่อนักเรียนเปิดลิงก์
   - รองรับปุ่ม 1-Click Copy Code.gs และ 1-Click Download `Code.gs` ทุกแอป

4. **การส่งออกไฟล์ CSV ภาษาไทย (UTF-8 BOM):**
   - ต้องขึ้นต้นด้วยรหัส Byte Order Mark: `new Blob([String.fromCharCode(0xFEFF) + csvContent], { type: 'text/csv;charset=utf-8;' })`

5. **มาตรฐานระบบตรวจคะแนนแบบทดสอบ (Quiz Grading Standard):**
   - ปุ่ม "ตรวจสอบคะแนน" ต้อง **ไม่เฉลยคำตอบที่ถูกต้อง** (ห้ามไฮไลต์ช้อยส์ที่ถูกต้องเป็นสีเขียว และห้ามแสดงคำอธิบายเฉลย)
   - ให้แจ้งเฉพาะคะแนนรวม และระบุข้อที่ผู้เรียนตอบผิด (เช่น "ข้อที่ตอบผิด ได้แก่: ข้อ 3, ข้อ 7") เพื่อกระตุ้นให้ผู้เรียนกลับไปค้นคว้าทบทวนเนื้อหาและลองคิดวิเคราะห์ใหม่อีกครั้ง

6. **นโยบายความปลอดภัยการอัปโหลดขึ้น GitHub (Strict GitHub Push Prohibition Rule):**
   - **ห้ามรันคำสั่ง `git push` หรืออัปโหลดไฟล์ขึ้น GitHub/Remote Repository โดยเด็ดขาด เว้นแต่จะได้รับคำสั่งและคำอนุญาตที่ชัดเจนจากผู้ใช้ (User) เท่านั้น**

---

## 8. โค้ดแม่แบบมาตรฐานสำหรับสร้างแลปใหม่ (Production-Ready Boilerplate Template)

สำหรับแลปใหม่ที่ต้องการพัฒนา ให้เริ่มต้นด้วยโครงสร้าง HTML/JS/CSS มาตรฐานดังนี้:

```html
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ชื่อบทเรียน | Electronics Web Learning Lab</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=JetBrains+Mono:wght@400;600;700&family=Sarabun:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>
    /* CSS Variables & Dark Glassmorphism 2.0 Tokens */
    :root {
      --bg-dark: #070b13;
      --bg-card: rgba(20, 29, 47, 0.72);
      --card-border: rgba(255, 255, 255, 0.06);
      --accent-cyan: #06b6d4;
      --accent-amber: #f59e0b;
      --accent-rose: #f43f5e;
      --accent-emerald: #10b981;
      --text-main: #f1f5f9;
      --text-muted: #94a3b8;
      --font-display: 'Chakra Petch', sans-serif;
      --font-body: 'Sarabun', sans-serif;
      --font-mono: 'JetBrains Mono', monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: radial-gradient(circle at top, #0f1c30 0%, var(--bg-dark) 100%); color: var(--text-main); font-family: var(--font-body); min-height: 100vh; padding: 1.25rem 2rem; }
    /* Header, Tab Nav, 2-Col Lab Grid, Cards, Canvases, Sliders, Badges */
  </style>
</head>
<body>
  <!-- 1. Header (Logo, Sound Toggle, Return Portal, GAS Badge) -->
  <header>...</header>

  <!-- 2. Main 5-Tab Navigation Bar -->
  <nav class="main-tab-bar">
    <div class="tab-btn-wrapper">
      <button class="nav-tab-btn active" onclick="switchLabTab('tab-physics', this)">1. ฟิสิกส์โครงสร้าง</button>
      <button class="nav-tab-btn" onclick="switchLabTab('tab-curves', this)">2. กราฟคุณลักษณะ</button>
      <button class="nav-tab-btn" onclick="switchLabTab('tab-circuits', this)">3. ห้องทดลองวงจร</button>
      <button class="nav-tab-btn" onclick="switchLabTab('tab-tester', this)">4. เครื่องมือทดสอบอุปกรณ์</button>
      <button class="nav-tab-btn highlight" onclick="switchLabTab('tab-quiz', this)">5. แบบทดสอบ &amp; Sheets</button>
    </div>
  </nav>

  <!-- 3. Tab Contents 1 - 5 -->
  <div id="tab-physics" class="tab-pane active">...</div>
  <div id="tab-curves" class="tab-pane" style="display:none;">...</div>
  <div id="tab-circuits" class="tab-pane" style="display:none;">...</div>
  <div id="tab-tester" class="tab-pane" style="display:none;">...</div>
  <div id="tab-quiz" class="tab-pane" style="display:none;">
    <!-- 2-Column Assessment & Student Form / GAS Integration -->
  </div>

  <script>
    // State, Canvas Visualizers, Math Solvers, Audio Synthesizer, Quiz Engine & GAS Handlers
  </script>
</body>
</html>
```
