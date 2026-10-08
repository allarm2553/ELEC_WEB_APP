# ⚡ แอปการเรียนรู้วงจรขยายกำลังแบบคลาสต่าง ๆ (Power Amplifier Classes Interactive Learning Lab)

สื่อการเรียนการสอนและห้องปฏิบัติการจำลองเสมือนจริงวิชาอิเล็กทรอนิกส์ หัวข้อ **"วงจรขยายกำลัง (Power Amplifiers: Class A, Class B, Class AB, Class C, Class D)"** ตามแนวทางมาตรฐานการพัฒนาสื่อดิจิทัลเพื่อการศึกษา (Interactive STEM Simulation Lab)

---

## 🌟 จุดเด่นและฟังก์ชันหลักของแอปพลิเคชัน

1. **โมดูลที่ 1: การจำแนกประเภทและมุมนำกระแส (Fundamentals & Conduction Angle Matrix)**
   - จำแนกประเภทคลาส A, B, AB, C, D ผ่านมุมนำกระแส ($\theta$), ตำแหน่งจุดทำงาน Q-Point, ประสิทธิภาพทางทฤษฎี ($\eta_{\max}$), และระดับความเพี้ยน (Distortion)
   - วงล้อ Conduction Circle Visualizer แสดงคาบเวลาการนำกระแส ($360^\circ, 180^\circ, 200^\circ-220^\circ, <180^\circ$, PWM Switch)
   - โหลดไลน์จำลองแบบอินเทอร์แอคทีฟ (DC & AC Load Line) ปรับตำแหน่ง Q-point สด

2. **โมดูลที่ 2: วงจรขยาย Class A และการวิเคราะห์โหลดไลน์ (Class A Amplifier Lab)**
   - วงจรขยาย Class A แบบต่อโหลดความต้านทานตรง ($R_C$) และต่อผ่านหม้อแปลง ($T_1$)
   - คำนวณกำลังสูญเสีย ($P_{in(DC)}$), กำลังเอาต์พุต AC ($P_{out(AC)}$), ประสิทธิภาพ ($\eta$), และความร้อนที่ตกคร่อมทรานซิสเตอร์ ($P_D$)
   - จำลองการเกิด Clipping เมื่อสัญญาณเข้าเกินพิกัด (Saturation vs Cutoff Clipping)

3. **โมดูลที่ 3: วงจรขยาย Class B & Class AB พุช-พูล (Class B & Class AB Push-Pull Lab)**
   - โครงสร้างคู่คอมพลีเมนทารี NPN/PNP (TIP31C / TIP32C, 2N3055 / MJ2955)
   - สลับเปรียบเทียบ 3 โหมดไบแอส:
     - **Pure Class B**: เกิด Crossover Distortion บริเวณจุดตัดศูนย์ (Dead Zone $\pm 0.7\text{V}$)
     - **Class AB Diode Bias**: ไบแอสด้วยไดโอด 2 ตัว (1N4148) กำจัด Crossover Distortion
     - **Class AB $V_{BE}$ Multiplier**: วงจรยางลบไดโอดปรับแต่งแรงดันไบแอสละเอียดด้วย Trimpot
   - คำนวณประสิทธิภาพสูงสุด $\eta_{\max} = 78.5\%$ และจุดกระจายความร้อนสูงสุด $P_{D(\max)}$

4. **โมดูลที่ 4: วงจร Class C จูนความถี่ และ Class D สวิตชิ่ง (Class C & Class D Lab)**
   - **Class C RF Tuned Amplifier**: ไบแอสตัดกระแสลึก นำกระแสเฉพาะยอดคลื่น ร่วมกับวงจรเรโซแนนซ์ LC Tank ที่ความถี่เรโซแนนซ์ $f_0$ สร้างคลื่นไซน์บริสุทธิ์คืนกลับมาด้วยปรากฏการณ์ Flywheel Effect (ประสิทธิภาพ $80\% - 90\%$)
   - **Class D Switching Audio Amplifier**: หลักการ PWM เปรียบเทียบสัญญาณเสียงกับคลื่นสามเหลี่ยมความถี่สูง ผ่านวงจรขับมอสเฟต และกรองความถี่ต่ำด้วย LC Low-Pass Filter (ประสิทธิภาพ $90\% - 98\%$)

5. **โมดูลที่ 5: ออสซิลโลสโคป 2 แชนแนล ระบบฟังเสียงจริง (Web Audio) และแบบทดสอบ**
   - ออสซิลโลสโคปเสมือนจริงแสดงรูปคลื่น CH1 (Input) และ CH2 (Output) พร้อมสเกล Time/Div, Volt/Div
   - ระบบสังเคราะห์เสียง Web Audio API จำลองการฟังเสียงจริงของความเพี้ยน Crossover Distortion ใน Class B เทียบกับเสียงสะอาดของ Class A/AB และเสียงคลิปปิ้ง
   - แบบทดสอบวัดความเข้าใจ 10 ข้อ เฉลยละเอียด พร้อมส่งผลคะแนนบันทึกลง Google Sheets และส่งออกเป็น CSV (UTF-8 BOM)

---

## 🚀 การติดตั้งและเปิดใช้งาน

### รูปแบบที่ 1: รันเดี่ยวบนพอร์ต 3010
```bash
cd power_amp
node server.js
```
เปิดเบราว์เซอร์ไปที่: `http://localhost:3010/`

### รูปแบบที่ 2: รันผ่าน Master Dashboard (พอร์ต 8080)
```bash
cd ..
node server.js
```
เปิดเบราว์เซอร์ไปที่: `http://localhost:8080/power_amp/` หรือ `http://localhost:8080/power-amp/`

### รูปแบบที่ 3: เปิดตรงในเบราว์เซอร์ (GitHub Pages / Standalone File)
ดับเบิลคลิกไฟล์ `power_amp/index.html` เพื่อเปิดใช้งานได้ทันทีโดยไม่ต้องใช้ Node.js!
