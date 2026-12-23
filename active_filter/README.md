# 🎛️ แอปการเรียนรู้วงจรกรองความถี่แบบแอคทีฟ (Active Filter Circuits with Op-Amp 741 Interactive Lab)

สื่อการเรียนการสอนและห้องปฏิบัติการจำลองเสมือนจริงวิชาอิเล็กทรอนิกส์ หัวข้อ **"วงจรกรองความถี่แบบแอคทีฟโดยใช้ออปแอมป์ 741 (Active Filters using Op-Amp μA741)"** ตามแนวทางมาตรฐานการพัฒนาสื่อดิจิทัลเพื่อการศึกษา (Interactive STEM Simulation Lab)

---

## 🌟 จุดเด่นและฟังก์ชันหลักของแอปพลิเคชัน

1. **โมดูลที่ 1: วงจรกรองความถี่แบบแอคทีฟ 5 รูปแบบมาตรฐาน (Active Filter Topologies)**
   - **First-Order Active Low-Pass Filter (LPF 1st-Order):** Non-Inverting Op-Amp, ความลาดชัน $-20\text{ dB/decade}$ ($-6\text{ dB/octave}$), $f_c = \frac{1}{2\pi R C}$, เกนแถบผ่าน $A_v = 1 + \frac{R_f}{R_1}$
   - **First-Order Active High-Pass Filter (HPF 1st-Order):** Non-Inverting Op-Amp, ความลาดชัน $+20\text{ dB/decade}$, $f_c = \frac{1}{2\pi R C}$, เกนแถบผ่าน $A_v = 1 + \frac{R_f}{R_1}$
   - **Second-Order Sallen-Key Low-Pass Filter:** วงจรกรองความชันสูงแบบ Butterworth Response ($Q = 0.707$) ลดทอนอย่างรวดเร็ว $-40\text{ dB/decade}$ ($-12\text{ dB/octave}$), $f_c = \frac{1}{2\pi \sqrt{R_1 R_2 C_1 C_2}}$
   - **Second-Order Sallen-Key High-Pass Filter:** วงจรกรองความถี่สูงผ่านอันดับ 2 ความชัน $+40\text{ dB/decade}$
   - **Multiple-Feedback (MFB) Band-Pass Filter:** วงจรกรองแถบความถี่ผ่านแบบไม่ใช้ขดลวด $L$, สามารถปรับความถี่กลาง $f_0$, แบนด์วิดท์ $BW$ และค่า $Q$-Factor
   - **Active Twin-T Notch Filter (Band-Stop):** วงจรดักตัดสัญญาณรบกวนความถี่สายส่ง $50\text{ Hz} / 60\text{ Hz}$ ด้วยบัฟเฟอร์ออปแอมป์ป้อนกลับแบบแอคทีฟ เพิ่มความลึกของ Notch ได้มากกว่า $-40\text{ dB}$

2. **โมดูลที่ 2: วงจรเสมือนจริงและการทำงานของ Op-Amp μA741 ในโลกจริง (Realistic 741 Physics Engine)**
   - สัญลักษณ์ไอซีตามมาตรฐาน IEEE/IEC และสลับดูโครงสร้างขา DIP-8 Pinout (รอยบาก Notch ด้านซ้าย, มาร์คจุด Pin 1 ที่มุมซ้ายล่าง)
   - แอนิเมชันการไหลของกระแสและจุดระดับแรงดันสีเสมือนจริงบน HTML5 Canvas
   - จำลองข้อจำกัดจริงของ Op-Amp $\mu\text{A741}$:
     - **Gain-Bandwidth Product ($GBW \approx 1\text{ MHz}$):** ที่ความถี่สูง เกนของ 741 จะตกลง
     - **Slew Rate ($SR \approx 0.5\text{ V/}\mu\text{s}$):** แสดงปรากฏการณ์คลื่นไซน์บิดเบี้ยวกลายเป็นคลื่นสามเหลี่ยมเมื่อความถี่หรือแอมพลิจูดสูงเกินขีดจำกัด
     - **Output Saturation Limit:** คลิปยอดคลื่นที่ $\pm(V_{CC} - 1.5\text{V}) \approx \pm 13.5\text{V}$ เมื่อใช้ไฟเลี้ยง $\pm 15\text{V}$

3. **โมดูลที่ 3: กราฟโบเด (Bode Plot) & ออสซิลโลสโคป 2 แชนแนล (Dual-Trace Oscilloscope)**
   - กราฟแกนลอการิทึม 6 ทศวรรษ ($1\text{ Hz}$ ถึง $1\text{ MHz}$) แสดงเส้น Magnitude (dB) และ Phase Shift (องศา) พร้อมเส้นเปรียบเทียบระหว่าง Ideal Op-Amp และ Real 741
   - ออสซิลโลสโคป 2 ช่องสัญญาณ CH1 (สีเหลือง Input) และ CH2 (สีฟ้า Filtered Output) สังเกตการขยาย/ลดทอนขนาดและการเลื่อนเฟสในโดเมนเวลา

4. **โมดูลที่ 4: การฟังเสียงจริงผ่าน Web Audio API (Live Audio Tone & Frequency Sweep)**
   - ผู้เรียนสามารถกด **"ฟังเสียงจริง"** เมื่อสัญญาณผ่านวงจรกรอง
   - ฟังก์ชัน **Frequency Sweep** กวาดความถี่ตั้งแต่ $20\text{ Hz}$ ถึง $10\text{ kHz}$ เพื่อให้ผู้เรียนได้ยินด้วยหูตนเองว่า LPF ตัดเสียงแหลม, HPF ตัดเสียงทุ้ม, และ Notch ตัดเสียงฮัมอย่างไร

5. **โมดูลที่ 5: แผงแสดงพารามิเตอร์ และการคำนวณสดทีละขั้นตอน (Live Math Solver & Design Synthesizer)**
   - แสดงค่า $f_c, f_0, A_v, A_{v(\text{dB})}, \theta, Q, BW, f_{\max(SR)}, f_{\max(GBW)}$
   - แสดงสมการคณิตศาสตร์ทีละขั้นตอน (Step-by-Step) แทนค่าตัวเลขสดตรงตามวงจร
   - มี **เครื่องมือช่วยคำนวณออกแบบค่าอุปกรณ์ (Component Synthesizer):** ป้อน $f_c$ ที่ต้องการ ระบบจะแนะนำค่า $R$ และ $C$ มาตรฐาน (E12/E24 Series) ที่หาซื้อได้จริง

6. **โมดูลที่ 6: แบบทดสอบวัดผล 10 ข้อ และการเชื่อมต่อ Google Sheets (GAS)**
   - แบบทดสอบวัดความเข้าใจ 10 ข้อ มีเฉลยและคำอธิบายละเอียด
   - บันทึกผลการทดลองและคะแนนขึ้น Google Sheets อัตโนมัติ รองรับพารามิเตอร์ URL `?gas=<WEB_APP_URL>`
   - ส่งออกข้อมูลเป็นไฟล์ CSV ภาษาไทย (UTF-8 with BOM)

---

## 🚀 การติดตั้งและเปิดใช้งาน

### รูปแบบที่ 1: รันเดี่ยวบนพอร์ต 3013
```bash
cd active_filter
node server.js
```
เปิดเบราว์เซอร์ไปที่: `http://localhost:3013/`

### รูปแบบที่ 2: รันผ่าน Master Unified Portal (พอร์ต 8080)
```bash
node server.js
```
เปิดเบราว์เซอร์ไปที่: `http://localhost:8080/active_filter/` หรือ `http://localhost:8080/active-filter/`
