/**
 * Electrical & Electronic Signals Learning Lab (App #13)
 * Google Apps Script Server Code (Code.gs)
 * For collecting student experiment results and quiz scores
 */

function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('index')
      .setTitle('แอปการเรียนรู้สัญญาณทางไฟฟ้าและอิเล็กทรอนิกส์ — Signal Analysis Lab')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var result = saveSignalQuizToSheet(data);
    return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({success:false, message:err.toString()}))
        .setMimeType(ContentService.MimeType.JSON);
  }
}

function getOrCreateSignalSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetName = 'SignalAnalysis Learning Log';
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow([
      'Timestamp (วัน-เวลา)',
      'Student Name (ชื่อผู้เรียน)',
      'Class (ชั้น/กลุ่ม)',
      'Activity (กิจกรรม)',
      'Score (คะแนน)',
      'Note (หมายเหตุ)'
    ]);
    var range = sheet.getRange(1, 1, 1, 6);
    range.setFontWeight('bold');
    range.setBackground('#0f172a');
    range.setFontColor('#06b6d4');
    range.setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    for (var i = 1; i <= 6; i++) sheet.autoResizeColumn(i);
  }
  return sheet;
}

function saveSignalQuizToSheet(data) {
  try {
    var sheet = getOrCreateSignalSheet();
    var timestamp = new Date();
    sheet.appendRow([
      timestamp,
      data.student || 'นักศึกษา',
      data.class || '',
      data.activity || 'Signal Analysis Quiz',
      data.result || '',
      data.note || ''
    ]);
    return { success: true, message: 'บันทึกคะแนนสัญญาณทางไฟฟ้าลง Google Sheet เรียบร้อยแล้ว' };
  } catch(err) {
    return { success: false, message: 'ข้อผิดพลาดในการบันทึก: ' + err.toString() };
  }
}
