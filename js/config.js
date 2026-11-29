/* ตั้งค่าเว็บไซต์ (ดูวิธีตั้งใน docs/คู่มือติดตั้ง-GoogleSheets.md)
   endpoint    : URL ของ Web App ที่ได้จาก Google Apps Script (ลงท้ายด้วย /exec) — ว่างไว้ = เก็บเฉพาะในเครื่องนักเรียน
   key         : รหัสผ่านสั้น ๆ ที่ตั้งตรงกับในสคริปต์ (กันคนนอกส่งข้อมูลมั่ว ไม่ใช่ความลับสูงสุด)
   sheetUrl    : ลิงก์ Google Sheets ของครู (ใช้เป็นปุ่มลัดในหน้าครู)
   teacherHash : ค่าแฮชของรหัสผ่านหน้าครู (ตั้งใหม่แล้ว — ดูวิธีเปลี่ยนใน docs/คู่มือติดตั้ง-GoogleSheets.md
                 เปิดหน้า teacher.html แล้วใช้ช่อง "ตั้งรหัสใหม่" เพื่อสร้างค่าแฮชมาวางตรงนี้)
   หมายเหตุ: รหัสหน้าครูเป็นการป้องกันฝั่งเบราว์เซอร์ ช่วยกันนักเรียนเปิดโดยไม่ตั้งใจเท่านั้น ไม่ใช่ความปลอดภัยจริง
             ข้อมูลที่เป็นความลับจริงให้ดูใน Google Sheets ที่ตั้งสิทธิ์ไว้ */
window.DS_CONFIG = {
  endpoint: "https://script.google.com/macros/s/AKfycbzVeeUokRpFy5H0gW2ogeFcLq0A_C0-NB34BnOl6gboacbLJpak-v6mXXg3pi6DzBS2uQ/exec",
  key: "cbfc1deac753",
  sheetUrl: "https://docs.google.com/spreadsheets/d/1NZlioL5EDwS-CduDjfP6BusnomS8PBlVg6QVSYnUC5w/edit",
  googleClientId: "335768000005-3idkknlvv51ndd64blcol1jki2pda2hk.apps.googleusercontent.com",// Client ID ของ Google สำหรับให้นักเรียน login (ว่างไว้ = ไม่บังคับ login) ดู docs/คู่มือ-Login-Google.md
  teacherHash: 1807321673911594
};
